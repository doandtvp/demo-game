/** Yêu thú, thủ lĩnh và trùm. */
import type { ElementId, MobId, Rank } from '../core/types';

export type MobAi =
  | 'walk'
  | 'charge'
  | 'spit'
  | 'fly'
  | 'boss'
  | 'shadow'
  | 'dummy'
  | 'blink'
  | 'leap'
  | 'spin'
  | 'guard'
  | 'bomb'
  | 'cast'
  | 'blood'
  | 'dragon'
  | 'pincer'
  | 'lunge'
  | 'island';

export interface MobDef {
  name: string;
  level: number;
  element: ElementId;
  ai: MobAi;
  hp: number;
  atk: number;
  def: number;
  speed: number;
  w: number;
  h: number;
  aggroRange: number;
  attackRange: number;
  respawnTime: number;
  hint: string;
  /** Khiên hay mai che một phía: đòn từ phía đó chỉ lọt qua `leak` phần, thủ lĩnh thì `leaderLeak`. */
  shield?: {
    side: 'front' | 'back';
    leak: number;
    leaderLeak: number;
    /** Mai liền thân, lúc nào cũng che. Bỏ trống thì hở lúc ra đòn, lúc thở và lúc bị giữ chân. */
    isFixed?: true;
  };
  /** Trùm: một mình một sân, không bị khống chế, ai góp công cũng có phần riêng. */
  boss?: true;
}

