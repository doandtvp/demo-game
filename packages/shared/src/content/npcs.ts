/** Nhân vật trong truyện. */
import type { ClassId, NpcId } from '../core/types';

export const NPCS: Record<NpcId, { name: string; title: string; idle: string[] }> = {
  moc_lao: {
    name: 'Mộc Lão',
    title: 'Trưởng thôn',
    idle: [
      'Thanh Vân Thôn nhỏ thôi, nhưng gió ở đây chưa từng đổi mùi... cho tới mùa thu này.',
      'Đi đường cẩn thận. Mệt thì về, lúc nào cũng có trà nóng.',
    ],
  },
  to_linh: {
    name: 'Tô Linh',
    title: 'Dược sư',
    idle: ['Đan dược chỉ cứu người còn muốn sống. Đừng liều quá.', 'Ta có Hồi Xuân Đan và Tụ Khí Đan. Cần gì cứ nói.'],
  },
  dai_nguu: {
    name: 'Thiết Đại Ngưu',
    title: 'Thợ luyện khí',
    idle: [
      'Sắt cũng như người, không qua lửa thì mãi là cục đá!',
      'Đồ thừa cứ đem đây, ta phân giải thành tinh thạch cho.',
    ],
  },
  truc_ong: {
    name: 'Trúc Ông',
    title: 'Ẩn sĩ rừng trúc',
    idle: [
      'Trúc cong mà không gãy, vì ruột nó rỗng. Người tu hành cũng nên như thế.',
      'Chỗ cao thường có thứ hay. Kẻ lười không bao giờ biết.',
    ],
  },
  lang_van: {
    name: 'Lăng Vân',
    title: 'Sứ giả tiên môn',
    idle: [
      'Đường tu dài lắm. Đi được một bước là hơn người đứng nhìn cả đời.',
      'Trời không diệt ai, trời chỉ hỏi: ngươi đã sẵn sàng chưa?',
    ],
  },
  su_ton: {
    name: 'Kiếm Tôn Vô Trần',
    title: 'Tông chủ Thiên Kiếm Tông',
    idle: ['Kiếm nặng ở tay, nhẹ ở lòng. Ngươi đang cầm ngược.', 'Luyện một vạn lần rồi hẵng hỏi ta lần thứ nhất.'],
  },
  lam_tich: {
    name: 'Lâm Tịch',
    title: 'Chấp sự bí cảnh',
    idle: [
      'Bí cảnh mỗi ngày mở cho mỗi người hai lượt. Đi cùng nhau thì đỡ sợ hơn.',
      'Ta giữ sổ vào ra. Cột "ra" lúc nào cũng ngắn hơn cột "vào" một chút.',
    ],
  },
  hoa_lao: {
    name: 'Hỏa Lão',
    title: 'Khí sư tiên môn',
    idle: [
      'Đại Ngưu là đồ đệ ta đấy. Nó có kể ta hay mắng không?',
      'Lò này cháy ba trăm năm chưa tắt. Ta mà tắt trước nó thì xấu hổ lắm.',
    ],
  },
  to_moc: {
    name: 'Tô Mộc',
    title: 'Người áo đỏ',
    idle: ['Đừng gọi tên ta ở đây. Vách đá cũng có tai.', 'Con bé... có còn hay cáu lúc sắc thuốc không?'],
  },
};

/** Sư tôn của mỗi đạo tu là một người khác nhau, dùng chung mã su_ton. */
const PHAP_TU_MASTER = {
  name: 'Diệu Huyền Chân Quân',
  title: 'Cốc chủ Vạn Pháp Cốc',
  idle: [
    'Pháp không nằm trong sách. Sách chỉ để kê chân bàn cho khỏi lệch.',
    'Lửa, băng, sấm, gió. Ngươi hỏi cái nào mạnh nhất? Cái nào đúng lúc nhất.',
  ],
};

export const npcInfo = (id: NpcId, classId: ClassId) =>
  id === 'su_ton' && classId === 'phap' ? PHAP_TU_MASTER : NPCS[id];
