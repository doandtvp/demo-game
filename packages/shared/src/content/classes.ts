/** Các phái và chiêu thức. */
import type { ClassId, ElementId, SectId, StatId } from '../core/types';

/** Cộng vào chỉ số: [số thẳng, phần trăm]. */
export type StatBonus = Partial<Record<StatId, [flat: number, pct: number]>>;

export interface ElementDef {
  name: string;
  color: string;
  beats: ElementId;
  /** Nét riêng của linh căn, nói bằng lời cho người chơi. Con số nằm ở hai mục dưới. */
  trait: string;
  stats?: StatBonus;
  /** Mỗi giây hồi bấy nhiêu phần máu, kể cả khi đang giao chiến. */
  healPerSecond?: number;
}

/** Ngũ hành. Khắc thì mạnh thêm, không có chiều bị khắc ngược vì linh căn không đổi được. */
export const ELEMENTS: Record<ElementId, ElementDef> = {
  kim: { name: 'Kim', color: '#e8d9a0', beats: 'moc', trait: 'chí mạng khoảng +5%', stats: { crit: [22, 0] } },
  moc: { name: 'Mộc', color: '#7ccf6b', beats: 'tho', trait: 'mỗi 5 giây hồi 1% máu', healPerSecond: 0.002 },
  tho: { name: 'Thổ', color: '#c99a5b', beats: 'thuy', trait: 'phòng thủ +5%', stats: { def: [0, 0.05] } },
  thuy: { name: 'Thủy', color: '#6bb8f0', beats: 'hoa', trait: 'linh lực +5%', stats: { mp: [0, 0.05] } },
  hoa: { name: 'Hỏa', color: '#ff7a52', beats: 'kim', trait: 'sức đánh +3%', stats: { atk: [0, 0.03] } },
};

export interface SkillDef {
  id: string;
  name: string;
  level: number;
  mp: number;
  cooldown: number;
  range: number;
  damage: number;
  damagePerLevel: number;
  description: string;
  /** Chiêu thân pháp: lướt bao nhiêu giây. */
  dashTime?: number;
  /** Tâm pháp bị động: mỗi cấp cộng thêm bấy nhiêu. */
  passive?: StatBonus;
}

/** Đòn thường. Có `shot` là bắn từ xa, không có là quét ngay trước mặt. */
export interface BasicAttack {
  damage: number;
  range: number;
  interval: number;
  /** Đòn quét trúng nhiều nhất mấy con. */
  targets: number;
  shot?: { kind: 'orb'; speed: number; life: number };
}

export interface ClassDef {
  name: string;
  sect: SectId;
  mainAttribute: 'can' | 'linh';
  color: string;
  tagline: string;
  description: string;
  basic: BasicAttack;
  skills: SkillDef[];
}

export const MAX_SKILL_LEVEL = 5;

/** Số chiêu chủ động; các mục phía sau trong danh sách là tâm pháp bị động. */
export const ACTIVE_SKILL_COUNT = 6;

export const ACTIVE_SKILL_SLOTS = [0, 1, 2, 3, 4, 5];

