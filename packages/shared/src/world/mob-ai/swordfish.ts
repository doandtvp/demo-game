/** Kiếm Ngư: cong mình rồi phóng thẳng một đường qua chỗ người chơi, rơi xuống thì mắc cạn. */
import { canLeap, isWithin } from '../terrain';
import { clamp, faceToward, followLeap, ramPlayers, rest, startLeap, walk, walkerBehavior, windUp } from './shared';

const WIND_UP_TIME = 0.55;
const LUNGE_TIME = 0.5;
const LUNGE_HEIGHT = 20;
/** Phóng quá đầu người chơi bấy nhiêu, nên đứng yên là trúng mà lùi cũng trúng. */
const OVERSHOOT = 70;
const STRANDED_TIME = 1.2;

export const swordfish = walkerBehavior({
  chase(world, mob, { dx, dy, distance, speed, dt }) {
    faceToward(mob, dx);
    if (Math.abs(dy) < 40 && distance < mob.def.attackRange && mob.body.onGround) return windUp(mob, WIND_UP_TIME);
    walk(world, mob, mob.face * speed, dt);
  },
  release(world, mob, { target }) {
    const { motion } = target;
    const landings = [motion.x + mob.face * OVERSHOOT, motion.x].map(x => clamp(x, mob.minX - 80, mob.maxX + 80));
    startLeap(mob, landings.find(x => canLeap(world, mob, x)) ?? mob.body.x, LUNGE_TIME);
  },
  act(world, mob) {
    const hasLanded = followLeap(mob, LUNGE_TIME, LUNGE_HEIGHT);
    ramPlayers(world, mob, 1.25, ({ motion }) => isWithin(motion, mob.body, mob.body.w / 2 + 6, 22));
    if (hasLanded) {
      rest(mob, STRANDED_TIME);
    }
  },
});
