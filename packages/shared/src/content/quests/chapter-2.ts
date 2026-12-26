import type { Quest } from '../../core/types';
import { me, mocLao, trucOng } from './speakers';

export const chapter2: Quest[] = [
  {
    id: 'q8',
    chapter: 1,
    title: 'Dấu chân trong sương',
    level: 5,
    giver: 'moc_lao',
    turnIn: 'moc_lao',
    journal:
      'Yêu khí đến từ U Minh Trúc Lâm. Mộc Lão nhắc tới một bia đá cổ giữa rừng, nơi khắc lời của người khai thôn.',
    start: [
      mocLao('Yêu khí từ linh mạch... Vậy lời đồn là thật. Giữa rừng trúc có một bia đá do người khai thôn để lại.'),
      mocLao(
        'Đọc được chữ trên đó, ta sẽ biết phải làm gì. Đi hết Linh Điền về phía đông là tới rừng. Đừng đi khi trời tối, mà... ở đó lúc nào cũng tối.',
      ),
    ],
    steps: [{ type: 'use', props: ['stele_tl'], count: 1, text: 'Tìm bia đá cổ trong U Minh Trúc Lâm' }],
    end: [
      me('Trên bia viết: "Sói đen nuốt ngọc, linh mạch hóa đục. Tìm người gác rừng."'),
      mocLao('Người gác rừng... Trúc Ông! Ông ấy vẫn còn sống sao?'),
    ],
    reward: { exp: 0.3, gold: 180, items: [{ slot: 'vu_khi', tier: 1, quality: 1 }] },
  },
  {
    id: 'q9',
    chapter: 1,
    title: 'Trúc yêu cản lối',
    level: 5,
    giver: 'moc_lao',
    turnIn: 'truc_ong',
    journal: 'Trúc Ông sống trong căn chòi trên ngọn trúc. Muốn leo lên đó phải dọn đường qua bầy Trúc Yêu.',
    start: [
      mocLao(
        'Trúc Ông sống trên cao, giữa rừng. Nhưng trúc nhiễm yêu khí đã thành tinh cả rồi. Dọn đường trước, rồi leo dần lên mà tìm.',
      ),
    ],
    steps: [
      { type: 'kill', mob: 'truc_yeu', count: 10, text: 'Hạ Trúc Yêu' },
      { type: 'talk', npc: 'truc_ong', text: 'Leo lên ngọn trúc tìm Trúc Ông' },
    ],
    end: [
      trucOng('Lâu lắm rồi mới có người leo được tới đây bằng chính chân mình. Ngồi đi, thở đã.'),
      trucOng('Mộc Lão vẫn khỏe chứ? Hồi trẻ ông ấy leo kém lắm.'),
    ],
    reward: { exp: 0.3, gold: 200, stones: 3, items: [{ slot: 'ao', tier: 1, quality: 1 }] },
  },
  {
    id: 'q10',
    chapter: 1,
    title: 'Lấy độc trị độc',
    level: 6,
    giver: 'truc_ong',
    turnIn: 'truc_ong',
    journal: 'Thanh Xà trên các tầng trúc giữ thứ nọc có thể giải yêu khí trong máu người. Trúc Ông biết cách bào chế.',
    start: [
      trucOng('Người trong thôn nhiễm yêu khí phải không? Thuốc giải nằm ngay trong nọc Thanh Xà.'),
      trucOng('Chúng nằm trên các tầng trúc phía đông. Thấy nó ngẩng đầu là biết sắp phun nọc, nhảy đi là vừa.'),
    ],
    steps: [
      {
        type: 'collect',
        mob: 'thanh_xa',
        count: 6,
        chance: 0.75,
        item: 'Túi nọc xanh',
        text: 'Thu thập Túi nọc xanh từ Thanh Xà',
      },
    ],
    end: [trucOng('Đủ rồi. Ta sẽ nhờ chim mang thuốc về thôn. Còn ngươi... chân cẳng nhanh nhẹn đấy.')],
    reward: { exp: 0.3, gold: 220, stones: 3, items: [{ slot: 'giay', tier: 1, quality: 1 }] },
  },
  {
    id: 'q11',
    chapter: 1,
    title: 'Khinh Công',
    level: 6,
    giver: 'truc_ong',
    turnIn: 'truc_ong',
    journal:
      'Trúc Ông truyền cho ta Khinh Công: đang ở trên không vẫn đạp gió nhảy thêm một lần. Ông treo ba chiếc chuông trên cao để thử tài ta.',
    start: [
      trucOng('Người ta nhảy một lần rồi rơi, vì tin rằng dưới chân không có gì. Nhưng dưới chân luôn có gió.'),
      trucOng(
        'Bấm nhảy thêm một lần nữa khi đang ở trên không. Ba chiếc chuông gió treo quanh đây, chạm được cả ba rồi quay về.',
      ),
    ],
    steps: [{ type: 'use', props: ['bell1', 'bell2', 'bell3'], count: 3, text: 'Dùng Khinh Công chạm chuông gió' }],
    end: [
      trucOng('Nghe chưa? Ba tiếng chuông, ba cao độ. Rừng này đã công nhận ngươi.'),
      trucOng('Giờ thì những chỗ trước đây ngươi chỉ đứng nhìn, hãy quay lại mà xem. Ở Linh Điền cũng có đấy.'),
    ],
    reward: { exp: 0.3, gold: 240, items: [{ slot: 'ngoc', tier: 1, quality: 1 }] },
  },
  {
    id: 'q12',
    chapter: 1,
    title: 'Mảnh ngọc biết gọi tên',
    level: 7,
    giver: 'truc_ong',
    turnIn: 'truc_ong',
    journal:
      'Trên vách đá phía đông có ánh sáng nhấp nháy theo nhịp tim ta. Trúc Ông bảo đó là thứ Lang Vương đánh rơi.',
    start: [
      trucOng('Vách đá cuối rừng, phía đông. Đêm nào nó cũng sáng, mà từ hôm ngươi tới thì sáng hơn.'),
      trucOng('Trước hết hãy tỉa bớt bầy Trúc Yêu, chúng đang kéo về phía ánh sáng.'),
    ],
    steps: [
      { type: 'kill', mob: 'truc_yeu', count: 12, text: 'Chặn bầy Trúc Yêu' },
      { type: 'use', props: ['jade1'], count: 1, text: 'Lấy mảnh ngọc trên vách đá phía đông' },
    ],
    end: [
      me('Khi con chạm vào, có tiếng ai đó gọi tên con.'),
      trucOng(
        'Cửu Thiên Ngọc... Ngọc vỡ làm nhiều mảnh. Lang Vương trong Hắc Phong Động nuốt mảnh lớn nhất, nên linh mạch mới đục.',
      ),
      trucOng('Mảnh ngọc này mở được phong ấn cửa động. Nó chọn ngươi, không phải ta.'),
    ],
    reward: { exp: 0.33, gold: 280, stones: 5, items: [{ slot: 'nhan', tier: 1, quality: 2 }] },
  },
];
