import type { Quest } from '../../core/types';
import { caLoc, giuDen, hoaLao, langVan, me, mocLao, suTon, thamSuong, thanhChu, toLinh, toMoc } from './speakers';

export const chapter9: Quest[] = [
  {
    id: 'q53',
    chapter: 8,
    title: 'Biển rút',
    level: 26,
    giver: 'ca_loc',
    turnIn: 'ca_loc',
    journal:
      'Đèn tắt được một đêm thì biển rút. Dưới bến lộ ra một mảng xanh, ném hòn đá xuống không nghe tiếng rơi. Đó là trời.',
    start: [
      caLoc('Đèn tắt, trời sáng, rồi biển rút một mạch. Thuyền nằm nghiêng cả lượt, trông như người ngủ dậy muộn.'),
      caLoc('Chỗ nước rút lộ ra một mảng xanh. Ta tưởng vũng nước. Ném hòn đá xuống thì nó bay luôn, không rơi.'),
      me('Đó là trời.'),
      caLoc('Ta cũng đoán thế mà không dám nói. Anh em vừa ngủ dậy, nói ra ai tin.'),
      caLoc(
        'Dưới ấy có bậc thang, có cả lính canh bằng san hô. Đánh vỡ thì nó bắn mảnh tứ tung, lùi ra một bước rồi hẵng mừng.',
      ),
    ],
    steps: [{ type: 'kill', mob: 'san_ho_ve', count: 14, text: 'Hạ San Hô Vệ canh lối xuống Trầm Thiên Cung' }],
    end: [
      me('Áo giáp rỗng, bên trong toàn san hô. Dưới nữa là cung điện, cột còn thẳng, trên trần vẫn còn mây.'),
      caLoc('Mây à? ...Vậy là rơi từ trên trời xuống thật. Đoàn thuyền của ông lão đi tìm chính là chỗ này.'),
      caLoc('Muốn lên thì nhảy vào cột bọt khí. Ta thử rồi. Lên nhanh lắm, cơm trưa cũng lên theo.'),
    ],
    reward: { exp: 0.25, gold: 11000, stones: 54, hpPotions: 14, mpPotions: 14 },
  },
  {
    id: 'q54',
    chapter: 8,
    title: 'Nhạc dưới nước',
    level: 27,
    giver: 'tham_suong',
    turnIn: 'giu_den',
    journal:
      'Đêm qua trong hang có mười chín người cùng ngâm một điệu, mắt vẫn nhắm. Điệu ấy vọng lên từ dưới đáy biển.',
    start: [
      thamSuong('Điệu ấy là điệu chèo thuyền. Giao nhân dưới cung hát. Ai dạy họ thì ta chịu.'),
      thamSuong('Giọng hay thật, ta nghe một lúc cũng muốn nằm xuống. Nằm xuống là hỏng, còn hai trăm người đang nằm.'),
      thamSuong(
        'Họ hát thì đồng bọn quanh đó lành vết thương. Thấy ai ngân thì đánh người ấy trước. Làm họ choáng là đứt câu.',
      ),
      thamSuong(
        'Cả Lộc bảo dưới đó có bia đá, chữ giống chữ trên đảo. Đọc xong thì lên kể cho ông lão. Ông ấy ngủ, nhưng tai thì chưa chắc.',
      ),
    ],
    steps: [
      { type: 'kill', mob: 'giao_nhan_nhac_su', count: 10, text: 'Hạ Giao Nhân Nhạc Sư trong Trầm Thiên Cung' },
      {
        type: 'use',
        props: ['bia_ngoc1', 'bia_ngoc2', 'bia_ngoc3'],
        count: 3,
        text: 'Đọc ba tấm bia ngọc trong Trầm Thiên Cung',
      },
    ],
    end: [
      me('Ông ơi, con thấy đoàn thuyền rồi. Đậu thành hàng dưới đáy, neo thả đủ cả.'),
      giuDen('Khò... đếm... đếm lại đi...'),
      me('Một trăm hai mươi. Con đếm hai lần rồi.'),
      me(
        'Bia thứ nhất viết: "Đèn tắt đêm thứ bảy. Trời tối hẳn, chúng tôi mới thấy dưới nước có một thứ khác đang sáng."',
      ),
      me('Bia thứ hai: "Ngọc nằm trong lòng Sò Thần. Sò chưa chịu mở. Thuyền trưởng bảo đợi, chúng tôi đợi."'),
      me('Bia thứ ba gửi cho ông: "Tới nơi rồi. Nhờ đèn tắt đúng lúc đấy. Đừng chờ nữa, ngủ đi."'),
      giuDen('...Khò. Chữ... chữ ai xấu thế... khò...'),
    ],
    reward: { exp: 0.28, gold: 11600, stones: 56, items: [{ slot: 'mu', tier: 7, quality: 2 }] },
  },
  {
    id: 'q55',
    chapter: 8,
    title: 'Thuốc của mẹ',
    level: 27,
    giver: 'tham_suong',
    turnIn: 'to_linh',
    journal:
      'Thuốc tỉnh của Thẩm Sương chỉ còn thiếu một vị. Ta hỏi nấu xong bà có về không. Bà bảo cứ lấy ngọc trước đã.',
    start: [
      thamSuong('Thuốc tỉnh nấu được chín phần rồi. Thiếu ngọc trai để dẫn. Không có nó thì uống vào chỉ ợ.'),
      thamSuong('Giao nhân khóc ra ngọc. Hát mãi một bài buồn thì cũng có lúc phải khóc. Nhặt giúp ta mười viên.'),
      me('Nấu xong bà có về không?'),
      thamSuong('...Lấy ngọc trước đã.'),
    ],
    steps: [
      {
        type: 'collect',
        mob: 'giao_nhan_nhac_su',
        count: 10,
        chance: 0.65,
        item: 'Ngọc trai giao nhân',
        text: 'Nhặt ngọc trai của Giao Nhân Nhạc Sư',
      },
      {
        type: 'talk',
        npc: 'tham_suong',
        text: 'Mang ngọc trai về cho Thẩm Sương',
        lines: [
          thamSuong('Đủ rồi. Đứng đây, đếm cùng ta. Đếm nhỏ thôi, người ta mới dậy.'),
          me('Hai trăm mười bốn. Cả trăm rưởi người trong bụng cá nữa. Ai cũng ngồi dậy rồi.'),
          thamSuong('Vậy là ta hết bệnh nhân. Mười bốn năm nay lúc nào cũng có việc. Giờ hết việc, tự nhiên thấy sợ.'),
          me('Còn một người đợi mắng bà đấy.'),
          thamSuong('Nó giận lâu không? Thôi, đi luôn. Đứng nghĩ thêm chút nữa là ta lại ở.'),
        ],
      },
      { type: 'talk', npc: 'to_linh', text: 'Đưa Thẩm Sương về tiên môn gặp Tô Linh' },
    ],
    end: [
      toLinh('Khoan. Đừng ai nói gì. Để ta nhìn cho kỹ đã.'),
      thamSuong('Con cao hơn mẹ thật này.'),
      toLinh('Con ghi sẵn ra giấy rồi. Gặp là mắng theo thứ tự. ...Tờ giấy đâu mất rồi.'),
      thamSuong('Con cứ mắng đi. Quên câu nào mẹ nhắc.'),
      toMoc('Bà nó. Cơm tôi nấu. Hơi khê.'),
      thamSuong('Mười bốn năm rồi mà ông nấu vẫn khê.'),
      toLinh(
        '{ten}, ra ngoài một lát đi. Ta không muốn ngươi thấy ta khóc. ...Mà thôi, thấy rồi thì ngồi xuống ăn cơm.',
      ),
    ],
    reward: { exp: 0.28, gold: 12200, stones: 58, items: [{ slot: 'ngoc', tier: 7, quality: 3 }] },
  },
  {
    id: 'q56',
    chapter: 8,
    title: 'Đuôi thứ mười',
    level: 28,
    giver: 'tham_suong',
    turnIn: 'su_ton',
    journal:
      'Hồ Cơ từng được hứa một cái đuôi thứ mười. Dưới đáy biển có một bà chúa giao nhân, và cũng có người vừa hứa với bà điều gì đó.',
    start: [
      thamSuong('Về nhà được ba hôm đã phải nhờ ngươi quay xuống. Con bé lườm ta từ sáng tới giờ.'),
      thamSuong(
        'Hôm nhặt ngọc, ta nghe dưới tầng tư có người khóc. Khóc cả ngày, theo nhịp sáo. Đó là Giao Nhân Hậu, bà chúa của họ.',
      ),
      thamSuong(
        'Lệ bà ấy rơi vào vỏ sò thì đọng thành ngọc. Lệ của ai thì trả lại cho người ấy. Người ta mới khóc xong được.',
      ),
      thamSuong(
        'Nhặt viên ngọc còn sáng, ném trả bà ấy. Ngươi mà đánh thẳng cũng được, nhưng mệt lắm, mà bà ấy còn buồn thêm.',
      ),
    ],
    steps: [
      {
        type: 'leader',
        mob: 'giao_nhan_hau',
        count: 1,
        text: 'Trả lệ ngọc cho Giao Nhân Hậu ở tầng tư Trầm Thiên Cung',
      },
    ],
    end: [
      me('Trước khi lặn đi, bà ấy nói: "Hắn hứa cho ta nghe lại tiếng con ta một lần."'),
      suTon('Và bà ấy có nghe được không?'),
      me('Có. Đêm nào cũng nghe. Là tiếng sáo.'),
      suTon(
        'Con cáo thì hứa cho đuôi, người mẹ thì hứa cho con. Tả Sứ không lừa ai bằng thứ họ muốn. Hắn lừa bằng thứ họ đã mất.',
      ),
      suTon('Rồi hắn sẽ thổi cho ngươi nghe nữa. Ngươi đã mất gì, {ten}?'),
      me('...Con không nhớ. Con được nhặt về mà.'),
      suTon('Vậy thì phải nhớ ra trước hắn.'),
    ],
    reward: { exp: 0.3, gold: 13000, stones: 62, items: [{ slot: 'vu_khi', tier: 7, quality: 3 }] },
  },
  {
    id: 'q57',
    chapter: 8,
    title: 'Đứa trẻ giữa ruộng',
    level: 28,
    giver: 'su_ton',
    turnIn: 'moc_lao',
    journal:
      'Năm mảnh ngọc đặt cạnh nhau thì hiện ra một thửa ruộng. Sư tôn bảo trong đó có một đêm thuộc về ta mà ta chưa từng thấy.',
    start: [
      suTon('Đặt năm mảnh ngọc xuống đây. Thấy gì?'),
      me('Một thửa ruộng. Giống ruộng sau nhà Mộc Lão.'),
      suTon('Ngọc nhớ đêm nó rơi xuống. Ngươi rơi cùng với nó, nên trong đó có cả ngươi. Vào mà xem.'),
      suTon('Có kẻ canh ở đầu ruộng. Ngươi gặp nó hai lần rồi, lần nào cũng thắng. Lần này đừng thắng.'),
      me('Đừng thắng là sao ạ?'),
      suTon('Nếu ta nói được thì đã nói rồi. Vào đi.'),
    ],
    steps: [
      { type: 'dungeon', map: 'ky_uc', text: 'Nhờ sư tôn mở ký ức trong ngọc, gặp kẻ canh ở đầu ruộng' },
      { type: 'talk', npc: 'moc_lao', text: 'Về Thanh Vân Thôn thăm Mộc Lão' },
    ],
    end: [
      me('Con về rồi đây.'),
      mocLao('Ừ. Trà còn nóng. ...Ta nói câu ấy bao nhiêu lần rồi, hôm nay mới có người uống.'),
      me('Con thấy đêm ông nhặt được con. Con nằm giữa ruộng, tay sáng như cái đèn.'),
      me(
        'Trước đó có một bàn tay đeo giáp cũ thò ra từ khe trời, đặt con xuống. Đặt nhẹ lắm. Rồi nó cứ để đó, mãi không rút về.',
      ),
      mocLao(
        'Sáng ra, lúa chỗ con nằm rạp xuống thành hình một bàn tay. Ta giấu chuyện ấy mười sáu năm, sợ con đi tìm.',
      ),
      me('Con không giận đâu. Con chỉ thấy lạ, người ta buông tay mà lâu đến thế.'),
      mocLao('Lần này con ở được mấy hôm?'),
      me('Uống hết ấm trà đã ông ạ.'),
    ],
    reward: { exp: 0.3, gold: 13600, stones: 64, items: [{ slot: 'phap_bao', tier: 7, quality: 3 }] },
  },
  {
    id: 'q58',
    chapter: 8,
    title: 'Lửa dưới biển',
    level: 29,
    giver: 'hoa_lao',
    turnIn: 'hoa_lao',
    journal:
      'Hỏa Lão ba trăm năm chưa rời lò. Hôm nay ông xắn quần đứng giữa đáy biển, hơ tay trên một cái miệng lửa và cười một mình.',
    start: [
      hoaLao('Đừng có nhìn ta như thế. Ta đi làm việc, không phải đi chơi.'),
      me('Còn cái lò trên núi thì sao ạ?'),
      hoaLao('Gửi Lăng Vân trông. Nó nợ rượu cả ba tông, không dám bỏ đi đâu.'),
      hoaLao(
        'Ngươi nhìn miệng lửa này xem. Lửa cháy được dưới nước thì không sợ gì nữa. Vũ khí muốn đánh vào thứ không có thật cũng phải tôi bằng thứ lửa ấy.',
      ),
      hoaLao('Ép nó lên cấp chín cho ta. Hỏng thì ép lại. Ta đi xa thế này rồi, không về tay không đâu.'),
    ],
    steps: [{ type: 'enhance', slot: 'vu_khi', level: 9, text: 'Cường hóa vũ khí lên +9' }],
    end: [
      hoaLao('Được. Giờ nó soi vào đâu thì chỗ ấy phải có bóng. Chỗ nào không có bóng là chỗ ấy nói dối.'),
      me('Tiền bối sắp về núi rồi ạ?'),
      hoaLao('Ừ, sợ thằng kia làm tắt lò. ...Mà nước mát thật. Biết thế này thì trăm năm trước ta đã đi.'),
    ],
    reward: { exp: 0.62, gold: 14400, stones: 80, items: [{ slot: 'giay', tier: 7, quality: 3 }] },
  },
  {
    id: 'q59',
    chapter: 8,
    title: 'Huyết Nguyệt Tả Sứ',
    level: 30,
    giver: 'lang_van',
    turnIn: 'lang_van',
    journal:
      'Sò Thần đóng kín ba trăm năm, sáng nay hé ra một khe. Bên trong có tiếng sáo. Lăng Vân đứng chắn trước khe, không cho ai lại gần.',
    start: [
      langVan('Hắn ở trong đó. Đoàn thuyền đợi ba trăm năm sò không mở, hắn thổi một khúc là nó mở.'),
      langVan(
        'Ngọc trong lòng sò làm ra ảo ảnh. Ngươi sẽ thấy lại những chỗ mình từng suýt chết. Đất dưới chân thì vẫn là đất này, đừng hoảng.',
      ),
      langVan('Hắn sẽ trốn thành một món đồ trong cảnh. Vật giả hắn bày ra thì có bóng. Còn chính hắn không có bóng.'),
      me('Sao người biết rõ thế?'),
      langVan('Ta canh ở đây ba đêm, rảnh quá nên ngồi đếm bóng.'),
    ],
    steps: [{ type: 'dungeon', map: 'than_lau', text: 'Chui vào lòng Sò Thần đối đầu Huyết Nguyệt Tả Sứ' }],
    end: [
      me(
        'Hắn bẻ cây sáo làm đôi, đưa cho con một nửa. Hắn bảo hắn chỉ muốn mọi người ngủ yên, đợi tới lúc cửa trời mở.',
      ),
      langVan('Mảnh thứ sáu. Còn ba. Cầm chắc đi.'),
      langVan(
        'Ngủ ba trăm năm thì khác gì chết. ...Nhưng hắn thổi hay thật. Đêm qua ta đứng ngoài này nghe, suýt nữa ngồi xuống.',
      ),
      langVan('Đánh xong trận này ta trả một vò rượu. Còn tám vò. Ngọc thì còn ba mảnh. Bên nào xong trước nhỉ?'),
    ],
    reward: { exp: 0.35, gold: 15500, stones: 72, items: [{ slot: 'vu_khi', tier: 7, quality: 3 }] },
  },
  {
    id: 'q60',
    chapter: 8,
    title: 'Người ở tầng trời thứ nhất',
    level: 30,
    giver: 'lang_van',
    turnIn: 'thanh_chu',
    journal:
      'Cuối đáy biển có một mảnh trời dựng đứng như tấm gương. Từ hôm có mảnh ngọc thứ sáu, mỗi lần ta đi qua là trong đó có người quay lại nhìn.',
    start: [
      langVan('Mảnh trời ở cuối đường kia, ngươi nhìn vào thấy gì?'),
      me('Một người. Không phải con.'),
      langVan('Ta nhìn thì chỉ thấy mây. Vậy là người ta muốn gặp ngươi.'),
      langVan('Áp tay vào đi. Ta đứng ngay đây. Có gì thì hét lên, tai ta thính lắm, trừ lúc có người đòi nợ.'),
    ],
    steps: [
      { type: 'use', props: ['manh_troi'], count: 1, text: 'Áp tay vào mảnh trời rơi ở cuối đáy biển' },
      { type: 'talk', npc: 'thanh_chu', text: 'Nói chuyện với người trong mảnh trời' },
    ],
    end: [
      thanhChu('Cuối cùng cũng có người gõ cửa. Dưới ấy bây giờ là mùa gì?'),
      me('Mùa thu. Ông là thành chủ Huyết Nguyệt?'),
      thanhChu(
        'Từng là. Hôm trời sập, ta dẫn ba nghìn quân lên tầng thứ nhất để chống. Chống được. Rồi cửa đóng lại sau lưng.',
      ),
      thanhChu('Ba nghìn người, ba trăm năm. Ta gom ngọc để mở cửa cho họ về. Chỉ thế thôi.'),
      me('Người của ông bắt người, giết người, ru ngủ cả một vùng biển.'),
      thanhChu('Ta biết. Ta bảo họ đi lấy chìa khóa, không dặn phải lấy thế nào. Lỗi ấy là của ta, không phải của họ.'),
      thanhChu('Ghép đủ chín mảnh thì trời lành, mà cửa cũng khóa hẳn. Quân của ta ở lại trên này mãi mãi.'),
      me('Không còn cách nào khác sao?'),
      thanhChu(
        'Có, nếu có ai lên được tận đây mà tìm. Kim Đan thì chưa đủ. Ngươi còn trẻ, cứ thong thả. Bọn ta đợi quen rồi.',
      ),
      me('...Vậy ông đừng gom nữa. Đợi con lên.'),
      thanhChu(
        'Bàn tay ngươi sáng thật. Ta từng thấy thứ ánh sáng ấy một lần, đêm ta thò được tay qua khe cửa. ...Đi đi, kẻo trà nguội.',
      ),
    ],
    reward: {
      exp: 0.35,
      gold: 16000,
      stones: 80,
      items: [
        { slot: 'ao', tier: 7, quality: 3 },
        { slot: 'nhan', tier: 7, quality: 3 },
      ],
    },
  },
];
