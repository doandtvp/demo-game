import type { Line, Quest } from '../types';

export const CHAPTERS = [
  { name: 'Chương 1', title: 'Linh căn thức tỉnh', sub: 'Thanh Vân Thôn và Linh Điền' },
  { name: 'Chương 2', title: 'U Minh Trúc Lâm', sub: 'Tiếng gọi trong rừng trúc' },
  { name: 'Chương 3', title: 'Hắc Phong nổi dậy', sub: 'Bóng sói dưới lòng đất' },
  { name: 'Chương 4', title: 'Vấn Thiên', sub: 'Thiên kiếp và biển mây' },
];

const me = (text: string): Line => ({ who: 'me', text });
const ml = (text: string): Line => ({ who: 'moc_lao', text });
const tl = (text: string): Line => ({ who: 'to_linh', text });
const dn = (text: string): Line => ({ who: 'dai_nguu', text });
const to = (text: string): Line => ({ who: 'truc_ong', text });
const lv = (text: string): Line => ({ who: 'lang_van', text });

/** Trong lời thoại, {ten} là tên nhân vật, {tong} là tông môn của đạo tu đã chọn. */
export const QUESTS: Quest[] = [
  {
    id: 'q1', chapter: 0, title: 'Giấc mộng chín tầng trời', level: 1, giver: 'moc_lao', turnIn: 'moc_lao',
    journal: 'Đêm qua ta lại mơ thấy chín tầng trời sụp xuống. Tỉnh dậy, lòng bàn tay còn nóng ran. Mộc Lão nói ông biết vì sao.',
    start: [
      ml('Tỉnh rồi à, {ten}? Cả đêm con nói mớ, cứ nhắc mãi chuyện chín tầng trời.'),
      me('Con lại mơ giấc mơ đó. Lần này tay con còn phát sáng nữa.'),
      ml('...Vậy là linh căn của con đã thức tỉnh. Mười sáu năm trước, lúc nhặt con ở đầu ruộng, ta đã đoán sẽ có ngày này.'),
      ml('Mặc bộ đồ này vào, cầm lấy vũ khí. Mở Hành trang rồi trang bị cho ta xem.'),
    ],
    steps: [{ type: 'equip', n: 2, text: 'Trang bị vũ khí và áo' }],
    end: [ml('Khá lắm, trông ra dáng người tu hành rồi đấy.')],
    reward: { exp: 0.41, gold: 50, hpPot: 5 },
  },
  {
    id: 'q2', chapter: 0, title: 'Mộc nhân không biết đau', level: 1, giver: 'moc_lao', turnIn: 'moc_lao',
    journal: 'Muốn ra khỏi thôn thì phải biết đánh. Mộc Lão bảo ta ra sân sau tập với mộc nhân.',
    start: [ml('Cuối thôn có hai mộc nhân. Đánh ngã chúng vài lần cho quen tay. Chúng không biết đau đâu, con cứ mạnh tay.')],
    steps: [{ type: 'kill', mob: 'moc_nhan', n: 3, text: 'Đánh ngã mộc nhân' }],
    end: [ml('Nghe tiếng gỗ là ta biết con đánh ra sao rồi. Được, ra ngoài được rồi.')],
    reward: { exp: 0.45, gold: 60, items: [{ slot: 'giay', tier: 0, quality: 0 }] },
  },
  {
    id: 'q3', chapter: 0, title: 'Chuột phá linh điền', level: 1, giver: 'moc_lao', turnIn: 'moc_lao',
    journal: 'Linh Thử vốn nhát người, vậy mà dạo này kéo cả đàn ra phá ruộng thuốc. Có thứ gì đó đang xua chúng khỏi rừng.',
    start: [
      ml('Ruộng thuốc phía đông đang bị Linh Thử phá. Lạ lắm, giống này xưa nay thấy người là chạy.'),
      ml('Con ra Linh Điền đuổi bớt đi. Đường ra ở cuối thôn, bên phải.'),
    ],
    steps: [{ type: 'kill', mob: 'linh_thu', n: 8, text: 'Hạ Linh Thử ở Linh Điền' }],
    end: [ml('Chúng chạy từ phía rừng trúc ra sao? Ta sợ chuyện này không chỉ là lũ chuột.')],
    reward: { exp: 0.34, gold: 80, items: [{ slot: 'quan', tier: 0, quality: 1 }] },
  },
  {
    id: 'q4', chapter: 0, title: 'Dẫn khí nhập thể', level: 2, giver: 'moc_lao', turnIn: 'moc_lao',
    journal: 'Mỗi lần lên một tầng, cơ thể lại thêm một phần linh khí. Mộc Lão dạy ta cách dẫn nó vào xương cốt và chiêu thức.',
    start: [
      ml('Con đã cảm nhận được khí rồi phải không? Để nó trôi mất thì phí lắm.'),
      ml('Mở bảng Nhân vật, cộng điểm tiềm năng. Rồi mở bảng Kỹ năng, lĩnh ngộ chiêu đầu tiên của mình.'),
    ],
    steps: [
      { type: 'allocate', n: 5, text: 'Cộng ít nhất 5 điểm tiềm năng' },
      { type: 'learn', skill: 0, text: 'Lĩnh ngộ kỹ năng đầu tiên' },
    ],
    end: [ml('Ta chỉ dạy được tới đây. Phần còn lại phải do chính con đi, chính con đánh mà ngộ ra.')],
    reward: { exp: 0.26, gold: 80, mpPot: 5, stones: 2 },
  },
  {
    id: 'q5', chapter: 0, title: 'Linh thảo trên bậc cao', level: 2, giver: 'to_linh', turnIn: 'to_linh',
    journal: 'Tô Linh cần linh thảo để giải độc cho người trong thôn. Thứ này chỉ mọc trên các bậc đá cao ở Linh Điền.',
    start: [
      tl('{ten}! Đúng lúc lắm. Mấy người đi rừng về đều sốt mê man, ta cần Linh Thảo gấp.'),
      tl('Nó chỉ mọc trên bậc đá cao, chỗ chuột không trèo tới. Leo từng bậc một, đừng vội.'),
    ],
    steps: [{ type: 'use', props: ['herb0', 'herb1', 'herb2', 'herb3', 'herb4', 'herb5', 'herb6', 'herb7'], n: 5, text: 'Hái Linh Thảo trên bậc đá' }],
    end: [tl('Lá còn nguyên sương, tốt quá. Hồi nhỏ phụ thân hay đưa ta đi hái thuốc ở vách đá phía đông...'), tl('Người để quên hòm thuốc trên đó mà ta không leo tới. Nếu có dịp đi ngang, ngươi thử tìm xem.')],
    reward: { exp: 0.38, gold: 100, hpPot: 4, items: [{ slot: 'mu', tier: 0, quality: 1 }] },
  },
  {
    id: 'q6', chapter: 0, title: 'Sơn Trư hóa cuồng', level: 3, giver: 'to_linh', turnIn: 'dai_nguu',
    journal: 'Mắt Sơn Trư đỏ ngầu, trong nanh có vệt đen. Tô Linh bảo đem nanh cho Thiết Đại Ngưu xem.',
    start: [
      tl('Trong máu người bệnh có thứ khí màu đen. Ta từng thấy nó ở lũ Sơn Trư phía đông ruộng.'),
      tl('Lấy vài chiếc nanh đem cho Thiết Đại Ngưu. Hắn rành xương và sắt hơn ta. Lúc nó húc thì nhớ nhảy qua đầu!'),
    ],
    steps: [
      { type: 'kill', mob: 'son_tru', n: 6, text: 'Hạ Sơn Trư phía đông Linh Điền' },
      { type: 'collect', mob: 'son_tru', n: 4, chance: 0.6, item: 'Nanh nhiễm đen', text: 'Thu thập Nanh nhiễm đen' },
    ],
    end: [dn('Để ta xem... Hừ, đây là yêu khí! Ngấm từ trong tủy ra. Thứ này chỉ có ở nơi linh mạch bị vấy bẩn.')],
    reward: { exp: 0.27, gold: 140, stones: 4, items: [{ slot: 'nhan', tier: 0, quality: 1 }] },
  },
  {
    id: 'q7', chapter: 0, title: 'Lửa lò đầu tiên', level: 3, giver: 'dai_nguu', turnIn: 'dai_nguu',
    journal: 'Vào rừng trúc với thanh gỗ mục thì chẳng khác nào nộp mạng. Đại Ngưu dạy ta cường hóa vũ khí bằng linh tinh.',
    start: [
      dn('Muốn vào rừng trúc? Với thứ đồ gỗ đó? Ha! Lại đây, ta dạy cách luyện khí.'),
      dn('Cường hóa vũ khí lên +2. Bốn cấp đầu dễ, thất bại cũng không mất cấp. Thiếu linh tinh thì đem đồ thừa ra phân giải.'),
    ],
    steps: [{ type: 'enhance', slot: 'vu_khi', plus: 2, text: 'Cường hóa vũ khí lên +2' }],
    end: [dn('Nghe tiếng ngân chưa? Từ nay nó nhận ngươi làm chủ rồi. Về báo Mộc Lão đi, ông ấy đang lo sốt vó.')],
    reward: { exp: 0.27, gold: 150, stones: 4 },
  },
  {
    id: 'q8', chapter: 1, title: 'Dấu chân trong sương', level: 5, giver: 'moc_lao', turnIn: 'moc_lao',
    journal: 'Yêu khí đến từ U Minh Trúc Lâm. Mộc Lão nhắc tới một bia đá cổ giữa rừng, nơi khắc lời của người khai thôn.',
    start: [
      ml('Yêu khí từ linh mạch... Vậy lời đồn là thật. Giữa rừng trúc có một bia đá do người khai thôn để lại.'),
      ml('Đọc được chữ trên đó, ta sẽ biết phải làm gì. Đi hết Linh Điền về phía đông là tới rừng. Đừng đi khi trời tối, mà... ở đó lúc nào cũng tối.'),
    ],
    steps: [{ type: 'use', props: ['stele_tl'], n: 1, text: 'Tìm bia đá cổ trong U Minh Trúc Lâm' }],
    end: [me('Trên bia viết: "Sói đen nuốt ngọc, linh mạch hóa đục. Tìm người gác rừng."'), ml('Người gác rừng... Trúc Ông! Ông ấy vẫn còn sống sao?')],
    reward: { exp: 0.3, gold: 180, items: [{ slot: 'vu_khi', tier: 1, quality: 1 }] },
  },
  {
    id: 'q9', chapter: 1, title: 'Trúc yêu cản lối', level: 5, giver: 'moc_lao', turnIn: 'truc_ong',
    journal: 'Trúc Ông sống trong căn chòi trên ngọn trúc. Muốn leo lên đó phải dọn đường qua bầy Trúc Yêu.',
    start: [ml('Trúc Ông sống trên cao, giữa rừng. Nhưng trúc nhiễm yêu khí đã thành tinh cả rồi. Dọn đường trước, rồi leo dần lên mà tìm.')],
    steps: [
      { type: 'kill', mob: 'truc_yeu', n: 10, text: 'Hạ Trúc Yêu' },
      { type: 'talk', npc: 'truc_ong', text: 'Leo lên ngọn trúc tìm Trúc Ông' },
    ],
    end: [to('Lâu lắm rồi mới có người leo được tới đây bằng chính chân mình. Ngồi đi, thở đã.'), to('Mộc Lão vẫn khỏe chứ? Hồi trẻ ông ấy leo kém lắm.')],
    reward: { exp: 0.3, gold: 200, stones: 3, items: [{ slot: 'ao', tier: 1, quality: 1 }] },
  },
  {
    id: 'q10', chapter: 1, title: 'Lấy độc trị độc', level: 6, giver: 'truc_ong', turnIn: 'truc_ong',
    journal: 'Thanh Xà trên các tầng trúc giữ thứ nọc có thể giải yêu khí trong máu người. Trúc Ông biết cách bào chế.',
    start: [
      to('Người trong thôn nhiễm yêu khí phải không? Thuốc giải nằm ngay trong nọc Thanh Xà.'),
      to('Chúng nằm trên các tầng trúc phía đông. Thấy nó ngẩng đầu là biết sắp phun nọc, nhảy đi là vừa.'),
    ],
    steps: [{ type: 'collect', mob: 'thanh_xa', n: 6, chance: 0.75, item: 'Túi nọc xanh', text: 'Thu thập Túi nọc xanh từ Thanh Xà' }],
    end: [to('Đủ rồi. Ta sẽ nhờ chim mang thuốc về thôn. Còn ngươi... chân cẳng nhanh nhẹn đấy.')],
    reward: { exp: 0.3, gold: 220, stones: 3, items: [{ slot: 'giay', tier: 1, quality: 1 }] },
  },
  {
    id: 'q11', chapter: 1, title: 'Khinh Công', level: 6, giver: 'truc_ong', turnIn: 'truc_ong',
    journal: 'Trúc Ông truyền cho ta Khinh Công: đang ở trên không vẫn đạp gió nhảy thêm một lần. Ông treo ba chiếc chuông trên cao để thử tài ta.',
    start: [
      to('Người ta nhảy một lần rồi rơi, vì tin rằng dưới chân không có gì. Nhưng dưới chân luôn có gió.'),
      to('Bấm nhảy thêm một lần nữa khi đang ở trên không. Ba chiếc chuông gió treo quanh đây, chạm được cả ba rồi quay về.'),
    ],
    steps: [{ type: 'use', props: ['bell1', 'bell2', 'bell3'], n: 3, text: 'Dùng Khinh Công chạm chuông gió' }],
    end: [to('Nghe chưa? Ba tiếng chuông, ba cao độ. Rừng này đã công nhận ngươi.'), to('Giờ thì những chỗ trước đây ngươi chỉ đứng nhìn, hãy quay lại mà xem. Ở Linh Điền cũng có đấy.')],
    reward: { exp: 0.3, gold: 240, items: [{ slot: 'ngoc', tier: 1, quality: 1 }] },
  },
  {
    id: 'q12', chapter: 1, title: 'Mảnh ngọc biết gọi tên', level: 7, giver: 'truc_ong', turnIn: 'truc_ong',
    journal: 'Trên vách đá phía đông có ánh sáng nhấp nháy theo nhịp tim ta. Trúc Ông bảo đó là thứ Lang Vương đánh rơi.',
    start: [
      to('Vách đá cuối rừng, phía đông. Đêm nào nó cũng sáng, mà từ hôm ngươi tới thì sáng hơn.'),
      to('Trước hết hãy tỉa bớt bầy Trúc Yêu, chúng đang kéo về phía ánh sáng.'),
    ],
    steps: [
      { type: 'kill', mob: 'truc_yeu', n: 12, text: 'Chặn bầy Trúc Yêu' },
      { type: 'use', props: ['jade1'], n: 1, text: 'Lấy mảnh ngọc trên vách đá phía đông' },
    ],
    end: [
      me('Khi con chạm vào, có tiếng ai đó gọi tên con.'),
      to('Cửu Thiên Ngọc... Ngọc vỡ làm nhiều mảnh. Lang Vương trong Hắc Phong Động nuốt mảnh lớn nhất, nên linh mạch mới đục.'),
      to('Mảnh ngọc này mở được phong ấn cửa động. Nó chọn ngươi, không phải ta.'),
    ],
    reward: { exp: 0.33, gold: 280, stones: 5, items: [{ slot: 'nhan', tier: 1, quality: 2 }] },
  },
  {
    id: 'q13', chapter: 2, title: 'Thắp lại linh đăng', level: 7, giver: 'truc_ong', turnIn: 'truc_ong',
    journal: 'Trong động từng có ba ngọn linh đăng trấn giữ yêu khí. Thắp lại chúng thì mới nhìn thấy đường tới hang sói.',
    start: [
      to('Trong động có ba ngọn linh đăng, tắt đã lâu. Rót linh khí vào là chúng sáng lại, yêu khí sẽ loãng đi.'),
      to('Coi chừng lũ Hắc Biên trên đầu. Chúng bổ xuống nhanh lắm, đứng yên chờ rồi hãy đánh.'),
    ],
    steps: [
      { type: 'kill', mob: 'hac_bien', n: 10, text: 'Hạ Hắc Biên trong động' },
      { type: 'use', props: ['lamp1', 'lamp2', 'lamp3'], n: 3, text: 'Thắp ba ngọn linh đăng' },
    ],
    end: [to('Từ trên này ta cũng thấy khói đen nhạt đi. Tốt lắm. Nhưng ánh sáng cũng đánh thức bầy sói rồi.')],
    reward: { exp: 0.3, gold: 320, stones: 5, items: [{ slot: 'vu_khi', tier: 2, quality: 1 }] },
  },
  {
    id: 'q14', chapter: 2, title: 'Bầy sói đen', level: 8, giver: 'truc_ong', turnIn: 'dai_nguu',
    journal: 'Tinh huyết Hắc Lang có thể luyện vào vũ khí để phá lớp da của Lang Vương. Phải mang về cho Thiết Đại Ngưu.',
    start: [
      to('Da Lang Vương cứng như sắt nguội. Muốn chém thủng, vũ khí phải ngấm tinh huyết của chính bầy nó.'),
      to('Lấy cho đủ rồi về gặp Thiết Đại Ngưu. Thanh kiếm đầu tiên của ta cũng do ông nội hắn rèn.'),
    ],
    steps: [
      { type: 'kill', mob: 'hac_lang', n: 10, text: 'Hạ Hắc Lang' },
      { type: 'collect', mob: 'hac_lang', n: 5, chance: 0.6, item: 'Tinh huyết sói', text: 'Thu thập Tinh huyết sói' },
    ],
    end: [dn('Tinh huyết Hắc Lang! Cả đời ta mới thấy hai lần. Đưa đây, nhanh, kẻo nguội mất!')],
    reward: { exp: 0.3, gold: 380, stones: 8, items: [{ slot: 'phap_bao', tier: 2, quality: 1 }] },
  },
  {
    id: 'q15', chapter: 2, title: 'Huyết luyện thần binh', level: 9, giver: 'dai_nguu', turnIn: 'dai_nguu',
    journal: 'Vũ khí đạt +4 sẽ thức tỉnh dòng ẩn đầu tiên. Đại Ngưu nói đó là lúc sắt bắt đầu có hồn.',
    start: [dn('Ép vũ khí lên +4 đi. Tới đó nó sẽ thức tỉnh một dòng ẩn, và từ mốc ấy trở đi có ép hỏng cũng không tụt quá +4. Cứ mạnh dạn!')],
    steps: [{ type: 'enhance', slot: 'vu_khi', plus: 4, text: 'Cường hóa vũ khí đang dùng lên +4' }],
    end: [dn('ĐẸP! Nhìn vân máu trên thân nó kìa. Đi đi, chém con sói già đó cho ta!')],
    reward: { exp: 0.24, gold: 300, stones: 6, hpPot: 8, mpPot: 6 },
  },
  {
    id: 'q16', chapter: 2, title: 'Hắc Phong Lang Vương', level: 9, giver: 'dai_nguu', turnIn: 'moc_lao',
    journal: 'Cuối động là hang ổ Lang Vương. Mảnh ngọc trong ngực ta mỗi bước lại nóng hơn.',
    start: [
      dn('Con sói đó nằm tận đáy động, phía đông. Ta nghe các cụ kể hai điều.'),
      dn('Một: chỗ nào mặt đất đỏ lên thì cút khỏi chỗ đó. Hai: gió của nó chạy sát đất, nhảy là qua. Uống thuốc sớm, đừng tiếc!'),
    ],
    steps: [{ type: 'kill', mob: 'lang_vuong', n: 1, text: 'Đánh bại Hắc Phong Lang Vương' }],
    end: [
      ml('Con... con làm được thật rồi. Nước giếng sáng nay đã trong trở lại.'),
      me('Trong bụng nó có mảnh ngọc này. Và cả một mũi tên có ma văn đỏ. Có người cố tình cho nó nuốt ngọc.'),
      ml('...Có vị khách đang chờ con. Người ta từ trên trời xuống.'),
    ],
    reward: { exp: 0.3, gold: 800, stones: 10, items: [{ slot: 'ngoc', tier: 2, quality: 3 }] },
  },
  {
    id: 'q17', chapter: 3, title: 'Luyện Khí viên mãn', level: 10, giver: 'lang_van', turnIn: 'lang_van',
    journal: 'Lăng Vân nói ta đã chạm tới ngưỡng cửa Trúc Cơ. Phải tích đủ linh khí tới viên mãn mới dám gọi thiên kiếp.',
    start: [
      lv('Ngươi là người hạ Lang Vương? Còn trẻ hơn ta nghĩ. Ta là Lăng Vân, người của {tong}.'),
      lv('Mảnh ngọc trong người ngươi đang gọi thiên kiếp. Không tránh được, chỉ có thể chuẩn bị cho tử tế.'),
      lv('Hãy tu luyện tới Luyện Khí viên mãn. Nhận lệnh treo thưởng, săn tinh anh, tìm cơ duyên. Đường nào cũng là tu.'),
    ],
    steps: [{ type: 'perfect', text: 'Tích đầy exp ở Luyện Khí tầng 10' }],
    end: [lv('Khí tràn mà không loạn. Tốt. Trời đã để mắt tới ngươi rồi đấy.')],
    reward: { exp: 0, gold: 500, stones: 8, hpPot: 5, items: [{ slot: 'ao', tier: 2, quality: 2 }] },
  },
  {
    id: 'q18', chapter: 3, title: 'Thiên kiếp', level: 10, giver: 'lang_van', turnIn: 'lang_van',
    journal: 'Vọng Thiên Đài nằm trên đỉnh cao nhất của Trúc Lâm. Trời sẽ hỏi ba câu, bằng sấm sét.',
    start: [
      lv('Vọng Thiên Đài ở đỉnh cao nhất của U Minh Trúc Lâm, phải dùng Khinh Công mới lên được.'),
      lv('Thiên kiếp có ba đợt. Vệt sáng dưới đất là nơi sét sắp đánh. Đợt cuối, ngươi sẽ gặp một kẻ rất quen.'),
      lv('Nếu thua cũng đừng sợ. Trời chỉ lấy đi một ít linh khí, rồi ngươi lại đứng lên hỏi tiếp.'),
    ],
    steps: [{ type: 'tribulation', text: 'Tới Vọng Thiên Đài và vượt thiên kiếp' }],
    end: [lv('...Trúc Cơ. Ngươi vừa bước qua cánh cửa mà chín phần mười người tu hành dừng lại trước nó.')],
    reward: { exp: 0.18, gold: 800, stones: 10, items: [{ slot: 'vu_khi', tier: 3, quality: 2 }] },
  },
  {
    id: 'q19', chapter: 3, title: 'Ngự kiếm phi hành', level: 11, giver: 'lang_van', turnIn: 'lang_van',
    journal: 'Lăng Vân truyền cho ta thuật ngự kiếm. Bầu trời trong giấc mơ hóa ra có thật, tên nó là Vân Hải.',
    start: [
      lv('Trúc Cơ rồi thì không cần đi bộ nữa. Đứng lên kiếm, giữ hơi thở, để linh lực nâng ngươi.'),
      lv('Ta chờ ngươi ở Vọng Thiên Đài. Bước qua thang mây bên cạnh đài, bay qua năm vòng linh khí rồi quay lại gặp ta. Bay tốn linh lực, nhớ đáp xuống đảo mà nghỉ.'),
    ],
    steps: [
      { type: 'fly', text: 'Vào Vân Hải Nhai và ngự kiếm bay lên' },
      { type: 'use', props: ['ring1', 'ring2', 'ring3', 'ring4', 'ring5'], n: 5, text: 'Bay qua các vòng linh khí' },
    ],
    end: [lv('Ngã mấy lần? Lần đầu ta ngã bảy lần. Không ai cười đâu, ở trên đó chỉ có hạc.')],
    reward: { exp: 0.24, gold: 700, mpPot: 8, items: [{ slot: 'giay', tier: 3, quality: 2 }] },
  },
  {
    id: 'q20', chapter: 3, title: 'Ma văn trên biển mây', level: 11, giver: 'lang_van', turnIn: 'lang_van',
    journal: 'Hạc trên Vân Hải trở nên hung dữ, giống hệt lũ Sơn Trư ngày nào. Trên đảo xa nhất có một tấm bia không nên ở đó.',
    start: [
      lv('Hạc Vân Hải vốn hiền. Giờ chúng tấn công cả ta. Giống chuyện ở thôn ngươi, phải không?'),
      lv('Trấn áp chúng, rồi bay tới hòn đảo xa nhất phía đông. Ta thấy có ánh đỏ ở đó.'),
    ],
    steps: [
      { type: 'kill', mob: 'van_hac', n: 8, text: 'Trấn áp Vân Hạc' },
      { type: 'kill', mob: 'thach_linh', n: 8, text: 'Phá Thạch Linh nhiễm ma khí' },
      { type: 'use', props: ['stele_ma'], n: 1, text: 'Tìm nguồn ánh đỏ trên đảo xa phía đông' },
    ],
    end: [me('Cùng một ma văn với mũi tên trong bụng Lang Vương. Bên dưới khắc: "Mảnh thứ ba đã về tay."'), lv('Huyết Nguyệt Giáo... Vậy là chúng cũng đang gom Cửu Thiên Ngọc.')],
    reward: { exp: 0.3, gold: 900, stones: 12, items: [{ slot: 'phap_bao', tier: 3, quality: 2 }] },
  },
  {
    id: 'q21', chapter: 3, title: 'Lời mời của tiên môn', level: 11, giver: 'lang_van', turnIn: 'lang_van',
    journal: 'Thanh Vân Thôn đã yên. Nhưng chín tầng trời trong giấc mơ vẫn đang nứt ra từng chút một.',
    start: [
      lv('Một mình ngươi không chống nổi Huyết Nguyệt Giáo, ta cũng vậy. {tong} cần biết chuyện này.'),
      lv('Trước khi lên đường, hãy về chào Mộc Lão. Người tu hành đi xa, không phải ai cũng có dịp quay về.'),
    ],
    steps: [{ type: 'talk', npc: 'moc_lao', text: 'Về Thanh Vân Thôn từ biệt Mộc Lão' }],
    end: [
      me('Con đi rồi sẽ về.'),
      lv('Hai mảnh ngọc trên người ngươi, một mảnh trong tay chúng. Còn sáu mảnh nữa ở ngoài kia.'),
      lv('Đi thôi, {ten}. Sơn môn {tong} đang chờ.'),
    ],
    reward: { exp: 0.3, gold: 1500, stones: 20, items: [{ slot: 'nhan', tier: 3, quality: 3 }] },
  },
];
export const questIndex = (id: string) => QUESTS.findIndex(q => q.id === id);
