import type { Line, Quest } from '../types';

export const CHAPTERS = [
  { name: 'Chương 1', title: 'Linh căn thức tỉnh', sub: 'Thanh Vân Thôn và Linh Điền' },
  { name: 'Chương 2', title: 'U Minh Trúc Lâm', sub: 'Tiếng gọi trong rừng trúc' },
  { name: 'Chương 3', title: 'Hắc Phong nổi dậy', sub: 'Bóng sói dưới lòng đất' },
  { name: 'Chương 4', title: 'Vấn Thiên', sub: 'Thiên kiếp và biển mây' },
  { name: 'Chương 5', title: 'Nhập môn', sub: 'Hội Tiên Phong và rừng phong đỏ' },
  { name: 'Chương 6', title: 'Huyết Nguyệt', sub: 'Thành cũ dưới trăng đỏ' },
];

const me = (text: string): Line => ({ who: 'me', text });
const ml = (text: string): Line => ({ who: 'moc_lao', text });
const tl = (text: string): Line => ({ who: 'to_linh', text });
const dn = (text: string): Line => ({ who: 'dai_nguu', text });
const to = (text: string): Line => ({ who: 'truc_ong', text });
const lv = (text: string): Line => ({ who: 'lang_van', text });
const st = (text: string): Line => ({ who: 'su_ton', text });
const lt = (text: string): Line => ({ who: 'lam_tich', text });
const hl = (text: string): Line => ({ who: 'hoa_lao', text });
const tm = (text: string): Line => ({ who: 'to_moc', text });

