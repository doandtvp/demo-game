/** Phần chung của hình tung chiêu. Mỗi phái một file cạnh đây. */
import type { ClassId } from '@ctl/shared';
import type { Point } from '../../art/drawing/math';
import type { EffectId } from '../../art/effects/effect-library';
import type { SpellEffects } from '../spell-effects';

/** Hình lúc một người tung chiêu: vòng trận dưới chân rồi tới phần riêng của từng chiêu. */
export interface Cast {
  classId: ClassId;
  /** Số thứ tự chiêu trong bảng kỹ năng của phái. */
  skill: number;
  at: () => Point;
  face: number;
  /** Độ đậm; chiêu của người khác vẽ nhạt hơn. */
  alpha: number;
}
interface CastStyle {
  color: number;
  /** Cỡ vòng trận dưới chân; chiêu lướt thì không có. */
  circle?: 'small' | 'big' | 'huge';
  /** Dấu mở chiêu riêng của phái, thay cho vòng trận. */
  sign?: EffectId;
  play?: (spells: SpellEffects, cast: Cast) => void;
}
/** Khóa là mã chiêu. */
export type CastStyles = Record<string, CastStyle>;

export const forwardAngle = (face: number) => (face > 0 ? 0 : Math.PI);

/** Cột sáng bao quanh người trong lúc niệm chiêu lớn. */
export function drawBeam(spells: SpellEffects, { at, alpha }: Cast, tint: number, scale: number, duration: number) {
  spells.stage.effects.play('lightBeam', 0, 0, { follow: at, tint, duration, fade: 'in', scale, depth: 26, alpha });
}
