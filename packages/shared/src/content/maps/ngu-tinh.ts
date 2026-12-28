import type { MapDef } from './map-types';
import { TileMapBuilder } from './tile-map-builder';

const FLOOR = 26;
/** Ba cảnh nối nhau: mũi thuyền trên biển, trong bụng cá, rồi đỉnh hải đăng. Vách bụng cá dày để đứng trong không nhìn thấy biển. */
const tiles = new TileMapBuilder(188, 34)
  .fill(0, FLOOR, 43, 33)
  .platforms([10, 22, 7], [24, 21, 7])
  .fill(60, 0, 134, 33)
  .carve(72, 12, 118, FLOOR - 1)
  .platforms([78, 22, 9], [92, 20, 8], [102, 23, 6])
  .fill(140, FLOOR, 187, 33)
  .platforms([146, 22, 7], [160, 20, 9], [175, 22, 7]).map;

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
    { id: 'lo_ren', kind: 'furnace', x: 26, y: FLOOR, name: 'Lò rèn trên mũi thuyền' },
    { id: 'den_dinh', kind: 'beacon', x: 164, y: FLOOR, name: 'Ngọn hải đăng' },
  ],
  spawns: [],
  portals: [
    { x: 3, y: FLOOR, to: 'da_minh', toX: 60, toY: 16, name: 'Rút lên đảo' },
    {
      x: 40,
      y: FLOOR,
      to: 'ngu_tinh',
      toX: 75,
      toY: FLOOR,
      roomsToClear: 1,
      name: 'Miệng cá đang há',
      lockedText: 'Nó còn ngậm miệng. Bắt nó há ra đã.',
    },
    {
      x: 116,
      y: FLOOR,
      to: 'ngu_tinh',
      toX: 143,
      toY: FLOOR,
      roomsToClear: 2,
      name: 'Lối ra',
      lockedText: 'Vách thịt khép kín. Phải làm tim nó ngừng đã.',
    },
    {
      x: 182,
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
    { name: 'Mũi thuyền cũ', x0: 43, x1: 43, y: FLOOR, entryX: 6, waves: [[{ mob: 'ngu_tinh', count: 1 }]] },
    { name: 'Trong bụng cá', x0: 109, x1: 113, y: FLOOR, entryX: 75, waves: [[{ mob: 'tim_ca', count: 1 }]] },
    { name: 'Đỉnh hải đăng', x0: 162, x1: 166, y: FLOOR, entryX: 143, waves: [[{ mob: 'bach_ke', count: 1 }]] },
  ],
};
