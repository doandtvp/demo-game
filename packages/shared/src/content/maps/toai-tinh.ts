import type { MapDef } from './map-types';
import { TileMapBuilder } from './tile-map-builder';

/** Nửa trái là bãi cạn đi bộ được, nửa phải là nước sâu: cột đá đứng cách nhau quá sức nhảy, phải ngự kiếm. */
const tiles = new TileMapBuilder(250, 56)
  .fill(0, 44, 110, 55)
  .fill(0, 42, 16, 43)
  .fill(29, 41, 36, 43)
  .fill(50, 42, 57, 43)
  .fill(78, 41, 85, 43)
  .fill(91, 40, 99, 43)
  .platforms([38, 40, 9], [42, 36, 7], [60, 40, 6], [66, 37, 9], [64, 33, 7], [102, 40, 8], [105, 36, 6], [21, 38, 6])
  .fill(126, 43, 144, 55)
  .platforms([131, 39, 8])
  .fill(162, 44, 196, 55)
  .platforms([164, 41, 6], [176, 41, 6], [188, 41, 6], [181, 37, 7])
  .fill(209, 43, 226, 55)
  .platforms([213, 39, 7])
  .fill(236, 42, 249, 55)
  .islands([133, 30, 16], [152, 35, 11], [168, 26, 18], [204, 31, 17], [118, 21, 10], [224, 24, 13]).map;

export const toaiTinh: MapDef = {
  id: 'toai_tinh',
  name: 'Toái Tinh Hải',
  subtitle: 'Sao vỡ rơi xuống đây, đêm vẫn còn sáng',
  levels: [21, 23],
  theme: 'sea',
  seaLevel: 43.4,
  flyFromRealm: 2,
  entrance: { x: 7, y: 42 },
  tiles: tiles,
  portals: [
    { x: 3, y: 42, to: 'vong_hai', toX: 115, toY: 28 },
    {
      x: 247,
      y: 42,
      to: 'da_minh',
      toX: 7,
      toY: 94,
      requiredQuest: 'q46',
      lockedText: 'Phía trước là vùng bão chưa bao giờ tan. Phải có người chở tới mép bão.',
    },
  ],
  npcs: [],
  props: [
    { id: 'board_tt', kind: 'board', x: 12, y: 42, name: 'Bảng treo thưởng' },
    { id: 'altar_tt', kind: 'altar', x: 95, y: 40, name: 'Bệ đá giữa sóng' },
    { id: 'nhatky1', kind: 'logbook', x: 45, y: 36, name: 'Nhật ký tàu Hồng Nhạn', questId: 'q39' },
    { id: 'nhatky2', kind: 'logbook', x: 71, y: 37, name: 'Nhật ký tàu Phúc Lộc', questId: 'q39' },
    { id: 'nhatky3', kind: 'logbook', x: 108, y: 36, name: 'Nhật ký tàu Bình An', questId: 'q39' },
    { id: 'thuoc1', kind: 'coral', x: 32, y: 41, name: 'San hô máu', questId: 'q40' },
    { id: 'thuoc2', kind: 'coral', x: 82, y: 41, name: 'Rong đèn', questId: 'q40' },
    { id: 'thuoc3', kind: 'coral', x: 23, y: 38, name: 'Muối sao', questId: 'q40' },
    {
      id: 's_chaithu',
      kind: 'chest',
      x: 67,
      y: 33,
      name: 'Hòm buộc vào cột buồm',
      secret: {
        title: 'Lá thư trong chai',
        text: '"Ai nhặt được thì đưa giúp cho vợ tôi ở Vọng Hải. Bảo nàng tôi vẫn thức. Tôi không ngủ. Tôi chỉ nhắm mắt."',
        stones: 22,
        itemTier: 6,
      },
    },
    {
      id: 's_saochu',
      kind: 'stele',
      x: 122,
      y: 21,
      name: 'Mảnh sao có chữ',
      secret: {
        title: 'Mảnh sao có chữ',
        text: 'Mặt trong mảnh sao khắc những dòng rất nhỏ, như có ai từng sống trên đó: "Hôm nay sàn nhà lại nghiêng thêm một chút."',
        stones: 22,
        gold: 2200,
      },
    },
    {
      id: 's_dongdo',
      kind: 'chest',
      x: 245,
      y: 42,
      name: 'Rương dạt bờ đông',
      secret: {
        title: 'Rương dạt bờ đông',
        text: 'Quần áo trẻ con gấp vuông vắn, còn nguyên mùi nắng. Người gửi nghĩ đứa bé lớn chậm hơn quãng đường.',
        stones: 22,
        itemTier: 6,
      },
    },
  ],
  spawns: [
    { mob: 'toai_giap_giai', x0: 19, x1: 27, y: 44, count: 3 },
    { mob: 'toai_giap_giai', x0: 38, x1: 48, y: 44, count: 4 },
    { mob: 'toai_giap_giai', x0: 51, x1: 56, y: 42, count: 2 },
    { mob: 'toai_giap_giai', x0: 59, x1: 75, y: 44, count: 5 },
    { mob: 'toai_giap_giai', x0: 101, x1: 109, y: 44, count: 4 },
    { mob: 'toai_giap_giai', x0: 128, x1: 142, y: 43, count: 4 },
    { mob: 'toai_giap_giai', x0: 211, x1: 224, y: 43, count: 3 },
    { mob: 'kiem_ngu', x0: 134, x1: 147, y: 30, count: 4 },
    { mob: 'kiem_ngu', x0: 153, x1: 161, y: 35, count: 3 },
    { mob: 'kiem_ngu', x0: 169, x1: 184, y: 26, count: 4 },
    { mob: 'kiem_ngu', x0: 205, x1: 219, y: 31, count: 4 },
    { mob: 'kiem_ngu', x0: 225, x1: 235, y: 24, count: 3 },
    { mob: 'kiem_ngu', x0: 238, x1: 246, y: 42, count: 2 },
    { mob: 'ngao_dao', x0: 166, x1: 192, y: 44, count: 1, leader: true },
  ],
  storm: [
    { x: 23, y: 44 },
    { x: 43, y: 44 },
    { x: 54, y: 42 },
    { x: 68, y: 44 },
    { x: 81, y: 41 },
    { x: 105, y: 44 },
    { x: 118, y: 45 },
    { x: 135, y: 43 },
    { x: 153, y: 45 },
    { x: 202, y: 45 },
    { x: 217, y: 43 },
    { x: 231, y: 45 },
  ],
};
