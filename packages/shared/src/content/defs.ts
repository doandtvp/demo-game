import type { ClassId, Element, MobId, NpcId, Rank, Slot, StatKey } from '../types';

export const ELEMENTS: Record<Element, { name: string; color: string; beats: Element; desc: string }> = {
  kim: { name: 'Kim', color: '#e8d9a0', beats: 'moc', desc: 'Sắc bén. Khắc Mộc.' },
  moc: { name: 'Mộc', color: '#7ccf6b', beats: 'tho', desc: 'Sinh trưởng. Khắc Thổ.' },
  tho: { name: 'Thổ', color: '#c99a5b', beats: 'thuy', desc: 'Vững chãi. Khắc Thủy.' },
  thuy: { name: 'Thủy', color: '#6bb8f0', beats: 'hoa', desc: 'Uyển chuyển. Khắc Hỏa.' },
  hoa: { name: 'Hỏa', color: '#ff7a52', beats: 'kim', desc: 'Bộc phát. Khắc Kim.' },
};

export interface SkillDef {
  id: string; name: string; level: number; mp: number; cd: number; range: number; mult: number; per: number; desc: string;
  /** Chiêu thân pháp: lướt bao nhiêu giây. */ dash?: number;
  /** Tâm pháp bị động: mỗi cấp cộng [số thẳng, phần trăm]. */ pas?: Partial<Record<StatKey, [flat: number, pct: number]>>;
}
export interface ClassDef {
  name: string; sect: string; main: 'can' | 'linh'; color: string; tagline: string; desc: string;
  basic: { mult: number; range: number; interval: number; targets: number }; skills: SkillDef[];
}
export const MAX_SKILL = 5;
/** Số chiêu chủ động; các mục phía sau trong danh sách là tâm pháp bị động. */
export const ACTIVE = 6;
export const ACTIVES = [0, 1, 2, 3, 4, 5];

