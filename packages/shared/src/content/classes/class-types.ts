/** Một phái gồm những gì: đòn thường, chiêu chủ động, tâm pháp. */
import type { SectId, StatBonus } from '../../core/types';

/** Chiêu hộ thân: bật lên thì được che chở một lúc. */
export interface GuardDef {
  seconds: number;
  /** Phòng thủ nhân với bấy nhiêu. */
  defense?: number;
  /** Chỉ còn nhận bấy nhiêu phần sát thương. */
  damageTaken?: number;
  /** Đứng vững: không gì làm chậm chân được. */
  isSteady?: true;
  /** Phản lại bấy nhiêu phần sát thương nhận vào. */
  reflect?: number;
  /** Ẩn thân: quái thường mất dấu, đòn kế chắc chắn chí mạng rồi mới hiện hình. */
  hides?: true;
  /** Lưỡi kiếm xoay quanh người: mấy giây chém một lần, xa tới đâu. */
  blades?: { interval: number; radius: number };
}

/** Hóa thân: trong mấy giây đổi hẳn cách chịu đòn hoặc cách ra đòn. Mỗi phái có nhiều nhất một chiêu như vậy. */
export interface FormDef {
  seconds: number;
  /** Không ngã được: máu xuống tới 1 thì dừng. Hết giờ nổ ra quanh mình, chịu mất trọn một thanh máu thì nổ mạnh thêm `bonus` phần. */
  undying?: { radius: number; bonus: number };
  /** Đòn nào cũng tính là đánh từ sau lưng, và cứ mấy giây lũ quỷ lại cào kẻ gần nhất. */
  haunts?: { interval: number; radius: number };
}

/** Con số lớn dần theo cấp chiêu. */
export interface LeveledValue {
  base: number;
  perLevel: number;
}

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
  /** Lướt lùi, mặt vẫn nhìn về phía địch. */
  dashesBack?: true;
  /** Đang đứng đất thì bật lên với vận tốc này. */
  leapSpeed?: number;
  guard?: GuardDef;
  form?: FormDef;
  /** Hồi bấy nhiêu phần máu tối đa cho mỗi người. */
  heal?: LeveledValue;
  /** Tăng công thêm bấy nhiêu phần. */
  attackBoost?: LeveledValue;
  /** Tâm pháp bị động: mỗi cấp cộng thêm bấy nhiêu. */
  passive?: StatBonus;
}

/** Đòn thường. Có `shot` là bắn từ xa, không có là quét ngay trước mặt. */
export interface BasicAttack {
  damage: number;
  range: number;
  interval: number;
  /** Vung tay bao lâu thì trúng. */
  delay: number;
  /** Đòn quét trúng nhiều nhất mấy con. */
  targets: number;
  /** isAimed: bắn chếch thẳng vào mục tiêu, không thì bắn ngang rồi mới lượn theo. */
  shot?: { kind: 'orb' | 'arrow' | 'note'; speed: number; life: number; isAimed?: true };
  /** Lực đẩy lùi của mũi thứ ba, để quái không áp sát được. */
  finalKnock?: number;
  /** Nhịp thứ ba bổ xuống đất: trúng cả hai bên trong bán kính này rồi chảy máu, mỗi giây mất bấy nhiêu phần công. */
  slam?: { radius: number; bleedSeconds: number; bleedDamage: number };
}

/** Thứ tích dần trong lúc đánh rồi dồn vào chiêu kế tiếp. */
export interface ChargeDef {
  name: string;
  description: string;
  max: number;
  /** Mỗi điểm cộng thêm bấy nhiêu phần sát thương. */
  bonus: number;
  /** Đầy mới dùng được. Không có thì có bao nhiêu dùng bấy nhiêu. */
  needsFull?: true;
  /** Mỗi lần trúng đòn được một điểm. */
  whenHurt?: true;
  /** Đòn thường bắn trúng từ khoảng này trở ra được một điểm; 0 là trúng ở đâu cũng được. */
  shotFrom?: number;
  /** Đòn thường cận chiến trúng đích được mấy điểm: đánh trước mặt, đánh từ sau lưng. */
  forStrike?: { front: number; behind: number };
  /** Chiêu dùng điểm ngân lại lần nữa sau `delay` giây, chỉ còn `power` phần sức. */
  echo?: { delay: number; power: number };
}

export interface ClassDef {
  name: string;
  sect: SectId;
  mainAttribute: 'can' | 'linh';
  color: string;
  tagline: string;
  description: string;
  basic: BasicAttack;
  charge?: ChargeDef;
  /** Thể chất trời sinh của phái: dày máu hay mỏng máu. */
  physique?: StatBonus;
  /** Càng đứng xa đánh càng đau: từ khoảng `near` tăng dần, tới `far` thì được trọn `bonus`. */
  farDamage?: { near: number; far: number; bonus: number };
  skills: SkillDef[];
}

export const MAX_SKILL_LEVEL = 5;

/** Ô 6 và 7 là tâm pháp. Thần thông Kim Đan ra đời sau nên nằm ở ô 8: bản lưu nhớ cấp chiêu theo ô, chen vào giữa là lệch hết. */
export const CORE_SKILL_SLOT = 8;

/** Ô của các chiêu chủ động, theo thứ tự mở. */
export const ACTIVE_SKILL_SLOTS = [0, 1, 2, 3, 4, 5, CORE_SKILL_SLOT];

/** Độ dài của những bảng ghi theo ô chiêu. */
export const SKILL_SLOT_COUNT = CORE_SKILL_SLOT + 1;
