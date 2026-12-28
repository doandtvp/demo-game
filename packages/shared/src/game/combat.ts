/** Đòn đánh của người chơi và lúc người chơi trúng đòn. */
import { critRate, damageReduction, dodgeRate, elementMultiplier } from '../character/stats';
import { createShot } from '../world/entities';
import type { Mob, Shot } from '../world/entities';
import { canFit, isWithin } from '../world/terrain';
import type { Game } from './game';
import { skillDamage } from './skills/skills';
import { targetMob } from './targeting';
import { loseTribulation } from './tribulation';

/** Đang giao chiến thì bấy nhiêu giây sau mới hồi sức và mới đi độn thổ được. */
export const COMBAT_TIME = 4;
/** Sát thương mỗi lần đánh dao động quanh giá trị tính ra. */
const DAMAGE_SPREAD = 0.05;

/** Đòn thường: ba nhịp nối nhau, nhịp cuối chậm hơn mà nặng hơn. */
export function basicAttack(player: Game) {
  const { motion } = player;
  const { damage, range, interval, targets, shot } = player.classDef.basic;
  const target = targetMob(player);
  const combo = player.comboTimer > 0 ? player.comboStep : 0;
  const finisher = combo === 2;
  player.comboStep = (combo + 1) % 3;
  player.comboTimer = 0.9;
  player.attackCooldown = interval * (finisher ? 1.25 : 1);
  if (target && !player.inputResolved && isWithin(target.body, motion, range + target.body.w, 60)) {
    motion.face = target.body.x >= motion.x ? 1 : -1;
  }
  player.emit({ type: 'swing', combo });
  const damageMultiplier = damage * (finisher ? 1.4 : 1);
  if (!shot) {
    player.schedule(0.09, () => {
      for (const mob of mobsInFront(player, range, 46).slice(0, targets)) {
        hitMob(player, mob, damageMultiplier, finisher ? 70 : 25);
      }
    });
    return;
  }
  player.schedule(0.1, () =>
    fireShot(player, {
      ...shot,
      radius: finisher ? 9 : 6,
      damageMultiplier,
      targetId: target && isWithin(target.body, motion, range + 30, 90) ? target.id : 0,
    }),
  );
}

/** Bắn một viên đạn từ tay người chơi về phía đang nhìn; forward và height là chỗ đạn hiện ra so với thân người. */
export function fireShot(
  player: Game,
  shot: Pick<Shot, 'kind' | 'life' | 'radius' | 'damageMultiplier' | 'targetId'> &
    Partial<Shot> & { speed: number; forward?: number; height?: number },
) {
  const { speed, forward = 12, height = 15, ...rest } = shot;
  const { motion, world } = player;
  world.shots.push(
    createShot({
      ...rest,
      id: world.nextId(),
      owner: player,
      x: motion.x + motion.face * forward,
      y: motion.y - height,
      vx: motion.face * speed,
      vy: 0,
      fromPlayer: true,
    }),
  );
}

/** Người chơi đánh trúng một con quái. knock là lực đẩy lùi, chỉ quái thường mới bị đẩy. */
export function hitMob(player: Game, mob: Mob, damageMultiplier: number, knock: number) {
  const { stats, character, world, rng } = player;
  if (!player.isMobActive(mob) || world.replica) return;
  player.combatTimer = COMBAT_TIME;
  if (mob.type !== 'moc_nhan' && rng.chance(dodgeRate(mob.stats.eva, stats.acc))) {
    player.emit({ type: 'miss', x: mob.body.x, y: mob.body.y - mob.body.h, byPlayer: true });
    world.wake(mob);
    return;
  }
  const element = elementMultiplier(character.spiritRoot, mob.def.element);
  const crit = rng.chance(critRate(stats.crit));
  const guarded = world.isGuarding(mob, player.motion.x);
  if (guarded) {
    const x = mob.body.x + mob.face * 12;
    world.emit({ type: 'effect', effect: 'guard', x, y: mob.body.y - mob.body.h * 0.55, radius: mob.face });
  }
  const amount =
    stats.atk *
    damageMultiplier *
    (1 - damageReduction(mob.stats.def, character.level)) *
    element *
    (crit ? 1.5 : 1) *
    (guarded ? (mob.rank === 2 ? 0.5 : 0.3) : 1) *
    rng.range(1 - DAMAGE_SPREAD, 1 + DAMAGE_SPREAD);
  world.damageMob(mob, Math.max(1, Math.round(amount)), crit, element > 1, player);
  if (knock && !guarded && canBePushed(mob)) {
    const x = mob.body.x + player.motion.face * knock * 0.12;
    if (x > mob.minX && x < mob.maxX && canFit(world, mob, x, mob.body.y)) {
      mob.body.x = x;
    }
  }
}