export const CLASSES: Record<ClassId, ClassDef> = {
  kiem: {
    name: 'Kiếm Tu', sect: 'Thiên Kiếm Tông', main: 'can', color: '#7fd4ff',
    tagline: 'Cận chiến, bền bỉ, phản đòn',
    desc: 'Lấy thân làm vỏ, lấy ý làm gươm. Áp sát kẻ địch, đánh liên hoàn ba nhịp và dùng kiếm trận hộ thân.',
    basic: { mult: 1.05, range: 40, interval: 0.4, targets: 3 },
    skills: [
      { id: 'kiem_khi', name: 'Kiếm Khí Trảm', level: 2, mp: 10, cd: 3.2, range: 170, mult: 1.7, per: 0.22, desc: 'Phóng kiếm khí xuyên qua mọi kẻ địch trên đường bay.' },
      { id: 'ho_the', name: 'Hộ Thể Kiếm Trận', level: 5, mp: 20, cd: 15, range: 0, mult: 0.55, per: 0.08, desc: 'Trong 8 giây: phòng thủ tăng 60%, phản lại một phần sát thương, kiếm xoay chém kẻ địch ở gần.' },
      { id: 'van_kiem', name: 'Vạn Kiếm Quy Tông', level: 8, mp: 34, cd: 11, range: 120, mult: 0.95, per: 0.12, desc: 'Triệu hồi mưa kiếm, đánh 5 lần lên mọi kẻ địch phía trước.' },
      { id: 'truy_anh', name: 'Truy Ảnh Kiếm Bộ', level: 12, mp: 22, cd: 8, range: 130, mult: 2.1, per: 0.27, dash: 0.36, desc: 'Hóa thành vệt sáng lướt xuyên qua kẻ địch, chém mọi thứ trên đường. Trong lúc lướt không dính đòn.' },
      { id: 'ngu_kiem', name: 'Ngự Kiếm Thuật', level: 15, mp: 32, cd: 13, range: 230, mult: 0.74, per: 0.095, desc: 'Thả sáu phi kiếm, mỗi thanh tự tìm một kẻ địch ở xa mà đâm tới.' },
      { id: 'kiem_vuc', name: 'Kiếm Vực', level: 18, mp: 50, cd: 26, range: 100, mult: 0.62, per: 0.08, desc: 'Cắm kiếm lập vực trong 6 giây. Kẻ địch bên trong bị chém liên tục và chậm lại, bản thân hồi sinh lực mỗi nhịp.' },
      { id: 'kiem_tam', name: 'Kiếm Tâm Thông Minh', level: 10, mp: 0, cd: 0, range: 0, mult: 0, per: 0, pas: { atk: [0, 0.03], crit: [9, 0] }, desc: 'Tâm sáng như gương, kiếm ra không do dự. Tăng công và chí mạng.' },
      { id: 'thiet_cot', name: 'Kim Cang Kiếm Cốt', level: 14, mp: 0, cd: 0, range: 0, mult: 0, per: 0, pas: { hp: [0, 0.04], def: [0, 0.05] }, desc: 'Rèn xương như rèn kiếm. Tăng sinh lực và phòng thủ.' },
    ],
  },
  phap: {
    name: 'Pháp Tu', sect: 'Vạn Pháp Cốc', main: 'linh', color: '#c79bff',
    tagline: 'Tầm xa, diện rộng, khống chế',
    desc: 'Mượn linh khí trời đất hóa thành lửa, băng và sấm. Giữ khoảng cách, đóng băng rồi thiêu rụi cả bầy.',
    basic: { mult: 1.02, range: 165, interval: 0.5, targets: 1 },
    skills: [
      { id: 'hoa_cau', name: 'Hỏa Cầu Thuật', level: 2, mp: 12, cd: 3.4, range: 180, mult: 1.75, per: 0.22, desc: 'Ném cầu lửa nổ lan, thiêu đốt thêm trong 3 giây.' },
      { id: 'bang_phuoc', name: 'Băng Phược', level: 5, mp: 22, cd: 10, range: 180, mult: 1.1, per: 0.14, desc: 'Đóng băng kẻ địch quanh mục tiêu 2 giây, sau đó làm chậm.' },
      { id: 'loi_tran', name: 'Thiên Lôi Trận', level: 8, mp: 36, cd: 11, range: 190, mult: 0.95, per: 0.12, desc: 'Gọi 5 tia sét liên tiếp xuống khu vực quanh mục tiêu.' },
      { id: 'long_quyen', name: 'Long Quyển Phong', level: 12, mp: 28, cd: 10, range: 190, mult: 0.5, per: 0.065, desc: 'Thả cơn lốc cuốn tới trước, hút kẻ địch gom lại một chỗ và cắt 6 lần.' },
      { id: 'thuan_di', name: 'Thuấn Di', level: 15, mp: 22, cd: 9, range: 120, mult: 1.5, per: 0.2, dash: 0.34, desc: 'Tan vào hư không rồi hiện ra ở phía trước. Chỗ vừa đứng nổ tung thành lôi trường, trói chân kẻ địch.' },
      { id: 'thien_hoa', name: 'Thiên Hỏa Lưu Tinh', level: 18, mp: 58, cd: 24, range: 210, mult: 5.4, per: 0.7, desc: 'Gọi thiên thạch rơi xuống mục tiêu, nổ rất rộng và để lại lửa cháy.' },
      { id: 'tu_linh', name: 'Tụ Linh Quyết', level: 10, mp: 0, cd: 0, range: 0, mult: 0, per: 0, pas: { mp: [0, 0.07], atk: [0, 0.03] }, desc: 'Khép mở kinh mạch theo hơi thở trời đất. Tăng linh lực và công.' },
      { id: 'nguyen_than', name: 'Nguyên Thần Ngưng Tụ', level: 14, mp: 0, cd: 0, range: 0, mult: 0, per: 0, pas: { crit: [9, 0], hp: [0, 0.04] }, desc: 'Thần thức tụ lại thành hình. Tăng chí mạng và sinh lực.' },
    ],
  },
};