export const CLASSES: Record<ClassId, ClassDef> = {
  kiem: {
    name: 'Kiếm Tu',
    sect: 'thien_kiem',
    mainAttribute: 'can',
    color: '#7fd4ff',
    tagline: 'Cận chiến, bền bỉ, phản đòn',
    description: 'Lấy thân làm vỏ, lấy ý làm gươm. Áp sát kẻ địch, đánh liên hoàn ba nhịp và dùng kiếm trận hộ thân.',
    basic: { damage: 1.05, range: 40, interval: 0.4, targets: 3 },
    skills: [
      {
        id: 'kiem_khi',
        name: 'Kiếm Khí Trảm',
        level: 2,
        mp: 10,
        cooldown: 3.2,
        range: 170,
        damage: 1.7,
        damagePerLevel: 0.22,
        description: 'Phóng kiếm khí xuyên qua mọi kẻ địch trên đường bay.',
      },
      {
        id: 'ho_the',
        name: 'Hộ Thể Kiếm Trận',
        level: 5,
        mp: 20,
        cooldown: 15,
        range: 0,
        damage: 0.55,
        damagePerLevel: 0.08,
        description: 'Trong 8 giây: phòng thủ tăng 60%, phản lại một phần sát thương, kiếm xoay chém kẻ địch ở gần.',
      },
      {
        id: 'van_kiem',
        name: 'Vạn Kiếm Quy Tông',
        level: 8,
        mp: 34,
        cooldown: 11,
        range: 120,
        damage: 0.95,
        damagePerLevel: 0.12,
        description: 'Triệu hồi mưa kiếm, đánh 5 lần lên mọi kẻ địch phía trước.',
      },
      {
        id: 'truy_anh',
        name: 'Truy Ảnh Kiếm Bộ',
        level: 12,
        mp: 22,
        cooldown: 8,
        range: 130,
        damage: 2.1,
        damagePerLevel: 0.27,
        dashTime: 0.36,
        description:
          'Hóa thành vệt sáng lướt xuyên qua kẻ địch, chém mọi thứ trên đường. Trong lúc lướt không dính đòn.',
      },
      {
        id: 'ngu_kiem',
        name: 'Ngự Kiếm Thuật',
        level: 15,
        mp: 32,
        cooldown: 13,
        range: 230,
        damage: 0.74,
        damagePerLevel: 0.095,
        description: 'Thả sáu phi kiếm, mỗi thanh tự tìm một kẻ địch ở xa mà đâm tới.',
      },
      {
        id: 'kiem_vuc',
        name: 'Kiếm Vực',
        level: 18,
        mp: 50,
        cooldown: 26,
        range: 100,
        damage: 0.62,
        damagePerLevel: 0.08,
        description:
          'Cắm kiếm lập vực trong 6 giây. Kẻ địch bên trong bị chém liên tục và chậm lại, bản thân hồi sinh lực mỗi nhịp.',
      },
      {
        id: 'kiem_tam',
        name: 'Kiếm Tâm Thông Minh',
        level: 10,
        mp: 0,
        cooldown: 0,
        range: 0,
        damage: 0,
        damagePerLevel: 0,
        passive: { atk: [0, 0.03], crit: [9, 0] },
        description: 'Tâm sáng như gương, kiếm ra không do dự. Tăng công và chí mạng.',
      },
      {
        id: 'thiet_cot',
        name: 'Kim Cang Kiếm Cốt',
        level: 14,
        mp: 0,
        cooldown: 0,
        range: 0,
        damage: 0,
        damagePerLevel: 0,
        passive: { hp: [0, 0.04], def: [0, 0.05] },
        description: 'Rèn xương như rèn kiếm. Tăng sinh lực và phòng thủ.',
      },
    ],
  },
  phap: {
    name: 'Pháp Tu',
    sect: 'van_phap',
    mainAttribute: 'linh',
    color: '#c79bff',
    tagline: 'Tầm xa, diện rộng, khống chế',
    description: 'Mượn linh khí trời đất hóa thành lửa, băng và sấm. Giữ khoảng cách, đóng băng rồi thiêu rụi cả bầy.',
    basic: { damage: 1.02, range: 165, interval: 0.5, targets: 1, shot: { kind: 'orb', speed: 330, life: 0.62 } },
    skills: [
      {
        id: 'hoa_cau',
        name: 'Hỏa Cầu Thuật',
        level: 2,
        mp: 12,
        cooldown: 3.4,
        range: 180,
        damage: 1.75,
        damagePerLevel: 0.22,
        description: 'Ném cầu lửa nổ lan, thiêu đốt thêm trong 3 giây.',
      },
      {
        id: 'bang_phuoc',
        name: 'Băng Phược',
        level: 5,
        mp: 22,
        cooldown: 10,
        range: 180,
        damage: 1.1,
        damagePerLevel: 0.14,
        description: 'Đóng băng kẻ địch quanh mục tiêu 2 giây, sau đó làm chậm.',
      },
      {
        id: 'loi_tran',
        name: 'Thiên Lôi Trận',
        level: 8,
        mp: 36,
        cooldown: 11,
        range: 190,
        damage: 0.95,
        damagePerLevel: 0.12,
        description: 'Gọi 5 tia sét liên tiếp xuống khu vực quanh mục tiêu.',
      },
      {
        id: 'long_quyen',
        name: 'Long Quyển Phong',
        level: 12,
        mp: 28,
        cooldown: 10,
        range: 190,
        damage: 0.5,
        damagePerLevel: 0.065,
        description: 'Thả cơn lốc cuốn tới trước, hút kẻ địch gom lại một chỗ và cắt 6 lần.',
      },
      {
        id: 'thuan_di',
        name: 'Thuấn Di',
        level: 15,
        mp: 22,
        cooldown: 9,
        range: 120,
        damage: 1.5,
        damagePerLevel: 0.2,
        dashTime: 0.34,
        description:
          'Tan vào hư không rồi hiện ra ở phía trước. Chỗ vừa đứng nổ tung thành lôi trường, trói chân kẻ địch.',
      },
      {
        id: 'thien_hoa',
        name: 'Thiên Hỏa Lưu Tinh',
        level: 18,
        mp: 58,
        cooldown: 24,
        range: 210,
        damage: 5.4,
        damagePerLevel: 0.7,
        description: 'Gọi thiên thạch rơi xuống mục tiêu, nổ rất rộng và để lại lửa cháy.',
      },
      {
        id: 'tu_linh',
        name: 'Tụ Linh Quyết',
        level: 10,
        mp: 0,
        cooldown: 0,
        range: 0,
        damage: 0,
        damagePerLevel: 0,
        passive: { mp: [0, 0.07], atk: [0, 0.03] },
        description: 'Khép mở kinh mạch theo hơi thở trời đất. Tăng linh lực và công.',
      },
      {
        id: 'nguyen_than',
        name: 'Nguyên Thần Ngưng Tụ',
        level: 14,
        mp: 0,
        cooldown: 0,
        range: 0,
        damage: 0,
        damagePerLevel: 0,
        passive: { crit: [9, 0], hp: [0, 0.04] },
        description: 'Thần thức tụ lại thành hình. Tăng chí mạng và sinh lực.',
      },
    ],
  },
};
