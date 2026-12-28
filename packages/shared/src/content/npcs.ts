/** Nhân vật trong truyện: tên, vai và câu nói thường ngày. */
import type { ClassId, NpcId } from '../core/types';
import { CLASSES } from './classes/classes';
import { SECTS } from './sects';

/** Câu nói thường ngày kể từ một mốc truyện. Mốc viết như trong map-types.ts: 'q18' là từ lúc mở ra, 'q18+' là từ lúc đã nhận. */
export interface EverydayLines {
  from: string;
  lines: string[];
  /** Câu riêng cho đệ tử phái này, thay cho câu chung. */
  linesFor?: Partial<Record<ClassId, string[]>>;
}
export interface NpcInfo {
  name: string;
  title: string;
  /** Xếp theo thứ tự truyện, mốc đầu luôn là 'q1'. */
  everyday: EverydayLines[];
}

/** Những người mở lò luyện khí, xếp theo thứ tự gặp trong truyện. */
export const SMITHS: NpcId[] = ['dai_nguu', 'hoa_lao', 'lo_tam'];

const SCRAP_LINE = 'Đồ thừa cứ đem đây, ta phân giải thành tinh thạch cho.';

/** Mọi người trừ sư tôn: sư tôn nằm trong bảng tông môn ở sects.ts. */
export const NPCS: Record<Exclude<NpcId, 'su_ton'>, NpcInfo> = {
  moc_lao: {
    name: 'Mộc Lão',
    title: 'Trưởng thôn',
    everyday: [
      {
        from: 'q1',
        lines: [
          'Thanh Vân Thôn nhỏ thôi, nhưng gió ở đây chưa từng đổi mùi... cho tới mùa thu này.',
          'Đi đường cẩn thận. Mệt thì về, lúc nào cũng có trà nóng.',
        ],
      },
      {
        from: 'q8',
        lines: [
          'Đêm qua sương xuống tới tận miệng giếng. Ta chưa thấy thế bao giờ.',
          'Trúc Ông với ta từng thi leo trúc. Ta thua, nhưng kể cho lũ trẻ thì ta kể khác.',
        ],
      },
      {
        from: 'q13',
        lines: [
          'Tiếng sói nghe gần hơn rồi. Ta dặn trẻ con tối đừng ra ngoài.',
          'Con gầy đi đấy. Ăn chút gì rồi hẵng đi.',
        ],
      },
      {
        from: 'q17',
        lines: [
          'Giếng trong lại rồi. Lũ trẻ đã dám ra bờ ruộng chơi.',
          'Vị khách từ trên trời xuống ấy uống hết ba ấm trà của ta.',
        ],
      },
      {
        from: 'q24',
        lines: [
          'Con Linh lên núi, nó gửi lại ta tủ thuốc. Ta bán giúp, nó dặn giá nào ta giữ giá ấy.',
          'Về chơi đấy à? Trà vẫn nóng.',
        ],
      },
      {
        from: 'q29',
        lines: [
          'Đêm nay trăng hơi đỏ. Hay tại mắt ta già rồi.',
          'Thuốc của con Linh vẫn còn đây. Cầm thêm đi, đừng tiếc tiền.',
        ],
      },
      {
        from: 'q36+',
        lines: [
          'Nghe nói con Linh tìm được cha rồi. Tốt quá. Nhà ấy khổ đủ rồi.',
          'Dạo này con còn mơ thấy chín tầng trời không?',
        ],
      },
    ],
  },
  to_linh: {
    name: 'Tô Linh',
    title: 'Dược sư',
    everyday: [
      {
        from: 'q1',
        lines: [
          'Đan dược chỉ cứu người còn muốn sống. Đừng liều quá.',
          'Ta có Hồi Xuân Đan và Tụ Khí Đan. Cần gì cứ nói.',
        ],
      },
      {
        from: 'q8',
        lines: [
          'Người sốt đã bớt mê sảng. Thuốc cầm được, nhưng gốc bệnh vẫn ở trong rừng.',
          'Ta có Hồi Xuân Đan và Tụ Khí Đan. Cần gì cứ nói.',
        ],
      },
      {
        from: 'q13',
        lines: [
          'Thuốc giải của Trúc Ông đắng kinh khủng. Vậy mà ai uống cũng khỏi.',
          'Vào động thì mang dư đan vào. Đừng để ta phải đi tìm ngươi.',
        ],
      },
      {
        from: 'q17',
        lines: [
          'Trong thôn hết người ốm, ta tự nhiên thấy rảnh. Rảnh thì hay nghĩ ngợi.',
          'Nghe nói trên tiên môn có Dược Các. Ta hỏi cho biết thôi.',
        ],
      },
      {
        from: 'q24',
        lines: [
          'Dược Các có ba nghìn ngăn thuốc. Ta thuộc được bốn trăm rồi.',
          'Đan dược chỉ cứu người còn muốn sống. Đừng liều quá.',
        ],
      },
      {
        from: 'q29',
        lines: ['Đi Cổ Chiến Trường thì mang dư đan vào. Ta không đùa.', 'Áo đỏ... Đêm nào ta cũng đọc lại câu đó.'],
      },
      {
        from: 'q32',
        lines: [
          'Ta sắc thuốc sẵn, ngày nào cũng một ấm. Lỡ cha về.',
          'Ngươi gặp ông thì nói ta khỏe. Đừng nói ta khóc.',
        ],
      },
      {
        from: 'q36+',
        lines: [
          'Cha sắc thuốc vụng hơn ta rồi. Ấm nào ta cũng phải làm lại.',
          'Cha kể chuyện mẹ, kể được nửa câu lại thôi. Ta chờ được.',
        ],
      },
      {
        from: 'q38',
        lines: [
          'Tên mẹ ta là Thẩm Sương. Ngươi gặp ai biết hát ru mà hát dở thì hỏi thử xem.',
          'Biển thì gió to, mang dư đan vào. Rơi xuống nước là đan tan hết đấy.',
        ],
      },
    ],
  },
  dai_nguu: {
    name: 'Thiết Đại Ngưu',
    title: 'Thợ luyện khí',
    everyday: [
      { from: 'q1', lines: ['Sắt cũng như người, không qua lửa thì mãi là cục đá!', SCRAP_LINE] },
      { from: 'q8', lines: ['Vào rừng nhớ lau vũ khí, nhựa Trúc Yêu ăn mòn sắt đấy!', SCRAP_LINE] },
      { from: 'q13', lines: ['Da sói trong động cứng như đá. Rèn cho kỹ rồi hẵng đi!', SCRAP_LINE] },
      {
        from: 'q17',
        lines: [
          'Cả thôn nghe ta kể rồi: vũ khí hạ Lang Vương là lò này luyện!',
          'Lên núi gặp Hỏa Lão thì đừng nói ta còn giữ cái búa của ông ấy.',
        ],
      },
      { from: 'q24', lines: ['Hỏa Lão có nhắc ta không? Có mắng không? Còn mắng là còn nhớ!', SCRAP_LINE] },
      {
        from: 'q36+',
        lines: ['Nghe nói ngươi đánh rơi cả mặt trăng? Ngày xưa ta dạy ngươi luyện khí đấy nhé!', SCRAP_LINE],
      },
    ],
  },
  truc_ong: {
    name: 'Trúc Ông',
    title: 'Ẩn sĩ rừng trúc',
    everyday: [
      {
        from: 'q1',
        lines: [
          'Trúc cong mà không gãy, vì ruột nó rỗng. Người tu hành cũng nên như thế.',
          'Chỗ cao thường có thứ hay. Kẻ lười không bao giờ biết.',
        ],
      },
      {
        from: 'q13',
        lines: [
          'Khói trong động còn đen thì chim chưa về. Sáng nào ta cũng đếm.',
          'Chỗ cao thường có thứ hay. Kẻ lười không bao giờ biết.',
        ],
      },
      {
        from: 'q17',
        lines: [
          'Chim về rồi. Sáng nay ta đếm được mười bảy con.',
          'Trúc cong mà không gãy, vì ruột nó rỗng. Người tu hành cũng nên như thế.',
        ],
      },
      {
        from: 'q22',
        lines: [
          'Lâu lắm mới có người gọi được sấm xuống đài kia. Ta tỉnh cả ngủ.',
          'Biết bay rồi mà vẫn leo lên đây? Chân còn nhớ đường, tốt.',
        ],
      },
      { from: 'q36+', lines: ['Đêm trăng đỏ tắt, cả rừng trúc cùng reo. Ta biết ngay là ngươi.'] },
    ],
  },
  lang_van: {
    name: 'Lăng Vân',
    title: 'Sứ giả tiên môn',
    everyday: [
      {
        from: 'q1',
        lines: [
          'Đường tu dài lắm. Đi được một bước là hơn người đứng nhìn cả đời.',
          'Trời không diệt ai, trời chỉ hỏi: ngươi đã sẵn sàng chưa?',
        ],
      },
      {
        from: 'q19',
        lines: ['Bay không khó. Khó là đừng nhìn xuống.', 'Ta nợ tiền rượu cả ba tông. Ở trên này không ai đòi được.'],
      },
      {
        from: 'q22+',
        lines: [
          'Ba tông cãi nhau ba trăm năm, mà cổng thì vẫn dùng chung một cái.',
          'Đường tu dài lắm. Đi được một bước là hơn người đứng nhìn cả đời.',
        ],
      },
      {
        from: 'q29+',
        lines: [
          'Ở đây đừng gọi to. Không phải ai đang nằm cũng muốn bị đánh thức.',
          'Trăng này không lặn. Ta canh ba đêm rồi.',
        ],
      },
      { from: 'q34', lines: ['Ngươi cứ đi trước. Ta đứng đây thêm một lát.'] },
      {
        from: 'q36+',
        lines: [
          'Ta trả xong một vò rượu rồi. Còn chín.',
          'Trời khép được một vết nứt, còn tám. Uống chén đã rồi tính.',
        ],
      },
    ],
  },
  lam_tich: {
    name: 'Lâm Tịch',
    title: 'Chấp sự bí cảnh',
    everyday: [
      {
        from: 'q1',
        lines: [
          'Bí cảnh mỗi ngày mở cho mỗi người hai lượt. Đi cùng nhau thì đỡ sợ hơn.',
          'Ta giữ sổ vào ra. Cột "ra" lúc nào cũng ngắn hơn cột "vào" một chút.',
        ],
      },
      {
        from: 'q28',
        lines: [
          'Bí cảnh mỗi ngày mở cho mỗi người hai lượt. Đi cùng nhau thì đỡ sợ hơn.',
          'Con giao long dạo này nằm yên. Chắc nó nhẹ lòng rồi.',
        ],
      },
      {
        from: 'q36+',
        lines: [
          'Hôm nay hai cột dài bằng nhau. Ta chép lại lần nữa cho chắc.',
          'Bí cảnh mỗi ngày mở cho mỗi người hai lượt. Đi cùng nhau thì đỡ sợ hơn.',
        ],
      },
    ],
  },
  hoa_lao: {
    name: 'Hỏa Lão',
    title: 'Khí sư tiên môn',
    everyday: [
      {
        from: 'q1',
        lines: [
          'Đại Ngưu là đồ đệ ta đấy. Nó có kể ta hay mắng không?',
          'Lò này cháy ba trăm năm chưa tắt. Ta mà tắt trước nó thì xấu hổ lắm.',
        ],
      },
      {
        from: 'q29',
        lines: [
          'Khiên Âm Binh ba trăm năm chưa rỉ. Nhặt được mảnh nào thì đem về cho ta xem với.',
          'Lò này cháy ba trăm năm chưa tắt. Ta mà tắt trước nó thì xấu hổ lắm.',
        ],
      },
      {
        from: 'q36+',
        lines: [
          'Vũ khí của ngươi ám mùi trăng máu. Để đây ta hơ lửa cho bay.',
          'Đại Ngưu là đồ đệ ta đấy. Nó có kể ta hay mắng không?',
        ],
      },
      {
        from: 'q41',
        lines: [
          'Muối biển ăn lửa lò lắm. Dưới đó có Lò Tám, tay nghề thường thôi nhưng thật thà.',
          'Lò này cháy ba trăm năm chưa tắt. Ta mà tắt trước nó thì xấu hổ lắm.',
        ],
      },
    ],
  },
  to_moc: {
    name: 'Tô Mộc',
    title: 'Người áo đỏ',
    everyday: [
      {
        from: 'q1',
        lines: ['Đừng gọi tên ta ở đây. Vách đá cũng có tai.', 'Con bé... có còn hay cáu lúc sắc thuốc không?'],
      },
      {
        from: 'q36+',
        lines: [
          'Con bé bắt ta sắc lại ba lần rồi. Nó giống mẹ nó quá.',
          'Áo đỏ ta đốt rồi. Tro thì giữ lại một nhúm, để nhớ.',
        ],
      },
      {
        from: 'q37+',
        lines: [
          'Nói ra được rồi, đêm qua ta ngủ thẳng giấc. Lần đầu sau mười ba năm.',
          'Bà ấy vẽ hải đồ rất đẹp. Còn đi thì toàn lạc.',
        ],
      },
    ],
  },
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
    ],
  },
};

/** Sư tôn mỗi tông môn là một người khác nhau, dùng chung mã su_ton. */
export const npcInfo = (id: NpcId, classId: ClassId): NpcInfo =>
  id === 'su_ton' ? SECTS[CLASSES[classId].sect].master : NPCS[id];

/** Mọi người có thể nói chuyện, kể cả sư tôn vốn không nằm trong NPCS. */
export const NPC_IDS = [...Object.keys(NPCS), 'su_ton'] as NpcId[];
