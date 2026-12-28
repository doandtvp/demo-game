import type { Quest } from '../../core/types';
import { hoaLao, lamTich, langVan, me, suTon, toLinh } from './speakers';

export const chapter5: Quest[] = [
  {
    id: 'q22',
    chapter: 4,
    title: 'Đường lên Hội Tiên Phong',
    level: 12,
    giver: 'lang_van',
    turnIn: 'su_ton',
    journal:
      'Sau hòn đảo mây xa nhất là một ngọn núi không có trên bản đồ nào. Thiên Kiếm Tông, Hồng Hoang Môn và Vạn Pháp Cốc cùng dựng sơn môn ở đó, mỗi nhà giữ một đỉnh.',
    start: [
      langVan('Tu vi vừa đủ rồi. Bay tới đảo có tấm bia ma văn, mây ở đó sẽ mở ra cho ngươi.'),
      me('Ba tông ở chung một núi, không đánh nhau sao?'),
      langVan(
        'Có chứ. Mỗi năm một lần, đánh xong thì cùng nhau uống rượu. Vào tới nơi cứ nói tên ta, đừng nói ta còn nợ tiền rượu.',
      ),
    ],
    steps: [{ type: 'talk', npc: 'su_ton', text: 'Từ đảo xa phía đông Vân Hải, lên Hội Tiên Phong bái kiến {su}' }],
    end: [
      suTon('Ngươi là đứa trẻ mang hai mảnh Cửu Thiên Ngọc? Trông gầy hơn ta nghĩ.'),
      me('Con là {ten}, người Thanh Vân Thôn.'),
      suTon(
        'Thanh Vân... Ba trăm năm rồi mới có người mang ngọc từ hướng ấy đi lên. Vào đi. Từ hôm nay ngươi là đệ tử {tong}.',
      ),
    ],
    reward: {
      exp: 0.28,
      gold: 1200,
      stones: 12,
      hpPotions: 8,
      mpPotions: 8,
      items: [{ slot: 'mu', tier: 3, quality: 2 }],
    },
  },
  {
    id: 'q23',
    chapter: 4,
    title: 'Bài học thứ nhất',
    level: 12,
    giver: 'su_ton',
    turnIn: 'su_ton',
    journal:
      '{su} không dạy ta chiêu nào trong ba ngày đầu, chỉ bắt quét sân. Ngày thứ tư mới hỏi: "Lúc quét, ngươi nhìn lá hay nhìn chổi?"',
    start: [
      suTon('Đòn của ngươi có lực mà không có đường. Đây là tâm quyết của bản môn, học đi rồi đem ra dùng thử.'),
      suTon('Dưới núi là Huyết Phong Lâm. Mùa này hồ ly ba đuôi ra phá đường vận dược. Đừng nhìn vào mắt nó.'),
    ],
    steps: [
      { type: 'learn', skill: 3, text: 'Lĩnh ngộ chiêu mới của {tong}' },
      { type: 'kill', mob: 'hong_ho', count: 14, text: 'Dẹp Hồng Vĩ Hồ trong Huyết Phong Lâm' },
    ],
    end: [
      me('Nó biến mất, rồi hiện ra ngay sau lưng con.'),
      suTon('Vậy ngươi đã học được bài thứ nhất: đánh nhau thì phải biết sau lưng mình có gì.'),
    ],
    reward: { exp: 0.32, gold: 1300, stones: 8, items: [{ slot: 'quan', tier: 3, quality: 2 }] },
  },
  {
    id: 'q24',
    chapter: 4,
    title: 'Người quen trong Dược Các',
    level: 13,
    giver: 'to_linh',
    turnIn: 'to_linh',
    journal:
      'Không ngờ gặp Tô Linh ở đây. Nàng nói lên núi để học thuốc. Nhưng tay nàng cứ nắm chặt một chiếc hòm cũ có khắc tên "Tô Mộc".',
    start: [
      toLinh('Ngươi tưởng chỉ mình ngươi biết đi xa à? Dược Các nhận ta rồi. Từ giờ hết đan thì tìm ta, giá như cũ.'),
      me('Chiếc hòm đó... là của phụ thân ngươi?'),
      toLinh('Ừ, ông để quên trên vách đá, mãi ta mới leo tới. Năm ta bảy tuổi ông đi hái thuốc rồi không về.'),
      toLinh('Mẹ thì ra biển chữa bệnh từ trước đó nữa. Trong nhà còn mỗi ta với cái hòm này.'),
      toLinh(
        'Có người từng thấy cha trong rừng phong đỏ. Trong hòm có lá thư mực phai gần hết, ta cần hồ hỏa để soi cho hiện chữ.',
      ),
    ],
    steps: [
      { type: 'collect', mob: 'hong_ho', count: 8, chance: 0.5, item: 'Hồ hỏa', text: 'Thu hồ hỏa từ Hồng Vĩ Hồ' },
    ],
    end: [
      toLinh('Mực hiện lên rồi... "Đừng tìm cha. Người mặc áo đỏ không phải ai cũng là người xấu."'),
      toLinh('Câu này nghĩa là gì chứ? Áo đỏ nào?'),
    ],
    reward: { exp: 0.3, gold: 1400, hpPotions: 10, mpPotions: 6, items: [{ slot: 'vu_khi', tier: 4, quality: 1 }] },
  },
  {
    id: 'q25',
    chapter: 4,
    title: 'Tơ nhện nhuộm máu',
    level: 13,
    giver: 'lam_tich',
    turnIn: 'lam_tich',
    journal:
      'Ba đệ tử tuần núi mất tích. Lâm Tịch chép tên họ vào cột "vào", để trống cột "ra", rồi nhìn ta mà không nói gì.',
    start: [
      lamTich('Ba người, đi từ hôm kia. Đèn hồn của họ vẫn sáng, nghĩa là còn sống.'),
      lamTich('Huyết Văn Chu không ăn ngay. Chúng cuốn con mồi vào kén, để dành. Ngươi tìm kén tơ đỏ trên cao ấy.'),
    ],
    steps: [
      { type: 'kill', mob: 'huyet_chu', count: 12, text: 'Diệt Huyết Văn Chu' },
      { type: 'use', props: ['ken1', 'ken2', 'ken3'], count: 3, text: 'Phá kén tơ, cứu đệ tử tuần núi' },
    ],
    end: [
      lamTich('Đủ cả ba. Cột "ra" hôm nay dài bằng cột "vào". Cảm ơn ngươi.'),
      lamTich('Họ kể lũ nhện nghe theo tiếng sáo của một kẻ áo đỏ. Yêu thú không tự biết nghe sáo đâu.'),
    ],
    reward: { exp: 0.32, gold: 1500, stones: 10, items: [{ slot: 'ao', tier: 4, quality: 1 }] },
  },
  {
    id: 'q26',
    chapter: 4,
    title: 'Con rối không chủ',
    level: 14,
    giver: 'lang_van',
    turnIn: 'hoa_lao',
    journal:
      'Trong rừng có những con rối gỗ cầm đao đi tuần. Thợ làm ra chúng đã chết từ lâu, vậy mà bánh răng vẫn được tra dầu mới.',
    start: [
      langVan('Rối gỗ trong rừng vốn để gánh nước. Giờ tay nào cũng lắp đao. Lấy lõi của chúng về đây.'),
      langVan(
        'Khi nó xoay thì đừng lại gần. Ta có một vết sẹo để chứng minh chuyện đó, nhưng chỗ ấy không tiện cho xem.',
      ),
    ],
    steps: [
      {
        type: 'collect',
        mob: 'khoi_loi',
        count: 8,
        chance: 0.55,
        item: 'Lõi gỗ khắc ma văn',
        text: 'Lấy lõi gỗ của Mộc Khôi Lỗi',
      },
      { type: 'talk', npc: 'hoa_lao', text: 'Mang lõi gỗ cho Hỏa Lão xem' },
    ],
    end: [
      hoaLao(
        'Để ta xem... Gỗ phong ba trăm tuổi, dầu mới tra tháng trước. Còn cái ma văn này, ta thấy rồi. Ở cửa Kiếm Trủng.',
      ),
      hoaLao('Kiếm Trủng là chỗ chôn kiếm của các đời tổ sư, có con giao long canh. Có kẻ đang thử mở nó ra.'),
    ],
    reward: { exp: 0.32, gold: 1600, stones: 14, items: [{ slot: 'giay', tier: 4, quality: 1 }] },
  },
  {
    id: 'q27',
    chapter: 4,
    title: 'Kiếm Trủng',
    level: 15,
    giver: 'lam_tich',
    turnIn: 'su_ton',
    journal:
      'Mảnh ngọc trong ngực ta rung lên mỗi lần đi ngang cửa bí cảnh. Dưới kia có một mảnh nữa. Và nó cũng đang gọi.',
    start: [
      lamTich(
        'Kiếm Trủng có bốn gian, mỗi gian một loại thủ hộ. Dọn xong gian này cửa gian sau mới mở. Ngã ba lần thì trận pháp tự đẩy ngươi ra.',
      ),
      lamTich('Đi một mình được, đi cùng tổ đội cũng được. Cần mở thì nói với ta. Ta sẽ ghi tên ngươi vào cột "vào".'),
      me('Cột "ra" nhớ chừa chỗ cho ta.'),
    ],
    steps: [{ type: 'dungeon', map: 'bi_canh', text: 'Vượt qua Kiếm Trủng Bí Cảnh' }],
    end: [
      me('Con rồng không muốn giết con. Nó chỉ không cho ai mang mảnh ngọc đi.'),
      suTon(
        'Nó canh vật này ba trăm năm, theo lời hứa với người đã chết. Giờ nó giao cho ngươi. Mảnh thứ ba của ngươi đó.',
      ),
      suTon('Từ giờ, kẻ muốn tìm ngọc sẽ không cần đi tìm nữa. Chúng chỉ cần tìm ngươi.'),
    ],
    reward: { exp: 0.32, gold: 2000, stones: 20, items: [{ slot: 'ngoc', tier: 4, quality: 3 }] },
  },
  {
    id: 'q28',
    chapter: 4,
    title: 'Tiếng cười trong lá',
    level: 15,
    giver: 'su_ton',
    turnIn: 'su_ton',
    journal:
      'Lá phong rơi ngược lên trời. Đệ tử gác núi nói đó là lúc Hồ Cơ chín đuôi về rừng. Ai nghe tiếng cười mà quay đầu lại thì quên mất đường về.',
    start: [
      suTon('Ngọc về núi mới ba ngày, Hồ Cơ đã tới. Nó đánh hơi được linh khí từ chín tầng trời.'),
      suTon(
        'Mỗi vùng đều có một kẻ đứng đầu như vậy. Chúng mạnh hơn đồng loại nhiều lần, nhưng ai góp sức hạ được đều có phần. Rủ thêm bạn cũng chẳng mất mặt.',
      ),
    ],
    steps: [{ type: 'leader', mob: 'hong_ho', count: 1, text: 'Hạ Cửu Vĩ Hồ Cơ ở cuối Huyết Phong Lâm' }],
    end: [
      me('Trước khi tan đi, nó nói: "Hắn hứa sẽ trả lại đuôi thứ mười cho ta."'),
      suTon('Cáo không có đuôi thứ mười. Kẻ hứa điều đó hoặc rất ngu, hoặc biết rất rõ cách nói dối.'),
    ],
    reward: { exp: 0.32, gold: 2200, stones: 18, items: [{ slot: 'nhan', tier: 4, quality: 3 }] },
  },
];
