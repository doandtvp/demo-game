import type { MapDef } from './map-types';
import { TileMapBuilder } from './tile-map-builder';

const tiles = new TileMapBuilder(92, 34)
  .fill(0, 28, 91, 33)
  .platforms([14, 24, 8], [26, 21, 7], [58, 21, 7], [70, 24, 8]).map;

export const giuDenBien: MapDef = {
  id: 'giu_den_bien',
  name: 'Sân Hải Đăng',
  subtitle: 'Thức với ngọn đèn một đêm',
  levels: [24, 30],
  theme: 'isle',
  entrance: { x: 40, y: 28 },
  tiles: tiles,
  npcs: [],
  props: [{ id: 'den_bien', kind: 'beacon', x: 46, y: 28, name: 'Hải đăng Dạ Minh' }],
  spawns: [],
  portals: [
    { x: 42, y: 28, to: 'da_minh', toX: 60, toY: 16, name: 'Xuống khỏi sân đèn' },
    {
      x: 50,
      y: 28,
      to: 'da_minh',
      toX: 60,
      toY: 16,
      roomsToClear: 1,
      name: 'Xuống khỏi sân đèn',
      lockedText: 'Đêm chưa qua, chưa rời đèn được.',
    },
  ],
  rooms: [
    {
      name: 'Sân hải đăng',
      x0: 6,
      x1: 86,
      y: 28,
      entryX: 38,
      wardX: 46,
      waves: [
        [{ mob: 'thuy_thu_mong_du', count: 4 }],
        [
          { mob: 'da_quang_diep', count: 3 },
          { mob: 'thuy_thu_mong_du', count: 2 },
        ],
        [{ mob: 'thuy_thu_mong_du', count: 6 }],
        [
          { mob: 'da_quang_diep', count: 4 },
          { mob: 'thuy_thu_mong_du', count: 2 },
        ],
        [
          { mob: 'thuy_thu_mong_du', count: 1, rank: 1 },
          { mob: 'da_quang_diep', count: 3 },
        ],
      ],
    },
  ],
};
