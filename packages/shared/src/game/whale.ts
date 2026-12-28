/** Vùng bão có Cá Ông: sét đánh thì rơi khỏi phi kiếm, rơi xuống nước thì được hất trở lên. */
import type { MapDef } from '../content/maps/map-types';
import { TILE } from '../core/physics';
import type { Motion } from '../core/physics';
import type { Game } from './game';

/** Chìm qua mặt nước bấy nhiêu thì Ông mới đỡ. */
const SINK_DEPTH = 14;
const LIFT_SPEED = 620;
/** Được đỡ một lần thì hồi lại bấy nhiêu phần linh lực, đủ gọi lại phi kiếm. */
const MP_GIFT = 0.3;

export function knockOffSword(player: Game) {
  const { motion, map } = player;
  if (!map.hasWhale || !motion.flying) return;
  motion.flying = false;
  motion.vy = 0;
  player.emit({ type: 'warn', text: 'Sét đánh văng khỏi phi kiếm!' });
}

/** Rơi xuống nước thì bị hất vọt lên. Trả về có được đỡ không. Máy khách cũng dùng hàm này khi phát lại phím. */
export function liftFromSea({ hasWhale, seaLevel }: MapDef, motion: Motion): boolean {
  if (!hasWhale || seaLevel === undefined || motion.y < seaLevel * TILE + SINK_DEPTH) return false;
  motion.y = seaLevel * TILE;
  motion.vy = -LIFT_SPEED;
  motion.flying = false;
  motion.onGround = false;
  motion.airJumpsLeft = 1;
  return true;
}

export function rideWhale(player: Game) {
  const { motion, map, character, stats } = player;
  if (!liftFromSea(map, motion)) return;
  character.mp = Math.min(stats.mp, character.mp + stats.mp * MP_GIFT);
  player.world.emit({ type: 'effect', effect: 'whale', x: motion.x, y: map.seaLevel! * TILE });
}
