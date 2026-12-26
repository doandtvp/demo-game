/** Huyết Nguyệt Giáo Đồ: giữ khoảng cách, vẽ huyết trận dưới chân hoặc phóng huyết châm. */
import { groundYBelow } from '../terrain';
import { aimAngle, faceToward, fireMobShot, placeHazard, rest, walk, walkerBehavior, windUp } from './shared';

const BLOOD_CIRCLE = 0;
const NEEDLES = 1;

export const caster = walkerBehavior({
  chase(world, mob, { dx, dy, distance, speed, dt }) {
    faceToward(mob, dx);
    if (distance < mob.def.attackRange && Math.abs(dy) < 60 && mob.body.onGround) {
      return windUp(mob, 0.55, world.rng.chance(0.45) && Math.abs(dy) < 34 ? NEEDLES : BLOOD_CIRCLE);
    }
    walk(world, mob, mob.face * speed * 1.2, dt);
  },
  release(world, mob, { target }) {
    if (mob.attackIndex === NEEDLES) {
      const angle = aimAngle(mob, target);
      for (const spread of [-0.13, 0.13]) {
        fireMobShot(world, mob, 'blood', angle + spread, 210, { radius: 5, damage: mob.stats.atk * 0.7 });
      }
      return rest(mob, 0.9);
    }
    const { x, y } = target.motion;
    placeHazard(world, mob, { kind: 'blood', x, y: groundYBelow(world, x, y), w: 52, h: 70, delay: 0.85, power: 1.25 });
    rest(mob, 1.8);
  },
  // bị áp sát thì vừa thở vừa lùi
  restVelocity: ({ dx, distance, speed }) => (distance < 80 ? -Math.sign(dx) * speed : 0),
});
