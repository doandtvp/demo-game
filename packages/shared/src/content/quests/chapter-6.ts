import type { Quest } from '../../core/types';
import { langVan, me, suTon, toLinh, toMoc } from './speakers';

export const chapter6: Quest[] = [
  {
    id: 'q29',
    chapter: 5,
    title: 'Thành cũ dưới trăng đỏ',
    level: 16,
    giver: 'su_ton',
    turnIn: 'lang_van',
    journal:
      'Qua hết rừng phong là một bãi chiến trường ba trăm năm tuổi. Trăng ở đó màu đỏ, và lính ở đó vẫn còn đứng gác.',
    start: [
      suTon('Dấu chân áo đỏ dẫn về Cổ Chiến Trường. Lăng Vân đã đi trước. Hãy tới đó gặp hắn.'),
      suTon(
        'Âm Binh là người chết chưa được gọi tên. Khiên của chúng che hết phía trước. Nhớ bài học thứ nhất của ngươi.',
      ),
    ],
    steps: [
      { type: 'kill', mob: 'am_binh', count: 14, text: 'Mở đường qua đám Âm Binh' },
      { type: 'use', props: ['bia1', 'bia2', 'bia3'], count: 3, text: 'Đọc ba tấm bia trận vong' },
    ],
    end: [
      me('Bia nào cũng khắc cùng một câu: "Trời sập ở phía đông, thành Huyết Nguyệt giữ tới người cuối cùng."'),
      langVan('Vậy là Huyết Nguyệt từng là một tòa thành. Lính của họ chết để giữ trời, chứ không phải để phá trời.'),
    ],
    reward: { exp: 0.32, gold: 2300, stones: 14, items: [{ slot: 'phap_bao', tier: 4, quality: 2 }] },
  },
  {
    id: 'q30',
    chapter: 5,
    title: 'Đèn dẫn hồn',
    level: 17,
    giver: 'lang_van',
    turnIn: 'lang_van',
    journal:
      'Quỷ Đăng từng là đèn soi đường cho lính về nhà. Không ai thắp nữa, nên chúng tự thắp lấy, bằng bất cứ thứ gì biết cháy.',
    start: [
      langVan('Có bốn ngọn đèn dẫn hồn quanh bãi. Thắp lại được thì đám lính ngoài kia sẽ thôi đi vòng vòng.'),
      langVan('Còn mấy cái đèn bay thì tránh xa ra. Thấy nó phồng lên là chạy, đừng đứng lại ngắm.'),
    ],
    steps: [
      { type: 'kill', mob: 'quy_dang', count: 14, text: 'Dập Quỷ Đăng' },
      { type: 'use', props: ['hon1', 'hon2', 'hon3', 'hon4'], count: 4, text: 'Thắp lại bốn ngọn đèn dẫn hồn' },
    ],
    end: [
      langVan('Nhìn kìa. Có mấy bóng lính vừa cúi chào rồi tan đi. Ba trăm năm mới được về nhà.'),
      langVan('Trong ánh đèn ta thấy trại của giáo đồ, ngay sau dãy tường đổ phía đông.'),
    ],
    reward: { exp: 0.33, gold: 2500, stones: 16, items: [{ slot: 'vu_khi', tier: 5, quality: 1 }] },
  },
  {
    id: 'q31',
    chapter: 5,
    title: 'Lá thư chưa gửi',
    level: 17,
    giver: 'lang_van',
    turnIn: 'to_linh',
    journal:
      'Giáo đồ Huyết Nguyệt truyền tin bằng thư viết máu. Trong xấp thư ta lấy được có một tờ mực thường, nét chữ rất cẩn thận.',
    start: [
      langVan('Muốn biết chúng định làm gì thì đọc thư của chúng. Lấy cho ta một xấp.'),
      langVan('Bọn này vẽ trận ngay dưới chân ngươi. Thấy đất đỏ lên là bước ra.'),
    ],
    steps: [
      {
        type: 'collect',
        mob: 'huyet_tu',
        count: 9,
        chance: 0.55,
        item: 'Mật thư',
        text: 'Đoạt mật thư của Huyết Nguyệt Giáo Đồ',
      },
      { type: 'talk', npc: 'to_linh', text: 'Đưa lá thư mực thường cho Tô Linh' },
    ],
    end: [
      toLinh('Nét chữ này... là cha ta. "Linh nhi, hòm thuốc cha để trên vách đá, con lớn rồi hãy leo."'),
      toLinh('Con leo rồi, cha. Con tự leo.'),
      toLinh('Ông còn sống. Ông ở trong đám người đó. {ten}, đưa ông về cho ta. Rồi muốn mắng gì thì để ta mắng.'),
    ],
    reward: {
      exp: 0.33,
      gold: 2600,
      stones: 16,
      hpPotions: 12,
      mpPotions: 10,
      items: [{ slot: 'mu', tier: 5, quality: 1 }],
    },
  },
  {
    id: 'q32',
    chapter: 5,
    title: 'Mài gươm trước trận',
    level: 18,
    giver: 'su_ton',
    turnIn: 'su_ton',
    journal: '{su} đưa ta quyển sách mỏng nhất trong tàng thư các. Bên trong chỉ có một chiêu.',
    start: [
      suTon('Chiêu này ta học năm bốn mươi tuổi. Ngươi học sớm hơn, vì ngươi không có hai mươi năm để chờ.'),
      suTon(
        'Học xong thì xuống gặp Hỏa Lão. Mang vũ khí cùn ra trận là coi thường kẻ địch, mà coi thường kẻ địch thì chết rất oan.',
      ),
    ],
    steps: [
      { type: 'learn', skill: 5, text: 'Lĩnh ngộ tuyệt kỹ của {tong}' },
      { type: 'enhance', slot: 'vu_khi', level: 6, text: 'Cường hóa vũ khí lên +6' },
    ],
    end: [suTon('Được rồi. Bây giờ nhìn ngươi mới giống người mà kẻ địch phải tính tới.')],
    reward: { exp: 0.3, gold: 2600, stones: 24, items: [{ slot: 'ao', tier: 5, quality: 1 }] },
  },
  {
    id: 'q33',
    chapter: 5,
    title: 'Trống trận',
    level: 18,
    giver: 'lang_van',
    turnIn: 'lang_van',
    journal:
      'Đêm nào trống cũng nổi. Âm Tướng Quân dàn quân ở chỗ hẹp nhất, đúng chỗ ông ta đã chết ba trăm năm trước.',
    start: [
      langVan('Muốn qua dãy tường đổ phải qua ông ta. Lúc sống ông ta giữ cổng thành, chết rồi vẫn giữ.'),
      langVan('Chắp tay chào một cái rồi hẵng đánh. Người như vậy đáng được chào.'),
    ],
    steps: [{ type: 'leader', mob: 'am_binh', count: 1, text: 'Đánh bại Âm Tướng Quân' }],
    end: [
      me('Ông ta hỏi: "Trời còn không?" Con nói còn. Thế là ông ta buông giáo.'),
      langVan('...Đi tiếp đi. Ta cần đứng đây một lát.'),
    ],
    reward: { exp: 0.33, gold: 2800, stones: 20, items: [{ slot: 'quan', tier: 5, quality: 2 }] },
  },
  {
    id: 'q34',
    chapter: 5,
    title: 'Người áo đỏ',
    level: 19,
    giver: 'to_moc',
    turnIn: 'to_moc',
    journal:
      'Sau dãy tường đổ có một người áo đỏ ngồi sắc thuốc. Ông không quay lại, chỉ hỏi: "Linh nhi có còn sợ sấm không?"',
    start: [
      toMoc('Thư của ta tới được tay con bé rồi phải không? Tốt. Ngồi xuống, ta không có nhiều thời gian.'),
      toMoc('Mười ba năm trước chúng bắt ta, vì ta biết đường linh mạch. Ta mặc áo đỏ để chúng khỏi tìm tới con bé.'),
      toMoc('Đêm nay Hộ Pháp ghép mảnh ngọc vào trăng. Lính gác quanh đàn tế phải bớt đi thì ta mới phá trận được.'),
    ],
    steps: [{ type: 'kill', mob: 'huyet_tu', count: 16, text: 'Dọn giáo đồ canh quanh đàn tế' }],
    end: [
      toMoc('Nghe thấy không? Chúng ngừng tụng rồi. Trận đã hở, nhưng Hộ Pháp cũng biết có người phản.'),
      toMoc('Mang cái này theo. Mũi tên ma văn cuối cùng ta khắc. Ta khắc ngược, nên nó sẽ quay lại phía chúng.'),
    ],
    reward: {
      exp: 0.33,
      gold: 3000,
      stones: 20,
      hpPotions: 12,
      mpPotions: 12,
      items: [{ slot: 'phap_bao', tier: 5, quality: 2 }],
    },
  },
  {
    id: 'q35',
    chapter: 5,
    title: 'Huyết Nguyệt Hộ Pháp',
    level: 19,
    giver: 'to_moc',
    turnIn: 'to_moc',
    journal: 'Trăng đỏ xuống thấp tới mức với tay là chạm. Dưới trăng, một người đang ghép mảnh ngọc vào khoảng không.',
    start: [
      toMoc(
        'Trăng hắn ném ra bay sát đất, nhảy qua là được. Khi hắn giơ hai tay, máu sẽ dựng thành cột. Luôn có một khe hở, tìm cho ra.',
      ),
      me('Ông không đi cùng sao?'),
      toMoc(
        'Ta phải giữ cho trận đừng khép lại. Đi đi. Nếu ta không về, nói với con bé là hòm thuốc còn một ngăn bí mật.',
      ),
    ],
    steps: [{ type: 'kill', mob: 'huyet_phap', count: 1, text: 'Đánh bại Huyết Nguyệt Hộ Pháp' }],
    end: [
      me('Mũi tên khắc ngược của ông quay đầu giữa chừng, găm trúng mảnh ngọc. Trăng tắt ngay.'),
      me('Hắn cười: "Ngươi cứu được một vầng trăng. Trên kia còn tám tầng nữa." Rồi hắn tan thành tro.'),
      toMoc('Mảnh ngọc của chúng, giờ là mảnh thứ tư của ngươi. Còn ta... ta vẫn còn đứng đây được này.'),
      toMoc(
        'Nhưng tiếng sáo sai khiến lũ nhện không phải của hắn. Là của Tả Sứ. Người đó đã đi về phía biển từ tuần trước.',
      ),
      toMoc('Áo này nên đốt đi thôi. Ngươi có lửa không?'),
    ],
    reward: { exp: 0.35, gold: 4000, stones: 30, items: [{ slot: 'nhan', tier: 5, quality: 3 }] },
  },
  {
    id: 'q36',
    chapter: 5,
    title: 'Trăng lặn',
    level: 20,
    giver: 'to_moc',
    turnIn: 'su_ton',
    journal:
      'Mười ba năm, một người cha đi hái thuốc chưa về. Hôm nay ông đứng ngoài cửa Dược Các, chỉnh lại áo tới lần thứ tư.',
    start: [
      toMoc('Ta... không biết phải nói gì với nó. Ngươi vào trước được không?'),
      me('Cứ hỏi xem nàng có còn sợ sấm không.'),
    ],
    steps: [
      {
        type: 'talk',
        npc: 'to_linh',
        text: 'Về Dược Các báo tin cho Tô Linh',
        lines: [
          { speaker: 'to_linh', text: 'Ngươi về rồi. Sao lại đứng ở cửa... Ai sau lưng ngươi vậy?' },
          { speaker: 'to_moc', text: 'Linh nhi. Cha hái thuốc về muộn.' },
          {
            speaker: 'to_linh',
            text: '...Muộn mười ba năm. Thuốc đâu? Đưa đây. Ngồi xuống, tay cha run thế kia, để con sắc.',
          },
          { speaker: 'to_linh', text: 'Mẹ mà ở đây thì mẹ mắng cha trước rồi mới tới lượt con.' },
        ],
      },
    ],
    end: [
      suTon('Bốn mảnh ngọc trong tay ngươi. Đêm qua ta thấy tầng trời thứ nhất khép lại một vết nứt.'),
      me('Đêm qua con lại mơ thấy chín tầng trời. Lần này có một tầng đứng yên.'),
      me('Còn năm mảnh nữa. Hộ Pháp nói trên kia còn tám tầng.'),
      suTon(
        'Biển Đông có một hòn đảo sáng cả đêm, thuyền đi không thấy về. Nhưng trước đó, ngươi phải kết Kim Đan. Nghỉ đi, {ten}. Đường còn dài.',
      ),
    ],
    reward: { exp: 0, gold: 6000, stones: 40, items: [{ slot: 'ngoc', tier: 5, quality: 4 }] },
  },
];
