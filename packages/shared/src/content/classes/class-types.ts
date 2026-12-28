/** Một phái gồm những gì: đòn thường, chiêu chủ động, tâm pháp. */
import type { SectId, StatBonus } from '../../core/types';

/** Chiêu hộ thân: bật lên thì được che chở một lúc. */
export interface GuardDef {
  seconds: number;
  /** Phòng thủ nhân với bấy nhiêu. */
  defense: number;
  /** Phản lại bấy nhiêu phần sát thương nhận vào. */
  reflect?: number;
  /** Lưỡi kiếm xoay quanh người: mấy giây chém một lần, xa tới đâu. */
  blades?: { interval: number; radius: number };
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
  guard?: GuardDef;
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
