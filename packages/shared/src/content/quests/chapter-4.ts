import type { Quest } from '../../core/types';
import { langVan, me, mocLao } from './speakers';

export const chapter4: Quest[] = [
  {
    id: 'q17',
    chapter: 3,
    title: 'Luyện Khí viên mãn',
    level: 10,
    giver: 'lang_van',
    turnIn: 'lang_van',
    journal:
      'Lăng Vân nói ta đã chạm tới ngưỡng cửa Trúc Cơ. Phải tích đủ linh khí tới viên mãn mới dám gọi thiên kiếp.',
    start: [
      langVan('Ngươi là người hạ Lang Vương? Còn trẻ hơn ta nghĩ. Ta là Lăng Vân, người của {tong}.'),
      langVan('Mảnh ngọc trong người ngươi đang gọi thiên kiếp. Không tránh được, chỉ có thể chuẩn bị cho tử tế.'),
      langVan(
        'Hãy tu luyện tới Luyện Khí viên mãn. Nhận lệnh treo thưởng, săn tinh anh, tìm cơ duyên. Đường nào cũng là tu.',
      ),
    ],
    steps: [{ type: 'perfect', realm: 0, text: 'Tích đầy exp ở Luyện Khí tầng 10' }],
    end: [langVan('Khí tràn mà không loạn. Tốt. Trời đã để mắt tới ngươi rồi đấy.')],
    reward: { exp: 0, gold: 500, stones: 8, hpPotions: 5, items: [{ slot: 'ao', tier: 2, quality: 2 }] },
  },
  {
    id: 'q18',
    chapter: 3,
    title: 'Thiên kiếp',
    level: 10,
    giver: 'lang_van',
    turnIn: 'lang_van',
    journal: 'Vọng Thiên Đài nằm trên đỉnh cao nhất của Trúc Lâm. Trời sẽ hỏi ba câu, bằng sấm sét.',
    start: [
      langVan('Vọng Thiên Đài ở đỉnh cao nhất của U Minh Trúc Lâm, phải dùng Khinh Công mới lên được.'),
      langVan('Thiên kiếp có ba đợt. Vệt sáng dưới đất là nơi sét sắp đánh. Đợt cuối, ngươi sẽ gặp một kẻ rất quen.'),
      langVan('Nếu thua cũng đừng sợ. Trời chỉ lấy đi một ít linh khí, rồi ngươi lại đứng lên hỏi tiếp.'),
    ],
    steps: [{ type: 'tribulation', realm: 0, text: 'Tới Vọng Thiên Đài và vượt thiên kiếp' }],
    end: [langVan('...Trúc Cơ. Ngươi vừa bước qua cánh cửa mà chín phần mười người tu hành dừng lại trước nó.')],
    reward: { exp: 0.18, gold: 800, stones: 10, items: [{ slot: 'vu_khi', tier: 3, quality: 2 }] },
  },
  {
    id: 'q19',
    chapter: 3,
    title: 'Ngự kiếm phi hành',
    level: 11,
    giver: 'lang_van',
    turnIn: 'lang_van',
    journal: 'Lăng Vân truyền cho ta thuật ngự kiếm. Bầu trời trong giấc mơ hóa ra có thật, tên nó là Vân Hải.',
    start: [
      langVan('Trúc Cơ rồi thì không cần đi bộ nữa. Đứng lên kiếm, giữ hơi thở, để linh lực nâng ngươi.'),
      langVan(
        'Ta chờ ngươi ở Vọng Thiên Đài. Bước qua thang mây bên cạnh đài, bay qua năm vòng linh khí rồi quay lại gặp ta. Bay tốn linh lực, nhớ đáp xuống đảo mà nghỉ.',
      ),
    ],
    steps: [
      { type: 'fly', text: 'Vào Vân Hải Nhai và ngự kiếm bay lên' },
      {
        type: 'use',
        props: ['ring1', 'ring2', 'ring3', 'ring4', 'ring5'],
        count: 5,
        text: 'Bay qua các vòng linh khí',
      },
    ],
    end: [langVan('Ngã mấy lần? Lần đầu ta ngã bảy lần. Không ai cười đâu, ở trên đó chỉ có hạc.')],
    reward: { exp: 0.24, gold: 700, mpPotions: 8, items: [{ slot: 'giay', tier: 3, quality: 2 }] },
  },
  {
    id: 'q20',
    chapter: 3,
    title: 'Ma văn trên biển mây',
    level: 11,
    giver: 'lang_van',
    turnIn: 'lang_van',
    journal:
      'Hạc trên Vân Hải trở nên hung dữ, giống hệt lũ Sơn Trư ngày nào. Trên đảo xa nhất có một tấm bia không nên ở đó.',
    start: [
      langVan('Hạc Vân Hải vốn hiền. Giờ chúng tấn công cả ta. Giống chuyện ở thôn ngươi, phải không?'),
      langVan('Trấn áp chúng, rồi bay tới hòn đảo xa nhất phía đông. Ta thấy có ánh đỏ ở đó.'),
    ],
    steps: [
      { type: 'kill', mob: 'van_hac', count: 8, text: 'Trấn áp Vân Hạc' },
      { type: 'kill', mob: 'thach_linh', count: 8, text: 'Phá Thạch Linh nhiễm ma khí' },
      { type: 'use', props: ['stele_ma'], count: 1, text: 'Tìm nguồn ánh đỏ trên đảo xa phía đông' },
    ],
    end: [
      me('Cùng một ma văn với mũi tên trong bụng Lang Vương. Bên dưới khắc: "Một mảnh đã về tay."'),
      langVan('Huyết Nguyệt Giáo... Vậy là chúng cũng đang gom Cửu Thiên Ngọc.'),
    ],
    reward: { exp: 0.3, gold: 900, stones: 12, items: [{ slot: 'phap_bao', tier: 3, quality: 2 }] },
  },
  {
    id: 'q21',
    chapter: 3,
    title: 'Lời mời của tiên môn',
    level: 11,
    giver: 'lang_van',
    turnIn: 'lang_van',
    journal: 'Thanh Vân Thôn đã yên. Nhưng chín tầng trời trong giấc mơ vẫn đang nứt ra từng chút một.',
    start: [
      langVan('Một mình ngươi không chống nổi Huyết Nguyệt Giáo, ta cũng vậy. {tong} cần biết chuyện này.'),
      langVan('Trước khi lên đường, hãy về chào Mộc Lão. Người tu hành đi xa, không phải ai cũng có dịp quay về.'),
    ],
    steps: [
      {
        type: 'talk',
        npc: 'moc_lao',
        text: 'Về Thanh Vân Thôn từ biệt Mộc Lão',
        lines: [
          mocLao('Vậy là con phải đi thật... Ta biết ngày này sẽ tới từ lúc thấy con phát sáng giữa ruộng.'),
          me('Con không biết bao giờ mới về được.'),
          mocLao('Không sao. Trà ở đây lúc nào cũng nóng. Đi đi, đừng ngoái lại, ta không muốn con thấy ta khóc.'),
        ],
      },
    ],
    end: [
      me('Con đi rồi sẽ về.'),
      langVan('Hai mảnh ngọc trên người ngươi, một mảnh trong tay chúng. Còn sáu mảnh nữa ở ngoài kia.'),
      langVan('Đi thôi, {ten}. Sơn môn {tong} đang chờ.'),
    ],
    reward: { exp: 0.3, gold: 1500, stones: 20, items: [{ slot: 'nhan', tier: 3, quality: 3 }] },
  },
];
