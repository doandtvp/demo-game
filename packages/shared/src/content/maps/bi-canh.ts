import { SOLID } from '../../core/physics';
import type { MapDef } from './map-types';
import { TileMapBuilder } from './tile-map-builder';

const tiles = new TileMapBuilder(200, 30, SOLID)
  .carve(2, 12, 43, 24)
  .carve(50, 9, 95, 24)
  .carve(102, 11, 141, 24)
  .carve(148, 7, 197, 24)
  .platforms(
    [10, 21, 5],
    [20, 18, 6],
    [31, 21, 5],
    [56, 21, 5],
    [64, 17, 6],
    [76, 17, 6],
    [85, 21, 5],
    [108, 21, 5],
    [117, 18, 9],
    [130, 21, 5],
    [154, 21, 6],
    [186, 21, 6],
  ).map;

export const biCanh: MapDef = {
  id: 'bi_canh',
  name: 'Kiếm Trủng Bí Cảnh',
  subtitle: 'Vạn kiếm ngủ, một rồng thức',
  levels: [12, 20],
  theme: 'crystal',
  entrance: { x: 6, y: 25 },
  tiles: tiles,
  npcs: [],
  props: [],
  spawns: [],
  portals: [
    { x: 3, y: 25, to: 'tien_mon', toX: 64, toY: 32, name: 'Rời bí cảnh' },
    {
      x: 41,
      y: 25,
      to: 'bi_canh',
      toX: 53,
      toY: 25,
      roomsToClear: 1,
      name: 'Vong Binh Điện',
      lockedText: 'Kiếm trận còn đang chuyển động. Hạ hết quái trong phòng đã.',
    },
    {
      x: 93,
      y: 25,
      to: 'bi_canh',
      toX: 105,
      toY: 25,
      roomsToClear: 2,
      name: 'Cơ Quan Thất',
      lockedText: 'Kiếm trận còn đang chuyển động. Hạ hết quái trong phòng đã.',
    },
    {
      x: 139,
      y: 25,
      to: 'bi_canh',
      toX: 151,
      toY: 25,
      roomsToClear: 3,
      name: 'Long Huyệt',
      lockedText: 'Cửa đá khắc hình rồng. Con rối canh cửa phải ngã xuống trước.',
    },
    {
      x: 173,
      y: 25,
      to: 'tien_mon',
      toX: 64,
      toY: 32,
      roomsToClear: 4,
      name: 'Rời bí cảnh',
      lockedText: 'Rồng còn thức, không ai ra được.',
    },
  ],
  rooms: [
    {
      name: 'Thạch Trận',
      x0: 9,
      x1: 37,
      y: 25,
      entryX: 6,
      waves: [
        [{ mob: 'thach_linh', count: 3 }],
        [
          { mob: 'thach_linh', count: 2 },
          { mob: 'khoi_loi', count: 1 },
        ],
        [{ mob: 'khoi_loi', count: 3 }],
      ],
    },
    {
      name: 'Vong Binh Điện',
      x0: 58,
      x1: 88,
      y: 25,
      entryX: 53,
      waves: [
        [{ mob: 'am_binh', count: 3 }],
        [
          { mob: 'am_binh', count: 2 },
          { mob: 'quy_dang', count: 2 },
        ],
        [
          { mob: 'am_binh', count: 2 },
          { mob: 'quy_dang', count: 3 },
        ],
      ],
    },
    {
      name: 'Cơ Quan Thất',
      x0: 112,
      x1: 134,
      y: 25,
      entryX: 105,
      waves: [[{ mob: 'khoi_loi', count: 3 }], [{ mob: 'khoi_loi', count: 1, rank: 2 }]],
    },
    { name: 'Long Huyệt', x0: 170, x1: 178, y: 25, entryX: 151, waves: [[{ mob: 'giao_long', count: 1 }]] },
  ],
  arena: { x0: 149, x1: 196, y: 25 },
};
