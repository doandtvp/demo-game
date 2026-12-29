/** Từ tư thế suy ra vị trí các khớp. */
import type { Ramp } from '../drawing/colors';
import { clamp01 } from '../drawing/math';
import type { Point } from '../drawing/math';
import type { Raster } from '../drawing/raster';
import type { Pose } from './pose';

/** Vẽ thêm lên người. progress: vị trí trong đoạn hoạt ảnh, 0–1. */
type DrawExtra = (raster: Raster, joints: Joints, progress: number, pose: Pose) => void;

export type WeaponKind = 'sword' | 'staff' | 'axe' | 'bow' | 'zither' | 'crescents';

/** Ngoại hình: bộ màu và phụ kiện, dùng được với mọi tư thế. */
export interface BodyLook {
  robe: Ramp;
  pants: Ramp;
  skin: Ramp;
  hair: Ramp;
  sash: Ramp;
  boot: Ramp;
  collar: number;
  eye: number;
  /** Mắt có đốm sáng, má hồng và môi. Tắt cho quái dạng người. */
  glint: boolean;
  weapon?: { kind: WeaponKind; tier: number; blade: Ramp; glow: number };
  /** Không vẽ chân và vạt áo, để tự vẽ nửa dưới trong `behind`: đuôi cá. */
  legless?: boolean;
  /** Không vẽ tóc, để tự vẽ đầu trong `face`. */
  bald?: boolean;
  /** Tóc xõa dày thêm bao nhiêu. */
  loose?: number;
  /** false là không búi tóc, không dải lụa. */
  knot?: boolean;
  /** Người to ngang thêm bao nhiêu. */
  wide?: number;
  behind?: DrawExtra;
  face?: DrawExtra;
  front?: DrawExtra;
}

/** Các khớp mà phụ kiện cần biết. Không có chữ back là tay chân phía gần người xem. */
export interface Joints {
  hip: Point;
  chest: Point;
  head: Point;
  hand: Point;
  backHand: Point;
  elbow: Point;
  /** Đầu mũi vũ khí, và của vũ khí tay sau nếu cầm một đôi. */
  tip: Point;
  backTip: Point;
  grip: Point;
  frontFoot: Point;
  backFoot: Point;
  /** Đổi một điểm tính từ gót chân ra tọa độ trên bức vẽ, có tính lúc lộn người. */
  at: (x: number, y: number) => Point;
  rot: number;
}
export interface FullJoints extends Joints {
  frontKnee: Point;
  backKnee: Point;
  backElbow: Point;
  frontShoulder: Point;
  backShoulder: Point;
}

const SWORD_LENGTH = 17;
const HIP_HEIGHT = 12.2;
const UPPER_ARM_LENGTH = 4.8;
const FOREARM_LENGTH = 4.8;
const LEG_SEGMENT_LENGTH = 5.95;

/** Đi từ `start` theo hướng `angle` một đoạn `length`. */
const along = (start: Point, angle: number, length: number): Point => ({
  x: start.x + Math.cos(angle) * length,
  y: start.y + Math.sin(angle) * length,
});

/** Đầu gối tự gập sao cho bàn chân tới đúng chỗ; xa quá thì duỗi thẳng hết cỡ. */
function solveLeg(top: Point, target: Point): { knee: Point; foot: Point } {
  const dx = target.x - top.x;
  const dy = target.y - top.y;
  const distance = Math.hypot(dx, dy) || 1;
  const reach = Math.min(LEG_SEGMENT_LENGTH * 2 - 0.15, distance);
  const footX = dx * (reach / distance);
  const footY = dy * (reach / distance);
  const bend = Math.acos(clamp01(reach / (2 * LEG_SEGMENT_LENGTH)));
  return {
    knee: along(top, Math.atan2(footY, footX) - bend, LEG_SEGMENT_LENGTH),
    foot: { x: top.x + footX, y: top.y + footY },
  };
}

/** Hướng của vũ khí trên tay sau, có tính lúc lộn người. */
export const backWeaponAngle = (pose: Pose) => pose.backForearm + pose.backGrip + pose.spin;

/** Tính vị trí các khớp trong khung hình; originX, originY là gót chân, weaponReach là chiều dài vũ khí. */
export function solveJoints(pose: Pose, originX: number, originY: number, weaponReach = SWORD_LENGTH): FullJoints {
  const hip = { x: pose.x, y: -HIP_HEIGHT + pose.y };
  // lộn người thì xoay quanh bụng
  const pivot = { x: hip.x, y: hip.y - 4 };
  const cos = Math.cos(pose.spin);
  const sin = Math.sin(pose.spin);
  const place = (x: number, y: number): Point => {
    const dx = x - pivot.x;
    const dy = y - pivot.y;
    return { x: originX + pivot.x + dx * cos - dy * sin, y: originY + pivot.y + dx * sin + dy * cos };
  };
  const placePoint = ({ x, y }: Point) => place(x, y);

  const spineX = Math.sin(pose.lean);
  const spineY = -Math.cos(pose.lean);
  /** Điểm trên sống lưng cách hông `height`, lệch ra trước mặt `forward`. */
  const onSpine = (height: number, forward = 0): Point => ({
    x: hip.x + spineX * height - spineY * forward,
    y: hip.y + spineY * height + spineX * forward,
  });
  const headCenter = onSpine(16.2);
  const frontShoulder = onSpine(8.2, 0.4);
  const backShoulder = onSpine(8.4, -1.6);
  const elbow = along(frontShoulder, pose.upperArm, UPPER_ARM_LENGTH);
  const backElbow = along(backShoulder, pose.backUpperArm, UPPER_ARM_LENGTH);
  const frontLeg = solveLeg(
    { x: hip.x + 0.8, y: hip.y + 0.5 },
    { x: pose.x + pose.frontFootX, y: pose.frontFootY - 1.6 },
  );
  const backLeg = solveLeg({ x: hip.x - 1, y: hip.y + 0.5 }, { x: pose.x + pose.backFootX, y: pose.backFootY - 1.6 });
  const hand = placePoint(along(elbow, pose.forearm, FOREARM_LENGTH));
  const backHand = placePoint(along(backElbow, pose.backForearm, FOREARM_LENGTH));
  return {
    hip: placePoint(hip),
    chest: placePoint(onSpine(9)),
    head: place(headCenter.x + pose.headX, headCenter.y + pose.headY),
    frontShoulder: placePoint(frontShoulder),
    backShoulder: placePoint(backShoulder),
    elbow: placePoint(elbow),
    backElbow: placePoint(backElbow),
    hand,
    backHand,
    frontKnee: placePoint(frontLeg.knee),
    backKnee: placePoint(backLeg.knee),
    frontFoot: placePoint(frontLeg.foot),
    backFoot: placePoint(backLeg.foot),
    grip: hand,
    tip: along(hand, pose.weaponAngle + pose.spin, weaponReach),
    backTip: along(backHand, backWeaponAngle(pose), weaponReach),
    at: place,
    rot: pose.spin,
  };
}
