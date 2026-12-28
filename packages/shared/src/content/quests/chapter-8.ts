import type { Quest } from '../../core/types';
import { caLoc, giuDen, haiBa, loTam, me, thamSuong } from './speakers';

export const chapter8: Quest[] = [
  {
    id: 'q44',
    chapter: 7,
    title: 'Dầu đèn biển',
    level: 22,
    giver: 'hai_ba',
    turnIn: 'hai_ba',
    journal: 'Giữa trấn và hòn đảo có một vùng bão chưa bao giờ tan. Trong bão không thấy gì, phải tự mang đèn theo.',
    start: [
      haiBa('Muốn ra đảo thì phải qua một vùng bão. Nó nằm đó ba năm rồi, không đi đâu cả, cứ như ai buộc nó lại.'),
      haiBa(
        'Trong bão tối như đáy nồi. Đèn thường gặp gió là tắt. Đèn thắp bằng dầu Kiếm Ngư thì gió càng to càng sáng.',
      ),
      haiBa('Lấy cho ta mười hai bầu dầu. Nó phóng thẳng tới thì nhảy lên, đợi nó mắc cạn rồi hẵng tính.'),
    ],
    steps: [
      {
        type: 'collect',
        mob: 'kiem_ngu',
        count: 12,
        chance: 0.6,
        item: 'Dầu Kiếm Ngư',
        text: 'Lấy dầu từ Kiếm Ngư ngoài khơi',
      },
    ],
    end: [
      haiBa('Đủ một đèn. Cháy được ba đêm.'),
      haiBa('Ba năm trước ta cũng rót cho thằng cả một cây y như vầy. Dặn nó bao giờ hết dầu thì quay về.'),
      me('Con sẽ hỏi anh ấy còn dầu không.'),
      haiBa('...Ừ. Hỏi giúp ta. Mà nó có hết rồi thì cũng đừng mắng nó.'),
    ],
    reward: { exp: 0.2, gold: 6800, stones: 36, items: [{ slot: 'quan', tier: 6, quality: 2 }] },
  },
  {
    id: 'q45',
    chapter: 7,
    title: 'Xuyên bão',
    level: 22,
    giver: 'hai_ba',
    turnIn: 'ca_loc',
    journal: 'Lò Tám sợ nước từ bé. Sáng nay ông ấy tự đẩy thuyền xuống biển, tay run mà không chịu buông chèo.',
    start: [
      haiBa('Phải có người chở khách tới mép bão. Ta hỏi cả trấn rồi. Có mỗi một người gật đầu.'),
      loTam('Bảy ông anh nhà ta đi biển, đều đi về phía cái đèn ấy. Ta ở nhà rèn neo. Rèn mãi chẳng giữ được ai.'),
      loTam('Ta chở ngươi tới mép bão thôi. Ta nhìn mặt nước, không nhìn đèn. Từ đó ngươi tự bay lấy.'),
      loTam('Bay mau lên, bão này quây lại nhanh lắm. Lỡ có rơi thì đừng hoảng. Dân chài bảo ngoài đó có Ông.'),
      me('Ông nào?'),
      loTam('Cứ rơi đi rồi biết.'),
    ],
    steps: [{ type: 'dungeon', map: 'xuyen_bao', text: 'Nhờ Lò Tám chở ra mép bão rồi bay xuyên qua' }],
    end: [
      caLoc('Đừng nhìn lên! Nhìn xuống chân. Chân ai cũng được, chân ta đây này.'),
      me('Sao anh lại tự trói mình vào cọc?'),
      caLoc(
        'Buồn ngủ. Trói đứng thì không ngã được, không ngã thì không ngủ được. Ta nghĩ ra đấy, ba năm nay vẫn hiệu nghiệm.',
      ),
      me('Anh là người tàu Phúc Lộc? Mẹ anh hỏi anh còn dầu không.'),
      caLoc('...Bà cụ còn để cửa à?'),
      me('Đêm nào cũng để.'),
      caLoc('Gió biển ở đây cay mắt thật.'),
    ],
    reward: { exp: 0.25, gold: 7200, stones: 38, hpPotions: 14, mpPotions: 14 },
  },
  {
    id: 'q46',
    chapter: 7,
    title: 'Cập bến',
    level: 23,
    giver: 'ca_loc',
    turnIn: 'ca_loc',
    journal: 'Thủy thủ của ba mươi bảy con thuyền đi lại trên bến, mắt nhắm nghiền, tay vẫn làm động tác kéo lưới.',
    start: [
      caLoc('Anh em ta đấy. Ngủ mà vẫn đi, đi mà vẫn kéo lưới. Kéo không khí thôi, nhưng kéo đều lắm.'),
      caLoc('Đêm nào ngoài khơi có tiếng sáo thì đêm ấy cả bọn đi lên phía đèn. Sáng ra ta lại phải lùa về.'),
      me('Đánh thức họ được không?'),
      caLoc('Được, mà phải mạnh tay. Đừng ngại. Người ta dậy rồi sẽ cảm ơn. Có đứa chửi trước rồi mới cảm ơn.'),
      caLoc('Đụng một người là cả nhóm quay lại đấy. Họ tưởng ngươi là sóng.'),
    ],
    steps: [{ type: 'kill', mob: 'thuy_thu_mong_du', count: 16, text: 'Đánh thức Thủy Thủ Mộng Du trên bến' }],
    end: [
      caLoc('Có đứa hỏi ta hôm nay mồng mấy. Ta bảo mới hôm qua thôi. Nói ba năm thì nó ngất lại, phí công ngươi.'),
      caLoc(
        'Dây neo Phúc Lộc là ta chặt. Lúc ấy nhìn cái đèn thấy ấm quá, thấy sợi dây vướng quá. Ngươi đừng kể với mẹ ta.',
      ),
      me('Bà biết rồi. Bà vẫn để cửa.'),
      caLoc('...Tối nay họ lại ngủ thôi. Muốn khỏi hẳn thì phải hỏi cô thầy thuốc ở lưng chừng dốc.'),
    ],
    reward: { exp: 0.25, gold: 7500, stones: 40, items: [{ slot: 'mu', tier: 6, quality: 3 }] },
  },
  {
    id: 'q47',
    chapter: 7,
    title: 'Người thầy thuốc',
    level: 23,
    giver: 'ca_loc',
    turnIn: 'tham_suong',
    journal:
      'Lưng chừng đảo có một cái hang, trong hang hơn hai trăm người nằm ngủ. Có một người đi giữa họ, đếm từng hơi thở.',
    start: [
      caLoc('Cô ấy ở trong hang, chỗ có treo rèm cỏ. Đi tay không là cô ấy mắng. Không mắng to đâu, nhưng nhớ lâu.'),
      caLoc(
        'Mang ít phấn Dạ Quang Điệp lên. Thứ làm người ta ngủ thì cũng chế ra được thứ làm người ta tỉnh, cô ấy bảo thế.',
      ),
      caLoc('Bướm nó rắc từ trên cao. Dính phấn là chân nặng như đeo chì, thấy bụi sáng rơi thì tránh ra ngay.'),
    ],
    steps: [
      {
        type: 'collect',
        mob: 'da_quang_diep',
        count: 10,
        chance: 0.6,
        item: 'Phấn Dạ Quang',
        text: 'Lấy phấn Dạ Quang Điệp trong rừng',
      },
      { type: 'talk', npc: 'tham_suong', text: 'Mang phấn tới cho người thầy thuốc trong hang' },
    ],
    end: [
      thamSuong('Để lên bàn. Bàn kia cơ, bàn này có người nằm.'),
      me('Bà là Thẩm Sương.'),
      thamSuong('Là thầy thuốc. Tên thì lâu rồi không ai gọi, nghe hơi lạ tai.'),
      me('Tô Linh bảo tìm được mẹ thì bảo mẹ về mà mắng cả hai cha con.'),
      thamSuong('...Nó cao chừng nào rồi?'),
      me('Cao hơn con một chút, nếu tính cả lúc giận.'),
      thamSuong(
        'Ta sang đây vì một người không ngủ được, định ở lại một đêm. Chữa chưa xong thì tới lượt những người không dậy nổi.',
      ),
      thamSuong(
        'Hai trăm mười bốn người. Đêm nào ta cũng đếm một lượt xem còn thở đủ không. Đếm xong thì trời sáng, mà ở đây trời có sáng bao giờ đâu.',
      ),
    ],
    reward: { exp: 0.25, gold: 7800, stones: 40, items: [{ slot: 'nhan', tier: 6, quality: 3 }] },
  },
  {
    id: 'q48',
    chapter: 7,
    title: 'Rừng phát sáng',
    level: 24,
    giver: 'tham_suong',
    turnIn: 'tham_suong',
    journal:
      'Phấn ru ngủ rơi xuống từ một đôi cánh rộng bằng mái nhà. Thẩm Sương đã treo sẵn ba ngọn đèn trong rừng sâu.',
    start: [
      thamSuong('Phấn bướm con chỉ làm người ta mỏi chân. Thứ làm người ta ngủ ba năm là phấn của Điệp Hậu.'),
      thamSuong(
        'Bà ấy không ác. Bà ấy chỉ thích đèn, mà thích thì phải lao vào cho bằng được. Người với bướm ở đảo này giống nhau cả.',
      ),
      thamSuong(
        'Ta treo ba ngọn đèn mồi trong rừng. Thắp lên là bà ấy sà xuống, cháy cánh mà rơi. Đèn nào thắp rồi phải đợi nguội mới thắp lại được.',
      ),
      thamSuong('Nhớ thắp từng ngọn một. Ta thử thắp cả ba rồi, chạy mất một chiếc giày.'),
    ],
    steps: [{ type: 'leader', mob: 'diep_hau', count: 1, text: 'Dùng ba ngọn đèn mồi hạ Điệp Hậu trong rừng sâu' }],
    end: [
      thamSuong(
        'Cánh cháy rồi sẽ mọc lại, bướm ở đây vẫn thế. Nhưng đêm nay hai trăm mười bốn người kia ngủ thật. Ngủ thật thì mới dậy thật được.',
      ),
      thamSuong('Đưa tay ta xem có bỏng không. ...Tay ngươi sáng từ bao giờ thế?'),
      me('Từ bé. Con cũng không biết vì sao.'),
      thamSuong(
        'Ông lão trên hải đăng hỏi ta suốt mười mấy năm nay, có gặp ai bàn tay phát sáng không. Ta cứ tưởng ông ấy lẫn.',
      ),
    ],
    reward: { exp: 0.28, gold: 8200, stones: 42, items: [{ slot: 'vu_khi', tier: 6, quality: 3 }] },
  },
  {
    id: 'q49',
    chapter: 7,
    title: 'Một khắc đèn tắt',
    level: 24,
    giver: 'tham_suong',
    turnIn: 'giu_den',
    journal: 'Hải đăng Dạ Minh sáng ba trăm năm, chỉ mờ đi đúng một khắc. Người giữ đèn nhớ rõ đó là đêm nào.',
    start: [
      thamSuong('Đường lên đỉnh có ba cây đèn dọc vách đá. Gió thổi tắt cả rồi. Ngươi đi lên thì châm giúp ông ấy.'),
      thamSuong(
        'Ông ấy không cho ai lên. Nhưng thấy có người thắp đèn dọc đường thì ông ấy sẽ mở cửa. Ông ấy quý ai biết thắp đèn.',
      ),
    ],
    steps: [
      {
        type: 'use',
        props: ['den_doc1', 'den_doc2', 'den_doc3'],
        count: 3,
        text: 'Châm ba cây đèn dọc vách đá lên đỉnh',
      },
      { type: 'talk', npc: 'giu_den', text: 'Gặp người giữ hải đăng' },
    ],
    end: [
      giuDen('Đưa tay ra đây. Không phải tay ấy.'),
      giuDen(
        'Mười sáu năm trước, có một đêm ngọn đèn này tự mờ đi. Một khắc, không hơn. Ta không tắt nó. Ta sợ tới mức quên cả thở.',
      ),
      giuDen('Nhìn vào đất liền thì thấy một vệt sáng rơi xuống, xa lắm, chỗ người ta trồng lúa.'),
      me('Mười sáu năm trước Mộc Lão nhặt được con ở đầu ruộng.'),
      giuDen(
        'Vậy là khớp giờ. Đèn mờ đi để nhường sáng cho ngươi rơi. Ta ghi sổ đêm ấy là "trời quang, không có gì lạ". Để ta sửa lại.',
      ),
    ],
    reward: { exp: 0.28, gold: 8500, stones: 44, items: [{ slot: 'ngoc', tier: 6, quality: 3 }] },
  },
  {
    id: 'q50',
    chapter: 7,
    title: 'Giữ hải đăng',
    level: 25,
    giver: 'giu_den',
    turnIn: 'giu_den',
    journal:
      'Đêm xuống, bướm bay lên và người ngủ đi lên, tất cả đều về phía ngọn đèn. Ông lão nhờ ta giữ cửa một đêm.',
    start: [
      giuDen(
        'Tối nay tiếng sáo gần hơn mọi hôm. Người ngủ thì kéo lên, bướm thì sà xuống. Đứa nào tới gần cũng lấy đi một ít lửa.',
      ),
      giuDen('Ta lo dầu, ngươi lo cửa. Đừng để chúng xúm lại quanh đèn lâu quá. Đèn mà tắt thì coi như xong.'),
      me('Trước giờ ông giữ một mình à?'),
      giuDen('Có con cú giữ cùng. Nó nghỉ hưu năm ngoái rồi.'),
    ],
    steps: [{ type: 'dungeon', map: 'giu_den_bien', text: 'Cùng người giữ đèn thức trọn một đêm' }],
    end: [
      giuDen('Xong rồi à? Ta tưởng mới bắt đầu.'),
      me('Ba trăm năm đêm nào cũng như thế này sao?'),
      giuDen('Có đêm vắng hơn. Đêm vắng thì khó thức hơn.'),
      giuDen('Hôm nào rảnh cứ lên giữ cùng ta. Không phải ta cần đâu. Ngọn đèn nó thích có khách.'),
    ],
    reward: { exp: 0.3, gold: 8800, stones: 46, items: [{ slot: 'giay', tier: 6, quality: 3 }] },
  },
  {
    id: 'q51',
    chapter: 7,
    title: 'Ngọn đèn ba trăm năm',
    level: 25,
    giver: 'giu_den',
    turnIn: 'giu_den',
    journal: 'Ba tấm bia đứng rải rác trên đảo, chữ khắc vụng. Người khắc chúng cũng là người duy nhất còn đọc chúng.',
    start: [
      giuDen('Ngươi chưa hỏi đèn này thắp bằng gì. Người lịch sự thì không hỏi. Nhưng ta muốn ngươi biết.'),
      giuDen('Trên đảo có ba tấm bia ta khắc. Đọc đủ ba tấm rồi quay lại. Có sai chính tả thì đừng cười.'),
    ],
    steps: [
      { type: 'use', props: ['bia_den1', 'bia_den2', 'bia_den3'], count: 3, text: 'Đọc ba tấm bia của người giữ đèn' },
    ],
    end: [
      me('Dân thành Huyết Nguyệt đặt mảnh ngọc lên đỉnh tháp, để đoàn thuyền ra khơi biết lối về.'),
      giuDen(
        'Một trăm hai mươi thuyền. Họ đi tìm mảnh ngọc nằm dưới đáy biển. Để lại mảnh này cho ta giữ, dặn sáng ra thì tắt.',
      ),
      giuDen('Đêm thứ bảy ta nghe gà gáy. Gà gáy là sáng, nên ta tắt đèn. Rồi ta mở cửa nhìn ra. Trời vẫn tối nguyên.'),
      giuDen('Trên đảo này chưa từng có ai nuôi gà.'),
      me('Từ đêm ấy ông không ngủ nữa.'),
      giuDen('Lỡ họ về đúng lúc ta chợp mắt thì sao. Ngươi thử nghĩ xem.'),
    ],
    reward: { exp: 0.28, gold: 9200, stones: 48, items: [{ slot: 'ao', tier: 6, quality: 3 }] },
  },
  {
    id: 'q52',
    chapter: 7,
    title: 'Trời chưa sáng',
    level: 26,
    giver: 'giu_den',
    turnIn: 'giu_den',
    journal:
      'Tiếng sáo dừng lại. Mặt biển phồng lên như có quả đồi trở mình. Rồi từ dưới nước vọng lên một tiếng gà gáy.',
    start: [
      giuDen('Nghe thấy không? Sáo tắt rồi. Có người vừa đánh thức nó dậy.'),
      giuDen(
        'Con cá biết gáy. Ba trăm năm trước nó gáy một tiếng, cả đoàn thuyền lạc lối. Nó nuốt thuyền như ta ăn cơm.',
      ),
      giuDen(
        'Mũi con thuyền cũ dưới vách còn cái lò rèn. Nó há miệng thì ném sắt nung vào. Đừng ném lúc nó ngậm, phí sắt.',
      ),
      giuDen('Còn nó có gáy thì ngươi đừng nghe. Lần này ta ở trên đây với ngọn đèn. Ta không tắt đâu.'),
    ],
    steps: [{ type: 'dungeon', map: 'ngu_tinh', text: 'Xuống mũi thuyền cũ đối đầu Ngư Tinh' }],
    end: [
      me('Trong bụng nó có mười một con thuyền, buồm còn nguyên. Người trên thuyền vẫn đang ngủ.'),
      giuDen('Ngoài kia... có phải trời đang sáng không?'),
      me('Sáng rồi. Lần này sáng thật.'),
      giuDen('Ngươi chắc chứ? Ta không nghe gà gáy.'),
      me('Không có gà nào cả. Chỉ có nắng thôi.'),
      giuDen('...Vậy thì tắt đèn. Để ta. Việc này là của ta.'),
      giuDen('Cầm lấy mảnh ngọc này. Nó soi đủ rồi, giờ tới lượt nó được đi. Ta ngủ một lát. Đừng gọi.'),
    ],
    reward: { exp: 0.35, gold: 10500, stones: 52, items: [{ slot: 'vu_khi', tier: 7, quality: 2 }] },
  },
];
