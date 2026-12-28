import type { MapDef } from './map-types';
import { TileMapBuilder } from './tile-map-builder';

const tiles = new TileMapBuilder(200, 72)
  .islands(
    [3, 50, 20],
    [30, 44, 12],
    [50, 52, 14],
    [48, 33, 10],
    [70, 42, 17],
    [72, 24, 12],
    [153, 48, 17],
    [155, 32, 15],
    [173, 20, 22],
    [20, 63, 7],
    [8, 14, 8],
    [182, 42, 16],
  )
  .platforms([36, 39, 4])
  .islands([92, 30, 14], [94, 54, 17], [112, 43, 19], [113, 23, 13], [136, 54, 13], [134, 34, 12], [118, 63, 9])
  .platforms([108, 48, 4], [131, 40, 4]).map;

export const vanHai: MapDef = {
  id: 'van_hai',
  name: 'Vân Hải Nhai',
  subtitle: 'Trên mây còn có mây',
  levels: [11, 12],
  theme: 'clouds',
  flyFromRealm: 1,
  entrance: { x: 7, y: 50 },
  tiles: tiles,
  portals: [
    { x: 5, y: 50, to: 'truc_lam', toX: 154, toY: 8 },
    {
      x: 192,
      y: 20,
      to: 'tien_mon',
      toX: 7,
      toY: 34,
      requiredQuest: 'q22+',
      lockedText: 'Mây dày che kín đường tới tiên môn. Phải có người dẫn.',
    },
  ],
  npcs: [],
  props: [
    { id: 'board_vh', kind: 'board', x: 10, y: 50, name: 'Bảng treo thưởng' },
    { id: 'ring1', kind: 'ring', x: 27, y: 41, name: 'Vòng linh khí', questId: 'q19' },
    { id: 'ring2', kind: 'ring', x: 43, y: 36, name: 'Vòng linh khí', questId: 'q19' },
    { id: 'ring3', kind: 'ring', x: 63, y: 30, name: 'Vòng linh khí', questId: 'q19' },
    { id: 'ring4', kind: 'ring', x: 66, y: 46, name: 'Vòng linh khí', questId: 'q19' },
    { id: 'ring5', kind: 'ring', x: 45, y: 49, name: 'Vòng linh khí', questId: 'q19' },
    { id: 'stele_ma', kind: 'stele', x: 188, y: 20, name: 'Bia ma văn', questId: 'q20' },
    {
      id: 's_daochim',
      kind: 'chest',
      x: 23,
      y: 63,
      name: 'Rương dưới biển mây',
      secret: {
        title: 'Đảo chìm',
        text: 'Dưới lớp mây dày có một hòn đảo không ai đặt tên. Giờ thì nó thuộc về ngươi.',
        stones: 14,
        itemTier: 3,
      },
    },
    {
      id: 's_dinhtroi',
      kind: 'stele',
      x: 12,
      y: 14,
      name: 'Bia Cửu Thiên',
      secret: {
        title: 'Nấc thang thứ nhất',
        text: '"Chín tầng trời, chín lần hỏi. Người qua được tầng cuối không còn là người, cũng chẳng phải tiên."',
        stones: 14,
        gold: 600,
      },
    },
    {
      id: 's_daodieu',
      kind: 'chest',
      x: 122,
      y: 63,
      name: 'Hòm của người thả diều',
      secret: {
        title: 'Đảo thả diều',
        text: 'Một con diều giấy buộc vào mỏm đá, dây vẫn căng. Ai đó từng đứng đây, chờ người dưới đất ngẩng lên.',
        stones: 14,
        itemTier: 3,
      },
    },
  ],
  spawns: [
    { mob: 'van_hac', x0: 30, x1: 41, y: 44, count: 4 },
    { mob: 'van_hac', x0: 50, x1: 63, y: 52, count: 4 },
    { mob: 'van_hac', x0: 48, x1: 57, y: 33, count: 2 },
    { mob: 'van_hac', x0: 72, x1: 83, y: 24, count: 4 },
    { mob: 'van_hac', x0: 93, x1: 104, y: 30, count: 4 },
    { mob: 'van_hac', x0: 114, x1: 124, y: 23, count: 3 },
    { mob: 'van_hac', x0: 135, x1: 144, y: 34, count: 3 },
    { mob: 'thach_linh', x0: 71, x1: 85, y: 42, count: 4 },
    { mob: 'thach_linh', x0: 95, x1: 109, y: 54, count: 4 },
    { mob: 'thach_linh', x0: 113, x1: 129, y: 43, count: 4 },
    { mob: 'thach_linh', x0: 137, x1: 147, y: 54, count: 3 },
    { mob: 'thach_linh', x0: 154, x1: 168, y: 48, count: 4 },
    { mob: 'thach_linh', x0: 156, x1: 168, y: 32, count: 4 },
    { mob: 'thach_linh', x0: 186, x1: 193, y: 42, count: 1, leader: true },
  ],
};