const canBePushed = (mob: Mob) =>
  mob.state !== 'dead' &&
  mob.state !== 'act' &&
  !mob.rank &&
  !mob.def.boss &&
  mob.def.ai !== 'dummy' &&
  mob.def.ai !== 'shadow';

/** Trói chân: trùm miễn nhiễm, thủ lĩnh và tâm ma vùng ra nhanh. */
export function rootMob(player: Game, mob: Mob, seconds: number) {
  if (mob.def.boss) return;
  mob.rootTimer = mob.def.ai === 'shadow' || mob.rank === 2 ? Math.min(0.7, seconds) : seconds;
}

export function mobsInFront(player: Game, range: number, height: number): Mob[] {
  const { motion } = player;
  return player.mobs
    .filter(mob => {
      if (!player.isMobActive(mob)) return false;
      const dx = (mob.body.x - motion.x) * motion.face;
      const half = mob.body.w / 2;
      const top = mob.body.y - mob.body.h;
      const chestY = motion.y - 13;
      return dx > -half - 8 && dx - half < range && chestY > top - height + 13 && chestY < mob.body.y + height - 13;
    })
    .sort((a, b) => Math.abs(a.body.x - motion.x) - Math.abs(b.body.x - motion.x));
}

export function mobsAround(player: Game, x: number, y: number, radius: number) {
  return player.mobs.filter(
    mob =>
      player.isMobActive(mob) && Math.abs(mob.body.x - x) < radius + mob.body.w / 2 && Math.abs(mob.body.y - y) < 60,
  );
}

/** Lưỡi kiếm xoay quanh người trong lúc hộ thân. */
export function tickGuard(player: Game, dt: number) {
  const blades = player.guard?.blades;
  if (!blades) return;
  player.shieldTickTimer -= dt;
  if (player.shieldTickTimer > 0) return;
  player.shieldTickTimer = blades.interval;
  for (const mob of mobsAround(player, player.motion.x, player.motion.y, blades.radius)) {
    if (mob.def.ai !== 'dummy') {
      hitMob(player, mob, skillDamage(player, player.guardSkill), 0);
    }
  }
}

/**
 * Người chơi trúng đòn. raw: bỏ qua né và thủ (thiên kiếp, rơi vực).
 * Trả về false nếu không sao cả: đang bất tử, đã ngã, hoặc né được.
 */
export function hurtPlayer(
  player: Game,
  amount: number,
  raw = false,
  attackerLevel = 1,
  accuracy = 0,
  attacker?: Mob,
): boolean {
  if (player.deadTimer > 0 || player.invulnerableTimer > 0 || player.world.replica) return false;
  const { character, stats, motion, rng } = player;
  const { guard } = player;
  if (!raw) {
    if (rng.chance(dodgeRate(stats.eva, accuracy))) {
      player.emit({ type: 'miss', x: motion.x, y: motion.y - 30, byPlayer: false });
      player.invulnerableTimer = 0.3;
      return false;
    }
    amount *= (1 - damageReduction(stats.def * (guard?.defense ?? 1), attackerLevel)) * rng.range(0.92, 1.08);
  }
  amount = Math.max(1, Math.round(amount));
  character.hp -= amount;
  player.hurtTimer = 0.25;
  player.invulnerableTimer = Math.max(player.invulnerableTimer, 0.45);
  player.combatTimer = COMBAT_TIME;
  player.emit({ type: 'damage', x: motion.x, y: motion.y - 30, amount, crit: false, byPlayer: false });
  if (attacker && guard?.reflect) {
    player.world.damageMob(attacker, Math.max(1, Math.round(amount * guard.reflect)), false, false, player);
  }
  if (character.hp <= 0) {
    knockOut(player);
  }
  return true;
}

/** Hết máu: đang độ kiếp thì kiếp nạn thất bại, còn không thì trọng thương nằm chờ hồi sinh. */
function knockOut(player: Game) {
  const { character, motion } = player;
  character.hp = 0;
  motion.flying = false;
  motion.vx = 0;
  if (player.tribulation) return loseTribulation(player);
  player.deadTimer = 3;
  character.deaths++;
  player.emit({ type: 'dead' });
}
