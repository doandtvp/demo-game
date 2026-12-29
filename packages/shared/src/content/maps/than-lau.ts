import type { MapDef } from './map-types';
import { TileMapBuilder } from './tile-map-builder';

const FLOOR = 26;
const tiles = new TileMapBuilder(68, 32)
  .fill(0, FLOOR, 67, 31)
  .fill(0, 0, 1, FLOOR - 1)
  .fill(66, 0, 67, FLOOR - 1).map;

/** Sân nằm trong lòng con sò: đất đứng nguyên một chỗ, cảnh vật quanh nó do Tả Sứ đổi. */
export const thanLau: MapDef = {
  id: 'than_lau',
  name: 'Thận Lâu',
  subtitle: 'Trong lòng Sò Thần',
  levels: [28, 30],
  theme: 'abyss',
  entrance: { x: 10, y: FLOOR },
  tiles: tiles,
  arena: { x0: 6, x1: 61, y: FLOOR },
  npcs: [],
  props: [],
  spawns: [],
  portals: [
    { x: 4, y: FLOOR, to: 'tram_thien', toX: 106, toY: 94, name: 'Chui ra khỏi sò' },
    {
      x: 63,
      y: FLOOR,
      to: 'tram_thien',
      toX: 106,
      toY: 94,
      roomsToClear: 1,
      name: 'Ra khỏi lòng sò',
      lockedText: 'Lối ra lúc ở bên trái, lúc ở bên phải. Hắn còn thổi sáo thì chưa có lối nào thật.',
    },
  ],
  rooms: [
    {
      name: 'Trong lòng sò',
      task: 'bắt tiếng sáo phải dừng',
      x0: 32,
      x1: 36,
      y: FLOOR,
      entryX: 10,
      waves: [[{ mob: 'ta_su', count: 1 }]],
    },
  ],
};
