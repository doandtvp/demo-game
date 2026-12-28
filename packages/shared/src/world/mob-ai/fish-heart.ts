/** Tim Ngư Tinh: đứng yên một chỗ, đập ra sóng chạy sát đất, lâu lâu dịch vị dâng lên thì phải trèo lên xác thuyền. */
import type { Mob } from '../entities';
import { wallsAround } from '../terrain';
import type { World } from '../world';
import { bossBehavior, fireMobShot, placeHazard, rest, windUp } from './shared';

/** Số của từng đòn trong `attackIndex`. */
export const HEART_BEAT = 0;
export const HEART_ACID = 1;

const BEAT_WIND_UP = 0.7;
const BEAT_GAP = 1.5;
const BEAT_SPEED = 175;
const ACID_INTERVAL = 10;
const ACID_DELAY = 2;
const ACID_LINGER = 2.6;
const ACID_HEIGHT = 40;
/** Dịch vị rút xong thì tim mệt, đập chậm hẳn. */
const TIRED_SECONDS = 2.4;

export const fishHeart = bossBehavior({
  arenaMargin: 0,
  roarTime: 1.4,
  firstSpecialAfter: 5,
  alwaysAwake: true,
  chase(world, mob, { dt }) {
    mob.specialCooldown -= dt;
    if (mob.stateTimer > 0) return;
    if (mob.specialCooldown > 0) return windUp(mob, BEAT_WIND_UP, HEART_BEAT);
    mob.specialCooldown = ACID_INTERVAL * (mob.enraged ? 0.8 : 1);
    windUp(mob, ACID_DELAY + ACID_LINGER, HEART_ACID);
    pourAcid(world, mob);
  },
  release(world, mob) {
    if (mob.attackIndex === HEART_ACID) return rest(mob, TIRED_SECONDS);
    beat(world, mob);
    mob.state = 'chase';
    mob.stateTimer = BEAT_GAP * (mob.enraged ? 0.75 : 1);
  },
});

/** Mỗi nhịp đập là một vòng sóng tỏa về hai phía: nhảy qua. */
function beat(world: World, mob: Mob) {
  for (const angle of [0, Math.PI]) {
    fireMobShot(world, mob, 'gust', angle, BEAT_SPEED, {
      y: mob.homeY - 12,
      radius: 9,
      life: 3.4,
      damage: mob.stats.atk * 0.9,
    });
  }
}

/** Dịch vị ngập cả khoang, chỉ trên xác thuyền là khô. */
function pourAcid(world: World, mob: Mob) {
  const [left, right] = wallsAround(world, mob.body.x, mob.homeY);
  world.emit({ type: 'effect', effect: 'omen', x: mob.body.x, y: mob.body.y - mob.body.h - 10 });
  placeHazard(world, mob, {
    kind: 'acid',
    x: (left + right) / 2,
    y: mob.homeY,
    w: right - left,
    h: ACID_HEIGHT,
    delay: ACID_DELAY,
    power: 0.9,
    linger: ACID_LINGER,
    lingerPower: 0.35,
  });
}
