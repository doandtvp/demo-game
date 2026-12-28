/** Ngũ hành và nét riêng của từng linh căn. */
import type { ElementId, StatBonus } from '../core/types';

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