export const NPCS: Record<NpcId, { name: string; title: string; idle: string[] }> = {
  moc_lao: { name: 'Mộc Lão', title: 'Trưởng thôn', idle: ['Thanh Vân Thôn nhỏ thôi, nhưng gió ở đây chưa từng đổi mùi... cho tới mùa thu này.', 'Đi đường cẩn thận. Mệt thì về, lúc nào cũng có trà nóng.'] },
  to_linh: { name: 'Tô Linh', title: 'Dược sư', idle: ['Đan dược chỉ cứu người còn muốn sống. Đừng liều quá.', 'Ta có Hồi Xuân Đan và Tụ Khí Đan. Cần gì cứ nói.'] },
  dai_nguu: { name: 'Thiết Đại Ngưu', title: 'Thợ luyện khí', idle: ['Sắt cũng như người, không qua lửa thì mãi là cục đá!', 'Đồ thừa cứ đem đây, ta phân giải thành linh tinh cho.'] },
  truc_ong: { name: 'Trúc Ông', title: 'Ẩn sĩ rừng trúc', idle: ['Trúc cong mà không gãy, vì ruột nó rỗng. Người tu hành cũng nên như thế.', 'Chỗ cao thường có thứ hay. Kẻ lười không bao giờ biết.'] },
  lang_van: { name: 'Lăng Vân', title: 'Sứ giả tiên môn', idle: ['Đường tu dài lắm. Đi được một bước là hơn người đứng nhìn cả đời.', 'Trời không diệt ai, trời chỉ hỏi: ngươi đã sẵn sàng chưa?'] },
  su_ton: { name: 'Kiếm Tôn Vô Trần', title: 'Tông chủ Thiên Kiếm Tông', idle: ['Kiếm nặng ở tay, nhẹ ở lòng. Ngươi đang cầm ngược.', 'Luyện một vạn lần rồi hẵng hỏi ta lần thứ nhất.'] },
  lam_tich: { name: 'Lâm Tịch', title: 'Chấp sự bí cảnh', idle: ['Bí cảnh mỗi ngày mở cho mỗi người hai lượt. Đi cùng nhau thì đỡ sợ hơn.', 'Ta giữ sổ vào ra. Cột "ra" lúc nào cũng ngắn hơn cột "vào" một chút.'] },
  hoa_lao: { name: 'Hỏa Lão', title: 'Khí sư tiên môn', idle: ['Đại Ngưu là đồ đệ ta đấy. Nó có kể ta hay mắng không?', 'Lò này cháy ba trăm năm chưa tắt. Ta mà tắt trước nó thì xấu hổ lắm.'] },
  to_moc: { name: 'Tô Mộc', title: 'Người áo đỏ', idle: ['Đừng gọi tên ta ở đây. Vách đá cũng có tai.', 'Con bé... có còn hay cáu lúc sắc thuốc không?'] },
};
/** Sư tôn của mỗi đạo tu là một người khác nhau, dùng chung mã su_ton. */
const VALLEY = { name: 'Diệu Huyền Chân Quân', title: 'Cốc chủ Vạn Pháp Cốc', idle: ['Pháp không nằm trong sách. Sách chỉ để kê chân bàn cho khỏi lệch.', 'Lửa, băng, sấm, gió. Ngươi hỏi cái nào mạnh nhất? Cái nào đúng lúc nhất.'] };
export const npcInfo = (id: NpcId, cls: ClassId) => (id === 'su_ton' && cls === 'phap' ? VALLEY : NPCS[id]);

