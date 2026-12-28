import type { Quest } from '../../core/types';
import { haiBa, loTam, me, suTon, toLinh, toMoc } from './speakers';

export const chapter7: Quest[] = [
  {
    id: 'q37',
    chapter: 6,
    title: 'Ngăn bí mật',
    level: 20,
    giver: 'to_moc',
    turnIn: 'to_linh',
    journal:
      'Hòm thuốc của nhà họ Tô có một ngăn không ai biết. Tô Mộc giấu nó mười ba năm, giấu cả với con gái. Hôm nay ông nhờ ta mở.',
    start: [
      toMoc('Hòm thuốc còn một ngăn dưới đáy. Ngươi mở giúp ta. Tay ta run.'),
      me('Sao ông không để Tô Linh mở?'),
      toMoc('Vì trong đó là chữ của mẹ nó. Với lại có chuyện này ta phải nói với ngươi trước.'),
      toMoc(
        'Mũi tên ma văn trong bụng Lang Vương, trên biển mây, trong rừng phong... đều do tay ta khắc. Chúng để ta sống vì ta khắc đẹp.',
      ),
      me('Lang Vương suýt nữa giết cả thôn.'),
      toMoc(
        'Ta biết. Mũi nào ta cũng khắc cạn đi một nét, mong nó chỉ điên chứ đừng chết. Chừng đó không đủ để ngươi tha cho ta. Ta chỉ không muốn ngươi nghe từ miệng người khác.',
      ),
    ],
    steps: [{ type: 'use', props: ['hom_thuoc'], count: 1, text: 'Mở ngăn bí mật của hòm thuốc ở Dược Các' }],
    end: [
      me('Trong ngăn chỉ có một tấm hải đồ. Góc dưới ký một chữ: "Sương".'),
      toLinh('Thẩm Sương. Tên mẹ ta.'),
      toLinh(
        'Mẹ khoanh đỏ một hòn đảo, ghi bên cạnh: "Ở đây có người không ngủ được. Ta sang xem sao." Cứ như sang nhà hàng xóm.',
      ),
      toLinh('Chuyện mấy mũi tên cha nói với ta rồi. Ta giận. Giận xong vẫn phải ăn cơm chung một mâm.'),
      toLinh('Ngươi mang hải đồ theo đi. Tìm được mẹ thì bảo mẹ về mà mắng cả hai cha con.'),
    ],
    reward: { exp: 0.12, gold: 4000, stones: 20, hpPotions: 10, mpPotions: 10 },
  },
  {
    id: 'q38',
    chapter: 6,
    title: 'Đường ra biển',
    level: 20,
    giver: 'su_ton',
    turnIn: 'hai_ba',
    journal:
      'Hết Cổ Chiến Trường là hết đất. Vọng Hải Trấn nằm ngay dưới vách đá, thuyền kéo hết lên bờ, lưới phơi đã mục.',
    start: [
      suTon('Hải đồ này vẽ bằng mật cá, hơ lửa mới hiện hết nét. Người vẽ nó cẩn thận hơn cả tàng thư các của ta.'),
      suTon(
        'Lối xuống Vọng Hải Trấn ở phía đông Cổ Chiến Trường, trên dãy tường cao. Sương mặn đọng ở đó, dễ thấy lắm.',
      ),
      suTon('Tới nơi thì hỏi người trong trấn trước, rồi hẵng nhảy xuống biển. Đừng làm ngược lại.'),
    ],
    steps: [
      {
        type: 'talk',
        npc: 'lo_tam',
        text: 'Hỏi Lò Tám ở Vọng Hải Trấn xem còn thuyền nào ra khơi',
        lines: [
          loTam('Thuyền à? Cả trấn còn mười một cái, cái nào ta cũng vá xong từ năm ngoái. Không ai tới lấy.'),
          me('Vì bão sao?'),
          loTam(
            'Dân chài mà sợ bão thì đói từ lâu rồi. Họ sợ cái đèn ngoài kia. Nhìn lâu là buồn ngủ, buồn ngủ là bẻ lái về phía nó.',
          ),
          loTam('Muốn rõ đầu đuôi thì sang quán Hải Bà. Nhớ gọi món đã rồi hẵng hỏi.'),
        ],
      },
      { type: 'talk', npc: 'hai_ba', text: 'Vào quán gặp Hải Bà' },
    ],
    end: [
      haiBa('Khách trên núi xuống? Ngồi đi. Hỏi gì cũng được, trừ chuyện bao giờ có thuyền.'),
      me('Vậy bao giờ có thuyền?'),
      haiBa('...Ba năm nay ba mươi bảy chiếc ra khơi, chưa chiếc nào về. Nhà ta có một. Đêm nào ta cũng để cửa.'),
      haiBa('Hòn đảo kia sáng suốt đêm. Ở đây ai cũng kéo rèm rồi mới đi ngủ. Khách cũng nên thế.'),
    ],
    reward: { exp: 0.15, gold: 4200, stones: 20, items: [{ slot: 'giay', tier: 5, quality: 3 }] },
  },
  {
    id: 'q39',
    chapter: 6,
    title: 'Thuyền không người',
    level: 20,
    giver: 'hai_ba',
    turnIn: 'hai_ba',
    journal:
      'Triều rút, xác thuyền nằm phơi trên bãi cạn. Buồm còn, lương khô còn, chăn vẫn gấp gọn. Chỉ không có người.',
    start: [
      haiBa('Triều rút là thấy thuyền trên bãi cạn. Thuyền không thủng, buồm không rách. Chỉ thiếu người.'),
      haiBa('Thuyền nào cũng có sổ nhật ký. Mang về cho ta ba cuốn. Ta chỉ cần nghe trang cuối.'),
      haiBa(
        'Coi chừng lũ Toái Giáp Giải. Nó giơ càng lên thì chém cả buổi cũng như gõ cửa nhà vắng. Vòng ra sau, hoặc đợi nó bổ hụt.',
      ),
    ],
    steps: [
      { type: 'kill', mob: 'toai_giap_giai', count: 14, text: 'Đuổi Toái Giáp Giải khỏi xác thuyền' },
      { type: 'use', props: ['nhatky1', 'nhatky2', 'nhatky3'], count: 3, text: 'Tìm nhật ký trên ba xác thuyền' },
    ],
    end: [
      haiBa('Đọc cho ta nghe. Mắt ta kém.'),
      me(
        'Trang cuối cuốn nào cũng giống nhau: "Phía trước có ánh đèn. Ấm lắm. Anh em ngủ cả rồi, tôi chợp mắt một lát."',
      ),
      haiBa('Phúc Lộc là thuyền của thằng cả nhà ta.'),
      haiBa('Chợp mắt thì cũng phải có lúc dậy chứ, đúng không? Chưa ai dám nói với ta là chúng nó chết.'),
    ],
    reward: { exp: 0.2, gold: 4500, stones: 22, items: [{ slot: 'phap_bao', tier: 5, quality: 3 }] },
  },
  {
    id: 'q40',
    chapter: 6,
    title: 'Ba vị thuốc dẫn',
    level: 20,
    giver: 'hai_ba',
    turnIn: 'hai_ba',
    journal:
      'Muốn ra đảo phải bay qua vùng nước sâu, mà gió ngoài đó chỉ Kim Đan mới chịu nổi. Hải Bà giữ một đơn thuốc cho người sắp kết đan.',
    start: [
      haiBa(
        'Ra đảo thì phải bay qua vùng nước sâu. Gió ngoài ấy quật rơi cả chim biển. Trúc Cơ như khách còn nhẹ lắm.',
      ),
      haiBa(
        'Mười mấy năm trước có một cô thầy thuốc cũng đứng đúng chỗ khách đang đứng. Cô ấy để lại một đơn thuốc dẫn.',
      ),
      me('Cô ấy tên gì?'),
      haiBa(
        'Có nói tên đâu. Ta chỉ nhớ cô ấy trả tiền trọ bằng ba thang thuốc ho, với lại hát ru dở lắm. Ba vị trong đơn, bãi cạn có đủ.',
      ),
    ],
    steps: [{ type: 'use', props: ['thuoc1', 'thuoc2', 'thuoc3'], count: 3, text: 'Tìm ba vị thuốc dẫn trên bãi cạn' }],
    end: [
      haiBa('San hô máu, rong đèn, muối sao. Đủ cả. Để lửa nhỏ, khuấy đúng một chiều, đừng nói chuyện với ấm thuốc.'),
      haiBa(
        'Thuốc này không làm khách mạnh lên đâu, chỉ làm khách tỉnh. Cô ấy bảo người kết đan hỏng phần nhiều là vì ngủ quên.',
      ),
      me('Nét chữ trên đơn giống hệt nét chữ trên hải đồ.'),
    ],
    reward: { exp: 0.2, gold: 4500, stones: 24, hpPotions: 12, mpPotions: 12 },
  },
  {
    id: 'q41',
    chapter: 6,
    title: 'Viên mãn lần hai',
    level: 20,
    giver: 'su_ton',
    turnIn: 'su_ton',
    journal: '{su} xuống tận Vọng Hải Trấn đợi ta. Người bảo có một chuyện phải kể trước khi ta kết đan.',
    start: [
      suTon('Ta tới từ sáng. Chuyện kết đan mà để ngươi làm một mình thì ta ngủ không yên.'),
      suTon(
        'Ta có một sư đệ, kết đan năm hai mươi chín tuổi. Giỏi hơn ta, mà cũng vội hơn ta. Đan thành được một nửa thì nứt.',
      ),
      suTon('Hắn còn sống, đang trồng rau sau núi. Rau ngon lắm. Chỉ có điều từ đó hắn không nhìn lên trời nữa.'),
      suTon('Cho nên đừng vội. Tích cho đầy, đầy tới mức thở ra cũng thấy tiếc, lúc ấy hẵng quay lại gặp ta.'),
    ],
    steps: [{ type: 'perfect', realm: 1, text: 'Tích đầy exp ở Trúc Cơ tầng 10' }],
    end: [
      suTon('Thở ra thử xem. ...Ừ, đầy rồi.'),
      me('Sư đệ của người có hối hận không?'),
      suTon('Hắn bảo có. Hối hận vì sáng hôm ấy chưa ăn gì. Ngươi ăn gì chưa?'),
    ],
    reward: { exp: 0, gold: 5000, stones: 26, hpPotions: 14, mpPotions: 12 },
  },
  {
    id: 'q42',
    chapter: 6,
    title: 'Kim Đan kiếp',
    level: 20,
    giver: 'su_ton',
    turnIn: 'su_ton',
    journal: 'Giữa bãi cạn có một bệ đá, sóng lớn mấy cũng không ngập. Người xưa ngồi đó đợi trời hỏi lần thứ hai.',
    start: [
      suTon('Bệ đá ở cuối bãi cạn. Uống thang thuốc kia đi rồi hẵng lên.'),
      suTon(
        'Lần trước trời hỏi ngươi là ai. Lần này trời hỏi ngươi đã làm gì. Sét đi rồi lửa còn ở lại, giống mọi việc ngươi từng làm.',
      ),
      suTon('Tâm Ma cũng lớn lên cùng ngươi. Ngươi học được gì, nó học được nấy.'),
    ],
    steps: [{ type: 'tribulation', realm: 1, text: 'Tới bệ đá giữa sóng và vượt Kim Đan kiếp' }],
    end: [
      suTon('Đưa tay đây. ...Nặng. Trong ngực ngươi giờ có một thứ nặng bằng quả núi, vậy mà bước chân lại nhẹ đi.'),
      me('Tâm Ma đánh đúng những chiêu con hay đánh. Con thấy mình hở ở đâu rồi.'),
      suTon('Vậy là nó dạy ngươi giỏi hơn ta. Từ nay gió biển không quật ngã ngươi được nữa.'),
    ],
    reward: { exp: 0.2, gold: 6000, stones: 30, items: [{ slot: 'ao', tier: 6, quality: 2 }] },
  },
  {
    id: 'q43',
    chapter: 6,
    title: 'Thần thông đầu tiên',
    level: 21,
    giver: 'su_ton',
    turnIn: 'su_ton',
    journal: 'Kim Đan có thần thông riêng của Kim Đan. Học xong thì phải tìm thứ gì thật cứng mà thử.',
    start: [
      suTon(
        'Thần thông này không có trong sách. Nó nằm sẵn trong viên đan của ngươi, ta chỉ giúp ngươi gọi tên nó ra.',
      ),
      suTon(
        'Còn chỗ để thử thì có rồi. Ngoài rạn mới mọc thêm một hòn đảo, hôm qua chưa có. Trên đảo có rương báu, nắp mở sẵn.',
      ),
      me('Nghe đáng ngờ quá.'),
      suTon(
        'Tốt, ngươi lớn thật rồi. Mai nó thì đừng phí sức, cứ nhằm cái đầu. Thấy nước dâng thì trèo lên xác thuyền.',
      ),
    ],
    steps: [
      { type: 'learn', skill: 8, text: 'Lĩnh ngộ thần thông Kim Đan của {tong}' },
      { type: 'leader', mob: 'ngao_dao', count: 1, text: 'Lật tẩy Ngao Đảo ngoài rạn' },
    ],
    end: [
      me('Nó nhả ra một cái mỏ neo khắc chữ "Phúc Lộc". Dây neo không đứt. Có người chặt, từ phía trong thuyền.'),
      suTon('Người trên thuyền tự chặt neo để đi về phía ánh đèn. Vậy là họ không gặp nạn. Họ được gọi tới.'),
      suTon('Ta phải về núi, ba tông không có người là cãi nhau. Hải Bà biết đường ra đảo. Nhớ kéo rèm trước khi ngủ.'),
    ],
    reward: { exp: 0.25, gold: 6500, stones: 34, items: [{ slot: 'vu_khi', tier: 6, quality: 2 }] },
  },
];
