import type { MapDef } from './map-types';
import { TileMapBuilder } from './tile-map-builder';

const tiles = new TileMapBuilder(46, 26)
  .fill(0, 21, 45, 22)
  .fill(0, 0, 1, 20)
  .fill(44, 0, 45, 20)
  .platforms([8, 18, 6], [32, 18, 6], [20, 15, 6]).map;

export const haiKiep: MapDef = {
  id: 'hai_kiep',
  name: 'Hải Kiếp Đài',
  subtitle: 'Trời hỏi lần thứ hai, giữa biển',
  levels: [20, 20],
  theme: 'storm',
  seaLevel: 23.4,
  entrance: { x: 22, y: 21 },
  tiles: tiles,
  portals: [],
  npcs: [],
  props: [],
  spawns: [],
};