export type Ai = 'walk' | 'charge' | 'spit' | 'fly' | 'boss' | 'shadow' | 'dummy' | 'blink' | 'leap' | 'spin' | 'guard' | 'bomb' | 'cast' | 'blood' | 'dragon';
export interface MobDef {
  name: string; level: number; el: Element; ai: Ai; hp: number; atk: number; def: number; speed: number;
  w: number; h: number; aggro: number; reach: number; respawn: number; hint: string; /** Trùm: một mình một sân, không bị khống chế, ai góp công cũng có phần riêng. */ boss?: true;
}
/** hp/atk/def là hệ số nhân với đường cong theo cấp trong formulas.ts */
export const MOBS: Record<MobId, MobDef> = {
  moc_nhan: { name: 'Mộc Nhân', level: 1, el: 'moc', ai: 'dummy', hp: 1, atk: 0, def: 0, speed: 0, w: 16, h: 26, aggro: 0, reach: 0, respawn: 1, hint: 'Hình nhân gỗ để luyện chiêu.' },
  linh_thu: { name: 'Linh Thử', level: 1, el: 'tho', ai: 'walk', hp: 0.85, atk: 0.8, def: 0.5, speed: 40, w: 16, h: 12, aggro: 0, reach: 18, respawn: 5, hint: 'Chuột đồng nhiễm linh khí. Nhát gan, chỉ cắn khi bị đánh.' },
  son_tru: { name: 'Sơn Trư', level: 3, el: 'tho', ai: 'charge', hp: 1.3, atk: 1.15, def: 1, speed: 34, w: 24, h: 18, aggro: 70, reach: 90, respawn: 6, hint: 'Dậm chân rồi húc thẳng. Nhảy qua đầu nó rồi đánh từ phía sau.' },
  truc_yeu: { name: 'Trúc Yêu', level: 5, el: 'moc', ai: 'walk', hp: 1, atk: 0.9, def: 0.9, speed: 48, w: 16, h: 28, aggro: 90, reach: 26, respawn: 6, hint: 'Trúc hóa tinh, đánh theo bầy. Dụ từng con ra.' },
  thanh_xa: { name: 'Thanh Xà', level: 6, el: 'moc', ai: 'spit', hp: 0.8, atk: 0.95, def: 0.6, speed: 30, w: 22, h: 14, aggro: 150, reach: 150, respawn: 6, hint: 'Phun nọc từ xa. Nhảy né rồi áp sát.' },
  hac_bien: { name: 'Hắc Biên', level: 7, el: 'thuy', ai: 'fly', hp: 0.75, atk: 0.95, def: 0.5, speed: 62, w: 20, h: 14, aggro: 110, reach: 22, respawn: 6, hint: 'Dơi hang, bổ nhào từ trên cao. Đứng yên chờ nó sà xuống.' },
  hac_lang: { name: 'Hắc Lang', level: 8, el: 'kim', ai: 'charge', hp: 1.1, atk: 1.1, def: 1, speed: 66, w: 26, h: 18, aggro: 120, reach: 80, respawn: 6, hint: 'Nhanh và hung hãn. Dùng Thân Pháp lướt qua cú vồ.' },
  lang_vuong: { name: 'Hắc Phong Lang Vương', level: 10, el: 'kim', ai: 'boss', hp: 23, atk: 1.25, def: 1.3, speed: 72, w: 44, h: 34, aggro: 420, reach: 40, respawn: 90, hint: 'Vùng đỏ là nơi nó sắp đáp xuống. Sóng gió chạy sát đất, hãy nhảy lên.', boss: true },
  van_hac: { name: 'Vân Hạc', level: 11, el: 'thuy', ai: 'fly', hp: 0.9, atk: 1, def: 0.7, speed: 74, w: 22, h: 18, aggro: 80, reach: 24, respawn: 7, hint: 'Hạc biển mây, bị ma khí làm cho hung dữ.' },
  thach_linh: { name: 'Thạch Linh', level: 12, el: 'tho', ai: 'walk', hp: 1.6, atk: 1.2, def: 1.8, speed: 30, w: 22, h: 28, aggro: 90, reach: 30, respawn: 7, hint: 'Đá thành tinh. Chậm nhưng rất cứng.' },
  tam_ma: { name: 'Tâm Ma', level: 10, el: 'hoa', ai: 'shadow', hp: 1, atk: 0, def: 0.5, speed: 85, w: 14, h: 26, aggro: 999, reach: 34, respawn: 0, hint: 'Chính là ngươi, và cả nỗi sợ của ngươi.' },
  hong_ho: { name: 'Hồng Vĩ Hồ', level: 13, el: 'hoa', ai: 'blink', hp: 0.9, atk: 0.95, def: 0.7, speed: 70, w: 24, h: 20, aggro: 140, reach: 130, respawn: 7, hint: 'Cáo ba đuôi, ném hồ hỏa rồi biến mất. Thấy khói hồng sau lưng thì quay lại ngay.' },
  huyet_chu: { name: 'Huyết Văn Chu', level: 14, el: 'moc', ai: 'leap', hp: 1.1, atk: 1.05, def: 1, speed: 56, w: 30, h: 18, aggro: 130, reach: 110, respawn: 7, hint: 'Nhện hoa máu, nhún mình rồi nhảy chụp. Dính tơ sẽ chậm chân, hãy lướt đi khi nó nhún.' },
  khoi_loi: { name: 'Mộc Khôi Lỗi', level: 15, el: 'moc', ai: 'spin', hp: 1.35, atk: 1.1, def: 1.5, speed: 42, w: 22, h: 34, aggro: 100, reach: 34, respawn: 8, hint: 'Rối gỗ lưỡi đao. Khi nó xoay tròn thì lùi ra, hết đà nó sẽ choáng.' },
  am_binh: { name: 'Âm Binh', level: 16, el: 'kim', ai: 'guard', hp: 1.25, atk: 1.1, def: 1.2, speed: 46, w: 22, h: 32, aggro: 120, reach: 46, respawn: 8, hint: 'Khiên đỡ gần hết đòn từ phía trước. Vòng ra sau, hoặc đánh lúc nó vung giáo.' },
  quy_dang: { name: 'Quỷ Đăng', level: 17, el: 'hoa', ai: 'bomb', hp: 0.7, atk: 1.5, def: 0.5, speed: 58, w: 18, h: 24, aggro: 130, reach: 30, respawn: 8, hint: 'Đèn lồng có hồn. Lại gần là nó phồng lên rồi nổ, hạ nó từ xa hoặc chạy khỏi vòng đỏ.' },
  huyet_tu: { name: 'Huyết Nguyệt Giáo Đồ', level: 18, el: 'thuy', ai: 'cast', hp: 1.05, atk: 1.1, def: 1, speed: 50, w: 16, h: 30, aggro: 170, reach: 170, respawn: 8, hint: 'Vẽ huyết trận ngay dưới chân ngươi. Thấy vòng đỏ là bước ra, rồi áp sát lúc nó niệm chú.' },
  huyet_phap: { name: 'Huyết Nguyệt Hộ Pháp', level: 20, el: 'hoa', ai: 'blood', hp: 24, atk: 1.15, def: 1.3, speed: 80, w: 26, h: 42, aggro: 460, reach: 52, respawn: 120, hint: 'Trăng khuyết bay sát đất thì nhảy qua. Khi hắn giơ tay gọi trăng, tìm khe hở giữa các cột máu.', boss: true },
  giao_long: { name: 'Thủ Kiếm Giao Long', level: 15, el: 'thuy', ai: 'dragon', hp: 25, atk: 1.15, def: 1.2, speed: 64, w: 56, h: 44, aggro: 999, reach: 60, respawn: 0, hint: 'Nó hít vào là sắp phun. Đứng sau lưng, hoặc nhảy lên bục đá mà tránh hơi băng.', boss: true },
};
/** Thủ lĩnh: mỗi vùng một con, có tên riêng, chiêu riêng và phần thưởng cho từng người góp công. */
export type LeadMove = 'quake' | 'rain' | 'call' | 'volley';
export interface LeadDef { name: string; moves: LeadMove[]; shot?: 'venom' | 'fox' | 'gust' | 'dark'; word: string }
export const LEADERS: Partial<Record<MobId, LeadDef>> = {
  son_tru: { name: 'Trư Đại Vương', moves: ['quake', 'call'], word: 'Mặt ruộng rung lên từng nhịp...' },
  truc_yeu: { name: 'Trúc Mẫu', moves: ['rain', 'call'], word: 'Cả rừng trúc bỗng nghiêng về một phía...' },
  hac_bien: { name: 'Dạ Dực Vương', moves: ['volley', 'call'], shot: 'dark', word: 'Trần hang tối sầm lại, có tiếng cánh rất lớn...' },
  thach_linh: { name: 'Cự Nham Tướng', moves: ['quake', 'rain'], word: 'Một hòn đảo mây vừa cựa mình...' },
  hong_ho: { name: 'Cửu Vĩ Hồ Cơ', moves: ['volley', 'rain', 'call'], shot: 'fox', word: 'Lá phong rơi ngược lên trời, có tiếng ai cười...' },
  khoi_loi: { name: 'Thiên Công Khôi Lỗi', moves: ['quake', 'volley'], shot: 'dark', word: 'Bánh răng gỗ chuyển động sau ba trăm năm...' },
  am_binh: { name: 'Âm Tướng Quân', moves: ['quake', 'call', 'volley'], shot: 'gust', word: 'Trống trận nổi lên giữa bãi xương...' },
};
export const mobName = (id: MobId, rank: Rank = 0) => (rank === 2 ? LEADERS[id]?.name ?? MOBS[id].name : (rank ? 'Tinh Anh ' : '') + MOBS[id].name);

