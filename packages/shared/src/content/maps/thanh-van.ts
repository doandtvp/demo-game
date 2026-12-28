import type { MapDef } from './map-types';
import { TileMapBuilder } from './tile-map-builder';

const tiles = new TileMapBuilder(96, 28)
  .fill(0, 22, 95, 27)
  .platforms([13, 19, 3], [16, 16, 9], [27, 13, 4], [31, 10, 5], [44, 19, 3], [47, 16, 8]).map;

export const thanhVan: MapDef = {
  id: 'thanh_van',
  name: 'Thanh Vân Thôn',
  subtitle: 'Khói bếp dưới chân mây',
  levels: [1, 1],
  theme: 'village',
  safe: true,
  entrance: { x: 8, y: 22 },
  tiles: tiles,
  portals: [
    {
      x: 93,
      y: 22,
      to: 'linh_dien',
      toX: 4,
      toY: 25,
      requiredQuest: 'q3',
      lockedText: 'Mộc Lão dặn chưa được ra khỏi thôn khi chưa biết tự vệ.',
    },
  ],
  npcs: [
    { id: 'moc_lao', x: 23, y: 22 },
    { id: 'to_linh', x: 40, y: 22, until: 'q24' },
    { id: 'dai_nguu', x: 56, y: 22 },
    { id: 'lang_van', x: 66, y: 22, from: 'q17', until: 'q18+' },
    { id: 'lang_van', x: 66, y: 22, from: 'q21+', until: 'q22+' },
  ],
  props: [
    { id: 'board_tv', kind: 'board', x: 30, y: 22, name: 'Bảng treo thưởng' },
    {
      id: 's_mainha',
      kind: 'chest',
      x: 33,
      y: 10,
      name: 'Rương gỗ phủ rêu',
      secret: {
        title: 'Rương trên ngọn cổ thụ',
        text: 'Bên trong là chiếc còi trúc và một mẩu giấy trẻ con: "Ai leo được tới đây là đại hiệp!"',
        gold: 120,
        stones: 3,
      },
    },
  ],
  spawns: [
    { mob: 'moc_nhan', x0: 72, x1: 73, y: 22, count: 1 },
    { mob: 'moc_nhan', x0: 78, x1: 79, y: 22, count: 1 },
  ],
  houses: [
    { x: 16, y: 22, w: 9, kind: 0 },
    { x: 36, y: 22, w: 8, kind: 1 },
    { x: 47, y: 22, w: 8, kind: 2 },
    { x: 60, y: 22, w: 7, kind: 0 },
  ],
};
