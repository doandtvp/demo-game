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
          linesFor: {
            cam: [
              'Đàn bảy dây. Sáu dây để gảy, một dây để nhịn. Ngươi chưa biết dây nào đâu.',
              'Sư huynh ta gảy đàn, ta múa kiếm. Hàng xóm chỉ sang mắng mình ta.',
            ],
          },
        },
        {
          from: 'q29',
          lines: [
            'Cổ Chiến Trường không thiếu kiếm gãy. Đừng để có thêm một thanh.',
            'Luyện một vạn lần rồi hẵng hỏi ta lần thứ nhất.',
          ],
          linesFor: {
            cam: [
              'Dưới đó nhiều người chưa ngủ được. Gảy cho họ một khúc, khẽ thôi.',
              'Dây đứt thì thay. Đừng thay bằng tóc, sư huynh ta thử rồi.',
            ],
          },
        },
        {
          from: 'q36+',
          lines: [
            'Mang bốn mảnh ngọc mà bước chân vẫn nhẹ. Khá.',
            'Muốn kết đan thì trước hết phải ngủ cho đủ. Ta nói thật.',
          ],
          linesFor: {
            cam: [
              'Đêm qua ngươi gảy đàn, cả tông ngủ quên giờ luyện kiếm. Ta không phạt. Lần này thôi.',
              'Muốn kết đan thì phải nghe được tiếng của chính mình. Nghe xong đừng cãi lại nó.',
            ],
          },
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
          linesFor: {
            anh: [
              'Đứng sau lưng ta bao lâu rồi? Ra trước mặt mà nói, trà nguội hết.',
              'Bóng của ngươi dài hơn người. Chiều tà thì được, giữa trưa thì phải sửa.',
            ],
          },
        },
        {
          from: 'q29',
          lines: [
            'Lửa ở chiến trường cũ không tắt vì nước. Nó tắt khi có người nhớ tên nó.',
            'Pháp không nằm trong sách. Sách chỉ để kê chân bàn cho khỏi lệch.',
          ],
          linesFor: {
            anh: [
              'Lính chết ở đó ai cũng bị đâm trước ngực. Không ai kịp quay lưng. Nhớ lấy.',
              'Nguyệt nha vốn là đôi móng ngựa rèn hỏng. Tổ sư ngươi tiếc của, thành ra có phái này.',
            ],
          },
        },
        {
          from: 'q36+',
          lines: [
            'Dập được trăng mà áo không cháy. Vạn Pháp Cốc nở mày nở mặt.',
            'Kim Đan không phải viên thuốc. Đừng hỏi mua của Tô Linh.',
          ],
          linesFor: {
            anh: [
              'Lần này ngươi đi cửa chính. Cả cốc giật mình.',
              'Kết đan thì trong người có ánh sáng. Tập sống chung với nó đi, trốn không được đâu.',
            ],
          },
        },
      ],
    },
  },
  hong_hoang: {
    name: 'Hồng Hoang Môn',
    master: {
      name: 'Man Tổ Thạch Kình',
      title: 'Môn chủ Hồng Hoang Môn',
      everyday: [
        {
          from: 'q1',
          lines: [
            'Hai tông kia dạy ngươi nghĩ. Ta dạy ngươi ăn no rồi hẵng nghĩ.',
            'Rìu để mở đường, cung để giữ đường. Thiếu cái nào cũng lạc.',
          ],
        },
        {
          from: 'q29',
          lines: [
            'Dưới Cổ Chiến Trường có xương của tổ sư ta. Đi qua thì bước nhẹ thôi.',
            'Đau thì kêu. Kêu xong thì đánh tiếp. Có gì mà xấu hổ.',
          ],
        },
        {
          from: 'q36+',
          lines: [
            'Ngươi về đủ tay đủ chân, ta thắng Vô Trần một con dê.',
            'Kết đan đau lắm. Nhưng ngươi quen đau rồi.',
          ],
        },
      ],
    },
  },
};
