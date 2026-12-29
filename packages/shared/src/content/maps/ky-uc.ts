import type { MapDef } from './map-types';
import { TileMapBuilder } from './tile-map-builder';

const FLOOR = 19;
const tiles = new TileMapBuilder(60, 25).fill(0, FLOOR, 59, 24).map;

export const kyUc: MapDef = {
  id: 'ky_uc',
  name: 'Ký Ức Trong Ngọc',
  subtitle: 'Một đêm mười sáu năm trước',
  levels: [26, 30],
  theme: 'memory',
  entrance: { x: 16, y: FLOOR },
  tiles: tiles,
  npcs: [],
  props: [{ id: 'dua_tre', kind: 'glowing_child', x: 30, y: FLOOR, name: 'Đứa trẻ giữa ruộng' }],
  spawns: [],
  portals: [
    { x: 4, y: FLOOR, to: 'tien_mon', toX: 64, toY: 32, name: 'Rời khỏi ký ức' },
    {
      x: 55,
      y: FLOOR,
      to: 'tien_mon',
      toX: 64,
      toY: 32,
      roomsToClear: 1,
      name: 'Tỉnh lại',
      lockedText: 'Nó đứng chắn giữa đường, y như ngươi vẫn đứng.',
    },
  ],
  rooms: [
    {
      name: 'Đầu ruộng',
      task: 'có kẻ đứng chắn trước đứa trẻ',
      x0: 36,
      x1: 42,
      y: FLOOR,
      entryX: 16,
      waves: [[{ mob: 'tam_ma_guong', count: 1 }]],
    },
  ],
};
