import { SOLID } from '../../core/physics';
import type { MapDef } from './map-types';
import { TileMapBuilder } from './tile-map-builder';

const tiles = new TileMapBuilder(224, 44, SOLID)
  .carve(2, 24, 40, 33)
  .carve(36, 28, 70, 39)
  .carve(60, 14, 140, 27)
  .carve(62, 14, 70, 39)
  .carve(134, 20, 190, 39)
  .carve(190, 26, 221, 39)
  .carve(71, 36, 114, 39)
  .carve(20, 5, 64, 15)
  .platforms(
    [37, 37, 5],
    [14, 31, 4],
    [46, 37, 4],
    [50, 34, 6],
    [63, 37, 4],
    [67, 34, 4],
    [63, 31, 4],
    [62, 28, 9],
    [114, 25, 5],
    [120, 25, 5],
    [125, 22, 6],
    [68, 23, 4],
    [74, 18, 5],
    [66, 17, 4],
    [30, 12, 5],
    [44, 12, 5],
    [61, 18, 3],
    [136, 31, 5],
    [142, 34, 5],
    [136, 37, 5],
    [134, 28, 3],
    [197, 36, 5],
    [210, 36, 5],
  )
  .fill(83, 26, 92, 27)
  .fill(100, 25, 109, 27)
  .fill(151, 37, 160, 39)
  .fill(168, 37, 178, 39)
  .platforms(
    [82, 22, 6],
    [91, 19, 7],
    [101, 21, 6],
    [104, 17, 6],
    [149, 33, 6],
    [157, 30, 7],
    [166, 33, 5],
    [172, 29, 8],
    [181, 37, 5],
  ).map;

export const hacPhong: MapDef = {
  id: 'hac_phong',
  name: 'Hắc Phong Động',
  subtitle: 'Nơi gió không bao giờ ngủ',
  levels: [7, 10],
  theme: 'cave',
  entrance: { x: 5, y: 34 },
  tiles: tiles,
  portals: [{ x: 3, y: 34, to: 'truc_lam', toX: 207, toY: 36 }],
  npcs: [],
  props: [
    { id: 'board_hp', kind: 'board', x: 9, y: 34, name: 'Bảng treo thưởng' },
    { id: 'lamp1', kind: 'lamp', x: 15, y: 31, name: 'Linh đăng', questId: 'q13' },
    { id: 'lamp2', kind: 'lamp', x: 53, y: 34, name: 'Linh đăng', questId: 'q13' },
    { id: 'lamp3', kind: 'lamp', x: 128, y: 22, name: 'Linh đăng', questId: 'q13' },
    {
      id: 's_hocda',
      kind: 'chest',
      x: 112,
      y: 40,
      name: 'Hòm sắt gỉ',
      secret: {
        title: 'Hốc đá cuối hang',
        text: 'Đồ tiếp tế của một đội thợ săn. Lá thư dở dang: "Có người áo đỏ đã vào hang trước chúng ta..."',
        stones: 8,
        hpPotions: 5,
      },
    },
    {
      id: 's_gacxep',
      kind: 'stele',
      x: 76,
      y: 18,
      name: 'Bích họa',
      secret: {
        title: 'Bích họa trên gác đá',
        text: 'Bức vẽ chín tầng trời, tầng cuối bị cào nát. Dưới chân tranh là dấu tay còn mới.',
        stones: 10,
        gold: 400,
      },
    },
    {
      id: 's_vetcao',
      kind: 'stele',
      x: 175,
      y: 29,
      name: 'Vách đá đầy vết cào',
      secret: {
        title: 'Chín vết cào',
        text: 'Vết sau nông hơn vết trước, vết nào cũng hướng ra cửa hang. Con sói này không canh hang. Nó đang tìm đường ra.',
        stones: 10,
        gold: 350,
      },
    },
  ],
  spawns: [
    { mob: 'hac_bien', x0: 12, x1: 34, y: 34, count: 6 },
    { mob: 'hac_bien', x0: 44, x1: 60, y: 40, count: 6 },
    { mob: 'hac_lang', x0: 72, x1: 81, y: 28, count: 3 },
    { mob: 'hac_lang', x0: 83, x1: 92, y: 26, count: 2 },
    { mob: 'hac_lang', x0: 100, x1: 109, y: 25, count: 3 },
    { mob: 'hac_lang', x0: 111, x1: 132, y: 28, count: 5 },
    { mob: 'hac_lang', x0: 74, x1: 108, y: 40, count: 5 },
    { mob: 'hac_lang', x0: 135, x1: 150, y: 40, count: 4 },
    { mob: 'hac_bien', x0: 151, x1: 160, y: 37, count: 3 },
    { mob: 'hac_lang', x0: 168, x1: 178, y: 37, count: 2 },
    { mob: 'hac_bien', x0: 172, x1: 179, y: 29, count: 2 },
    { mob: 'hac_bien', x0: 50, x1: 59, y: 16, count: 2 },
    { mob: 'hac_bien', x0: 28, x1: 48, y: 16, count: 1, leader: true },
    { mob: 'lang_vuong', x0: 205, x1: 207, y: 40, count: 1, questId: 'q16' },
  ],
  arena: { x0: 192, x1: 221, y: 40 },
};
