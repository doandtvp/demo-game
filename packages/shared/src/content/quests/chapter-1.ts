import type { Quest } from '../../core/types';
import { daiNguu, me, mocLao, toLinh } from './speakers';

export const chapter1: Quest[] = [
  {
    id: 'q1',
    chapter: 0,
    title: 'Giấc mộng chín tầng trời',
    level: 1,
    giver: 'moc_lao',
    turnIn: 'moc_lao',
    journal:
      'Đêm qua ta lại mơ thấy chín tầng trời sụp xuống. Tỉnh dậy, lòng bàn tay còn nóng ran. Mộc Lão nói ông biết vì sao.',
    start: [
      mocLao('Tỉnh rồi à, {ten}? Cả đêm con nói mớ, cứ nhắc mãi chuyện chín tầng trời.'),
      me('Con lại mơ giấc mơ đó. Lần này tay con còn phát sáng nữa.'),
      mocLao(
        '...Vậy là linh căn của con đã thức tỉnh. Mười sáu năm trước, lúc nhặt con ở đầu ruộng, ta đã đoán sẽ có ngày này.',
      ),
      mocLao('Mặc bộ đồ này vào, cầm lấy vũ khí. Mở Hành trang rồi trang bị cho ta xem.'),
    ],
    steps: [{ type: 'equip', count: 2, text: 'Trang bị vũ khí và áo' }],
    end: [mocLao('Khá lắm, trông ra dáng người tu hành rồi đấy.')],
    reward: { exp: 0.41, gold: 50, hpPotions: 5 },
  },
  {
    id: 'q2',
    chapter: 0,
    title: 'Mộc nhân không biết đau',
    level: 1,
    giver: 'moc_lao',
    turnIn: 'moc_lao',
    journal: 'Muốn ra khỏi thôn thì phải biết đánh. Mộc Lão bảo ta ra sân sau tập với mộc nhân.',
    start: [
      mocLao(
        'Cuối thôn có hai mộc nhân. Đánh ngã chúng vài lần cho quen tay. Chúng không biết đau đâu, con cứ mạnh tay.',
      ),
    ],
    steps: [{ type: 'kill', mob: 'moc_nhan', count: 3, text: 'Đánh ngã mộc nhân' }],
    end: [mocLao('Nghe tiếng gỗ là ta biết con đánh ra sao rồi. Được, ra ngoài được rồi.')],
    reward: { exp: 0.45, gold: 60, items: [{ slot: 'giay', tier: 0, quality: 0 }] },
  },
  {
    id: 'q3',
    chapter: 0,
    title: 'Chuột phá linh điền',
    level: 1,
    giver: 'moc_lao',
    turnIn: 'moc_lao',
    journal:
      'Linh Thử vốn nhát người, vậy mà dạo này kéo cả đàn ra phá ruộng thuốc. Có thứ gì đó đang xua chúng khỏi rừng.',
    start: [
      mocLao('Ruộng thuốc phía đông đang bị Linh Thử phá. Lạ lắm, giống này xưa nay thấy người là chạy.'),
      mocLao('Con ra Linh Điền đuổi bớt đi. Đường ra ở cuối thôn, bên phải.'),
    ],
    steps: [{ type: 'kill', mob: 'linh_thu', count: 8, text: 'Hạ Linh Thử ở Linh Điền' }],
    end: [mocLao('Chúng chạy từ phía rừng trúc ra sao? Ta sợ chuyện này không chỉ là lũ chuột.')],
    reward: { exp: 0.34, gold: 80, items: [{ slot: 'quan', tier: 0, quality: 1 }] },
  },
  {
    id: 'q4',
    chapter: 0,
    title: 'Dẫn khí nhập thể',
    level: 2,
    giver: 'moc_lao',
    turnIn: 'moc_lao',
    journal:
      'Mỗi lần lên một tầng, cơ thể lại thêm một phần linh khí. Mộc Lão dạy ta cách dẫn nó vào xương cốt và chiêu thức.',
    start: [
      mocLao('Con đã cảm nhận được khí rồi phải không? Để nó trôi mất thì phí lắm.'),
      mocLao('Mở bảng Nhân vật, cộng điểm tiềm năng. Rồi mở bảng Kỹ năng, lĩnh ngộ chiêu đầu tiên của mình.'),
    ],
    steps: [
      { type: 'allocate', count: 5, text: 'Cộng ít nhất 5 điểm tiềm năng' },
      { type: 'learn', skill: 0, text: 'Lĩnh ngộ kỹ năng đầu tiên' },
    ],
    end: [mocLao('Ta chỉ dạy được tới đây. Phần còn lại phải do chính con đi, chính con đánh mà ngộ ra.')],
    reward: { exp: 0.26, gold: 80, mpPotions: 5, stones: 2 },
  },
  {
    id: 'q5',
    chapter: 0,
    title: 'Linh thảo trên bậc cao',
    level: 2,
    giver: 'to_linh',
    turnIn: 'to_linh',
    journal: 'Tô Linh cần linh thảo để giải độc cho người trong thôn. Thứ này chỉ mọc trên các bậc đá cao ở Linh Điền.',
    start: [
      toLinh('{ten}! Đúng lúc lắm. Mấy người đi rừng về đều sốt mê man, ta cần Linh Thảo gấp.'),
      toLinh('Nó chỉ mọc trên bậc đá cao, chỗ chuột không trèo tới. Leo từng bậc một, đừng vội.'),
    ],
    steps: [
      {
        type: 'use',
        props: ['herb0', 'herb1', 'herb2', 'herb3', 'herb4', 'herb5', 'herb6', 'herb7'],
        count: 5,
        text: 'Hái Linh Thảo trên bậc đá',
      },
    ],
    end: [
      toLinh('Lá còn nguyên sương, tốt quá. Hồi nhỏ phụ thân hay đưa ta đi hái thuốc ở vách đá phía đông...'),
      toLinh('Người để quên hòm thuốc trên đó mà ta không leo tới. Nếu có dịp đi ngang, ngươi thử tìm xem.'),
    ],
    reward: { exp: 0.38, gold: 100, hpPotions: 4, items: [{ slot: 'mu', tier: 0, quality: 1 }] },
  },
  {
    id: 'q6',
    chapter: 0,
    title: 'Sơn Trư hóa cuồng',
    level: 3,
    giver: 'to_linh',
    turnIn: 'dai_nguu',
    journal: 'Mắt Sơn Trư đỏ ngầu, trong nanh có vệt đen. Tô Linh bảo đem nanh cho Thiết Đại Ngưu xem.',
    start: [
      toLinh('Trong máu người bệnh có thứ khí màu đen. Ta từng thấy nó ở lũ Sơn Trư phía đông ruộng.'),
      toLinh(
        'Lấy vài chiếc nanh đem cho Thiết Đại Ngưu. Hắn rành xương và sắt hơn ta. Lúc nó húc thì nhớ nhảy qua đầu!',
      ),
    ],
    steps: [
      { type: 'kill', mob: 'son_tru', count: 6, text: 'Hạ Sơn Trư phía đông Linh Điền' },
      {
        type: 'collect',
        mob: 'son_tru',
        count: 4,
        chance: 0.6,
        item: 'Nanh nhiễm đen',
        text: 'Thu thập Nanh nhiễm đen',
      },
    ],
    end: [daiNguu('Để ta xem... Hừ, đây là yêu khí! Ngấm từ trong tủy ra. Thứ này chỉ có ở nơi linh mạch bị vấy bẩn.')],
    reward: { exp: 0.27, gold: 140, stones: 4, items: [{ slot: 'nhan', tier: 0, quality: 1 }] },
  },
  {
    id: 'q7',
    chapter: 0,
    title: 'Lửa lò đầu tiên',
    level: 3,
    giver: 'dai_nguu',
    turnIn: 'dai_nguu',
    journal:
      'Vào rừng trúc với thanh gỗ mục thì chẳng khác nào nộp mạng. Đại Ngưu dạy ta cường hóa vũ khí bằng tinh thạch.',
    start: [
      daiNguu('Muốn vào rừng trúc? Với thứ đồ gỗ đó? Ha! Lại đây, ta dạy cách luyện khí.'),
      daiNguu(
        'Cường hóa vũ khí lên +2. Bốn cấp đầu dễ, thất bại cũng không mất cấp. Thiếu tinh thạch thì đem đồ thừa ra phân giải.',
      ),
    ],
    steps: [{ type: 'enhance', slot: 'vu_khi', level: 2, text: 'Cường hóa vũ khí lên +2' }],
    end: [daiNguu('Nghe tiếng ngân chưa? Từ nay nó nhận ngươi làm chủ rồi. Về báo Mộc Lão đi, ông ấy đang lo sốt vó.')],
    reward: { exp: 0.27, gold: 150, stones: 4 },
  },
];
