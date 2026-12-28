import type { MapDef } from './map-types';
import { TileMapBuilder } from './tile-map-builder';

const tiles = new TileMapBuilder(250, 52)
  .fill(0, 44, 249, 51)
  .fill(40, 41, 60, 43)
  .fill(104, 39, 128, 43)
  .fill(102, 42, 103, 43)
  .fill(129, 42, 130, 43)
  .platforms(
    [18, 40, 5],
    [26, 37, 6],
    [44, 37, 6],
    [50, 33, 8],
    [94, 38, 6],
    [110, 35, 6],
    [118, 31, 8],
    [107, 27, 7],
    [134, 40, 5],
    [140, 36, 9],
    [150, 32, 6],
    [141, 28, 6],
    [216, 40, 5],
    [234, 40, 5],
    [195, 40, 4],
    [199, 36, 10],
  )
  .fill(67, 42, 75, 43)
  .fill(82, 40, 92, 43)
  .fill(168, 41, 177, 43)
  .fill(178, 42, 188, 43)
  .platforms(
    [66, 38, 6],
    [74, 36, 6],
    [82, 35, 8],
    [76, 30, 7],
    [88, 30, 5],
    [166, 37, 6],
    [174, 34, 9],
    [185, 37, 6],
  ).map;

export const coChien: MapDef = {
  id: 'co_chien',
  name: 'Cổ Chiến Trường',
  subtitle: 'Người chết ở đây chưa ai chịu nằm yên',
  levels: [16, 20],
  theme: 'ruin',
  entrance: { x: 6, y: 44 },
  tiles: tiles,
  portals: [
    { x: 3, y: 44, to: 'huyet_lam', toX: 206, toY: 44 },
    {
      x: 206,
      y: 36,
      to: 'vong_hai',
      toX: 6,
      toY: 20,
      requiredQuest: 'q38+',
      lockedText: 'Sương mặn che kín lối xuống biển. Chưa có hải đồ thì đừng đi.',
    },
  ],
  npcs: [
    { id: 'lang_van', x: 9, y: 44, from: 'q29+', until: 'q36+' },
    { id: 'to_moc', x: 204, y: 44, from: 'q34', until: 'q36+' },
  ],
  props: [
    { id: 'board_cc', kind: 'board', x: 13, y: 44, name: 'Bảng treo thưởng' },
    { id: 'bia1', kind: 'stele', x: 28, y: 37, name: 'Bia trận vong', questId: 'q29' },
    { id: 'bia2', kind: 'stele', x: 54, y: 33, name: 'Bia trận vong', questId: 'q29' },
    { id: 'bia3', kind: 'stele', x: 121, y: 31, name: 'Bia trận vong', questId: 'q29' },
    { id: 'hon1', kind: 'lamp', x: 47, y: 37, name: 'Đèn dẫn hồn', questId: 'q30' },
    { id: 'hon2', kind: 'lamp', x: 113, y: 35, name: 'Đèn dẫn hồn', questId: 'q30' },
    { id: 'hon3', kind: 'lamp', x: 145, y: 36, name: 'Đèn dẫn hồn', questId: 'q30' },
    { id: 'hon4', kind: 'lamp', x: 153, y: 32, name: 'Đèn dẫn hồn', questId: 'q30' },
    {
      id: 's_ngocdung',
      kind: 'chest',
      x: 110,
      y: 27,
      name: 'Rương quân nhu',
      secret: {
        title: 'Rương của đội trinh sát',
        text: 'Một lá cờ gấp gọn và bức thư: "Nếu thua, xin đừng khắc tên. Khắc số thôi, cho mẹ còn hy vọng."',
        stones: 20,
        itemTier: 5,
      },
    },
    {
      id: 's_langmo',
      kind: 'stele',
      x: 144,
      y: 28,
      name: 'Bia không tên',
      secret: {
        title: 'Trận chiến ba trăm năm trước',
        text: '"Huyết Nguyệt không phải giáo phái. Đó là tên thành của chúng ta, trước khi trời sập xuống."',
        stones: 20,
        gold: 1200,
      },
    },
    {
      id: 's_quany',
      kind: 'chest',
      x: 179,
      y: 34,
      name: 'Hòm quân y',
      secret: {
        title: 'Hòm thuốc chưa mở',
        text: 'Băng vải trắng xếp ngay ngắn, chưa dùng cuộn nào. Kẹp ở giữa là lá bùa bình an may vội.',
        stones: 20,
        itemTier: 5,
      },
    },
  ],
  spawns: [
    { mob: 'am_binh', x0: 17, x1: 36, y: 44, count: 5 },
    { mob: 'am_binh', x0: 42, x1: 58, y: 41, count: 4 },
    { mob: 'am_binh', x0: 67, x1: 75, y: 42, count: 2 },
    { mob: 'am_binh', x0: 168, x1: 177, y: 41, count: 3 },
    { mob: 'am_binh', x0: 190, x1: 200, y: 44, count: 3 },
    { mob: 'quy_dang', x0: 82, x1: 92, y: 40, count: 3 },
    { mob: 'quy_dang', x0: 94, x1: 101, y: 44, count: 3 },
    { mob: 'quy_dang', x0: 107, x1: 126, y: 39, count: 5 },
    { mob: 'quy_dang', x0: 174, x1: 182, y: 34, count: 2 },
    { mob: 'huyet_tu', x0: 82, x1: 89, y: 35, count: 2 },
    { mob: 'huyet_tu', x0: 133, x1: 146, y: 44, count: 5 },
    { mob: 'huyet_tu', x0: 141, x1: 147, y: 36, count: 2 },
    { mob: 'huyet_tu', x0: 179, x1: 188, y: 42, count: 2 },
    { mob: 'am_binh', x0: 154, x1: 161, y: 44, count: 1, leader: true },
    { mob: 'huyet_phap', x0: 228, x1: 230, y: 44, count: 1, questId: 'q35' },
  ],
  arena: { x0: 212, x1: 246, y: 44 },
};
