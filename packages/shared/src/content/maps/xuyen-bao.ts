import type { MapDef } from './map-types';
import { TileMapBuilder } from './tile-map-builder';

const WIDTH = 330;
const SEA_ROW = 40;
/** Vài mảnh thuyền vỡ nổi giữa đường, để ai cạn linh lực thì đáp xuống thở. */
const tiles = new TileMapBuilder(WIDTH, 46)
  .platforms([2, 34, 14], [66, 36, 9], [126, 33, 9], [186, 36, 9], [244, 32, 9])
  .fill(304, 34, WIDTH - 1, 45).map;

/** Sét đánh dày hơn ngoài khơi, từ trời thẳng xuống mặt biển. */
const storm = Array.from({ length: 30 }, (_, index) => ({ x: 24 + index * 9, y: SEA_ROW }));

export const xuyenBao: MapDef = {
  id: 'xuyen_bao',
  name: 'Vùng Bão Không Tan',
  subtitle: 'Gió ở đây ba năm chưa nghỉ',
  levels: [22, 30],
  theme: 'storm',
  seaLevel: SEA_ROW,
  flyFromRealm: 2,
  hasWhale: true,
  entrance: { x: 6, y: 34 },
  tiles: tiles,
  npcs: [],
  props: [],
  spawns: [],
  portals: [
    { x: 3, y: 34, to: 'vong_hai', toX: 81, toY: 28, name: 'Quay về với Lò Tám' },
    {
      x: 324,
      y: 34,
      to: 'vong_hai',
      toX: 81,
      toY: 28,
      roomsToClear: 1,
      name: 'Dạ Minh Đảo',
      lockedText: 'Bến đảo ở ngay trước mặt.',
    },
  ],
  rooms: [{ name: 'Vùng bão', x0: 308, x1: 320, y: 34, entryX: 6, goalX: 306, waves: [] }],
  storm,
};
