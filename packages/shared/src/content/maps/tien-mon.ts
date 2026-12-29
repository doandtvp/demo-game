import type { MapDef } from './map-types';
import { TileMapBuilder } from './tile-map-builder';

const tiles = new TileMapBuilder(166, 42)
  .fill(0, 34, 165, 41)
  .fill(14, 29, 38, 33)
  .fill(85, 29, 109, 33)
  .fill(39, 31, 41, 33)
  .fill(11, 31, 13, 33)
  .fill(82, 31, 84, 33)
  .fill(110, 31, 112, 33)
  .fill(52, 32, 71, 33)
  .fill(123, 32, 155, 33)
  .fill(126, 30, 152, 31)
  .fill(129, 28, 149, 29)
  .platforms(
    [15, 25, 6],
    [24, 21, 9],
    [103, 25, 6],
    [91, 21, 9],
    [56, 28, 12],
    [59, 24, 6],
    [44, 28, 5],
    [75, 28, 5],
  ).map;

export const tienMon: MapDef = {
  id: 'tien_mon',
  name: 'Hội Tiên Phong',
  subtitle: 'Ba tông một núi, ba trăm năm chưa ngã ngũ',
  levels: [12, 12],
  theme: 'sect',
  safe: true,
  entrance: { x: 7, y: 34 },
  tiles: tiles,
  portals: [
    { x: 3, y: 34, to: 'van_hai', toX: 189, toY: 20 },
    {
      x: 162,
      y: 34,
      to: 'huyet_lam',
      toX: 6,
      toY: 44,
      requiredQuest: 'q23+',
      lockedText: 'Đệ tử gác núi chặn lại: "Chưa bái sư thì chưa được xuống Huyết Phong Lâm."',
    },
  ],
  npcs: [
    { id: 'su_ton', x: 27, y: 29, sect: 'thien_kiem', until: 'q41' },
    { id: 'su_ton', x: 27, y: 29, sect: 'thien_kiem', from: 'q44' },
    { id: 'su_ton', x: 96, y: 29, sect: 'van_phap', until: 'q41' },
    { id: 'su_ton', x: 96, y: 29, sect: 'van_phap', from: 'q44' },
    { id: 'su_ton', x: 138, y: 28, sect: 'hong_hoang', until: 'q41' },
    { id: 'su_ton', x: 138, y: 28, sect: 'hong_hoang', from: 'q44' },
    { id: 'lam_tich', x: 61, y: 32 },
    { id: 'to_linh', x: 47, y: 34, from: 'q24' },
    { id: 'to_moc', x: 42, y: 34, from: 'q36+' },
    { id: 'tham_suong', x: 50, y: 34, from: 'q56' },
    { id: 'hoa_lao', x: 77, y: 34, until: 'q58' },
    { id: 'hoa_lao', x: 77, y: 34, from: 'q59' },
    { id: 'lang_van', x: 54, y: 32, from: 'q22+', until: 'q29+' },
    { id: 'lang_van', x: 54, y: 32, from: 'q36+', until: 'q59' },
  ],
  props: [
    { id: 'hom_thuoc', kind: 'chest', x: 45, y: 34, name: 'Hòm thuốc nhà họ Tô', questId: 'q37' },
    { id: 'board_tm', kind: 'board', x: 68, y: 32, name: 'Bảng treo thưởng' },
    {
      id: 's_kiembia',
      kind: 'stele',
      x: 28,
      y: 21,
      name: 'Kiếm bia không chữ',
      secret: {
        title: 'Bia không chữ',
        text: 'Sờ kỹ mới thấy vết khắc rất mờ: "Vô Trần nợ Diệu Huyền ba vò rượu." Bên dưới, nét chữ khác: "Bốn."',
        stones: 16,
        gold: 700,
      },
    },
    {
      id: 's_noc',
      kind: 'chest',
      x: 95,
      y: 21,
      name: 'Hộp trên nóc điện',
      secret: {
        title: 'Hộp trên nóc Vạn Pháp Điện',
        text: 'Toàn giấy nháp của các đời đệ tử. Tờ trên cùng vẽ Cốc chủ với bộ râu rất dài.',
        stones: 12,
        itemTier: 3,
      },
    },
  ],
  spawns: [
    { mob: 'moc_nhan', x0: 33, x1: 34, y: 29, count: 1 },
    { mob: 'moc_nhan', x0: 88, x1: 89, y: 29, count: 1 },
    { mob: 'moc_nhan', x0: 146, x1: 147, y: 28, count: 1 },
  ],
  houses: [
    { x: 17, y: 29, w: 16, kind: 3 },
    { x: 90, y: 29, w: 16, kind: 4 },
    { x: 131, y: 28, w: 16, kind: 5 },
    { x: 43, y: 34, w: 8, kind: 1 },
    { x: 73, y: 34, w: 8, kind: 2 },
  ],
};
