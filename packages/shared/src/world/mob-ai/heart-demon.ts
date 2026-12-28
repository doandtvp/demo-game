/** Tâm ma trong thiên kiếp: bản sao của người chơi, bắn xa hay áp sát tùy người chơi đánh kiểu nào. */
import { hurtPlayer } from '../../game/combat';
import type { Mob } from '../entities';
import type { World } from '../world';
import { ALWAYS_HIT, faceToward, fall, fireMobShot, rest, walk, windUp } from './shared';
import type { MobBehavior, MobTurn } from './shared';

/** Mỗi đòn trừ thẳng bấy nhiêu phần máu tối đa, nên mặc đồ gì cũng phải né. */
const HP_FRACTION = 0.1;
const LEVEL = 10;

export const heartDemon: MobBehavior = (world, mob, turn) => {
  const { target, dx, dy, distance, speed, dt } = turn;
  const ranged = !!target.classDef.basic.shot;
  if (mob.state === 'wind') {
    walk(world, mob, 0, dt);
    if (mob.stateTimer <= 0) {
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
  if (distance < (ranged ? 170 : 38) && Math.abs(dy) < 40) return windUp(mob, 0.45);
  if (dy < -30 && mob.body.onGround && world.rng.chance(0.03)) {
    mob.body.vy = -330;
  }
  mob.body.vx = mob.face * speed;
  fall(world, mob, dt);
};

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
      level: LEVEL,
      accuracy: ALWAYS_HIT,
    });
  } else if (dx * face > -10 && Math.abs(dx) < 48 && Math.abs(target.motion.y - body.y) < 34) {
    hurtPlayer(target, target.stats.hp * HP_FRACTION, true, LEVEL, 0, mob);
  }
  world.emit({ type: 'effect', effect: 'shadowSwing', x: body.x + face * 20, y: body.y - 14, radius: face });
}
