import type { MapDef } from './map-types';
import { TileMapBuilder } from './tile-map-builder';

const tiles = new TileMapBuilder(240, 36)
  .fill(0, 25, 239, 35)
  .fill(92, 23, 108, 24)
  .platforms(
    [20, 22, 5],
    [27, 19, 5],
    [36, 22, 5],
    [96, 20, 6],
    [104, 17, 6],
    [112, 14, 6],
    [119, 9, 5],
    [134, 22, 6],
    [142, 19, 6],
    [150, 16, 5],
    [158, 13, 5],
  )
  .carve(131, 28, 147, 30)
  .carve(132, 25, 133, 27)
  .platforms([132, 25, 2], [131, 28, 4])
  .fill(59, 23, 84, 24)
  .fill(63, 21, 80, 22)
  .fill(67, 19, 76, 20)
  .fill(180, 23, 204, 24)
  .fill(191, 21, 202, 22)
  .platforms([59, 18, 5], [66, 16, 5], [72, 13, 6], [80, 17, 5], [182, 20, 6], [189, 17, 6], [197, 14, 6]).map;

export const linhDien: MapDef = {
  id: 'linh_dien',
  name: 'Linh Điền',
  subtitle: 'Ruộng thuốc ven thôn',
  levels: [1, 3],
  theme: 'field',
  entrance: { x: 4, y: 25 },
  tiles: tiles,
  portals: [
    { x: 2, y: 25, to: 'thanh_van', toX: 90, toY: 22 },
    {
      x: 209,
      y: 25,
      to: 'truc_lam',
      toX: 4,
      toY: 41,
      requiredQuest: 'q8',
      lockedText: 'Sương độc phủ kín lối vào rừng trúc. Hãy hoàn thành việc trong thôn trước.',
    },
  ],
  npcs: [],
  props: [
    { id: 'board_ld', kind: 'board', x: 9, y: 25, name: 'Bảng treo thưởng' },
    ...(
      [
        [22, 22],
        [29, 19],
        [38, 22],
        [99, 20],
        [107, 17],
        [115, 14],
        [137, 22],
        [145, 19],
      ] as const
    ).map(([x, y], i) => ({ id: `herb${i}`, kind: 'herb' as const, x, y, name: 'Linh Thảo' })),
    {
      id: 's_vachda',
      kind: 'chest',
      x: 160,
      y: 13,
      name: 'Hòm thuốc cũ',
      secret: {
        title: 'Hòm thuốc trên vách đá',
        text: 'Tên khắc trên nắp hòm: "Tô Mộc". Hẳn là phụ thân của Tô Linh từng hái thuốc nơi này.',
        stones: 4,
        hpPotions: 3,
      },
    },
    {
      id: 's_hamruou',
      kind: 'chest',
      x: 145,
      y: 31,
      name: 'Rương dưới hầm',
      secret: {
        title: 'Hầm bí mật dưới ruộng',
        text: 'Tấm ván ruộng che một căn hầm tránh loạn. Trên vách có hình vẽ con sói đen đang nuốt mặt trăng.',
        gold: 200,
        itemTier: 1,
      },
    },
    {
      id: 's_dinhcay',
      kind: 'stele',
      x: 121,
      y: 9,
      name: 'Bia đá trên cao',
      secret: {
        title: 'Bia Khai Điền',
        text: '"Linh mạch chảy từ Vân Hải xuống, nuôi ruộng này ba trăm năm. Kẻ nào chặn nguồn, kẻ ấy chặn trời."',
        stones: 5,
        gold: 150,
      },
    },
    {
      id: 's_doiche',
      kind: 'chest',
      x: 199,
      y: 14,
      name: 'Hộp trà cũ',
      secret: {
        title: 'Hộp trà trên đồi',
        text: 'Trà ủ từ năm Linh Điền được mùa. Nắp hộp khắc: "Để dành cho ngày con về."',
        stones: 3,
        gold: 160,
      },
    },
  ],
  spawns: [
    { mob: 'linh_thu', x0: 14, x1: 34, y: 25, count: 7 },
    { mob: 'linh_thu', x0: 36, x1: 56, y: 25, count: 6 },
    { mob: 'linh_thu', x0: 67, x1: 76, y: 19, count: 3 },
    { mob: 'linh_thu', x0: 92, x1: 108, y: 23, count: 4 },
    { mob: 'son_tru', x0: 110, x1: 129, y: 25, count: 4 },
    { mob: 'son_tru', x0: 148, x1: 178, y: 25, count: 8 },
    { mob: 'son_tru', x0: 180, x1: 190, y: 23, count: 3 },
    { mob: 'son_tru', x0: 191, x1: 202, y: 21, count: 3 },
    { mob: 'son_tru', x0: 224, x1: 232, y: 25, count: 1, leader: true },
  ],
};
