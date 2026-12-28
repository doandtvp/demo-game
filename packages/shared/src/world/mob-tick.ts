/** Một nhịp của mọi con quái: hiệu ứng trên người, chọn con mồi, rồi giao cho cách đánh riêng. */
import { elementMultiplier } from '../character/stats';
import { LEADERS } from '../content/mobs';
import { TILE } from '../core/physics';
import type { Game } from '../game/game';
import { isFlying } from './entities';
import type { Mob } from './entities';
import { MOB_BEHAVIORS } from './mob-ai/behaviors';
import { tryLeaderMove } from './mob-ai/leader-moves';
import { fall } from './mob-ai/shared';
import type { MobTurn } from './mob-ai/shared';
import { addMob } from './spawning';
import { slideAlongWalls } from './terrain';
import type { World } from './world';

/** Ra khỏi ổ quá bấy nhiêu thì thôi không đuổi nữa. */
const LEASH_MARGIN = 90;
/** Chênh độ cao hơn mức này thì coi như không với tới. */
const MAX_CHASE_HEIGHT = 170;
/** Mất dấu con mồi thì mỗi giây hồi lại bấy nhiêu phần máu. */
const CALM_REGEN = 0.12;

export function tickMobs(world: World, dt: number) {
  for (const mob of world.mobs) {
    if (mob.state === 'dead') {
      tickDead(world, mob, dt);
    } else {
      tickAlive(world, mob, dt);
    }
  }
  if (world.mobs.some(isGoneForGood)) {
    world.mobs = world.mobs.filter(mob => !isGoneForGood(mob));
  }
}

const isGoneForGood = (mob: Mob) => mob.state === 'dead' && mob.noRespawn && mob.respawnTimer < 0;

function tickDead(world: World, mob: Mob, dt: number) {
  mob.respawnTimer -= dt;
  if (mob.noRespawn) {
    mob.respawnTimer = -1;
  } else if (mob.respawnTimer <= 0 && mob.def.respawnTime > 0) {
    respawn(world, mob);
  }
}

function respawn(world: World, old: Mob) {
  const slot = world.mobs.indexOf(old);
  const options = old.rank === 2 ? { rank: old.rank } : {};
  const mob = addMob(world, old.type, old.minX / TILE, old.maxX / TILE - 1, old.homeY / TILE, options);
  world.mobs.pop();
  world.mobs[slot] = mob; // giữ đúng chỗ trong danh sách
  if (mob.rank === 1) {
    world.emit({ type: 'spawnElite', name: mob.def.name });
  } else if (mob.rank === 2) {
    const { name, arrivalText } = LEADERS[mob.type]!;
    world.emit({ type: 'spawnLeader', mobType: mob.type, name, text: arrivalText });
  }
}

function tickAlive(world: World, mob: Mob, dt: number) {
  mob.stateTimer -= dt;
  for (const timer of ['spawnTimer', 'hurtTimer', 'slowTimer', 'rootTimer'] as const) {
    mob[timer] = Math.max(0, mob[timer] - dt);
  }
  if (tickBurn(world, mob, dt)) return;
  const target = choosePrey(world, mob);
  if (!target) return;
  if (mob.rootTimer > 0) return holdStill(world, mob, dt);
  const dx = target.motion.x - mob.body.x;
  const dy = target.motion.y - mob.body.y;
  if (mob.def.ai === 'dummy') return tickDummy(mob, dx);
  const distance = Math.abs(dx);
  updateAggro(mob, target.deadTimer <= 0, distance, Math.abs(dy), dt);
  const speed = mob.def.speed * (mob.slowTimer > 0 ? 0.45 : 1) * (mob.rank ? 1.12 : 1);
  actForLatency(world, mob, { target, dx, dy, distance, speed, dt });
}

/** Cháy mỗi giây một nhịp, cũng tính khắc hệ như đòn đánh. Trả về true nếu cháy tới chết. */
function tickBurn(world: World, mob: Mob, dt: number): boolean {
  if (mob.burnTimer <= 0) return false;
  const secondsLeft = Math.ceil(mob.burnTimer);
  mob.burnTimer -= dt;
  if (Math.ceil(mob.burnTimer) < secondsLeft) {
    const { burnOwner: owner } = mob;
    const element = owner ? elementMultiplier(owner.character.spiritRoot, mob.def.element) : 1;
    world.damageMob(mob, Math.round(mob.burnDamage * element), false, element > 1, owner);
  }
  return mob.state === 'dead';
}

