import type { MapId } from '@ctl/shared';
import { gameApp } from './game-window';

/** Đặt người chơi vào một ô của bản đồ rồi chờ cảnh ổn định. */
export async function run(mapId: MapId, x: number, y: number, waitMs: number) {
  const { game } = gameApp();
  game!.enterMap(mapId, x, y);
  await new Promise(resolve => setTimeout(resolve, waitMs));
  game!.character.hp = game!.stats.hp;
}
