/** Giao Nhân Nhạc Sư: thấy đồng bọn bị thương thì ngân một câu cho lành, rảnh thì thổi bong bóng. Làm nó choáng là đứt câu. */
import type { Mob } from '../entities';
import { isTooHeavy } from '../entities';
import { isWithin } from '../terrain';
import type { World } from '../world';
import { aimAngle, faceToward, fireMobShot, rest, walk, walkerBehavior, windUp } from './shared';
import type { MobBehavior } from './shared';

/** Số của từng đòn trong `attackIndex`. */
const BUBBLE = 0;
export const SINGER_SONG = 1;

const BUBBLE_WIND_UP = 0.55;
const BUBBLE_SPEED = 125;
const SONG_WIND_UP = 1;
const SONG_INTERVAL = 5;
const SONG_RANGE = 150;
/** Mỗi câu hát lành lại bấy nhiêu phần máu. */
const SONG_HEAL = 0.12;
/** Đồng bọn còn dưới mức này mới đáng hát. */
const WOUNDED_BELOW = 0.85;
/** Bị áp sát trong khoảng này thì vừa thở vừa lùi. */
const CROWDED_RANGE = 80;

const shootBubbles = walkerBehavior({
  chase(world, mob, { dx, dy, distance, speed, dt }) {
    faceToward(mob, dx);
    if (distance < mob.def.attackRange && Math.abs(dy) < 60 && mob.body.onGround) {
      return windUp(mob, BUBBLE_WIND_UP, BUBBLE);
    }
    walk(world, mob, mob.face * speed * 1.2, dt);
  },
  release(world, mob, { target }) {
    if (mob.attackIndex === SINGER_SONG) {
      healFriends(world, mob);
      return rest(mob, 0.8);
    }
    fireMobShot(world, mob, 'bubble', aimAngle(mob, target), BUBBLE_SPEED, { radius: 8, life: 1.8 });
    rest(mob, 1.4);
  },
  restVelocity: ({ dx, distance, speed }) => (distance < CROWDED_RANGE ? -Math.sign(dx) * speed : 0),
});

export const mermaidSinger: MobBehavior = (world, mob, turn) => {
  mob.specialCooldown -= turn.dt;
  const isFree = (mob.state === 'idle' || mob.state === 'chase') && mob.body.onGround;
  if (isFree && mob.specialCooldown <= 0 && woundedFriends(world, mob).length) {
    mob.specialCooldown = SONG_INTERVAL;
    return windUp(mob, SONG_WIND_UP, SINGER_SONG);
  }
  shootBubbles(world, mob, turn);
};

const woundedFriends = (world: World, mob: Mob) =>
  world.mobs.filter(
    friend =>
      friend !== mob &&
      friend.state !== 'dead' &&
      friend.aggressive &&
      !isTooHeavy(friend) &&
      friend.hp < friend.stats.hp * WOUNDED_BELOW &&
      isWithin(friend.body, mob.body, SONG_RANGE, 60),
  );

function healFriends(world: World, mob: Mob) {
  world.emit({ type: 'effect', effect: 'song', x: mob.body.x, y: mob.body.y - mob.body.h / 2, radius: SONG_RANGE });
  for (const friend of woundedFriends(world, mob)) {
    friend.hp = Math.min(friend.stats.hp, friend.hp + Math.round(friend.stats.hp * SONG_HEAL));
    world.emit({ type: 'effect', effect: 'soothe', x: friend.body.x, y: friend.body.y - friend.body.h / 2 });
  }
}
