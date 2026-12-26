/** Quái bay: lượn quanh rồi bổ nhào. */
import type { Mob } from '../entities';
import { floorYBelow, isWithin } from '../terrain';
import type { World } from '../world';
import { clamp, faceToward, ramPlayers, rest, startAct, windUp } from './shared';
import type { MobBehavior, MobTurn } from './shared';

export const flyer: MobBehavior = (world, mob, turn) => {
  const { body } = mob;
  const { target, dx, dy, distance, speed, dt } = turn;
  if (mob.state === 'act') return dive(world, mob, dt);
  if (mob.state === 'wind') {
    if (mob.stateTimer <= 0) {
      startAct(mob, 0.5);
      mob.patrolDirection = 1;
      mob.leapToX = target.motion.x + Math.sign(dx) * 14;
      mob.leapToY = Math.min(target.motion.y - 4, floorYBelow(world, body.x, target.motion.y));
    }
    return;
  }
  if (mob.state === 'rest' && mob.stateTimer > 0) return;
  const hoverY = mob.homeY - 52 + Math.sin(world.time * 2.2 + mob.seed * 9) * 7;
  if (!mob.aggressive) return drift(world, mob, turn, hoverY, 0.45, 60);
  mob.state = 'chase';
  faceToward(mob, dx);
  const wantY = Math.max(hoverY - 130, target.motion.y - 46);
  body.x += distance > 26 ? mob.face * speed * 1.25 * dt : 0;
  body.y += clamp(wantY - body.y, -80 * dt, 80 * dt);
  if (distance < 46 && Math.abs(dy) < 90 && mob.stateTimer <= 0) {
    windUp(mob, 0.4);
  }
};

function dive(world: World, mob: Mob, dt: number) {
  const { body } = mob;
  const toX = mob.leapToX - body.x;
  const toY = mob.leapToY - body.y;
  body.x += Math.sign(toX) * Math.min(Math.hypot(toX, 1), 170 * dt);
  body.y += Math.sign(toY) * Math.min(Math.abs(toY), 190 * dt);
  ramPlayers(world, mob, 1, ({ motion }) => isWithin(body, { x: motion.x, y: motion.y - 6 }, 18, 20));
  if (mob.stateTimer <= 0) {
    rest(mob, 1.1);
  }
}

/** Bay là là qua lại trong ổ khi chưa thấy ai. */
export function drift(
  world: World,
  mob: Mob,
  { speed, dt }: MobTurn,
  hoverY: number,
  speedFactor: number,
  climbSpeed: number,
) {
  const { body } = mob;
  if (mob.stateTimer <= 0) {
    mob.stateTimer = world.rng.range(1.5, 3.5);
    mob.patrolDirection = world.rng.chance(0.5) ? 1 : -1;
    mob.state = 'idle';
  }
  mob.face = mob.patrolDirection >= 0 ? 1 : -1;
  body.x += mob.face * speed * speedFactor * dt;
  body.y += clamp(hoverY - body.y, -climbSpeed * dt, climbSpeed * dt);
  if (body.x < mob.minX) {
    body.x = mob.minX;
    mob.patrolDirection = 1;
  }
  if (body.x > mob.maxX) {
    body.x = mob.maxX;
    mob.patrolDirection = -1;
  }
}
