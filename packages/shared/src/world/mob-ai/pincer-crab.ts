/** Toái Giáp Giải: giơ càng che trước mặt, bổ xuống trượt thì càng kẹt trong cát. */
import { rest, strikeInFront, turnSlowly, walk, walkerBehavior, windUp } from './shared';

const TURN_TIME = 0.7;
const WIND_UP_TIME = 0.65;
/** Càng kẹt bấy lâu: lúc này đánh trước mặt cũng được. */
const STUCK_TIME = 1.5;
const POWER = 1.15;

export const pincerCrab = walkerBehavior({
  chase(world, mob, { dx, dy, distance, speed, dt }) {
    const isFacing = turnSlowly(mob, dx, dt, TURN_TIME);
    const reach = mob.def.attackRange + mob.body.w / 4;
    if (isFacing && distance < reach && Math.abs(dy) < 34 && mob.body.onGround) return windUp(mob, WIND_UP_TIME);
    // cua bò ngang: đuổi theo được cả khi chưa kịp quay mặt
    walk(world, mob, distance > 26 ? Math.sign(dx) * speed : 0, dt);
  },
  release(world, mob) {
    const { attackRange } = mob.def;
    strikeInFront(world, mob, attackRange, POWER);
    world.emit({ type: 'effect', effect: 'quake', x: mob.body.x + mob.face * attackRange, y: mob.body.y, radius: 26 });
    rest(mob, STUCK_TIME);
  },
});
