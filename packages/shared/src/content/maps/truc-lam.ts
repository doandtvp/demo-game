import type { MapDef } from './map-types';
import { TileMapBuilder } from './tile-map-builder';

const tiles = new TileMapBuilder(240, 46)
  .fill(0, 41, 239, 45)
  .platforms(
    [28, 38, 6],
    [36, 35, 6],
    [44, 32, 7],
    [36, 29, 6],
    [28, 26, 7],
    [37, 23, 7],
    [46, 20, 16],
    [102, 38, 5],
    [109, 35, 14],
    [126, 35, 12],
    [116, 32, 5],
    [123, 29, 16],
    [36, 15, 6],
    [136, 24, 6],
    [102, 15, 5],
    [111, 11, 6],
    [122, 8, 38],
    [21, 23, 4],
    [14, 21, 5],
    [5, 16, 5],
  )
  .fill(198, 36, 239, 45)
  .fill(68, 39, 77, 40)
  .fill(84, 38, 95, 40)
  .carve(166, 41, 181, 43)
  .platforms(
    [70, 35, 6],
    [78, 32, 9],
    [90, 34, 7],
    [96, 30, 5],
    [88, 27, 7],
    [64, 19, 8],
    [74, 18, 10],
    [86, 17, 6],
    [94, 17, 6],
    [166, 41, 16],
    [164, 37, 6],
    [172, 34, 9],
  ).map;

export const trucLam: MapDef = {
  id: 'truc_lam',
  name: 'U Minh Trúc Lâm',
  subtitle: 'Gió qua kẽ lá như tiếng người',
  levels: [4, 6],
  theme: 'bamboo',
  entrance: { x: 4, y: 41 },
  tiles: tiles,
  portals: [
    { x: 2, y: 41, to: 'linh_dien', toX: 206, toY: 25 },
    {
      x: 210,
      y: 36,
      to: 'hac_phong',
      toX: 5,
      toY: 34,
      requiredQuest: 'q13',
      lockedText: 'Cửa động bị phong ấn. Mảnh ngọc trong rừng có lẽ là chìa khóa.',
    },
    {
      x: 157,
      y: 8,
      to: 'van_hai',
      toX: 7,
      toY: 50,
      requiredRealm: 1,
      lockedText: 'Thang mây chỉ hiện ra với người đã bước vào Trúc Cơ.',
    },
  ],
  npcs: [
    { id: 'truc_ong', x: 53, y: 20 },
    { id: 'lang_van', x: 136, y: 8, from: 'q18+', until: 'q21+' },
  ],
  props: [
    { id: 'board_tl', kind: 'board', x: 10, y: 41, name: 'Bảng treo thưởng' },
    { id: 'stele_tl', kind: 'stele', x: 62, y: 41, name: 'Bia đá cổ', questId: 'q8' },
    { id: 'bell1', kind: 'bell', x: 104, y: 15, name: 'Chuông gió', questId: 'q11' },
    { id: 'bell2', kind: 'bell', x: 38, y: 15, name: 'Chuông gió', questId: 'q11' },
    { id: 'bell3', kind: 'bell', x: 138, y: 24, name: 'Chuông gió', questId: 'q11' },
    { id: 'jade1', kind: 'jade', x: 203, y: 36, name: 'Mảnh ngọc phát sáng', questId: 'q12' },
    { id: 'altar', kind: 'altar', x: 146, y: 8, name: 'Vọng Thiên Đài' },
    {
      id: 's_toxanh',
      kind: 'chest',
      x: 7,
      y: 16,
      name: 'Tổ chim cổ',
      secret: {
        title: 'Tổ chim trên ngọn trúc già',
        text: 'Trong tổ có mấy viên tinh thạch lấp lánh. Chủ tổ hẳn thích đồ sáng.',
        stones: 8,
      },
    },
    {
      id: 's_mothung',
      kind: 'stele',
      x: 134,
      y: 29,
      name: 'Mộ gió',
      secret: {
        title: 'Mộ gió vô danh',
        text: '"Nơi này yên nghỉ kiếm khách đã một mình chặn Lang Vương ba ngày. Không ai biết tên."',
        itemTier: 2,
        gold: 250,
      },
    },
    {
      id: 's_cautre',
      kind: 'chest',
      x: 174,
      y: 44,
      name: 'Hộp dưới gầm cầu',
      secret: {
        title: 'Dưới cầu tre',
        text: '"Suối cạn rồi mà cầu vẫn còn. Ta để lại ít đan dược cho kẻ nào chịu khó cúi xuống nhìn." Ký tên: Trúc Ông.',
        stones: 7,
        hpPotions: 4,
      },
    },
  ],
  spawns: [
    { mob: 'truc_yeu', x0: 16, x1: 34, y: 41, count: 3 },
    { mob: 'truc_yeu', x0: 38, x1: 58, y: 41, count: 4 },
    { mob: 'truc_yeu', x0: 68, x1: 77, y: 39, count: 2 },
    { mob: 'truc_yeu', x0: 84, x1: 95, y: 38, count: 3 },
    { mob: 'truc_yeu', x0: 107, x1: 130, y: 41, count: 5 },
    { mob: 'truc_yeu', x0: 132, x1: 162, y: 41, count: 6 },
    { mob: 'truc_yeu', x0: 184, x1: 195, y: 41, count: 3 },
    { mob: 'thanh_xa', x0: 78, x1: 86, y: 32, count: 2 },
    { mob: 'thanh_xa', x0: 74, x1: 83, y: 18, count: 2 },
    { mob: 'thanh_xa', x0: 109, x1: 122, y: 35, count: 3 },
    { mob: 'thanh_xa', x0: 126, x1: 137, y: 35, count: 2 },
    { mob: 'thanh_xa', x0: 123, x1: 138, y: 29, count: 3 },
    { mob: 'thanh_xa', x0: 167, x1: 180, y: 44, count: 4 },
    { mob: 'truc_yeu', x0: 225, x1: 232, y: 36, count: 1, leader: true },
  ],
};
