/** Tông môn và sư tôn. Nhiều phái có thể chung một tông môn. */
import type { SectId } from '../core/types';
import type { NpcInfo } from './npcs';

export const SECTS: Record<SectId, { name: string; master: NpcInfo }> = {
  thien_kiem: {
    name: 'Thiên Kiếm Tông',
    master: {
      name: 'Kiếm Tôn Vô Trần',
      title: 'Tông chủ Thiên Kiếm Tông',
      everyday: [
        {
          from: 'q1',
          lines: [
            'Kiếm nặng ở tay, nhẹ ở lòng. Ngươi đang cầm ngược.',
            'Luyện một vạn lần rồi hẵng hỏi ta lần thứ nhất.',
          ],
        },
        {
          from: 'q29',
          lines: [
            'Cổ Chiến Trường không thiếu kiếm gãy. Đừng để có thêm một thanh.',
            'Luyện một vạn lần rồi hẵng hỏi ta lần thứ nhất.',
          ],
        },
        {
          from: 'q36+',
          lines: [
            'Mang bốn mảnh ngọc mà bước chân vẫn nhẹ. Khá.',
            'Muốn kết đan thì trước hết phải ngủ cho đủ. Ta nói thật.',
          ],
        },
      ],
    },
  },
  van_phap: {
    name: 'Vạn Pháp Cốc',
    master: {
      name: 'Diệu Huyền Chân Quân',
      title: 'Cốc chủ Vạn Pháp Cốc',
      everyday: [
        {
          from: 'q1',
          lines: [
            'Pháp không nằm trong sách. Sách chỉ để kê chân bàn cho khỏi lệch.',
            'Lửa, băng, sấm, gió. Ngươi hỏi cái nào mạnh nhất? Cái nào đúng lúc nhất.',
          ],
        },
        {
          from: 'q29',
          lines: [
            'Lửa ở chiến trường cũ không tắt vì nước. Nó tắt khi có người nhớ tên nó.',
            'Pháp không nằm trong sách. Sách chỉ để kê chân bàn cho khỏi lệch.',
          ],
        },
        {
          from: 'q36+',
          lines: [
            'Dập được trăng mà áo không cháy. Vạn Pháp Cốc nở mày nở mặt.',
            'Kim Đan không phải viên thuốc. Đừng hỏi mua của Tô Linh.',
          ],
        },
      ],
    },
  },
};
