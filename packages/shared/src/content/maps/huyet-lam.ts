import type { MapDef } from './map-types';
import { TileMapBuilder } from './tile-map-builder';

const tiles = new TileMapBuilder(242, 50)
  .fill(0, 44, 241, 49)
  .fill(38, 41, 58, 43)
  .fill(118, 40, 138, 43)
  .fill(214, 41, 241, 43)
  .platforms(
    [16, 40, 6],
    [24, 37, 6],
    [32, 34, 8],
    [20, 30, 6],
    [10, 27, 6],
    [44, 37, 6],
    [52, 33, 14],
    [104, 40, 5],
    [110, 36, 7],
    [118, 32, 12],
    [134, 36, 6],
    [142, 33, 15],
    [146, 29, 6],
    [160, 40, 6],
    [167, 36, 8],
  )
  .carve(72, 44, 85, 46)
  .fill(92, 41, 102, 43)
  .fill(180, 42, 200, 43)
  .fill(186, 39, 196, 41)
  .platforms(
    [72, 42, 5],
    [80, 40, 6],
    [86, 36, 6],
    [94, 37, 7],
    [84, 31, 7],
    [94, 32, 6],
    [177, 38, 6],
    [186, 35, 8],
    [196, 34, 6],
    [188, 30, 6],
  ).map;

export const huyetLam: MapDef = {
  id: 'huyet_lam',
  name: 'Huyết Phong Lâm',
  subtitle: 'Lá đỏ không phải vì mùa thu',
  levels: [13, 15],
  theme: 'maple',
  entrance: { x: 6, y: 44 },
  tiles: tiles,
  portals: [
    { x: 3, y: 44, to: 'tien_mon', toX: 159, toY: 34 },
    {
      x: 209,
      y: 44,
      to: 'co_chien',
      toX: 6,
      toY: 44,
      requiredQuest: 'q29+',
      lockedText: 'Sương máu dày tới mức không thấy bàn tay. Lăng Vân bảo chưa được đi xa hơn.',
    },
  ],
  npcs: [],
  props: [
    { id: 'board_hl', kind: 'board', x: 10, y: 44, name: 'Bảng treo thưởng' },
    { id: 'ken1', kind: 'cocoon', x: 35, y: 34, name: 'Kén tơ máu', questId: 'q25' },
    { id: 'ken2', kind: 'cocoon', x: 62, y: 33, name: 'Kén tơ máu', questId: 'q25' },
    { id: 'ken3', kind: 'cocoon', x: 126, y: 32, name: 'Kén tơ máu', questId: 'q25' },
    {
      id: 's_toho',
      kind: 'chest',
      x: 12,
      y: 27,
      name: 'Hang cáo cũ',
      secret: {
        title: 'Tổ cáo bỏ hoang',
        text: 'Lông đỏ, xương gà và một chiếc trâm bạc. Trên trâm khắc một ngọn sóng và hai chữ "Tô gia".',
        stones: 16,
        itemTier: 4,
      },
    },
    {
      id: 's_luoidao',
      kind: 'stele',
      x: 149,
      y: 29,
      name: 'Bia thợ rối',
      secret: {
        title: 'Lời người thợ rối',
        text: '"Ta làm rối để gánh nước cho mẹ. Người áo đỏ mua hết, lắp thêm đao vào tay chúng."',
        stones: 16,
        gold: 900,
      },
    },
    {
      id: 's_traisan',
      kind: 'stele',
      x: 97,
      y: 32,
      name: 'Cột gỗ khắc chữ',
      secret: {
        title: 'Trại thợ săn cáo',
        text: '"Vào rừng mười hai người. Từ hôm lá đỏ, sáng nào điểm danh cũng thiếu một."',
        stones: 16,
        gold: 800,
      },
    },
  ],
  spawns: [
    { mob: 'hong_ho', x0: 15, x1: 34, y: 44, count: 6 },
    { mob: 'hong_ho', x0: 41, x1: 56, y: 41, count: 4 },
    { mob: 'hong_ho', x0: 32, x1: 39, y: 34, count: 2 },
    { mob: 'hong_ho', x0: 92, x1: 102, y: 41, count: 3 },
    { mob: 'hong_ho', x0: 186, x1: 193, y: 35, count: 2 },
    { mob: 'huyet_chu', x0: 60, x1: 71, y: 44, count: 3 },
    { mob: 'huyet_chu', x0: 73, x1: 84, y: 47, count: 4 },
    { mob: 'huyet_chu', x0: 104, x1: 116, y: 44, count: 4 },
    { mob: 'huyet_chu', x0: 143, x1: 155, y: 33, count: 3 },
    { mob: 'khoi_loi', x0: 120, x1: 136, y: 40, count: 5 },
    { mob: 'khoi_loi', x0: 143, x1: 176, y: 44, count: 7 },
    { mob: 'khoi_loi', x0: 186, x1: 196, y: 39, count: 3 },
    { mob: 'hong_ho', x0: 225, x1: 233, y: 41, count: 1, leader: true },
  ],
};