/** Trong lời thoại, {ten} là tên nhân vật, {tong} là tông môn và {su} là sư tôn của đạo tu đã chọn. */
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
    steps: [{ type: 'talk', npc: 'moc_lao', text: 'Về Thanh Vân Thôn từ biệt Mộc Lão', lines: [
      ml('Vậy là con phải đi thật... Ta biết ngày này sẽ tới từ lúc thấy con phát sáng giữa ruộng.'),
      me('Con không biết bao giờ mới về được.'),
      ml('Không sao. Trà ở đây lúc nào cũng nóng. Đi đi, đừng ngoái lại, ta không muốn con thấy ta khóc.'),
    ] }],
    end: [
      me('Con đi rồi sẽ về.'),
      lv('Hai mảnh ngọc trên người ngươi, một mảnh trong tay chúng. Còn sáu mảnh nữa ở ngoài kia.'),
      lv('Đi thôi, {ten}. Sơn môn {tong} đang chờ.'),
    ],
    reward: { exp: 0.3, gold: 1500, stones: 20, items: [{ slot: 'nhan', tier: 3, quality: 3 }] },
  },
  {
    id: 'q22', chapter: 4, title: 'Đường lên Hội Tiên Phong', level: 12, giver: 'lang_van', turnIn: 'su_ton',
    journal: 'Sau hòn đảo mây xa nhất là một ngọn núi không có trên bản đồ nào. Thiên Kiếm Tông và Vạn Pháp Cốc cùng dựng sơn môn ở đó, mỗi bên giữ một đỉnh.',
    start: [
      lv('Tu vi vừa đủ rồi. Bay tới đảo có tấm bia ma văn, mây ở đó sẽ mở ra cho ngươi.'),
      me('Hai tông ở chung một núi, không đánh nhau sao?'),
      lv('Có chứ. Mỗi năm một lần, đánh xong thì cùng nhau uống rượu. Vào tới nơi cứ nói tên ta, đừng nói ta còn nợ tiền rượu.'),
    ],
    steps: [{ type: 'talk', npc: 'su_ton', text: 'Từ đảo xa phía đông Vân Hải, lên Hội Tiên Phong bái kiến {su}' }],
    end: [
      st('Ngươi là đứa trẻ mang hai mảnh Cửu Thiên Ngọc? Trông gầy hơn ta nghĩ.'),
      me('Con là {ten}, người Thanh Vân Thôn.'),
      st('Thanh Vân... Ba trăm năm rồi mới lại có người từ hướng ấy đi lên. Vào đi. Từ hôm nay ngươi là đệ tử {tong}.'),
    ],
    reward: { exp: 0.28, gold: 1200, stones: 12, hpPot: 8, mpPot: 8, items: [{ slot: 'mu', tier: 3, quality: 2 }] },
  },
  {
    id: 'q23', chapter: 4, title: 'Bài học thứ nhất', level: 12, giver: 'su_ton', turnIn: 'su_ton',
    journal: '{su} không dạy ta chiêu nào trong ba ngày đầu, chỉ bắt quét sân. Ngày thứ tư mới hỏi: "Lúc quét, ngươi nhìn lá hay nhìn chổi?"',
    start: [
      st('Đòn của ngươi có lực mà không có đường. Đây là tâm quyết của bản môn, học đi rồi đem ra dùng thử.'),
      st('Dưới núi là Huyết Phong Lâm. Mùa này hồ ly ba đuôi ra phá đường vận dược. Đừng nhìn vào mắt nó.'),
    ],
    steps: [
      { type: 'learn', skill: 3, text: 'Lĩnh ngộ chiêu mới của {tong}' },
      { type: 'kill', mob: 'hong_ho', n: 14, text: 'Dẹp Hồng Vĩ Hồ trong Huyết Phong Lâm' },
    ],
    end: [me('Nó biến mất, rồi hiện ra ngay sau lưng con.'), st('Vậy ngươi đã học được bài thứ nhất: đánh nhau thì phải biết sau lưng mình có gì.')],
    reward: { exp: 0.32, gold: 1300, stones: 8, items: [{ slot: 'quan', tier: 3, quality: 2 }] },
  },
  {
    id: 'q24', chapter: 4, title: 'Người quen trong Dược Các', level: 13, giver: 'to_linh', turnIn: 'to_linh',
    journal: 'Không ngờ gặp Tô Linh ở đây. Nàng nói lên núi để học thuốc. Nhưng tay nàng cứ nắm chặt một chiếc hòm cũ có khắc tên "Tô Mộc".',
    start: [
      tl('Ngươi tưởng chỉ mình ngươi biết đi xa à? Dược Các nhận ta rồi. Từ giờ hết đan thì tìm ta, giá như cũ.'),
      me('Chiếc hòm đó... là của phụ thân ngươi?'),
      tl('Ừ. Ông đi hái thuốc năm ta bảy tuổi rồi không về. Có người nói từng thấy ông trong rừng phong đỏ. Ta cần hồ hỏa để soi mực cũ trên lá thư này.'),
    ],
    steps: [{ type: 'collect', mob: 'hong_ho', n: 8, chance: 0.5, item: 'Hồ hỏa', text: 'Thu hồ hỏa từ Hồng Vĩ Hồ' }],
    end: [tl('Mực hiện lên rồi... "Đừng tìm cha. Người mặc áo đỏ không phải ai cũng là người xấu."'), tl('Câu này nghĩa là gì chứ? Áo đỏ nào?')],
    reward: { exp: 0.3, gold: 1400, hpPot: 10, mpPot: 6, items: [{ slot: 'vu_khi', tier: 4, quality: 1 }] },
  },
  {
    id: 'q25', chapter: 4, title: 'Tơ nhện nhuộm máu', level: 13, giver: 'lam_tich', turnIn: 'lam_tich',
    journal: 'Ba đệ tử tuần núi mất tích. Lâm Tịch chép tên họ vào cột "vào", để trống cột "ra", rồi nhìn ta mà không nói gì.',
    start: [
      lt('Ba người, đi từ hôm kia. Đèn hồn của họ vẫn sáng, nghĩa là còn sống.'),
      lt('Huyết Văn Chu không ăn ngay. Chúng cuốn con mồi vào kén, để dành. Ngươi tìm kén tơ đỏ trên cao ấy.'),
    ],
    steps: [
      { type: 'kill', mob: 'huyet_chu', n: 12, text: 'Diệt Huyết Văn Chu' },
      { type: 'use', props: ['ken1', 'ken2', 'ken3'], n: 3, text: 'Phá kén tơ, cứu đệ tử tuần núi' },
    ],
    end: [lt('Đủ cả ba. Cột "ra" hôm nay dài bằng cột "vào". Cảm ơn ngươi.'), lt('Họ kể lũ nhện nghe theo tiếng sáo của một kẻ áo đỏ. Yêu thú không tự biết nghe sáo đâu.')],
    reward: { exp: 0.32, gold: 1500, stones: 10, items: [{ slot: 'ao', tier: 4, quality: 1 }] },
  },
  {
    id: 'q26', chapter: 4, title: 'Con rối không chủ', level: 14, giver: 'lang_van', turnIn: 'hoa_lao',
    journal: 'Trong rừng có những con rối gỗ cầm đao đi tuần. Thợ làm ra chúng đã chết từ lâu, vậy mà bánh răng vẫn được tra dầu mới.',
    start: [
      lv('Rối gỗ trong rừng vốn để gánh nước. Giờ tay nào cũng lắp đao. Lấy lõi của chúng về đây.'),
      lv('Khi nó xoay thì đừng lại gần. Ta có một vết sẹo để chứng minh chuyện đó, nhưng chỗ ấy không tiện cho xem.'),
    ],
    steps: [
      { type: 'collect', mob: 'khoi_loi', n: 8, chance: 0.55, item: 'Lõi gỗ khắc ma văn', text: 'Lấy lõi gỗ của Mộc Khôi Lỗi' },
      { type: 'talk', npc: 'hoa_lao', text: 'Mang lõi gỗ cho Hỏa Lão xem' },
    ],
    end: [
      hl('Để ta xem... Gỗ phong ba trăm tuổi, dầu mới tra tháng trước. Còn cái ma văn này, ta thấy rồi. Ở cửa Kiếm Trủng.'),
      hl('Kiếm Trủng là chỗ chôn kiếm của các đời tổ sư, có con giao long canh. Có kẻ đang thử mở nó ra.'),
    ],
    reward: { exp: 0.32, gold: 1600, stones: 14, items: [{ slot: 'giay', tier: 4, quality: 1 }] },
  },
  {
    id: 'q27', chapter: 4, title: 'Kiếm Trủng', level: 15, giver: 'lam_tich', turnIn: 'su_ton',
    journal: 'Mảnh ngọc trong ngực ta rung lên mỗi lần đi ngang cửa bí cảnh. Dưới kia có một mảnh nữa. Và nó cũng đang gọi.',
    start: [
      lt('Kiếm Trủng có bốn gian, mỗi gian một loại thủ hộ. Dọn xong gian này cửa gian sau mới mở. Ngã ba lần thì trận pháp tự đẩy ngươi ra.'),
      lt('Đi một mình được, đi cùng tổ đội cũng được. Cần mở thì nói với ta. Ta sẽ ghi tên ngươi vào cột "vào".'),
      me('Cột "ra" nhớ chừa chỗ cho ta.'),
    ],
    steps: [{ type: 'dungeon', text: 'Vượt qua Kiếm Trủng Bí Cảnh' }],
    end: [
      me('Con rồng không muốn giết con. Nó chỉ không cho ai mang mảnh ngọc đi.'),
      st('Nó canh vật này ba trăm năm, theo lời hứa với người đã chết. Giờ nó giao cho ngươi. Mảnh thứ ba của ngươi đó.'),
      st('Từ giờ, kẻ muốn tìm ngọc sẽ không cần đi tìm nữa. Chúng chỉ cần tìm ngươi.'),
    ],
    reward: { exp: 0.32, gold: 2000, stones: 20, items: [{ slot: 'ngoc', tier: 4, quality: 3 }] },
  },
  {
    id: 'q28', chapter: 4, title: 'Tiếng cười trong lá', level: 15, giver: 'su_ton', turnIn: 'su_ton',
    journal: 'Lá phong rơi ngược lên trời. Đệ tử gác núi nói đó là lúc Hồ Cơ chín đuôi về rừng. Ai nghe tiếng cười mà quay đầu lại thì quên mất đường về.',
    start: [
      st('Ngọc về núi mới ba ngày, Hồ Cơ đã tới. Nó đánh hơi được linh khí từ chín tầng trời.'),
      st('Mỗi vùng đều có một kẻ đứng đầu như vậy. Chúng mạnh hơn đồng loại nhiều lần, nhưng ai góp sức hạ được đều có phần. Rủ thêm bạn cũng chẳng mất mặt.'),
    ],
    steps: [{ type: 'lead', mob: 'hong_ho', n: 1, text: 'Hạ Cửu Vĩ Hồ Cơ ở cuối Huyết Phong Lâm' }],
    end: [me('Trước khi tan đi, nó nói: "Hắn hứa sẽ trả lại đuôi thứ mười cho ta."'), st('Cáo không có đuôi thứ mười. Kẻ hứa điều đó hoặc rất ngu, hoặc biết rất rõ cách nói dối.')],
    reward: { exp: 0.32, gold: 2200, stones: 18, items: [{ slot: 'nhan', tier: 4, quality: 3 }] },
  },
  {
    id: 'q29', chapter: 5, title: 'Thành cũ dưới trăng đỏ', level: 16, giver: 'su_ton', turnIn: 'lang_van',
    journal: 'Qua hết rừng phong là một bãi chiến trường ba trăm năm tuổi. Trăng ở đó màu đỏ, và lính ở đó vẫn còn đứng gác.',
    start: [
      st('Dấu chân áo đỏ dẫn về Cổ Chiến Trường. Lăng Vân đã đi trước. Hãy tới đó gặp hắn.'),
      st('Âm Binh là người chết chưa được gọi tên. Khiên của chúng che hết phía trước. Nhớ bài học thứ nhất của ngươi.'),
    ],
    steps: [
      { type: 'kill', mob: 'am_binh', n: 14, text: 'Mở đường qua đám Âm Binh' },
      { type: 'use', props: ['bia1', 'bia2', 'bia3'], n: 3, text: 'Đọc ba tấm bia trận vong' },
    ],
    end: [
      me('Bia nào cũng khắc cùng một câu: "Trời sập ở phía đông, thành Huyết Nguyệt giữ tới người cuối cùng."'),
      lv('Vậy là Huyết Nguyệt từng là một tòa thành. Lính của họ chết để giữ trời, chứ không phải để phá trời.'),
    ],
    reward: { exp: 0.32, gold: 2300, stones: 14, items: [{ slot: 'phap_bao', tier: 4, quality: 2 }] },
  },
  {
    id: 'q30', chapter: 5, title: 'Đèn dẫn hồn', level: 17, giver: 'lang_van', turnIn: 'lang_van',
    journal: 'Quỷ Đăng từng là đèn soi đường cho lính về nhà. Không ai thắp nữa, nên chúng tự thắp lấy, bằng bất cứ thứ gì biết cháy.',
    start: [
      lv('Có bốn ngọn đèn dẫn hồn quanh bãi. Thắp lại được thì đám lính ngoài kia sẽ thôi đi vòng vòng.'),
      lv('Còn mấy cái đèn bay thì tránh xa ra. Thấy nó phồng lên là chạy, đừng đứng lại ngắm.'),
    ],
    steps: [
      { type: 'kill', mob: 'quy_dang', n: 14, text: 'Dập Quỷ Đăng' },
      { type: 'use', props: ['hon1', 'hon2', 'hon3', 'hon4'], n: 4, text: 'Thắp lại bốn ngọn đèn dẫn hồn' },
    ],
    end: [lv('Nhìn kìa. Có mấy bóng lính vừa cúi chào rồi tan đi. Ba trăm năm mới được về nhà.'), lv('Trong ánh đèn ta thấy trại của giáo đồ, ngay sau dãy tường đổ phía đông.')],
    reward: { exp: 0.33, gold: 2500, stones: 16, items: [{ slot: 'vu_khi', tier: 5, quality: 1 }] },
  },
  {
    id: 'q31', chapter: 5, title: 'Lá thư chưa gửi', level: 17, giver: 'lang_van', turnIn: 'to_linh',
    journal: 'Giáo đồ Huyết Nguyệt truyền tin bằng thư viết máu. Trong xấp thư ta lấy được có một tờ mực thường, nét chữ rất cẩn thận.',
    start: [
      lv('Muốn biết chúng định làm gì thì đọc thư của chúng. Lấy cho ta một xấp.'),
      lv('Bọn này vẽ trận ngay dưới chân ngươi. Thấy đất đỏ lên là bước ra.'),
    ],
    steps: [
      { type: 'collect', mob: 'huyet_tu', n: 9, chance: 0.55, item: 'Mật thư', text: 'Đoạt mật thư của Huyết Nguyệt Giáo Đồ' },
      { type: 'talk', npc: 'to_linh', text: 'Đưa lá thư mực thường cho Tô Linh' },
    ],
    end: [
      tl('Nét chữ này... là cha ta. "Linh nhi, hòm thuốc cha để trên vách đá, con lớn rồi hãy leo."'),
      tl('Ông còn sống. Ông ở trong đám người đó. {ten}, đưa ông về cho ta. Rồi muốn mắng gì thì để ta mắng.'),
    ],
    reward: { exp: 0.33, gold: 2600, stones: 16, hpPot: 12, mpPot: 10, items: [{ slot: 'mu', tier: 5, quality: 1 }] },
  },
  {
    id: 'q32', chapter: 5, title: 'Mài gươm trước trận', level: 18, giver: 'su_ton', turnIn: 'su_ton',
    journal: '{su} đưa ta quyển sách mỏng nhất trong tàng thư các. Bên trong chỉ có một chiêu.',
    start: [
      st('Chiêu này ta học năm bốn mươi tuổi. Ngươi học sớm hơn, vì ngươi không có hai mươi năm để chờ.'),
      st('Học xong thì xuống gặp Hỏa Lão. Mang vũ khí cùn ra trận là coi thường kẻ địch, mà coi thường kẻ địch thì chết rất oan.'),
    ],
    steps: [
      { type: 'learn', skill: 5, text: 'Lĩnh ngộ tuyệt kỹ của {tong}' },
      { type: 'enhance', slot: 'vu_khi', plus: 6, text: 'Cường hóa vũ khí lên +6' },
    ],
    end: [st('Được rồi. Bây giờ nhìn ngươi mới giống người mà kẻ địch phải tính tới.')],
    reward: { exp: 0.3, gold: 2600, stones: 24, items: [{ slot: 'ao', tier: 5, quality: 1 }] },
  },
  {
    id: 'q33', chapter: 5, title: 'Trống trận', level: 18, giver: 'lang_van', turnIn: 'lang_van',
    journal: 'Đêm nào trống cũng nổi. Âm Tướng Quân dàn quân ở chỗ hẹp nhất, đúng chỗ ông ta đã chết ba trăm năm trước.',
    start: [
      lv('Muốn qua dãy tường đổ phải qua ông ta. Lúc sống ông ta giữ cổng thành, chết rồi vẫn giữ.'),
      lv('Chắp tay chào một cái rồi hẵng đánh. Người như vậy đáng được chào.'),
    ],
    steps: [{ type: 'lead', mob: 'am_binh', n: 1, text: 'Đánh bại Âm Tướng Quân' }],
    end: [me('Ông ta hỏi: "Trời còn không?" Con nói còn. Thế là ông ta buông giáo.'), lv('...Đi tiếp đi. Ta cần đứng đây một lát.')],
    reward: { exp: 0.33, gold: 2800, stones: 20, items: [{ slot: 'quan', tier: 5, quality: 2 }] },
  },
  {
    id: 'q34', chapter: 5, title: 'Người áo đỏ', level: 19, giver: 'to_moc', turnIn: 'to_moc',
    journal: 'Sau dãy tường đổ có một người áo đỏ ngồi sắc thuốc. Ông không quay lại, chỉ hỏi: "Linh nhi có còn sợ sấm không?"',
    start: [
      tm('Ngươi leo được tới hòm thuốc của ta, vậy là đọc được chữ. Tốt. Ngồi xuống, ta không có nhiều thời gian.'),
      tm('Mười ba năm trước chúng bắt ta, vì ta biết đường linh mạch. Ta mặc áo đỏ để chúng khỏi tìm tới con bé.'),
      tm('Đêm nay Hộ Pháp ghép mảnh ngọc vào trăng. Lính gác quanh đàn tế phải bớt đi thì ta mới phá trận được.'),
    ],
    steps: [{ type: 'kill', mob: 'huyet_tu', n: 16, text: 'Dọn giáo đồ canh quanh đàn tế' }],
    end: [tm('Nghe thấy không? Chúng ngừng tụng rồi. Trận đã hở, nhưng Hộ Pháp cũng biết có người phản.'), tm('Mang cái này theo. Mũi tên ma văn cuối cùng ta khắc. Ta khắc ngược, nên nó sẽ quay lại phía chúng.')],
    reward: { exp: 0.33, gold: 3000, stones: 20, hpPot: 12, mpPot: 12, items: [{ slot: 'phap_bao', tier: 5, quality: 2 }] },
  },
  {
    id: 'q35', chapter: 5, title: 'Huyết Nguyệt Hộ Pháp', level: 19, giver: 'to_moc', turnIn: 'to_moc',
    journal: 'Trăng đỏ xuống thấp tới mức với tay là chạm. Dưới trăng, một người đang ghép mảnh ngọc vào khoảng không.',
    start: [
      tm('Trăng hắn ném ra bay sát đất, nhảy qua là được. Khi hắn giơ hai tay, máu sẽ dựng thành cột. Luôn có một khe hở, tìm cho ra.'),
      me('Ông không đi cùng sao?'),
      tm('Ta phải giữ cho trận đừng khép lại. Đi đi. Nếu ta không về, nói với con bé là hòm thuốc còn một ngăn bí mật.'),
    ],
    steps: [{ type: 'kill', mob: 'huyet_phap', n: 1, text: 'Đánh bại Huyết Nguyệt Hộ Pháp' }],
    end: [
      me('Hắn cười: "Ngươi cứu được một vầng trăng. Trên kia còn tám tầng nữa." Rồi hắn tan thành tro.'),
      tm('Mảnh ngọc của chúng, giờ là mảnh thứ tư của ngươi. Còn ta... ta vẫn còn đứng đây được này.'),
      tm('Áo này nên đốt đi thôi. Ngươi có lửa không?'),
    ],
    reward: { exp: 0.35, gold: 4000, stones: 30, items: [{ slot: 'nhan', tier: 5, quality: 3 }] },
  },
  {
    id: 'q36', chapter: 5, title: 'Trăng lặn', level: 20, giver: 'to_moc', turnIn: 'su_ton',
    journal: 'Mười ba năm, một người cha đi hái thuốc chưa về. Hôm nay ông đứng ngoài cửa Dược Các, chỉnh lại áo tới lần thứ tư.',
    start: [
      tm('Ta... không biết phải nói gì với nó. Ngươi vào trước được không?'),
      me('Cứ hỏi xem nàng có còn sợ sấm không.'),
    ],
    steps: [{ type: 'talk', npc: 'to_linh', text: 'Về Dược Các báo tin cho Tô Linh', lines: [
      { who: 'to_linh', text: 'Ngươi về rồi. Sao lại đứng ở cửa... Ai sau lưng ngươi vậy?' },
      { who: 'to_moc', text: 'Linh nhi. Cha hái thuốc về muộn.' },
      { who: 'to_linh', text: '...Muộn mười ba năm. Thuốc đâu? Đưa đây. Ngồi xuống, tay cha run thế kia, để con sắc.' },
    ] }],
    end: [
      st('Bốn mảnh ngọc trong tay ngươi. Đêm qua ta thấy tầng trời thứ nhất khép lại một vết nứt.'),
      me('Còn năm mảnh nữa. Hộ Pháp nói trên kia còn tám tầng.'),
      st('Biển Đông có một hòn đảo sáng cả đêm, thuyền đi không thấy về. Nhưng trước đó, ngươi phải kết Kim Đan. Nghỉ đi, {ten}. Đường còn dài.'),
    ],
    reward: { exp: 0, gold: 6000, stones: 40, items: [{ slot: 'ngoc', tier: 5, quality: 4 }] },
  },
];
export const questIndex = (id: string) => QUESTS.findIndex(q => q.id === id);
