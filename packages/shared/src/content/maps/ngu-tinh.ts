import type { MapDef } from './map-types';
import { TileMapBuilder } from './tile-map-builder';

const FLOOR = 26;
/** Ba cảnh nối nhau: mũi thuyền trên biển, trong bụng cá, rồi đỉnh hải đăng. */
const tiles = new TileMapBuilder(164, 34)
  .fill(0, FLOOR, 43, 33)
  .platforms([10, 22, 7], [24, 21, 7])
  .fill(56, 0, 110, 33)
  .carve(60, 12, 106, FLOOR - 1)
  .platforms([66, 22, 9], [80, 20, 8], [90, 23, 6])
  .fill(116, FLOOR, 163, 33)
  .platforms([122, 22, 7], [136, 20, 9], [151, 22, 7]).map;

export const nguTinh: MapDef = {
  id: 'ngu_tinh',
  name: 'Ngư Tinh',
  subtitle: 'Con cá biết gáy',
  levels: [26, 30],
  theme: 'isle',
  seaLevel: 27,
  entrance: { x: 6, y: FLOOR },
  tiles: tiles,
  npcs: [],
  props: [
    { id: 'lo_ren', kind: 'furnace', x: 17, y: FLOOR, name: 'Lò rèn trên mũi thuyền' },
    { id: 'den_dinh', kind: 'beacon', x: 140, y: FLOOR, name: 'Ngọn hải đăng' },
  ],
  spawns: [],
  portals: [
    { x: 3, y: FLOOR, to: 'da_minh', toX: 60, toY: 16, name: 'Rút lên đảo' },
    {
      x: 40,
      y: FLOOR,
      to: 'ngu_tinh',
      toX: 63,
      toY: FLOOR,
      roomsToClear: 1,
      name: 'Miệng cá đang há',
      lockedText: 'Nó còn ngậm miệng. Bắt nó há ra đã.',
    },
    {
      x: 104,
      y: FLOOR,
      to: 'ngu_tinh',
      toX: 119,
      toY: FLOOR,
      roomsToClear: 2,
      name: 'Lối ra',
      lockedText: 'Vách thịt khép kín. Phải làm tim nó ngừng đã.',
    },
    {
      x: 158,
      y: FLOOR,
      to: 'da_minh',
      toX: 60,
      toY: 16,
      roomsToClear: 3,
      name: 'Gặp người giữ đèn',
      lockedText: 'Con gà vẫn còn chực gáy.',
    },
  ],
  rooms: [
    { name: 'Mũi thuyền cũ', x0: 40, x1: 46, y: FLOOR, entryX: 6, waves: [[{ mob: 'ngu_tinh', count: 1 }]] },
    { name: 'Trong bụng cá', x0: 97, x1: 101, y: FLOOR, entryX: 63, waves: [[{ mob: 'tim_ca', count: 1 }]] },
    { name: 'Đỉnh hải đăng', x0: 138, x1: 142, y: FLOOR, entryX: 119, waves: [[{ mob: 'bach_ke', count: 1 }]] },
  ],
};
