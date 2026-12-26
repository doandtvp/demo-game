/** Phần chung của quái dáng người, mượn bộ xương nhân vật. */
import { poseTrack } from '../characters/pose';
import type { Pose, PoseClip } from '../characters/pose';
import type { Joints } from '../characters/skeleton';
import { ramp } from '../drawing/colors';
import { sinTurn } from '../drawing/math';
import type { Point } from '../drawing/math';

/** Số khung và thời lượng do mob-sheets điền theo từng động tác, ở đây chỉ cần dáng và gió. */
export const rigClip = (pose: PoseClip['pose'], wind?: PoseClip['wind']): PoseClip => ({
  pose,
  wind,
  frameCount: 1,
  duration: 1,
});
/** Động tác đi qua các tư thế khóa. */
export const keyedClip = (base: Pose, keyframes: Parameters<typeof poseTrack>[1], wind?: PoseClip['wind']) =>
  rigClip(poseTrack(base, keyframes), wind);

export const breatheStanding = (pose: Pose, progress: number, strength = 1): Pose => ({
  ...pose,
  y: pose.y + 0.5 + sinTurn(progress) * 0.55 * strength,
  headY: pose.headY + sinTurn(progress) * 0.3 * strength,
});

export type OnWeapon = (along: number, across?: number) => [number, number];
/** Hệ tọa độ của vũ khí cán dài: đi dọc cán từ chỗ tay cầm rồi lệch ngang. */
export function weaponAxis({ tip, grip }: Joints, hand: Point): OnWeapon {
  const angle = Math.atan2(tip.y - grip.y, tip.x - grip.x);
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  return (along, across = 0) => [hand.x + cos * along - sin * across, hand.y + sin * along + cos * across];
}

export const SPEAR_SHAFT = ramp('#2a1820', '#4e303a', '#7e5458');
