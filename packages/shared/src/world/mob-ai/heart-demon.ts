/** Tâm ma trong thiên kiếp: bản sao của người chơi, bắn xa hay áp sát tùy người chơi đánh kiểu nào. */
import type { ClassId } from '../../core/types';
import { hurtPlayer } from '../../game/combat';
import type { Game } from '../../game/game';
import type { WorldEffectName } from '../../game/game-events';
import type { Mob } from '../entities';
import { createHazard } from '../entities';
import type { World } from '../world';
import { ALWAYS_HIT, faceToward, fall, fireMobShot, rest, startAct, walk, windUp } from './shared';
import type { MobBehavior, MobTurn } from './shared';

/** Người chơi từ cảnh giới này trở đi thì tâm ma cũng biết lướt và biết tuyệt kỹ. */
const COPYCAT_REALM = 1;
const DASH_SPEED = 300;
const DASH_TIME = 0.32;
const DASH_INTERVAL = 4;
/** Số của tuyệt kỹ trong `attackIndex`. */
export const HEART_DEMON_ULTIMATE = 1;
const ULTIMATE_INTERVAL = 8;
const ULTIMATE_WARNING = 1.2;
const ULTIMATE_HP_FRACTION = 0.2;

/** Tuyệt kỹ của từng phái trong tay tâm ma: hình lúc đánh xuống, rộng bao nhiêu, quanh nó hay ngay chỗ người chơi. */
const ULTIMATES: Record<ClassId, { effect: WorldEffectName; width: number; isAroundSelf?: true }> = {
  kiem: { effect: 'swords', width: 120 },
  phap: { effect: 'impact', width: 130 },
  the: { effect: 'quake', width: 190, isAroundSelf: true },
  cung: { effect: 'arrows', width: 130 },
  anh: { effect: 'reap', width: 110 },
  cam: { effect: 'strings', width: 190, isAroundSelf: true },
};

/** Mỗi đòn trừ thẳng bấy nhiêu phần máu tối đa, nên mặc đồ gì cũng phải né. */
const HP_FRACTION = 0.1;

export const heartDemon: MobBehavior = (world, mob, turn) => {
  const { target, dx, dy, distance, speed, dt } = turn;
  const ranged = !!target.classDef.basic.shot;
  const isCopycat = target.character.realm >= COPYCAT_REALM;
  mob.specialCooldown -= dt;
  mob.behaviorTimer -= dt;
  if (mob.state === 'act') {
    walk(world, mob, mob.face * DASH_SPEED, dt, 40, Infinity);
    if (mob.stateTimer <= 0) {
      mob.state = 'chase';
    }
    return;
  }
  if (mob.state === 'wind') {
    walk(world, mob, 0, dt);
    if (mob.stateTimer <= 0) {
      if (mob.attackIndex === HEART_DEMON_ULTIMATE) return rest(mob, 0.4);
      strike(world, mob, turn, ranged);
      rest(mob, 1);
    }
    return;
  }
  if (mob.state === 'rest') {
    walk(world, mob, ranged ? -mob.face * speed * 0.6 : 0, dt, 40, Infinity);
    if (mob.stateTimer <= 0) {
      mob.state = 'chase';
    }
    return;
  }
  mob.state = 'chase';
  mob.aggressive = true;
  faceToward(mob, dx);
  if (isCopycat && mob.specialCooldown <= 0) return castUltimate(world, mob, target);
  if (isCopycat && mob.behaviorTimer <= 0 && distance > 80) {
    mob.behaviorTimer = DASH_INTERVAL;
    return startAct(mob, DASH_TIME);
  }
  if (distance < (ranged ? 170 : 38) && Math.abs(dy) < 40) return windUp(mob, 0.45);
  if (dy < -30 && mob.body.onGround && world.rng.chance(0.03)) {
    mob.body.vy = -330;
  }
  mob.body.vx = mob.face * speed;
  fall(world, mob, dt);
};

/** Đứng im vận công suốt lúc báo trước, nên né xong là đánh trả được ngay. */
function castUltimate(world: World, mob: Mob, target: Game) {
  const { effect, width, isAroundSelf } = ULTIMATES[target.character.classId];
  const { body, face } = mob;
  world.emit({ type: 'effect', effect: 'omen', x: body.x, y: body.y - body.h });
  world.hazards.push(
    createHazard({
      id: world.nextId(),
      kind: 'slam',
      look: { effect, radius: effect === 'reap' ? face : width / 2 },
      source: mob,
      x: isAroundSelf ? body.x : target.motion.x,
      y: mob.homeY,
      w: width,
      h: 60,
      timer: ULTIMATE_WARNING + target.latency,
      hpFraction: ULTIMATE_HP_FRACTION,
      level: mob.level,
    }),
  );
  mob.specialCooldown = ULTIMATE_INTERVAL;
  windUp(mob, ULTIMATE_WARNING, HEART_DEMON_ULTIMATE);
}

function strike(world: World, mob: Mob, { target }: MobTurn, ranged: boolean) {
  const { body, face } = mob;
  const dx = target.motion.x - body.x;
  if (ranged) {
    fireMobShot(world, mob, 'dark', 0, 0, {
      x: body.x + face * 12,
      y: body.y - 14,
      vx: face * 190,
      vy: 0,
      life: 1.4,
      radius: 7,
      damage: 0,
      hpFraction: HP_FRACTION,
      level: mob.level,
      accuracy: ALWAYS_HIT,
    });
  } else if (dx * face > -10 && Math.abs(dx) < 48 && Math.abs(target.motion.y - body.y) < 34) {
    hurtPlayer(target, target.stats.hp * HP_FRACTION, true, mob.level, 0, mob);
  }
  world.emit({ type: 'effect', effect: 'shadowSwing', x: body.x + face * 20, y: body.y - 14, radius: face });
}
