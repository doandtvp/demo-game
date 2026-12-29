import type { MapDef } from './map-types';
import { TileMapBuilder } from './tile-map-builder';

/**
 * Hòn đảo leo vòng quanh núi: năm tầng chồng lên nhau, tầng trên hẹp hơn tầng dưới.
 * Lối lên nằm luân phiên bên phải rồi bên trái, nên đi hết tầng này mới lên được tầng kia.
 */
const tiles = new TileMapBuilder(140, 104)
  .fill(0, 94, 139, 103)
  .fill(10, 78, 122, 81)
  .fill(22, 62, 122, 65)
  .fill(22, 46, 108, 49)
  .fill(36, 30, 108, 33)
  .fill(46, 16, 94, 19)
  // gờ đất cho mặt bằng bớt phẳng
  .fill(52, 92, 60, 93)
  .fill(86, 92, 96, 93)
  .fill(30, 76, 38, 77)
  .fill(74, 76, 84, 77)
  .fill(32, 60, 40, 61)
  // gờ đá ở mép rừng sâu: mải né phấn cũng không rơi khỏi chỗ đánh Điệp Hậu
  .fill(121, 60, 122, 61)
  .fill(84, 44, 94, 45)
  .fill(78, 28, 88, 29)
  // lối lên tầng hai, bên phải
  .platforms([127, 90, 9], [124, 86, 7], [131, 83, 7], [123, 80, 6])
  // lối lên tầng ba, bên trái
  .platforms([15, 74, 6], [10, 70, 6], [16, 66, 6])
  // lối lên hang, bên phải
  .platforms([115, 58, 7], [109, 54, 6], [112, 50, 7])
  // lối lên vách đá, bên trái
  .platforms([28, 42, 7], [22, 38, 6], [29, 34, 7])
  // lối lên hải đăng, bên phải
  .platforms([100, 26, 8], [95, 22, 6], [98, 18, 7])
  // bục cho bướm và cơ duyên
  .platforms([64, 90, 8], [102, 90, 8], [40, 90, 7])
  .platforms([48, 74, 9], [60, 71, 8], [92, 74, 9], [104, 71, 7])
  .platforms([46, 58, 7], [28, 56, 6], [112, 70, 6])
  .platforms([40, 42, 8], [98, 41, 7])
  .platforms([56, 26, 8], [66, 23, 7], [42, 25, 6]).map;

export const daMinh: MapDef = {
  id: 'da_minh',
  name: 'Dạ Minh Đảo',
  subtitle: 'Đảo không có đêm, cũng không có sáng',
  levels: [24, 26],
  theme: 'isle',
  seaLevel: 93.6,
  entrance: { x: 7, y: 94 },
  tiles: tiles,
  portals: [
    { x: 3, y: 94, to: 'toai_tinh', toX: 244, toY: 42 },
    {
      x: 137,
      y: 94,
      to: 'tram_thien',
      toX: 7,
      toY: 14,
      requiredQuest: 'q53+',
      lockedText: 'Bậc đá dẫn thẳng xuống nước. Nước còn sâu quá, chưa thấy đáy đâu.',
    },
  ],
  npcs: [
    { id: 'ca_loc', x: 17, y: 94 },
    { id: 'tham_suong', x: 58, y: 46, until: 'q56' },
    { id: 'giu_den', x: 64, y: 16 },
  ],
  dark: [
    { x0: 41, y0: 50, x1: 122, y1: 62, name: 'rừng sâu' },
    { x0: 22, y0: 34, x1: 108, y1: 46, name: 'hang' },
  ],
  props: [
    { id: 'board_dm', kind: 'board', x: 24, y: 94, name: 'Bảng treo thưởng' },
    { id: 'den_moi1', kind: 'lure_lamp', x: 64, y: 62, name: 'Đèn mồi' },
    { id: 'den_moi2', kind: 'lure_lamp', x: 80, y: 62, name: 'Đèn mồi' },
    { id: 'den_moi3', kind: 'lure_lamp', x: 96, y: 62, name: 'Đèn mồi' },
    { id: 'den_doc1', kind: 'lamp', x: 50, y: 30, name: 'Đèn dọc vách', questId: 'q49' },
    { id: 'den_doc2', kind: 'lamp', x: 74, y: 30, name: 'Đèn dọc vách', questId: 'q49' },
    { id: 'den_doc3', kind: 'lamp', x: 104, y: 30, name: 'Đèn dọc vách', questId: 'q49' },
    { id: 'bia_den1', kind: 'stele', x: 132, y: 94, name: 'Bia thứ nhất: đoàn thuyền', questId: 'q51' },
    { id: 'bia_den2', kind: 'stele', x: 44, y: 78, name: 'Bia thứ hai: đêm thứ bảy', questId: 'q51' },
    { id: 'bia_den3', kind: 'stele', x: 86, y: 16, name: 'Bia thứ ba: chưa khắc xong', questId: 'q51' },
    {
      id: 's_giay',
      kind: 'chest',
      x: 30,
      y: 56,
      name: 'Chiếc giày cháy sém',
      secret: {
        title: 'Chiếc giày của thầy thuốc',
        text: 'Một chiếc giày vải cháy sém nằm trong hộp thuốc. Bên cạnh là mẩu giấy: "Ai nhặt được thì đừng trả. Ta đã tập đi một chân giày rồi."',
        stones: 24,
        itemTier: 6,
      },
    },
    {
      id: 's_sodem',
      kind: 'stele',
      x: 101,
      y: 41,
      name: 'Vách đá đầy vạch',
      secret: {
        title: 'Sổ đếm trên vách',
        text: 'Một nghìn chín mươi tư hàng vạch, hàng nào cũng hai trăm mười bốn nét. Hàng cuối có ghi thêm: "Đêm nay có người cười trong mơ."',
        stones: 24,
        gold: 2600,
      },
    },
    {
      id: 's_thucu',
      kind: 'chest',
      x: 45,
      y: 25,
      name: 'Hòm thư chưa gửi',
      secret: {
        title: 'Hòm thư chưa gửi',
        text: 'Thư xếp chặt tới nắp, lá nào cũng giống lá nào: "Đèn vẫn sáng. Không cần vội." Lá trên cùng mực còn chưa khô.',
        stones: 24,
        itemTier: 6,
      },
    },
  ],
  spawns: [
    { mob: 'thuy_thu_mong_du', x0: 34, x1: 49, y: 94, count: 5 },
    { mob: 'thuy_thu_mong_du', x0: 63, x1: 83, y: 94, count: 6 },
    { mob: 'thuy_thu_mong_du', x0: 99, x1: 118, y: 94, count: 5 },
    { mob: 'da_quang_diep', x0: 46, x1: 72, y: 78, count: 6 },
    { mob: 'da_quang_diep', x0: 87, x1: 118, y: 78, count: 6 },
    { mob: 'da_quang_diep', x0: 42, x1: 56, y: 62, count: 3 },
    { mob: 'thuy_thu_mong_du', x0: 26, x1: 44, y: 46, count: 4 },
    { mob: 'da_quang_diep', x0: 72, x1: 83, y: 46, count: 3 },
    { mob: 'thuy_thu_mong_du', x0: 56, x1: 72, y: 30, count: 4 },
    { mob: 'da_quang_diep', x0: 90, x1: 106, y: 30, count: 3 },
    { mob: 'diep_hau', x0: 62, x1: 98, y: 62, count: 1, leader: true },
  ],
};
