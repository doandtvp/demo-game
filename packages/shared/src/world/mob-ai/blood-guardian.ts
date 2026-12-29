/** Huyết Nguyệt Hộ Pháp: chém áp sát, trăng khuyết bay sát đất, cột máu chừa một khe, dịch chuyển khi nổi điên. */
import type { Mob } from '../entities';
import type { World } from '../world';
import { vanishTo } from './blinker';
import {
  ALWAYS_HIT,
  arenaBounds,
  bossBehavior,
  clamp,
  faceToward,
  fireMobShot,
  placeHazard,
  ramPlayers,
  rest,
  startAct,
  strikeInFront,
  walk,
  windUp,
} from './shared';

const SLASH = 0;
const DASH = 1;
const CRESCENTS = 2;
export const BLOOD_PILLARS = 3;
const ARENA_MARGIN = 20;
const PILLAR_SPACING = 52;
/** Trăng khuyết: [bay ra sau mấy giây, cao cách đất bao nhiêu]. */
const CALM_CRESCENTS = [
  [0, 12],
  [0.6, 12],
];
const ENRAGED_CRESCENTS = [
  [0, 12],
  [0.42, 40],
  [0.84, 12],
];

export const bloodGuardian = bossBehavior({
  arenaMargin: ARENA_MARGIN,
  roarTime: 1.2,
  firstSpecialAfter: 2,
  chase(world, mob, { target, dx, dy, distance, speed, dt }) {
    const { low, high } = arenaBounds(world, ARENA_MARGIN);
    const { enraged } = mob;
    faceToward(mob, dx);
    mob.specialCooldown -= dt;
    if (mob.specialCooldown <= 0) {
      mob.specialCooldown = world.rng.range(2.4, 3.6) * (enraged ? 0.72 : 1);
      mob.moveIndex = (mob.moveIndex + 1) % 5;
      if (mob.moveIndex === 4) return windUp(mob, 0.9, BLOOD_PILLARS);
      if (mob.moveIndex % 2 === 1) return windUp(mob, enraged ? 0.5 : 0.65, CRESCENTS);
      if (enraged && distance > 120) {
        const { x, face } = target.motion;
        vanishTo(world, mob, clamp(x - face * 40, low, high), 20);
        faceToward(mob, x - mob.body.x);
        return windUp(mob, 0.4, SLASH);
      }
      return windUp(mob, 0.5, DASH);
    }
    if (distance < mob.def.attackRange && Math.abs(dy) < 44) return windUp(mob, 0.45, SLASH);
    walk(world, mob, distance > 34 ? mob.face * speed * (enraged ? 1.35 : 1.05) : 0, dt, low, high);
  },
  release(world, mob, { target }) {
    const { enraged } = mob;
    if (mob.attackIndex === DASH) return startAct(mob, 0.42);
    if (mob.attackIndex === CRESCENTS) {
      for (const [delay, height] of enraged ? ENRAGED_CRESCENTS : CALM_CRESCENTS) {
        world.schedule(delay, () => mob.state !== 'dead' && throwCrescent(world, mob, height));
      }
      return rest(mob, 1.2);
    }
    if (mob.attackIndex === BLOOD_PILLARS) {
      raisePillars(world, mob, target.motion.x);
      return rest(mob, enraged ? 1.6 : 2);
    }
    strikeInFront(world, mob, mob.def.attackRange, 1, 40);
    rest(mob, enraged ? 0.65 : 0.95);
  },
  // lướt chém
  act(world, mob, { dt }) {
    const { low, high } = arenaBounds(world, ARENA_MARGIN);
    mob.body.x = clamp(mob.body.x + mob.face * 330 * dt, low, high);
    ramPlayers(
      world,
      mob,
      1.25,
      ({ motion }) => Math.abs(motion.x - mob.body.x) < 24 && Math.abs(motion.y - mob.body.y) < 34,
    );
    if (mob.stateTimer <= 0) {
      rest(mob, mob.enraged ? 0.55 : 0.85);
    }
  },
});

function throwCrescent(world: World, mob: Mob, height: number) {
  fireMobShot(world, mob, 'moon', 0, 0, {
    x: mob.body.x + mob.face * 22,
    y: mob.homeY - height,
    vx: mob.face * 200,
    vy: 0,
    radius: 11,
    life: 2.8,
    piercing: true,
    damage: mob.stats.atk * 0.95,
    accuracy: ALWAYS_HIT,
  });
}

/** Cột máu dựng khắp sân, luôn chừa một khe gần chỗ người chơi. */
function raisePillars(world: World, mob: Mob, targetX: number) {
  const { low, high } = arenaBounds(world, ARENA_MARGIN);
  const count = Math.floor((high - low) / PILLAR_SPACING);
  const gap = clamp(Math.floor((targetX - low) / PILLAR_SPACING) + world.rng.pick([-2, -1, 1, 2]), 1, count - 2);
  for (let i = 0; i < count; i++) {
    if (i === gap || i === gap + 1) continue;
    const x = low + PILLAR_SPACING / 2 + i * PILLAR_SPACING;
    const delay = mob.enraged ? 1.15 : 1.4;
    placeHazard(world, mob, { kind: 'blood', x, y: mob.homeY, w: 50, h: 150, delay, power: 1.4 });
  }
}
