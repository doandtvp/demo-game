/** Huyết Văn Chu: nhún mình nhảy chụp xuống chỗ người chơi, rơi xuống thì phun tơ làm chậm. */
import { canLeap } from '../terrain';
import {
  aimAngle,
  clamp,
  faceToward,
  fireMobShot,
  ramPlayers,
  rest,
  startAct,
  walk,
  walkerBehavior,
  windUp,
} from './shared';

const LEAP = 0;
const WEB = 1;
const LEAP_TIME = 0.46;

export const leaper = walkerBehavior({
  chase(world, mob, { dx, dy, distance, speed, dt }) {
    faceToward(mob, dx);
    if (Math.abs(dy) < 40 && distance < mob.def.attackRange && mob.body.onGround) {
      return world.rng.chance(distance > 60 ? 0.45 : 0.2) ? windUp(mob, 0.42, WEB) : windUp(mob, 0.55, LEAP);
    }
    walk(world, mob, distance > 14 ? mob.face * speed * 1.3 : 0, dt);
  },
  release(world, mob, { target }) {
    mob.patrolDirection = 0; // nhảy hụt mà mất dấu thì đứng lại nhìn quanh
    if (mob.attackIndex === WEB) {
      fireMobShot(world, mob, 'web', aimAngle(mob, target), 170, {
        radius: 7,
        damage: mob.stats.atk * 0.5,
        slowTime: 2.2,
      });
      return rest(mob, 0.9);
    }
    const x = clamp(target.motion.x, mob.minX - 80, mob.maxX + 80);
    mob.leapFromX = mob.body.x;
    mob.leapToX = canLeap(world, mob, x) ? x : mob.body.x;
    mob.leapToY = mob.body.y;
    startAct(mob, LEAP_TIME);
  },
  act(world, mob) {
    const { body } = mob;
    const progress = Math.min(1, 1 - mob.stateTimer / LEAP_TIME);
    body.x = mob.leapFromX + (mob.leapToX - mob.leapFromX) * progress;
    body.y = mob.leapToY - Math.sin(Math.PI * progress) * 52;
    ramPlayers(
      world,
      mob,
      1.2,
      ({ motion }) => Math.abs(motion.x - body.x) < body.w / 2 + 7 && Math.abs(motion.y - body.y) < 22,
    );
    if (mob.stateTimer <= 0) {
      body.y = mob.leapToY;
      body.vy = 0;
      rest(mob, 1);
    }
  },
});
