/** Âm Binh: đi sau khiên, đâm giáo dài. Khiên chỉ hở lúc vung giáo và lúc thở; phần đỡ đòn nằm ở World.isGuarding. */
import { ramPlayers, rest, startAct, strikeInFront, walk, walkerBehavior, windUp } from './shared';

const THRUST = 0;
const RUSH = 1;
/** Quay người chậm: chạy vòng ra sau là đánh được lưng. */
const TURN_TIME = 0.55;

export const shieldGuard = walkerBehavior({
  chase(world, mob, { dx, dy, distance, speed, dt }) {
    const wantedFace = dx > 0 ? 1 : -1;
    const facing = wantedFace === mob.face;
    if (facing) {
      mob.behaviorTimer = 0;
    } else {
      mob.behaviorTimer += dt;
      if (mob.behaviorTimer > TURN_TIME) {
        mob.face = wantedFace;
        mob.behaviorTimer = 0;
      }
    }
    const facingNow = wantedFace === mob.face;
    if (facingNow && Math.abs(dy) < 34 && mob.body.onGround) {
      if (distance < mob.def.attackRange) return windUp(mob, 0.5, THRUST);
      if (distance > 60 && distance < 100 && world.rng.chance(0.02)) return windUp(mob, 0.55, RUSH);
    }
    walk(world, mob, distance > 30 && facingNow ? mob.face * speed : 0, dt);
  },
  release(world, mob) {
    if (mob.attackIndex === RUSH) return startAct(mob, 0.42);
    strikeInFront(world, mob, mob.def.attackRange, 1);
    rest(mob, 0.85);
  },
  act(world, mob, { dt }) {
    const moved = walk(world, mob, mob.face * 150, dt);
    ramPlayers(
      world,
      mob,
      1.3,
      ({ motion }) => Math.abs(motion.x - mob.body.x - mob.face * 14) < 22 && Math.abs(motion.y - mob.body.y) < 26,
    );
    if (mob.stateTimer <= 0 || !moved) {
      rest(mob, 1.1);
    }
  },
});
