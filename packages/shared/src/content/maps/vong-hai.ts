import type { MapDef } from './map-types';
import { TileMapBuilder } from './tile-map-builder';

const tiles = new TileMapBuilder(124, 36)
  .fill(0, 28, 88, 35)
  .fill(0, 20, 18, 27)
  .fill(19, 22, 23, 27)
  .fill(24, 24, 28, 27)
  .fill(29, 26, 33, 27)
  .fill(89, 32, 123, 35)
  .fill(103, 30, 106, 31)
  .platforms([89, 28, 35], [40, 23, 8], [44, 19, 6], [68, 23, 8], [95, 24, 5], [112, 24, 5]).map;

/** Cảng cá đứng giữa đất liền và biển sao vỡ: chỗ nghỉ chân của ba chương Kim Đan. */
export const vongHai: MapDef = {
  id: 'vong_hai',
  name: 'Vọng Hải Trấn',
  subtitle: 'Thuyền kéo hết lên bãi, lưới phơi đã mục',
  levels: [20, 20],
  theme: 'harbor',
  safe: true,
  seaLevel: 31,
  entrance: { x: 7, y: 20 },
  tiles: tiles,
  portals: [
    { x: 3, y: 20, to: 'co_chien', toX: 203, toY: 36 },
    {
      x: 119,
      y: 28,
      to: 'toai_tinh',
      toX: 7,
      toY: 42,
      requiredQuest: 'q39+',
      lockedText: 'Hải Bà gọi giật lại: "Chưa hỏi ta câu nào mà đã đòi xuống bãi à?"',
    },
  ],
  npcs: [
    { id: 'hai_ba', x: 46, y: 28 },
    { id: 'lo_tam', x: 79, y: 28 },
    { id: 'su_ton', x: 61, y: 28, sect: 'thien_kiem', from: 'q41', until: 'q44' },
    { id: 'su_ton', x: 61, y: 28, sect: 'van_phap', from: 'q41', until: 'q44' },
    { id: 'su_ton', x: 61, y: 28, sect: 'hong_hoang', from: 'q41', until: 'q44' },
  ],
  props: [
    { id: 'board_vht', kind: 'board', x: 55, y: 28, name: 'Bảng treo thưởng' },
    {
      id: 's_cotbuom',
      kind: 'chest',
      x: 97,
      y: 24,
      name: 'Hòm của người gác bến',
      secret: {
        title: 'Hòm của người gác bến',
        text: 'Trong hòm là một xấp thẻ tre, mỗi thẻ khắc tên một con thuyền. Thẻ nào cũng có chữ "đi". Chưa thẻ nào có chữ "về".',
        stones: 18,
        gold: 1500,
      },
    },
    {
      id: 's_nocquan',
      kind: 'stele',
      x: 46,
      y: 19,
      name: 'Bia cầu gió',
      secret: {
        title: 'Lời khấn trên nóc quán',
        text: '"Xin gió đừng to. Nếu phải to thì xin thổi về phía bờ." Nét chữ của nhiều người, chồng lên nhau.',
        stones: 18,
        itemTier: 5,
      },
    },
  ],
  spawns: [{ mob: 'moc_nhan', x0: 66, x1: 67, y: 28, count: 1 }],
  houses: [
    { x: 41, y: 28, w: 11, kind: 6 },
    { x: 74, y: 28, w: 12, kind: 7 },
    { x: 31, y: 28, w: 7, kind: 8 },
  ],
};
