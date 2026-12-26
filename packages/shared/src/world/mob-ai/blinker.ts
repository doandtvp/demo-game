/** Hồng Vĩ Hồ: ném ba đốm hồ hỏa, rồi tan thành khói hiện ra sau lưng mà vồ. */
import type { Mob } from '../entities';
import { canFit, hasFloorAt } from '../terrain';
import type { World } from '../world';
import {
  aimAngle,
  faceToward,
  fireMobShot,
  rest,
  startAct,
  strikeInFront,
  walk,
  walkerBehavior,
  windUp,
} from './shared';

const FOXFIRE = 0;
const POUNCE = 1;

export const blinker = walkerBehavior({
  chase(world, mob, { target, dx, dy, distance, speed, dt }) {
    faceToward(mob, dx);
    if (Math.abs(dy) < 40 && distance < mob.def.attackRange && mob.body.onGround) {
      // tới sau lưng người chơi nếu chỗ đó đứng được
      const behindX = target.motion.x - target.motion.face * 26;
      if (distance < 100 && world.rng.chance(0.42) && canAppearAt(world, mob, behindX)) {
        vanishTo(world, mob, behindX, 10);
        return startAct(mob, 0.22);
      }
      return windUp(mob, 0.5, FOXFIRE);
    }
    walk(world, mob, distance > 70 ? mob.face * speed * 1.3 : 0, dt);
  },
  act(world, mob, { target, dt }) {
    walk(world, mob, 0, dt);
    if (mob.stateTimer <= 0) {
      faceToward(mob, target.motion.x - mob.body.x);
      windUp(mob, 0.34, POUNCE);
    }
  },
  release(world, mob, { target }) {
    if (mob.attackIndex === POUNCE) {
      strikeInFront(world, mob, 30, 1.15);
      return rest(mob, 1);
    }
    const angle = aimAngle(mob, target);
    for (const spread of [-0.2, 0, 0.2]) {
      fireMobShot(world, mob, 'fox', angle + spread, 150, { life: 1.4, damage: mob.stats.atk * 0.62 });
    }
    rest(mob, 0.7);
  },
});

const canAppearAt = (world: World, mob: Mob, x: number) =>
  x > mob.minX - 70 && x < mob.maxX + 70 && hasFloorAt(world, x, mob.body.y) && canFit(world, mob, x, mob.body.y);

/** Tan thành khói rồi hiện ra ở x. */
export function vanishTo(world: World, mob: Mob, x: number, smokeHeight: number) {
  world.emit({ type: 'effect', effect: 'smoke', x: mob.body.x, y: mob.body.y - smokeHeight });
  mob.body.x = mob.prevX = x;
  world.emit({ type: 'effect', effect: 'smoke', x, y: mob.body.y - smokeHeight });
}
