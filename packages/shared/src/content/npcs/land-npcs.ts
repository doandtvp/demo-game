/** Người ở thôn và trên tiên môn. */
import type { NpcId } from '../../core/types';
import type { NpcInfo } from './npc-types';

const SCRAP_LINE = 'Đồ thừa cứ đem đây, ta phân giải thành tinh thạch cho.';

export const LAND_NPCS = {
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
      {
        from: 'q49+',
        lines: [
          'Đêm nhặt được con, ta tưởng ai đánh rơi cái đèn ngoài ruộng. Cúi xuống thì cái đèn nó khóc.',
          'Trà vẫn nóng. Con đi đâu thì đi, nhớ đường về là được.',
        ],
      },
      {
        from: 'q58',
        lines: ['Ấm trà hôm nọ hết nhẵn. Ta pha ấm khác rồi.', 'Chỗ lúa rạp năm ấy, giờ mọc cao nhất ruộng.'],
      },
      {
        from: 'q61',
        lines: [
          'Nghe bảo trên trời còn nhiều người chưa về ăn cơm. Thế thì phải lên gọi chứ.',
          'Đi đâu cũng được, nhớ uống trà trước đã.',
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
      {
        from: 'q48',
        lines: [
          'Mẹ ta... hỏi ta cao chừng nào à? Bảo bà ấy tự về mà đo.',
          'Ta giận bà ấy mười mấy năm rồi. Giờ tự nhiên không nhớ giận vì cái gì.',
        ],
      },
      {
        from: 'q56',
        lines: [
          'Mẹ ta về rồi. Ta chưa mắng xong, nhưng tạm nghỉ để ăn cơm đã.',
          'Ba người cùng sắc một ấm thuốc. Đắng kinh khủng. Ta uống hết.',
        ],
      },
      {
        from: 'q58',
        lines: [
          'Mẹ bảo đo lại cho chắc. Ta cao hơn bà ấy hai đốt ngón tay.',
          'Mộc Lão gửi lên một gói trà, dặn chia cho ngươi một nửa. Ta chia rồi, nửa nhỏ.',
        ],
      },
      {
        from: 'q61',
        lines: [
          'Ba nghìn người à? Vậy phải nấu ba nghìn ấm. Ngươi cứ đi từ từ, ta nấu dần.',
          'Đan dược chỉ cứu người còn muốn sống. Nghe ngươi kể thì trên ấy ai cũng muốn.',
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
      {
        from: 'q58',
        lines: [
          'Hỏa Lão đi vắng, lò do ta trông. Lửa không biết nói, đỡ bị đòi nợ.',
          'Ta thề là chưa uống rượu của ông ấy. Mới mở nút thôi.',
        ],
      },
      {
        from: 'q59',
        lines: [
          'Nói nhỏ thôi. Con sò này tính khí thất thường.',
          'Bóng của ta đâu? À, đây. Nghe sáo nhiều quá, cứ phải đếm lại cho chắc.',
        ],
      },
      {
        from: 'q60',
        lines: [
          'Sò mở miệng rồi mà trong ấy vẫn còn tiếng vọng. Muốn vào thử tay thì cứ bảo ta.',
          'Ta trả thêm một vò rồi. Còn tám.',
        ],
      },
      {
        from: 'q61',
        lines: [
          'Ba nghìn người. Ta đếm thử, tới bốn trăm thì phải ngồi xuống.',
          'Uống chén đã rồi tính. Đường lên trời ta đi mãi rồi, nó không chạy đi đâu cả.',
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
      {
        from: 'q59',
        lines: [
          'Dạo này ai cũng hỏi đường xuống biển. Ta giữ sổ trên núi, đỡ ướt.',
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
      {
        from: 'q58',
        lines: [
          'Ba trăm năm ta mới ngâm chân một lần. Để yên cho ta ngâm.',
          'Lửa ở đây không có khói. Ta cứ ngửi mãi, buồn cười thật.',
        ],
      },
      {
        from: 'q59',
        lines: [
          'Về tới nơi thì lò còn cháy, mà rượu của ta thì cạn. Thằng kia trông lò kiểu ấy đấy.',
          'Đáy biển có cái lò không ai xây. Đẹp lắm. Ta đang tìm cớ xuống lần nữa.',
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
      {
        from: 'q48',
        lines: [
          'Bà ấy còn đếm từng hơi thở của người ta à? Ngày xưa đếm tiền thuốc thì toàn đếm sai.',
          'Ta để dành một phần cơm. Bữa nào cũng để, cho quen tay.',
        ],
      },
      {
        from: 'q56',
        lines: ['Bà ấy chê cơm khê, rồi ăn hai bát.', 'Ba đôi đũa. Ta đếm đi đếm lại, đúng là ba đôi.'],
      },
    ],
  },
} satisfies Partial<Record<NpcId, NpcInfo>>;
