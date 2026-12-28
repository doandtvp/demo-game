import { DUNGEONS, TILE } from '@ctl/shared';
import type { DungeonId } from '@ctl/shared';
import { gameApp } from './game-window';

/** Vào nơi vượt ải rồi tới thẳng một phòng, các phòng trước coi như đã dọn. Bỏ trống số phòng là phòng cuối. */
export function run(id: DungeonId = 'bi_canh', roomIndex?: number) {
  const app = gameApp();
  app.runCommand('dungeon', [id]);
  const { world, motion } = app.game!;
  const { dungeon } = world;
  if (!dungeon) throw new Error(`Không vào được: ${DUNGEONS[id].texts.closed}`);
  const index = roomIndex ?? dungeon.rooms.length - 1;
  const room = dungeon.rooms[index];
  world.mobs = [];
  dungeon.room = index - 1;
  dungeon.roomsCleared = index;
  motion.x = room.entryX * TILE + 60;
  motion.y = room.y * TILE;
}
