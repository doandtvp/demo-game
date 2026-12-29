/**
 * Huyết Nguyệt Tả Sứ trong lòng Sò Thần. Cứ mất một phần tư máu là hắn thổi sáo đổi cảnh: quanh sân hiện ra nơi
 * từng đánh trùm cũ, bóng trùm cũ hiện lại với đúng một chiêu, còn hắn giả làm một món đồ trong cảnh.
 * Đồ giả có bóng dưới chân, hắn thì không. Đánh trúng hắn là ảo ảnh vỡ và hắn hở người một lúc.
 */
import type { MapTheme } from '../../content/maps/map-types';
import { TILE } from '../../core/physics';
import type { MobId } from '../../core/types';
import type { Game } from '../../game/game';
import { ENVOY_HIDDEN } from '../entities';
import type { Mob } from '../entities';
import { addMob } from '../spawning';
import type { World } from '../world';
import { vanishTo } from './blinker';
import {
  ALWAYS_HIT,
  arenaBounds,
  bossBehavior,
  faceToward,
  fall,
  fireMobShot,
  placeHazard,
  rest,
  startAct,
  strikeInFront,
  walk,
  windUp,
} from './shared';

/** Số của từng đòn trong `attackIndex`; ENVOY_HIDDEN nằm ở entities.ts. */
const STRIKE = 0;
export const ENVOY_NOTES = 1;
const ENVOY_SPIKES = 2;

interface Illusion {
  /** Còn dưới từng này phần máu thì cảnh đổi. */
  below: number;
  scenery: MapTheme;
  echo: MobId;
}
const ILLUSIONS: Illusion[] = [
  { below: 0.75, scenery: 'cave', echo: 'bong_lang_vuong' },
  { below: 0.5, scenery: 'crystal', echo: 'bong_giao_long' },
  { below: 0.25, scenery: 'ruin', echo: 'bong_ho_phap' },
];
export const ENVOY_SCENERIES = ILLUSIONS.map(({ scenery }) => scenery);
/** Sáu món đồ đứng cách đều trong sân, một món là hắn. */
const HIDING_PLACES = 6;
/** Hắn không trốn ngay cạnh người đang đánh mình. */
const SAFE_DISTANCE = 100;
const HIDE_SECONDS = 16;
const SMOKE_HEIGHT = 20;
/** Đòn đã vung ra từ trước mà giờ mới tới nơi thì chưa tính là tìm ra. */
const SETTLE_SECONDS = 0.8;
const STAGGER_SECONDS = 4.5;
const FOUND_DAMAGE = 0.03;

const ARENA_MARGIN = 20;
const KEEP_DISTANCE = 96;
const NOTE_SPEED = 180;
/** Một khúc sáo ba nốt: [bay ra sau mấy giây, cao cách đất bao nhiêu]. Nốt thấp thì nhảy, nốt cao thì đứng yên. */
const TUNE = [
  [0, 12],
  [0.5, 46],
  [1, 12],
];
const SPIKE_COUNT = 6;
const SPIKE_SPACING = 44;

export const moonEnvoy = bossBehavior({
  arenaMargin: ARENA_MARGIN,
  roarTime: 1.4,
  firstSpecialAfter: 1.6,
  alwaysAwake: true,
  chase(world, mob, { target, dx, dy, distance, speed, dt }) {
    const { low, high } = arenaBounds(world, ARENA_MARGIN);
    const illusion = ILLUSIONS[mob.phase] as Illusion | undefined;
    if (illusion && mob.hp < mob.stats.hp * illusion.below) return castIllusion(world, mob, illusion, target);
    faceToward(mob, dx);
    mob.specialCooldown -= dt;
    if (mob.specialCooldown <= 0) {
      mob.specialCooldown = world.rng.range(2.3, 3.2) * (mob.enraged ? 0.75 : 1);
      mob.moveIndex = 1 - mob.moveIndex;
      return windUp(mob, 0.8, mob.moveIndex ? ENVOY_NOTES : ENVOY_SPIKES);
    }
    if (distance < mob.def.attackRange && Math.abs(dy) < 44) return windUp(mob, 0.5, STRIKE);
    walk(world, mob, distance > KEEP_DISTANCE ? mob.face * speed : 0, dt, low, high);
  },
  release(world, mob) {
    if (mob.attackIndex === ENVOY_NOTES) {
      playTune(world, mob);
      return rest(mob, 1.5);
    }
    if (mob.attackIndex === ENVOY_SPIKES) {
      raiseSpikes(world, mob);
      return rest(mob, 1.2);
    }
    strikeInFront(world, mob, mob.def.attackRange, 1, 40);
    rest(mob, 0.8);
  },
  // đang giả làm một món đồ
  act(world, mob, { dt }) {
    fall(world, mob, dt);
    if (HIDE_SECONDS - mob.stateTimer < SETTLE_SECONDS) {
      mob.hpBeforeWindUp = mob.hp;
    } else if (mob.hp < mob.hpBeforeWindUp) {
      return revealFound(world, mob);
    }
    if (mob.stateTimer <= 0) {
      leaveIllusion(world, mob);
      mob.attackIndex = STRIKE;
      rest(mob, 0.6);
    }
  },
});

