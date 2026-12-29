/** Lang Vương: cắn, vồ có vùng báo, và sóng gió sát đất. Nổi điên khi còn nửa máu. */
import type { Mob } from '../entities';
import type { World } from '../world';
import {
  ALWAYS_HIT,
  arenaBounds,
  bossBehavior,
  clamp,
  faceToward,
  fireMobShot,
  placeHazard,
  rest,
  startAct,
  strikeInFront,
  walk,
  windUp,
} from './shared';

const BITE = 0;
const POUNCE = 1;
const HOWL = 2;
const POUNCE_TIME = 0.45;
const ARENA_MARGIN = 24;

export const wolfKing = bossBehavior({
  arenaMargin: ARENA_MARGIN,
  roarTime: 1.2,
  firstSpecialAfter: 1,
  chase(world, mob, { target, dx, dy, distance, speed, dt }) {
    const { low, high } = arenaBounds(world, ARENA_MARGIN);
    const { enraged } = mob;
    faceToward(mob, dx);
    mob.specialCooldown -= dt;
    if (mob.specialCooldown <= 0) {
      mob.specialCooldown = world.rng.range(2.2, 3.4) * (enraged ? 0.72 : 1);
      if (distance <= 90 && !world.rng.chance(0.55)) return windUp(mob, enraged ? 0.6 : 0.8, HOWL);
      return startPounce(world, mob, target.motion.x);
    }
    if (distance < 46 && Math.abs(dy) < 40) return windUp(mob, 0.42, BITE);
    walk(world, mob, distance > 30 ? mob.face * speed * (enraged ? 1.35 : 1) : 0, dt, low, high);
  },
  release(world, mob) {
    const { enraged } = mob;
    if (mob.attackIndex === POUNCE) {
      mob.leapFromX = mob.body.x;
      return startAct(mob, POUNCE_TIME);
    }
    if (mob.attackIndex === HOWL) {
      sendGust(world, mob, mob.face);
      if (enraged) {
        world.schedule(0.55, () => mob.state !== 'dead' && sendGust(world, mob, mob.face));
      }
      sendGust(world, mob, -mob.face);
      return rest(mob, enraged ? 1 : 1.4);
    }
    strikeInFront(world, mob, 46, 0.95, 40);
    rest(mob, enraged ? 0.45 : 0.7);
  },
  // đang bay tới điểm vồ; sát thương nằm ở vùng báo đặt sẵn
  act(world, mob) {
    const { body } = mob;
    const progress = Math.min(1, 1 - mob.stateTimer / POUNCE_TIME);
    body.x = mob.leapFromX + (mob.leapToX - mob.leapFromX) * progress;
    body.y = mob.homeY - Math.sin(Math.PI * progress) * 70;
    if (mob.stateTimer <= 0) {
      body.y = mob.homeY;
      body.vy = 0;
      rest(mob, mob.enraged ? 0.7 : 1.1);
      world.emit({ type: 'effect', effect: 'slam', x: body.x, y: mob.homeY, radius: 46 });
    }
  },
});

/** Nhún người lấy đà, chỗ sắp đáp xuống hiện vùng báo. */
export function startPounce(world: World, mob: Mob, x: number) {
  const { low, high } = arenaBounds(world, ARENA_MARGIN);
  windUp(mob, mob.enraged ? 0.65 : 0.85, POUNCE);
  mob.leapToX = clamp(x, low, high);
  const delay = mob.stateTimer + POUNCE_TIME;
  placeHazard(world, mob, { kind: 'slam', x: mob.leapToX, y: mob.homeY, w: 88, h: 40, delay, power: 1.45 });
}

function sendGust(world: World, mob: Mob, direction: number) {
  fireMobShot(world, mob, 'gust', 0, 0, {
    x: mob.body.x + direction * 24,
    y: mob.homeY - 9,
    vx: direction * 165,
    vy: 0,
    life: 2.4,
    radius: 10,
    damage: mob.stats.atk * 0.9,
    accuracy: ALWAYS_HIT,
    piercing: true,
  });
}
