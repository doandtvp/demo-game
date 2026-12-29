import type { MapId } from '@ctl/shared';
import { MAPS } from '@ctl/shared';
import { gameApp } from './game-window';

const BYTES_PER_PIXEL = 4;

/** Bước sang một vùng rồi đếm hình đang giữ. Không ghi vùng nào thì chỉ đếm. */
export async function run(mapId?: MapId, waitMs = 1200): Promise<{ textures: number; megabytes: number }> {
  const { game, scene } = gameApp();
  if (mapId) {
    const { x, y } = MAPS[mapId].entrance;
    game!.enterMap(mapId, x, y);
    await new Promise(resolve => setTimeout(resolve, waitMs));
    game!.character.hp = game!.stats.hp;
  }
  const textures = Object.values(
    scene.textures.list as Record<string, { source: { width: number; height: number }[] }>,
  );
  const pixels = textures.flatMap(({ source }) => source).reduce((sum, { width, height }) => sum + width * height, 0);
  return { textures: textures.length, megabytes: Math.round((pixels * BYTES_PER_PIXEL) / 1e6) };
}