/** Đang bị trói chân: đứng yên, đòn đang vận cũng hỏng. */
function holdStill(world: World, mob: Mob, dt: number) {
  mob.body.vx = 0;
  if (!isFlying(mob)) {
    fall(world, mob, dt);
  }
  if (mob.state === 'wind') {
    mob.state = 'chase';
  }
}

/** Mộc nhân: quay mặt nhìn người, không ai đánh nữa thì lành lại ngay. */
function tickDummy(mob: Mob, dx: number) {
  mob.face = dx > 0 ? 1 : -1;
  const fighting = [...mob.threat.keys()].some(player => player.combatTimer > 0);
  if (mob.hp < mob.stats.hp && mob.hurtTimer <= 0 && !fighting) {
    mob.hp = mob.stats.hp;
    mob.threat.clear();
  }
}

/** Thấy người thì nổi giận, mất dấu thì thôi và hồi máu dần. */
function updateAggro(mob: Mob, targetAlive: boolean, distance: number, height: number, dt: number) {
  const { def, body, leashed } = mob;
  const nearHome =
    !!def.boss ||
    !leashed ||
    def.ai === 'shadow' ||
    (body.x > mob.minX - LEASH_MARGIN && body.x < mob.maxX + LEASH_MARGIN);
  if (targetAlive && nearHome && distance < def.aggroRange && height < (isFlying(mob) ? 120 : 44)) {
    mob.aggressive = true;
  }
  const outOfReach = leashed && (distance > Math.max(260, def.aggroRange * 1.5) || height > MAX_CHASE_HEIGHT);
  if (mob.aggressive && mob.state !== 'act' && (!targetAlive || !nearHome || outOfReach)) {
    mob.aggressive = false;
    mob.state = 'idle';
    mob.stateTimer = 1;
  }
  if (!mob.aggressive && leashed && mob.hp < mob.stats.hp) {
    mob.hp = Math.min(mob.stats.hp, mob.hp + mob.stats.hp * CALM_REGEN * dt);
    if (mob.hp >= mob.stats.hp) {
      mob.threat.clear();
    }
  }
}

/** Ra tay. Chơi mạng thì mục tiêu thấy cú vung tay trễ bao nhiêu, đòn sẽ vận lâu thêm bấy nhiêu. */
function actForLatency(world: World, mob: Mob, turn: MobTurn) {
  const { latency } = turn.target;
  const { x, y } = mob.body;
  const { state, stateTimer } = mob;
  const firstNewId = world.nextEntityId;
  if (mob.rank !== 2 || !tryLeaderMove(world, mob, turn)) {
    MOB_BEHAVIORS[mob.def.ai as keyof typeof MOB_BEHAVIORS](world, mob, turn);
  }
  slideAlongWalls(world, mob, x, y, turn.dt);
  mob.reactionDelay = latency;
  if (!latency) return;
  if (mob.state === 'wind' && (state !== 'wind' || mob.stateTimer > stateTimer)) {
    mob.stateTimer += latency;
  }
  extendForLatency(world, firstNewId);
}

/** Mục tiêu của quái: người gây nhiều sát thương nhất, chưa ai đánh thì người gần nhất. */
function choosePrey(world: World, mob: Mob): Game | undefined {
  let best: Game | undefined;
  let bestScore = -Infinity;
  for (const player of world.players) {
    if (!player.isMobActive(mob)) continue;
    const dx = Math.abs(player.motion.x - mob.body.x);
    const dy = Math.abs(player.motion.y - mob.body.y);
    const reachable = player.deadTimer <= 0 && dx < 420 && dy < MAX_CHASE_HEIGHT;
    const score = (reachable ? 0 : -1e9) + (mob.threat.get(player) ?? 0) * 1000 - dx - dy * 2;
    if (score > bestScore) {
      bestScore = score;
      best = player;
    }
  }
  return best;
}

/** Vùng nguy hiểm quái vừa đặt cũng báo trước lâu hơn theo độ trễ của mục tiêu. */
export function extendForLatency(world: World, firstNewId: number) {
  for (const hazard of world.hazards) {
    const delay = hazard.source?.reactionDelay;
    if (hazard.id >= firstNewId && delay) {
      hazard.timer += delay;
      hazard.duration += delay;
    }
  }
}
