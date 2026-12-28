import { TILE } from '@ctl/shared';
import { gameApp } from './game-window';

/** Vào bí cảnh rồi tới thẳng phòng trùm, các phòng trước coi như đã dọn. */
export function run() {
  const app = gameApp();
  app.runCommand('dungeon', ['bi_canh']);
  const { world, motion } = app.game!;
  const dungeon = world.dungeon!;
  const bossRoom = dungeon.rooms.at(-1)!;
  world.mobs = [];
  dungeon.room = dungeon.rooms.length - 2;
  dungeon.roomsCleared = dungeon.rooms.length - 1;
  motion.x = bossRoom.x0 * TILE + 60;
  motion.y = bossRoom.y * TILE;
}