/** hp/atk/def là hệ số nhân với đường cong theo cấp trong world/mob-stats.ts */
export const MOBS: Record<MobId, MobDef> = {
  moc_nhan: {
    name: 'Mộc Nhân',
    level: 1,
    element: 'moc',
    ai: 'dummy',
    hp: 1,
    atk: 0,
    def: 0,
    speed: 0,
    w: 16,
    h: 26,
    aggroRange: 0,
    attackRange: 0,
    respawnTime: 1,
    hint: 'Hình nhân gỗ để luyện chiêu.',
  },
  linh_thu: {
    name: 'Linh Thử',
    level: 1,
    element: 'tho',
    ai: 'walk',
    hp: 0.85,
    atk: 0.8,
    def: 0.5,
    speed: 40,
    w: 16,
    h: 12,
    aggroRange: 0,
    attackRange: 18,
    respawnTime: 5,
    hint: 'Chuột đồng nhiễm linh khí. Nhát gan, chỉ cắn khi bị đánh.',
  },
  son_tru: {
    name: 'Sơn Trư',
    level: 3,
    element: 'tho',
    ai: 'charge',
    hp: 1.3,
    atk: 1.15,
    def: 1,
    speed: 34,
    w: 24,
    h: 18,
    aggroRange: 70,
    attackRange: 90,
    respawnTime: 6,
    hint: 'Dậm chân rồi húc thẳng. Nhảy qua đầu nó rồi đánh từ phía sau.',
  },
  truc_yeu: {
    name: 'Trúc Yêu',
    level: 5,
    element: 'moc',
    ai: 'walk',
    hp: 1,
    atk: 0.9,
    def: 0.9,
    speed: 48,
    w: 16,
    h: 28,
    aggroRange: 90,
    attackRange: 26,
    respawnTime: 6,
    hint: 'Trúc hóa tinh, đánh theo bầy. Dụ từng con ra.',
  },
  thanh_xa: {
    name: 'Thanh Xà',
    level: 6,
    element: 'moc',
    ai: 'spit',
    hp: 0.8,
    atk: 0.95,
    def: 0.6,
    speed: 30,
    w: 22,
    h: 14,
    aggroRange: 150,
    attackRange: 150,
    respawnTime: 6,
    hint: 'Phun nọc từ xa. Nhảy né rồi áp sát.',
  },
  hac_bien: {
    name: 'Hắc Biên',
    level: 7,
    element: 'thuy',
    ai: 'fly',
    hp: 0.75,
    atk: 0.95,
    def: 0.5,
    speed: 62,
    w: 20,
    h: 14,
    aggroRange: 110,
    attackRange: 22,
    respawnTime: 6,
    hint: 'Dơi hang, bổ nhào từ trên cao. Đứng yên chờ nó sà xuống.',
  },
  hac_lang: {
    name: 'Hắc Lang',
    level: 8,
    element: 'kim',
    ai: 'charge',
    hp: 1.1,
    atk: 1.1,
    def: 1,
    speed: 66,
    w: 26,
    h: 18,
    aggroRange: 120,
    attackRange: 80,
    respawnTime: 6,
    hint: 'Nhanh và hung hãn. Dùng Thân Pháp lướt qua cú vồ.',
  },
  lang_vuong: {
    name: 'Hắc Phong Lang Vương',
    level: 10,
    element: 'kim',
    ai: 'boss',
    hp: 21,
    atk: 1.15,
    def: 1.3,
    speed: 72,
    w: 44,
    h: 34,
    aggroRange: 420,
    attackRange: 40,
    respawnTime: 90,
    hint: 'Vùng đỏ là nơi nó sắp đáp xuống. Sóng gió chạy sát đất, hãy nhảy lên.',
    boss: true,
  },
  van_hac: {
    name: 'Vân Hạc',
    level: 11,
    element: 'thuy',
    ai: 'fly',
    hp: 0.9,
    atk: 1,
    def: 0.7,
    speed: 74,
    w: 22,
    h: 18,
    aggroRange: 80,
    attackRange: 24,
    respawnTime: 7,
    hint: 'Hạc biển mây, bị ma khí làm cho hung dữ.',
  },
  thach_linh: {
    name: 'Thạch Linh',
    level: 12,
    element: 'tho',
    ai: 'walk',
    hp: 1.6,
    atk: 1.2,
    def: 1.8,
    speed: 30,
    w: 22,
    h: 28,
    aggroRange: 90,
    attackRange: 30,
    respawnTime: 7,
    hint: 'Đá thành tinh. Chậm nhưng rất cứng.',
  },
  tam_ma: {
    name: 'Tâm Ma',
    level: 10,
    element: 'hoa',
    ai: 'shadow',
    hp: 1,
    atk: 0,
    def: 0.5,
    speed: 85,
    w: 14,
    h: 26,
    aggroRange: 999,
    attackRange: 34,
    respawnTime: 0,
    hint: 'Chính là ngươi, và cả nỗi sợ của ngươi.',
  },
  hong_ho: {
    name: 'Hồng Vĩ Hồ',
    level: 13,
    element: 'hoa',
    ai: 'blink',
    hp: 0.9,
    atk: 0.95,
    def: 0.7,
    speed: 70,
    w: 24,
    h: 20,
    aggroRange: 140,
    attackRange: 130,
    respawnTime: 7,
    hint: 'Cáo ba đuôi, ném hồ hỏa rồi biến mất. Thấy khói hồng sau lưng thì quay lại ngay.',
  },
  huyet_chu: {
    name: 'Huyết Văn Chu',
    level: 14,
    element: 'moc',
    ai: 'leap',
    hp: 1.1,
    atk: 1.05,
    def: 1,
    speed: 56,
    w: 30,
    h: 18,
    aggroRange: 130,
    attackRange: 110,
    respawnTime: 7,
    hint: 'Nhện hoa máu, nhún mình rồi nhảy chụp. Dính tơ sẽ chậm chân, hãy lướt đi khi nó nhún.',
  },
  khoi_loi: {
    name: 'Mộc Khôi Lỗi',
    level: 15,
    element: 'moc',
    ai: 'spin',
    hp: 1.35,
    atk: 1.1,
    def: 1.5,
    speed: 42,
    w: 22,
    h: 34,
    aggroRange: 100,
    attackRange: 34,
    respawnTime: 8,
    hint: 'Rối gỗ lưỡi đao. Khi nó xoay tròn thì lùi ra, hết đà nó sẽ choáng.',
  },
  am_binh: {
    name: 'Âm Binh',
    level: 16,
    element: 'kim',
    ai: 'guard',
    hp: 1.25,
    atk: 1.1,
    def: 1.2,
    speed: 46,
    w: 22,
    h: 32,
    aggroRange: 120,
    attackRange: 46,
    respawnTime: 8,
    hint: 'Khiên đỡ gần hết đòn từ phía trước. Vòng ra sau, hoặc đánh lúc nó vung giáo.',
    shield: { side: 'front', leak: 0.3, leaderLeak: 0.5 },
  },
  quy_dang: {
    name: 'Quỷ Đăng',
    level: 17,
    element: 'hoa',
    ai: 'bomb',
    hp: 0.7,
    atk: 1.5,
    def: 0.5,
    speed: 58,
    w: 18,
    h: 24,
    aggroRange: 130,
    attackRange: 30,
    respawnTime: 8,
    hint: 'Đèn lồng có hồn. Lại gần là nó phồng lên rồi nổ, hạ nó từ xa hoặc chạy khỏi vòng đỏ.',
  },
  huyet_tu: {
    name: 'Huyết Nguyệt Giáo Đồ',
    level: 18,
    element: 'thuy',
    ai: 'cast',
    hp: 1.05,
    atk: 1.1,
    def: 1,
    speed: 50,
    w: 16,
    h: 30,
    aggroRange: 170,
    attackRange: 170,
    respawnTime: 8,
    hint: 'Vẽ huyết trận ngay dưới chân ngươi. Thấy vòng đỏ là bước ra, rồi áp sát lúc nó niệm chú.',
  },
  huyet_phap: {
    name: 'Huyết Nguyệt Hộ Pháp',
    level: 20,
    element: 'hoa',
    ai: 'blood',
    hp: 41,
    atk: 1.05,
    def: 1.3,
    speed: 80,
    w: 26,
    h: 42,
    aggroRange: 460,
    attackRange: 52,
    respawnTime: 120,
    hint: 'Trăng khuyết bay sát đất thì nhảy qua. Khi hắn giơ tay gọi trăng, tìm khe hở giữa các cột máu.',
    boss: true,
  },
  giao_long: {
    name: 'Thủ Kiếm Giao Long',
    level: 15,
    element: 'thuy',
    ai: 'dragon',
    hp: 25,
    atk: 1.15,
    def: 1.2,
    speed: 64,
    w: 56,
    h: 44,
    aggroRange: 999,
    attackRange: 60,
    respawnTime: 0,
    hint: 'Nó hít vào là sắp phun. Đứng sau lưng, hoặc nhảy lên bục đá mà tránh hơi băng.',
    boss: true,
  },
  toai_giap_giai: {
    name: 'Toái Giáp Giải',
    level: 21,
    element: 'tho',
    ai: 'pincer',
    hp: 1.3,
    atk: 1.15,
    def: 1.4,
    speed: 40,
    w: 32,
    h: 22,
    aggroRange: 100,
    attackRange: 34,
    respawnTime: 8,
    hint: 'Càng giơ lên thì đánh trước mặt không ăn thua. Vòng ra sau, hoặc đợi nó bổ càng kẹt xuống cát.',
    shield: { side: 'front', leak: 0.3, leaderLeak: 0.5 },
  },
  kiem_ngu: {
    name: 'Kiếm Ngư',
    level: 23,
    element: 'kim',
    ai: 'lunge',
    hp: 0.95,
    atk: 1.15,
    def: 0.9,
    speed: 58,
    w: 34,
    h: 18,
    aggroRange: 150,
    attackRange: 130,
    respawnTime: 8,
    hint: 'Nó cong mình là sắp phóng thẳng một đường. Nhảy qua đầu, rồi đánh lúc nó mắc cạn.',
  },
  ngao_dao: {
    name: 'Ngao Đảo',
    level: 19,
    element: 'tho',
    ai: 'island',
    hp: 1.2,
    atk: 1.1,
    def: 1.2,
    speed: 26,
    w: 62,
    h: 30,
    aggroRange: 80,
    attackRange: 34,
    respawnTime: 60,
    hint: 'Mai nó đánh không thủng, chỉ đánh được đầu. Thấy nước dâng thì nhảy lên xác thuyền.',
    shield: { side: 'back', leak: 0.05, leaderLeak: 0.05, isFixed: true },
  },
};

