/** Người ở Vọng Hải Trấn và trên Dạ Minh Đảo. */
import type { NpcId } from '../../core/types';
import type { NpcInfo } from './npc-types';

export const SEA_NPCS = {
  hai_ba: {
    name: 'Hải Bà',
    title: 'Chủ quán trọ',
    everyday: [
      {
        from: 'q1',
        lines: [
          'Quán còn mười phòng trống. Phòng nào cũng nhìn ra biển, phòng nào cũng treo rèm dày.',
          'Hồi Xuân Đan, Tụ Khí Đan, cá khô. Hai thứ đầu bán, thứ ba cho.',
        ],
      },
      {
        from: 'q39+',
        lines: [
          'Ta vẫn để cửa. Gió vào thì kệ gió.',
          'Thằng cả nhà ta hay cười to lắm. Ngoài đảo có ai cười to thì để ý giúp ta.',
        ],
      },
      {
        from: 'q42+',
        lines: [
          'Khách bước vào mà ngọn đèn trên quầy cháy thẳng hẳn lên. Kết đan rồi phải không?',
          'Đêm qua cái đèn ngoài đảo nháy một cái. Mười mấy năm nay ta mới thấy nó chớp mắt.',
        ],
      },
      {
        from: 'q46',
        lines: [
          'Nó bảo hết dầu lâu rồi à? ...Ta biết mà. Ta vẫn để cửa thôi.',
          'Tối nay ta nấu dư một bát. Lỡ có đứa nào bơi về.',
        ],
      },
      {
        from: 'q52+',
        lines: [
          'Sáng nay cả trấn ra bờ biển đứng. Không ai nói gì, chỉ đứng thôi.',
          'Rèm trong quán ta tháo hết rồi. Giặt một thể.',
        ],
      },
    ],
  },
  lo_tam: {
    name: 'Lò Tám',
    title: 'Thợ rèn mỏ neo',
    everyday: [
      {
        from: 'q1',
        lines: [
          'Nhà ta tám anh em, ta thứ tám. Bảy ông kia đi biển, có mỗi ta sợ nước.',
          'Kiếm với mỏ neo khác gì nhau đâu. Đều để khỏi trôi cả.',
        ],
      },
      {
        from: 'q43+',
        lines: [
          'Mỏ neo Phúc Lộc là ta rèn đấy. Nó mà gãy thì ta bỏ nghề.',
          'Mai Ngao Đảo đem mài ra thì thành cái gì nhỉ? Thử không?',
        ],
      },
      {
        from: 'q45+',
        lines: [
          'Ta chèo thuyền rồi đấy nhé. Mắt nhắm, nhưng mà chèo.',
          'Muốn qua bão nữa thì bảo ta. Tay ta hết run rồi, giờ tới chân.',
        ],
      },
    ],
  },
  ca_loc: {
    name: 'Cả Lộc',
    title: 'Lái tàu Phúc Lộc',
    everyday: [
      {
        from: 'q1',
        lines: ['Đừng nhìn lên! Nhìn xuống chân.', 'Nói chuyện với ta đi. Chuyện gì cũng được, miễn đừng ru.'],
      },
      {
        from: 'q48',
        lines: [
          'Nửa đêm có đứa dậy hỏi cơm. Ba năm rồi mới nghe ai kêu đói, mừng muốn khóc.',
          'Trói mãi thành quen. Cởi ra lại thấy trống lưng.',
        ],
      },
      {
        from: 'q52+',
        lines: [
          'Ta ngủ được một giấc. Trói ngủ, nhưng mà ngủ.',
          'Mai ta về. Ngươi đi trước thì đừng kể, để ta tự gõ cửa.',
        ],
      },
    ],
  },
  tham_suong: {
    name: 'Thẩm Sương',
    title: 'Thầy thuốc trên đảo',
    everyday: [
      {
        from: 'q1',
        lines: [
          'Nói nhỏ thôi. Họ ngủ đủ rồi nhưng ta thì chưa.',
          'Đan ta tự nấu, đắng hơn của con bé nhà ta. Đắng thì mới nhớ mà uống.',
        ],
      },
      {
        from: 'q49',
        lines: [
          'Có mười hai người trở mình. Ba năm nay đêm nào cũng nằm yên như gỗ, giờ mới thấy họ trở mình.',
          'Con bé còn hát ru không? Dở thì đúng là con ta rồi.',
        ],
      },
      {
        from: 'q52+',
        lines: [
          'Ông lão ngủ rồi. Ta bắt mạch thử, đều lắm. Cứ để ông ấy ngủ.',
          'Trong bụng cá có thêm trăm rưởi người nữa. Ta đi mượn thêm chiếu.',
        ],
      },
    ],
  },
  giu_den: {
    name: 'Lão Giữ Đèn',
    title: 'Người giữ hải đăng Dạ Minh',
    everyday: [
      {
        from: 'q1',
        lines: ['Ngươi đi khẽ thôi, đừng làm ngọn đèn giật mình.', 'Mấy giờ rồi? Đừng nói. Biết giờ là buồn ngủ ngay.'],
      },
      {
        from: 'q50+',
        lines: [
          'Lên giữ đèn cùng ta không? Có trà. Trà pha từ hôm nọ, nhưng có trà.',
          'Ta kể chuyện này bao giờ chưa? Rồi à? Thế để ta kể lại.',
        ],
      },
      {
        from: 'q52+',
        lines: ['Khò... Dầu... đủ... khò...', 'Ông lão ngủ, tay vẫn khum như đang che gió cho ngọn đèn.'],
      },
    ],
  },
} satisfies Partial<Record<NpcId, NpcInfo>>;
