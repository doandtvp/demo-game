import type { Quest } from '../../core/types';
import { daiNguu, me, mocLao, trucOng } from './speakers';

export const chapter3: Quest[] = [
  {
    id: 'q13',
    chapter: 2,
    title: 'Thắp lại linh đăng',
    level: 7,
    giver: 'truc_ong',
    turnIn: 'truc_ong',
    journal:
      'Trong động từng có ba ngọn linh đăng trấn giữ yêu khí. Thắp lại chúng thì mới nhìn thấy đường tới hang sói.',
    start: [
      trucOng('Trong động có ba ngọn linh đăng, tắt đã lâu. Rót linh khí vào là chúng sáng lại, yêu khí sẽ loãng đi.'),
      trucOng('Coi chừng lũ Hắc Biên trên đầu. Chúng bổ xuống nhanh lắm, đứng yên chờ rồi hãy đánh.'),
    ],
    steps: [
      { type: 'kill', mob: 'hac_bien', count: 10, text: 'Hạ Hắc Biên trong động' },
      { type: 'use', props: ['lamp1', 'lamp2', 'lamp3'], count: 3, text: 'Thắp ba ngọn linh đăng' },
    ],
    end: [trucOng('Từ trên này ta cũng thấy khói đen nhạt đi. Tốt lắm. Nhưng ánh sáng cũng đánh thức bầy sói rồi.')],
    reward: { exp: 0.3, gold: 320, stones: 5, items: [{ slot: 'vu_khi', tier: 2, quality: 1 }] },
  },
  {
    id: 'q14',
    chapter: 2,
    title: 'Bầy sói đen',
    level: 8,
    giver: 'truc_ong',
    turnIn: 'dai_nguu',
    journal:
      'Tinh huyết Hắc Lang có thể luyện vào vũ khí để phá lớp da của Lang Vương. Phải mang về cho Thiết Đại Ngưu.',
    start: [
      trucOng('Da Lang Vương cứng như sắt nguội. Muốn chém thủng, vũ khí phải ngấm tinh huyết của chính bầy nó.'),
      trucOng('Lấy cho đủ rồi về gặp Thiết Đại Ngưu. Thanh kiếm đầu tiên của ta cũng do ông nội hắn rèn.'),
    ],
    steps: [
      { type: 'kill', mob: 'hac_lang', count: 10, text: 'Hạ Hắc Lang' },
      {
        type: 'collect',
        mob: 'hac_lang',
        count: 5,
        chance: 0.6,
        item: 'Tinh huyết sói',
        text: 'Thu thập Tinh huyết sói',
      },
    ],
    end: [daiNguu('Tinh huyết Hắc Lang! Cả đời ta mới thấy hai lần. Đưa đây, nhanh, kẻo nguội mất!')],
    reward: { exp: 0.3, gold: 380, stones: 8, items: [{ slot: 'phap_bao', tier: 2, quality: 1 }] },
  },
  {
    id: 'q15',
    chapter: 2,
    title: 'Huyết luyện thần binh',
    level: 9,
    giver: 'dai_nguu',
    turnIn: 'dai_nguu',
    journal: 'Vũ khí đạt +4 sẽ thức tỉnh dòng ẩn đầu tiên. Đại Ngưu nói đó là lúc sắt bắt đầu có hồn.',
    start: [
      daiNguu(
        'Ép vũ khí lên +4 đi. Tới đó nó sẽ thức tỉnh một dòng ẩn, và từ mốc ấy trở đi có ép hỏng cũng không tụt quá +4. Cứ mạnh dạn!',
      ),
    ],
    steps: [{ type: 'enhance', slot: 'vu_khi', level: 4, text: 'Cường hóa vũ khí đang dùng lên +4' }],
    end: [daiNguu('ĐẸP! Nhìn vân máu trên thân nó kìa. Đi đi, chém con sói già đó cho ta!')],
    reward: { exp: 0.24, gold: 300, stones: 6, hpPotions: 8, mpPotions: 6 },
  },
  {
    id: 'q16',
    chapter: 2,
    title: 'Hắc Phong Lang Vương',
    level: 9,
    giver: 'dai_nguu',
    turnIn: 'moc_lao',
    journal: 'Cuối động là hang ổ Lang Vương. Mảnh ngọc trong ngực ta mỗi bước lại nóng hơn.',
    start: [
      daiNguu('Khoan! Mới ép mỗi vũ khí thôi à? Áo mũ cũng ép lên +4 đi. Móng nó cào giáp mỏng như cào giấy.'),
      daiNguu('Con sói đó nằm tận đáy động, phía đông. Ta nghe các cụ kể hai điều.'),
      daiNguu(
        'Một: chỗ nào mặt đất đỏ lên thì cút khỏi chỗ đó. Hai: gió của nó chạy sát đất, nhảy là qua. Uống thuốc sớm, đừng tiếc!',
      ),
    ],
    steps: [{ type: 'kill', mob: 'lang_vuong', count: 1, text: 'Đánh bại Hắc Phong Lang Vương' }],
    end: [
      mocLao('Con... con làm được thật rồi. Nước giếng sáng nay đã trong trở lại.'),
      me('Trong bụng nó có mảnh ngọc này. Và cả một mũi tên có ma văn đỏ. Có người cố tình cho nó nuốt ngọc.'),
      mocLao('...Có vị khách đang chờ con. Người ta từ trên trời xuống.'),
    ],
    reward: { exp: 0.3, gold: 800, stones: 10, items: [{ slot: 'ngoc', tier: 2, quality: 3 }] },
  },
];