function castIllusion(world: World, mob: Mob, { scenery, echo }: Illusion, { motion }: Game) {
  const { low, high } = arenaBounds(world, 3 * TILE);
  const spacing = (high - low) / (HIDING_PLACES - 1);
  const places = Array.from({ length: HIDING_PLACES }, (_, index) => low + index * spacing);
  const hidingPlace = world.rng.pick(places.filter(x => Math.abs(x - motion.x) > SAFE_DISTANCE));
  mob.phase++;
  mob.burn.timer = mob.bleed.timer = 0;
  // đạn đuổi theo mục tiêu mà còn bay thì nó chỉ thẳng chỗ hắn trốn
  world.shots = world.shots.filter(shot => !shot.owner);
  vanishTo(world, mob, hidingPlace, SMOKE_HEIGHT);
  startAct(mob, HIDE_SECONDS);
  mob.attackIndex = ENVOY_HIDDEN;
  world.dungeon?.changeScenery(scenery);
  for (const x of places) {
    if (x !== hidingPlace) {
      addIllusion(world, mob, 'vat_ao', x);
      // chỗ nào cũng bốc khói như chỗ hắn vừa hiện ra, kẻo khói chỉ thẳng vào hắn
      world.emit({ type: 'effect', effect: 'smoke', x, y: mob.homeY - SMOKE_HEIGHT });
    }
  }
  addIllusion(world, mob, echo, motion.x < (low + high) / 2 ? high - 40 : low + 40);
}

function addIllusion(world: World, { homeY, level }: Mob, type: MobId, x: number) {
  const column = (x - TILE / 2) / TILE;
  const illusion = addMob(world, type, column, column, homeY / TILE, { at: column, rank: 0, level, once: true });
  illusion.hp = illusion.stats.hp = 1;
  illusion.leashed = false;
  illusion.aggressive = true;
}

function leaveIllusion(world: World, { body }: Mob) {
  world.dungeon?.changeScenery();
  world.emit({ type: 'effect', effect: 'shatter', x: body.x, y: body.y - body.h / 2 });
}

function revealFound(world: World, mob: Mob) {
  leaveIllusion(world, mob);
  rest(mob, STAGGER_SECONDS);
  mob.brokenTimer = STAGGER_SECONDS;
  mob.specialCooldown = 1;
  world.damageMob(mob, Math.round(mob.stats.hp * FOUND_DAMAGE), true, false);
}

/** Ba nốt bay sát nhau về cả hai phía. */
function playTune(world: World, mob: Mob) {
  for (const [delay, height] of TUNE) {
    world.schedule(delay, () => {
      if (mob.state === 'dead' || mob.attackIndex === ENVOY_HIDDEN) return;
      for (const direction of [-1, 1]) {
        fireMobShot(world, mob, 'flute', 0, 0, {
          x: mob.body.x + direction * 20,
          y: mob.homeY - height,
          vx: direction * NOTE_SPEED,
          vy: 0,
          radius: 9,
          life: 2.6,
          damage: mob.stats.atk * 0.9,
          accuracy: ALWAYS_HIT,
          piercing: true,
        });
      }
    });
  }
}

/** Gai cát mọc lần lượt về phía đang nhìn; nổi giận thì mọc cả sau lưng. */
function raiseSpikes(world: World, mob: Mob) {
  for (const direction of mob.enraged ? [mob.face, -mob.face] : [mob.face]) {
    for (let step = 1; step <= SPIKE_COUNT; step++) {
      const x = mob.body.x + direction * (step * SPIKE_SPACING - 10);
      const delay = 0.8 + step * 0.13;
      placeHazard(world, mob, { kind: 'spike', x, y: mob.homeY, w: 38, h: 56, delay, power: 1.05 });
    }
  }
}
