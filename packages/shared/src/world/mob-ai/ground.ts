/** Quái đi bộ thường: đánh gần, húc, hoặc phun độc. */
import type { Mob } from '../entities';
import { isWithin } from '../terrain';
import {
  faceToward,
  fireMobShot,
  ramPlayers,
  rest,
  startAct,
  strikeInFront,
  walk,
  walkerBehavior,
  windUp,
} from './shared';
import type { MobBehavior } from './shared';

const CHARGE_SPEED = 190;
const VENOM_SPEED = 135;
/** Thủ lĩnh ra đòn chậm mà nặng, để còn kịp tránh. */
const slowness = (mob: Mob) => (mob.rank === 2 ? 1.6 : 1);

/** Đuổi tới tầm đánh thì vận đòn; con to đánh gần được với thêm một chút. */
const chaseUntilInRange =
  (windUpTime: number, extraReach = 0): MobBehavior =>
  (world, mob, { dx, dy, distance, speed, dt }) => {
    faceToward(mob, dx);
    const reach = mob.def.attackRange + mob.body.w * extraReach;
    if (distance < reach && Math.abs(dy) < 34 && mob.body.onGround) return windUp(mob, windUpTime * slowness(mob));
    walk(world, mob, distance > 8 ? mob.face * speed * 1.35 : 0, dt);
  };

export const meleeWalker = walkerBehavior({
  chase: chaseUntilInRange(0.38, 0.25),
  release(world, mob) {
    strikeInFront(world, mob, mob.def.attackRange, 1);
    rest(mob, 0.75 * slowness(mob));
  },
});

export const charger = walkerBehavior({
  chase: chaseUntilInRange(0.55),
  release: (_world, mob) => startAct(mob, 0.55),
  act(world, mob, { dt }) {
    const moved = walk(world, mob, mob.face * CHARGE_SPEED, dt);
    ramPlayers(
      world,
      mob,
      1.25,
      ({ motion }) => isWithin(mob.body, motion, mob.body.w / 2 + 8, 22) && motion.y > mob.body.y - mob.body.h,
    );
    if (mob.stateTimer <= 0 || !moved) {
      rest(mob, 0.9 * slowness(mob));
    }
  },
});

export const spitter = walkerBehavior({
  chase: chaseUntilInRange(0.5),
  release(world, mob, { dx, dy }) {
    const length = Math.hypot(dx, dy - 4) || 1;
    fireMobShot(world, mob, 'venom', 0, 0, {
      x: mob.body.x + mob.face * 10,
      y: mob.body.y - 10,
      vx: (dx / length) * VENOM_SPEED,
      vy: Math.max(-60, Math.min(60, ((dy - 4) / length) * VENOM_SPEED)),
      life: 1.5,
      radius: 5,
    });
    rest(mob, 1.5 * slowness(mob));
  },
});
