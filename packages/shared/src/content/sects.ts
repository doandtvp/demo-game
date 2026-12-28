/** Tông môn và sư tôn. Nhiều phái có thể chung một tông môn. */
import type { SectId } from '../core/types';
import type { NpcInfo } from './npcs/npc-types';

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
        {
          from: 'q41',
          lines: [
            'Biển rộng thế này, vung kiếm chẳng trúng ai. Dễ chịu thật.',
            'Kết đan cũng như tra kiếm vào vỏ. Vội là đứt tay.',
          ],
          linesFor: {
            cam: [
              'Sóng ở đây lạc nhịp. Ngươi nghe ra không? Phía hòn đảo có ai đang đệm theo.',
              'Kết đan rồi hẵng thay dây mới. Dây cũ biết tính ngươi hơn.',
            ],
          },
        },
        {
          from: 'q44',
          lines: [
            'Kim Đan rồi thì kiếm nặng gấp đôi, vì giờ có thứ để mà giữ.',
            'Hôm ở bến ta mua hai cân cá khô. Đừng kể với đệ tử trong tông.',
          ],
          linesFor: {
            cam: [
              'Đàn của ngươi giờ có tiếng ngân. Tiếng ấy là của viên đan, đừng tranh công.',
              'Tiếng sáo với tiếng đàn vốn là bạn. Gặp tiếng sáo nào không thích đàn thì phải cẩn thận.',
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
        {
          from: 'q41',
          lines: [
            'Muối, gió, nước, lửa đèn. Ở đây học pháp nhanh hơn trong cốc.',
            'Ta đếm được bốn mươi bảy con sóng rồi. Con nào cũng quên mang theo lý do.',
          ],
          linesFor: {
            anh: [
              'Ngươi đứng trong bóng cột buồm từ nãy tới giờ. Nắng dời đi rồi kìa.',
              'Ánh đèn ngoài đảo không đổ bóng. Ta không thích thứ gì không đổ bóng.',
            ],
          },
        },
        {
          from: 'q44',
          lines: [
            'Viên đan của ngươi kêu khe khẽ lúc trời sắp mưa. Bình thường thôi, của ta còn hát.',
            'Pháp không nằm trong sách. Sách chỉ để kê chân bàn cho khỏi lệch.',
          ],
          linesFor: {
            anh: [
              'Trong ngực có đan mà vẫn giấu được bóng. Tổ sư ngươi phải bật dậy vỗ tay.',
              'Nguyệt nha vốn là đôi móng ngựa rèn hỏng. Tổ sư ngươi tiếc của, thành ra có phái này.',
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
        {
          from: 'q41',
          lines: [
            'Gió này mà phơi thịt thì tuyệt. Ta phơi rồi, treo sau quán Hải Bà.',
            'Kết đan cũng như vác đá lên núi. Đừng dừng giữa chừng, dừng là nó lăn xuống.',
          ],
        },
        {
          from: 'q44',
          lines: [
            'Kim Đan rồi à? Vác thử tảng đá trước cửa xem. Không phải để luyện, nó chắn lối đi.',
            'Đau thì kêu. Kêu xong thì đánh tiếp. Có gì mà xấu hổ.',
          ],
        },
      ],
    },
  },
};