export const QUALITIES = [
  { name: 'Phàm', color: '#c9cdd4', subs: 0, mul: 1 }, { name: 'Linh', color: '#6fd88a', subs: 1, mul: 1.1 },
  { name: 'Huyền', color: '#5db4ff', subs: 2, mul: 1.2 }, { name: 'Địa', color: '#c78bff', subs: 3, mul: 1.32 },
  { name: 'Thiên', color: '#ffb84d', subs: 4, mul: 1.45 },
];
export const TIER_LEVEL = [1, 4, 7, 10, 13, 17];
const WEAPONS: Record<ClassId, string[]> = {
  kiem: ['Mộc Kiếm', 'Thanh Trúc Kiếm', 'Hắc Phong Kiếm', 'Lưu Vân Kiếm', 'Hồng Phong Kiếm', 'Cổ Nguyệt Kiếm'],
  phap: ['Mộc Trượng', 'Trúc Linh Trượng', 'Hắc Phong Trượng', 'Lưu Vân Trượng', 'Hồng Phong Trượng', 'Cổ Nguyệt Trượng'],
};
const SETS = ['Vải Thô', 'Trúc Diệp', 'Hắc Phong', 'Lưu Vân', 'Hồng Phong', 'Cổ Nguyệt'];
export const SLOT_INFO: Record<Slot, { name: string; noun: string; main: [StatKey, number[]][] }> = {
  vu_khi: { name: 'Vũ khí', noun: '', main: [['atk', [9, 24, 42, 66, 96, 134]]] },
  mu: { name: 'Mũ', noun: 'Quán', main: [['hp', [18, 42, 74, 118, 172, 240]], ['def', [3, 7, 12, 19, 28, 39]]] },
  ao: { name: 'Áo', noun: 'Đạo Bào', main: [['def', [6, 14, 25, 40, 58, 81]], ['hp', [14, 30, 52, 84, 122, 170]]] },
  quan: { name: 'Quần', noun: 'Khố', main: [['def', [4, 10, 18, 29, 42, 59]], ['hp', [10, 22, 40, 64, 94, 132]]] },
  giay: { name: 'Giày', noun: 'Lý', main: [['eva', [6, 13, 22, 34, 48, 65]], ['def', [2, 5, 9, 14, 20, 28]]] },
  nhan: { name: 'Nhẫn', noun: 'Giới Chỉ', main: [['atk', [3, 8, 14, 22, 32, 45]], ['crit', [8, 16, 26, 40, 56, 75]]] },
  ngoc: { name: 'Ngọc bội', noun: 'Ngọc Bội', main: [['hp', [24, 54, 96, 150, 218, 304]], ['mp', [10, 22, 36, 54, 76, 102]]] },
  phap_bao: { name: 'Pháp bảo', noun: 'Hồ Lô', main: [['atk', [4, 10, 18, 28, 41, 57]], ['mp', [14, 28, 46, 70, 98, 132]]] },
};
export function itemName(i: { slot: Slot; tier: number; cls?: ClassId }): string {
  return i.slot === 'vu_khi' ? WEAPONS[i.cls ?? 'kiem'][i.tier] : `${SETS[i.tier]} ${SLOT_INFO[i.slot].noun}`;
}
export const STAT_NAMES: Record<StatKey, string> = {
  atk: 'Công', hp: 'Sinh lực', mp: 'Linh lực', def: 'Phòng thủ', crit: 'Chí mạng', acc: 'Chính xác', eva: 'Né tránh',
};
export const POTS = {
  can: { name: 'Căn Cốt', desc: 'Tăng ngoại công (Kiếm Tu)' },
  linh: { name: 'Linh Lực', desc: 'Tăng nội công (Pháp Tu) và MP' },
  the: { name: 'Thể Phách', desc: 'Tăng sinh lực' },
  than: { name: 'Thân Pháp', desc: 'Tăng né tránh, chính xác, chí mạng' },
} as const;
