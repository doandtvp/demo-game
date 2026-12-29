/** Thủ Kiếm Giao Long: cắn, quật đuôi ra sau, hơi băng quét dài phía trước, và gọi kiếm cổ rơi. */
import type { Mob } from '../entities';
import type { World } from '../world';
import {
  arenaBounds,
  bossBehavior,
  clamp,
  placeHazard,
  ramPlayers,
  rest,
  startAct,
  strikeInFront,
  walk,
  windUp,
} from './shared';

const BITE = 0;
const FROST_BREATH = 1;
const TAIL_SWEEP = 2;
export const FALLING_SWORDS = 3;
const ARENA_MARGIN = 44;
const TURN_TIME = 0.5;
const BREATH_HIT_INTERVAL = 0.24;

export const swordDragon = bossBehavior({
  arenaMargin: ARENA_MARGIN,
  roarTime: 1.4,
  firstSpecialAfter: 2.4,
  alwaysAwake: true,
  chase(world, mob, { dx, dy, distance, speed, dt }) {
    const { low, high } = arenaBounds(world, ARENA_MARGIN);
    const { enraged } = mob;
    const wantedFace = dx > 0 ? 1 : -1;
    mob.specialCooldown -= dt;
    if (wantedFace !== mob.face) {
      if (distance < 90 && mob.specialCooldown < 1.5 && world.rng.chance(0.05)) {
        mob.specialCooldown += 1;
        return windUp(mob, 0.5, TAIL_SWEEP);
      }
      mob.behaviorTimer += dt;
      if (mob.behaviorTimer > TURN_TIME) {
        mob.face = wantedFace;
        mob.behaviorTimer = 0;
      }
      walk(world, mob, 0, dt, low, high);
      return;
    }
    mob.behaviorTimer = 0;
    if (mob.specialCooldown <= 0) {
      mob.specialCooldown = world.rng.range(3, 4.4) * (enraged ? 0.72 : 1);
      mob.moveIndex = (mob.moveIndex + 1) % 2;
      return mob.moveIndex ? windUp(mob, enraged ? 0.8 : 1, FROST_BREATH) : windUp(mob, 0.8, FALLING_SWORDS);
    }
    if (distance < 62 && Math.abs(dy) < 50) return windUp(mob, 0.5, BITE);
    walk(world, mob, distance > 48 ? mob.face * speed * (enraged ? 1.3 : 1) : 0, dt, low, high);
  },
  release(world, mob) {
    const { enraged } = mob;
    if (mob.attackIndex === FROST_BREATH) {
      mob.behaviorTimer = 0;
      return startAct(mob, 1.3);
    }
    if (mob.attackIndex === TAIL_SWEEP) {
      mob.face = -mob.face as 1 | -1;
      strikeInFront(world, mob, 78, 1.1, 44);
      world.emit({ type: 'effect', effect: 'slam', x: mob.body.x + mob.face * 50, y: mob.homeY, radius: 40 });
      return rest(mob, 0.8);
    }
    if (mob.attackIndex === FALLING_SWORDS) {
      for (let i = 0; i < (enraged ? 9 : 6); i++) {
        world.schedule(i * 0.26, () => dropSword(world, mob, i % 3 === 0));
      }
      return rest(mob, 1.4);
    }
    strikeInFront(world, mob, 58, 1, 46);
    rest(mob, enraged ? 0.5 : 0.8);
  },
  // phun hơi băng: từng nhịp quét về phía trước
  act(world, mob, { dt }) {
    walk(world, mob, 0, dt);
    mob.behaviorTimer -= dt;
    if (mob.behaviorTimer <= 0) {
      mob.behaviorTimer = BREATH_HIT_INTERVAL;
      mob.hasRammed = false;
    }
    ramPlayers(world, mob, 0.5, ({ motion }) => {
      const ahead = (motion.x - mob.body.x) * mob.face;
      return ahead > 10 && ahead < 190 && motion.y > mob.homeY - 40;
    });
    if (mob.stateTimer <= 0) {
      rest(mob, mob.enraged ? 1 : 1.5);
    }
  },
});

/** Một thanh kiếm rơi: hoặc nhắm thẳng người chơi, hoặc lệch đi một chút. */
function dropSword(world: World, mob: Mob, aimed: boolean) {
  if (mob.state === 'dead') return;
  const players = world.players.filter(player => player.isMobActive(mob) && player.deadTimer <= 0);
  if (!players.length) return;
  const { low, high } = arenaBounds(world, ARENA_MARGIN - 20);
  const target = world.rng.pick(players);
  const x = clamp(target.motion.x + (aimed ? 0 : world.rng.range(-90, 90)), low, high);
  placeHazard(world, mob, { kind: 'sword', x, y: mob.homeY, w: 34, h: 200, delay: 0.85, power: 1.1 });
}
