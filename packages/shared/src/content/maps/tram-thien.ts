import type { MapDef } from './map-types';
import { TileMapBuilder } from './tile-map-builder';

/**
 * Cung điện chìm: sáu tầng xếp từ mặt nước xuống đáy biển. Đi xuống thì bước hụt qua đầu hở của mỗi tầng,
 * muốn lên thì nhảy vào cột bọt khí. Lỗ sàn nào cũng có một cột bọt ở giữa.
 */
const tiles = new TileMapBuilder(150, 104)
  .fill(0, 14, 46, 17)
  .fill(0, 18, 34, 29)
  .fill(0, 30, 128, 33)
  .fill(22, 46, 149, 49)
  .fill(0, 62, 126, 65)
  .fill(20, 78, 149, 81)
  .fill(0, 94, 149, 103)
  .carve(84, 30, 89, 33)
  .carve(108, 46, 113, 49)
  .carve(92, 62, 97, 65)
  .carve(58, 78, 63, 81)
  // gờ san hô cho mặt bằng bớt phẳng
  .fill(62, 28, 70, 29)
  .fill(100, 28, 106, 29)
  .fill(68, 44, 76, 45)
  .fill(126, 44, 134, 45)
  .fill(34, 76, 42, 77)
  .fill(114, 76, 122, 77)
  .fill(30, 92, 38, 93)
  // gờ hai bên sân Giao Nhân Hậu
  .fill(30, 60, 31, 61)
  .fill(80, 60, 81, 61)
  .platforms([74, 26, 6], [79, 22, 6], [112, 26, 6])
  .platforms([50, 42, 7], [36, 42, 6], [136, 41, 7])
  .platforms([10, 58, 7], [3, 54, 6], [104, 58, 6])
  .platforms([72, 74, 7], [100, 74, 7], [130, 73, 7])
  .platforms([8, 90, 6], [2, 86, 6], [48, 90, 6])
  .lift({ x0: 49, x1: 50, top: 12, bottom: 28 })
  .lift({ x0: 86, x1: 87, top: 28, bottom: 44 })
  .lift({ x0: 110, x1: 111, top: 44, bottom: 60 })
  .lift({ x0: 94, x1: 95, top: 60, bottom: 76 })
  .lift({ x0: 60, x1: 61, top: 76, bottom: 92 }).map;

export const tramThien: MapDef = {
  id: 'tram_thien',
  name: 'Trầm Thiên Cung',
  subtitle: 'Một mảnh trời nằm dưới đáy biển',
  levels: [27, 30],
  theme: 'abyss',
  entrance: { x: 7, y: 14 },
  tiles: tiles,
  portals: [{ x: 3, y: 14, to: 'da_minh', toX: 134, toY: 94 }],
  npcs: [
    { id: 'hoa_lao', x: 80, y: 94, from: 'q58', until: 'q59' },
    { id: 'lang_van', x: 104, y: 94, from: 'q59' },
    { id: 'thanh_chu', x: 134, y: 94, from: 'q60+' },
  ],
  props: [
    { id: 'board_tt', kind: 'board', x: 14, y: 14, name: 'Bảng treo thưởng' },
    { id: 'vo_so1', kind: 'shell', x: 37, y: 62, name: 'Vỏ sò hứng lệ' },
    { id: 'vo_so2', kind: 'shell', x: 46, y: 62, name: 'Vỏ sò hứng lệ' },
    { id: 'vo_so3', kind: 'shell', x: 55, y: 62, name: 'Vỏ sò hứng lệ' },
    { id: 'vo_so4', kind: 'shell', x: 64, y: 62, name: 'Vỏ sò hứng lệ' },
    { id: 'vo_so5', kind: 'shell', x: 73, y: 62, name: 'Vỏ sò hứng lệ' },
    { id: 'mieng_lua', kind: 'vent', x: 84, y: 94, name: 'Miệng lửa ngầm' },
    { id: 'so_than', kind: 'giant_clam', x: 112, y: 94, name: 'Sò Thần' },
    { id: 'manh_troi', kind: 'sky_shard', x: 138, y: 94, name: 'Mảnh trời rơi', questId: 'q60' },
    { id: 'bia_ngoc1', kind: 'stele', x: 122, y: 30, name: 'Bia ngọc: đi xuống', questId: 'q54' },
    { id: 'bia_ngoc2', kind: 'stele', x: 26, y: 46, name: 'Bia ngọc: ở lại', questId: 'q54' },
    { id: 'bia_ngoc3', kind: 'stele', x: 50, y: 94, name: 'Bia ngọc: gửi người giữ đèn', questId: 'q54' },
    {
      id: 's_banan',
      kind: 'chest',
      x: 82,
      y: 22,
      name: 'Mâm cơm trên xà nhà',
      secret: {
        title: 'Mâm cơm trên xà nhà',
        text: 'Sáu cái bát úp ngay ngắn, đáy bát nào cũng khắc một cái tên. Có người dọn cơm rồi mới nhớ ra nước đã ngập tới mái.',
        stones: 28,
        itemTier: 7,
      },
    },
    {
      id: 's_hatmua',
      kind: 'jade',
      x: 5,
      y: 54,
      name: 'Hạt mưa treo lơ lửng',
      secret: {
        title: 'Hạt mưa chưa rơi',
        text: 'Mảnh trời rơi xuống lúc trên ấy đang mưa. Hạt này còn treo giữa không trung, ba trăm năm chưa chạm đất.',
        stones: 28,
        gold: 3200,
      },
    },
    {
      id: 's_sothuyen',
      kind: 'chest',
      x: 4,
      y: 86,
      name: 'Hòm sổ của đoàn thuyền',
      secret: {
        title: 'Sổ điểm danh',
        text: 'Mỗi sáng một dòng: "Đủ." Dòng cuối cùng viết: "Đủ. Hôm nay nước vào tới sổ rồi, tôi xin phép nghỉ ghi."',
        stones: 28,
        itemTier: 7,
      },
    },
  ],
  spawns: [
    { mob: 'san_ho_ve', x0: 54, x1: 78, y: 30, count: 5 },
    { mob: 'san_ho_ve', x0: 94, x1: 118, y: 30, count: 5 },
    { mob: 'san_ho_ve', x0: 118, x1: 145, y: 46, count: 5 },
    { mob: 'san_ho_ve', x0: 58, x1: 82, y: 46, count: 4 },
    { mob: 'giao_nhan_nhac_su', x0: 62, x1: 80, y: 46, count: 2 },
    { mob: 'san_ho_ve', x0: 32, x1: 48, y: 46, count: 3 },
    { mob: 'giao_nhan_nhac_su', x0: 102, x1: 122, y: 62, count: 3 },
    { mob: 'san_ho_ve', x0: 100, x1: 138, y: 78, count: 4 },
    { mob: 'giao_nhan_nhac_su', x0: 106, x1: 136, y: 78, count: 3 },
    { mob: 'san_ho_ve', x0: 66, x1: 88, y: 78, count: 3 },
    { mob: 'giao_nhan_nhac_su', x0: 26, x1: 50, y: 78, count: 4 },
    { mob: 'san_ho_ve', x0: 14, x1: 44, y: 94, count: 3 },
    { mob: 'giao_nhan_nhac_su', x0: 14, x1: 44, y: 94, count: 3 },
    { mob: 'giao_nhan_hau', x0: 36, x1: 75, y: 62, count: 1, leader: true },
  ],
  places: [{ x: 84, y: 91, name: 'Đáy biển' }],
};
