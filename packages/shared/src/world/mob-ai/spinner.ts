/** Mộc Khôi Lỗi: chém một nhát, hoặc xoay tít như chong chóng rồi choáng. */
import { faceToward, ramPlayers, rest, startAct, strikeInFront, walk, walkerBehavior, windUp } from './shared';

const SLASH = 0;
const SPIN = 1;
/** Đang xoay thì cứ bấy nhiêu giây lại chém trúng thêm một lần. */
const SPIN_HIT_INTERVAL = 0.5;

export const spinner = walkerBehavior({
  chase(world, mob, { dx, dy, distance, speed, dt }) {
    faceToward(mob, dx);
    const spinChance = distance < 40 ? 0.032 : 0.012;
    if (Math.abs(dy) < 36 && mob.body.onGround && distance < 70 && world.rng.chance(spinChance)) {
      return windUp(mob, 0.7, SPIN);
    }
    if (distance < mob.def.attackRange + 4 && Math.abs(dy) < 34 && mob.body.onGround) return windUp(mob, 0.42, SLASH);
    walk(world, mob, distance > 10 ? mob.face * speed * 1.35 : 0, dt);
  },
  release(world, mob) {
    if (mob.attackIndex === SPIN) {
      mob.behaviorTimer = 0;
      return startAct(mob, 1.5);
    }
    strikeInFront(world, mob, mob.def.attackRange, 1);
    rest(mob, 0.7);
  },
  act(world, mob, { target, dt }) {
    faceToward(mob, target.motion.x - mob.body.x);
    walk(world, mob, mob.face * 96 * (mob.slowTimer > 0 ? 0.5 : 1), dt);
    mob.behaviorTimer += dt;
    if (mob.behaviorTimer > SPIN_HIT_INTERVAL) {
      mob.behaviorTimer = 0;
      mob.hasRammed = false;
    }
    ramPlayers(
      world,
      mob,
      0.75,
      ({ motion }) => Math.abs(motion.x - mob.body.x) < mob.body.w / 2 + 18 && Math.abs(motion.y - mob.body.y) < 30,
    );
    if (mob.stateTimer <= 0) {
      mob.behaviorTimer = 0;
      rest(mob, 1.9);
    }
  },
});