/** Thủ lĩnh: mỗi vùng một con, có tên riêng, chiêu riêng và phần thưởng cho từng người góp công. */
export type LeaderMove = 'quake' | 'rain' | 'call' | 'volley';

export interface LeaderDef {
  name: string;
  moves: LeaderMove[];
  /** Nhân thêm máu cho thủ lĩnh ngã quá nhanh so với đồng cấp. */
  hpScale?: number;
  shotKind?: 'venom' | 'fox' | 'gust' | 'dark';
  arrivalText: string;
}

export const LEADERS: Partial<Record<MobId, LeaderDef>> = {
  son_tru: { name: 'Trư Đại Vương', moves: ['quake', 'call'], arrivalText: 'Mặt ruộng rung lên từng nhịp...' },
  truc_yeu: { name: 'Trúc Mẫu', moves: ['rain', 'call'], arrivalText: 'Cả rừng trúc bỗng nghiêng về một phía...' },
  hac_bien: {
    name: 'Dạ Dực Vương',
    moves: ['volley', 'call'],
    shotKind: 'dark',
    arrivalText: 'Trần hang tối sầm lại, có tiếng cánh rất lớn...',
  },
  thach_linh: { name: 'Cự Nham Tướng', moves: ['quake', 'rain'], arrivalText: 'Một hòn đảo mây vừa cựa mình...' },
  hong_ho: {
    name: 'Cửu Vĩ Hồ Cơ',
    hpScale: 1.7,
    moves: ['volley', 'rain', 'call'],
    shotKind: 'fox',
    arrivalText: 'Lá phong rơi ngược lên trời, có tiếng ai cười...',
  },
  khoi_loi: {
    name: 'Thiên Công Khôi Lỗi',
    moves: ['quake', 'volley'],
    shotKind: 'dark',
    arrivalText: 'Bánh răng gỗ chuyển động sau ba trăm năm...',
  },
  am_binh: {
    name: 'Âm Tướng Quân',
    moves: ['quake', 'call', 'volley'],
    shotKind: 'gust',
    arrivalText: 'Trống trận nổi lên giữa bãi xương...',
  },
  // luật riêng nằm cả ở world/mob-ai/island-turtle.ts
  ngao_dao: { name: 'Ngao Đảo', moves: [], arrivalText: 'Ngoài rạn vừa có thêm một hòn đảo...' },
};

/** Thủ lĩnh hơn đồng loại một cấp. */
export const leaderLevel = (id: MobId) => MOBS[id].level + 1;

export const mobName = (id: MobId, rank: Rank = 0) =>
  rank === 2 ? (LEADERS[id]?.name ?? MOBS[id].name) : (rank ? 'Tinh Anh ' : '') + MOBS[id].name;
