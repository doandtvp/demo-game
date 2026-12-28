/** Thế rìu của Thể Tu: nặng, hai tay, đòn nào cũng lấy đà bằng cả thân người. */
import { TAU } from '../../drawing/math';
import { BASE_POSE, poseTrack } from '../pose';
import type { Pose } from '../pose';
import type { ClassMoves, Move } from './class-moves';
import { SHOULDER_GRIP } from './grips';

/** Vác rìu trên vai, chân đứng tấn. */
const REST: Pose = {
  ...BASE_POSE,
  upperArm: 1.9,
  forearm: -0.9,
  weaponAngle: -2.92,
  backUpperArm: 2.0,
  backForearm: 1.2,
  frontFootX: 4.6,
  backFootX: -4.8,
};

/** Hai tay cùng nắm cán rìu. */
const bothHands = (upperArm: number, forearm: number, weaponAngle: number): Partial<Pose> => ({
  upperArm,
  forearm,
  weaponAngle,
  backUpperArm: upperArm + 0.12,
  backForearm: forearm - 0.05,
  blink: 2,
});
const WIDE: Partial<Pose> = { frontFootX: 7.5, backFootX: -7 };
const DEEP: Partial<Pose> = { frontFootX: 9.5, backFootX: -8.5 };
/** Nhấc rìu khỏi chỗ vừa chém rồi đưa về vai. */
const SHOULDERING: Partial<Pose> = { ...bothHands(0.9, -0.3, -1.3), lean: 0.08, frontFootX: 5.5, backFootX: -5.5 };
/** Hai tay dang rộng, ngực ưỡn ra. */
const ROARING: Partial<Pose> = {
  upperArm: 0.2,
  forearm: -0.7,
  weaponAngle: -1.1,
  backUpperArm: 2.9,
  backForearm: 3.7,
  frontFootX: 8,
  backFootX: -8,
  blink: 2,
};

/** Ba nhịp đánh thường: bổ xuống, hất ngược lên, rồi nhảy lên giáng xuống đất. */
const ATTACKS: Move[] = [
  {
    duration: 0.58,
    pose: poseTrack(REST, [
      [0, { ...bothHands(-1.7, -2.1, -2.7), lean: -0.12 }],
      [0.2, { ...bothHands(-2.0, -2.5, -3.1), lean: -0.26, x: -2, y: 0.6, frontFootX: 5, backFootX: -6 }],
      [0.36, { ...bothHands(0.45, 0.3, 0.55), ...WIDE, lean: 0.42, x: 3, y: 2 }, 'snap'],
      [0.58, { ...bothHands(0.6, 0.5, 0.8), ...WIDE, lean: 0.4, x: 3, y: 2.2 }],
      [0.84, SHOULDERING],
      [1, {}],
    ]),
  },
  {
    duration: 0.58,
    pose: poseTrack(REST, [
      [0, { ...bothHands(1.6, 1.9, 1.9), lean: 0.22, y: 1.4 }],
      [0.2, { ...bothHands(2.1, 2.5, 2.7), lean: 0.12, x: -1.5, y: 2.6, frontFootX: 5, backFootX: -6.5 }],
      [0.36, { ...bothHands(-0.6, -0.8, -0.85), ...WIDE, lean: 0.1, x: 3, y: -0.6 }, 'snap'],
      [0.58, { ...bothHands(-0.9, -1.2, -1.45), ...WIDE, lean: -0.04, x: 3 }],
      [1, {}],
    ]),
  },
  {
    duration: 0.72,
    pose: poseTrack(REST, [
      [0, { ...bothHands(-1.6, -1.9, -2.0), lean: 0 }],
      [
        0.16,
        {
          ...bothHands(-1.9, -2.3, -2.9),
          lean: -0.3,
          x: -1,
          y: -5,
          frontFootX: 5.5,
          frontFootY: -7,
          backFootX: -4,
          backFootY: -2,
        },
        'out',
      ],
      [0.29, { ...bothHands(0.6, 0.4, 0.3), ...DEEP, lean: 0.58, x: 5, y: 4 }, 'snap'],
      [0.6, { ...bothHands(0.62, 0.42, 0.34), ...DEEP, lean: 0.55, x: 5, y: 4.2 }],
      [0.85, SHOULDERING],
      [1, {}],
    ]),
  },
];

/** Toàn Phong: rìu quét ngang quanh người, lúc ở trước mặt, lúc ở sau lưng. */
const SPIN_SECONDS = 1.05;
const SPIN_TURNS = 7;
const spinLoop = (t: number): Pose => {
  const side = Math.cos(t * SPIN_TURNS * TAU);
  const isInFront = side > 0;
  return {
    ...REST,
    ...bothHands(isInFront ? 0.25 : 2.9, isInFront ? 0.05 : 3.1, isInFront ? 0.08 : 3.06),
    lean: 0.1 * side,
    y: 1.8,
    headX: side,
    frontFootX: 5 + side * 1.5,
    backFootX: -5 + side * 1.5,
    glow: 1,
  };
};

/** Tuyệt kỹ: mỗi chiêu một thế riêng, theo thứ tự chiêu của đạo tu. */
const CASTS: Move[] = [
  // Khai Sơn Phủ: vung hết đà rồi bổ xuống cho đất nứt ra phía trước
  {
    duration: 0.62,
    pose: poseTrack(REST, [
      [0, { ...bothHands(-1.5, -1.9, -2.2), lean: -0.1 }],
      [0.2, { ...bothHands(-2.1, -2.6, -3.3), lean: -0.34, x: -2.5, y: -1.5, frontFootX: 6, frontFootY: -4, glow: 1 }],
      [0.33, { ...bothHands(0.6, 0.4, 0.3), ...DEEP, lean: 0.56, x: 5, y: 3.8, glow: 1 }, 'snap'],
      [0.68, { ...bothHands(0.62, 0.42, 0.34), ...DEEP, lean: 0.52, x: 5, y: 3.8 }],
      [0.88, SHOULDERING],
      [1, {}],
    ]),
  },
  // Huyền Thiết Thân: chống rìu xuống đất, ưỡn ngực gồng mình
  {
    duration: 0.72,
    pose: poseTrack(REST, [
      [0, { lean: 0.2, y: 2, blink: 1 }],
      [
        0.24,
        {
          ...WIDE,
          upperArm: -0.1,
          forearm: 0.1,
          weaponAngle: 1.54,
          backUpperArm: 2.2,
          backForearm: 0.2,
          lean: 0.24,
          y: 3,
          blink: 1,
          glow: 1,
        },
        'out',
      ],
      [
        0.46,
        {
          ...WIDE,
          upperArm: -0.3,
          forearm: 0.15,
          weaponAngle: 1.56,
          backUpperArm: 2.9,
          backForearm: 1.4,
          lean: -0.18,
          y: 1.4,
          headY: -0.6,
          blink: 2,
          glow: 1.4,
        },
        'snap',
      ],
      [
        0.78,
        {
          ...WIDE,
          upperArm: -0.3,
          forearm: 0.15,
          weaponAngle: 1.56,
          backUpperArm: 2.8,
          backForearm: 1.3,
          lean: -0.14,
          y: 1.6,
          blink: 2,
          glow: 1,
        },
      ],
      [1, {}],
    ]),
  },
  // Chấn Địa: bật lên cao rồi giáng cả người lẫn rìu
  {
    duration: 0.84,
    isLunge: true,
    pose: poseTrack(REST, [
      [0, { ...bothHands(1.2, 0.8, -2.2), lean: 0.3, y: 4, frontFootX: 5, backFootX: -5 }],
      [
        0.14,
        { ...bothHands(-1.6, -2.0, -2.4), lean: -0.16, frontFootX: 5, frontFootY: -8, backFootX: -3, backFootY: -3 },
        'out',
      ],
      [
        0.42,
        {
          ...bothHands(-2.0, -2.5, -3.2),
          lean: -0.34,
          frontFootX: 5.5,
          frontFootY: -9,
          backFootX: -4,
          backFootY: -5,
          glow: 1,
        },
      ],
      [0.5, { ...bothHands(0.6, 0.35, 0.28), ...DEEP, lean: 0.6, x: 4, y: 4.6, glow: 1.4 }, 'snap'],
      [0.76, { ...bothHands(0.62, 0.38, 0.32), ...DEEP, lean: 0.56, x: 4, y: 4.6 }],
      [1, {}],
    ]),
  },
  // Man Ngưu Xung: hạ thấp người, đưa ngang rìu húc tới
  {
    duration: 0.58,
    isLunge: true,
    pose: poseTrack(REST, [
      [0, { ...bothHands(0.9, 0.1, -1.2), lean: 0.3, y: 2.6 }],
      [
        0.14,
        {
          ...bothHands(0.3, -0.2, -0.55),
          lean: 0.9,
          x: 3,
          y: 3.6,
          headX: 1,
          frontFootX: 10,
          backFootX: -11,
          backFootY: -1,
          glow: 1,
        },
        'out',
      ],
      [
        0.62,
        {
          ...bothHands(0.25, -0.25, -0.6),
          lean: 0.86,
          x: 3,
          y: 3.4,
          headX: 1,
          frontFootX: 9,
          backFootX: -12,
          backFootY: -1.5,
          glow: 1,
        },
      ],
      [0.76, { ...bothHands(-0.5, -0.8, -1.2), ...WIDE, lean: 0.2, x: 3, y: 1 }, 'snap'],
      [1, {}],
    ]),
  },
  { duration: SPIN_SECONDS, pose: spinLoop },
  // Khai Thiên Nhất Phủ: giơ rìu dồn sức rồi chém một nhát dứt khoát
  {
    duration: 0.98,
    pose: poseTrack(REST, [
      [0, { ...bothHands(-1.2, -1.5, -1.8), lean: 0, y: 1.6 }],
      [0.14, { ...bothHands(-1.75, -2.0, -2.1), ...WIDE, lean: -0.22, x: -2, y: -0.6, headY: -0.8, glow: 1.6 }, 'out'],
      [0.42, { ...bothHands(-1.95, -2.3, -2.7), ...WIDE, lean: -0.36, x: -3, y: -0.8, headY: -0.8, glow: 2.4 }],
      [0.5, { ...bothHands(0.55, 0.35, 0.26), ...DEEP, lean: 0.62, x: 6, y: 4.4, glow: 2 }, 'snap'],
      [0.78, { ...bothHands(0.58, 0.4, 0.3), ...DEEP, lean: 0.58, x: 6, y: 4.4, glow: 1 }],
      [0.91, SHOULDERING],
      [1, {}],
    ]),
  },
  // Kim Cương Bất Hoại: thu người vận khí rồi ưỡn ngực gầm lên, rìu chĩa ra sau
  {
    duration: 0.82,
    pose: poseTrack(REST, [
      [0, { ...bothHands(1.3, 0.3, -1.3), ...WIDE, lean: 0.3, y: 3 }],
      [0.3, { ...bothHands(1.4, 0, -1.5), ...WIDE, lean: 0.42, y: 4.8, headY: 0.8, blink: 1, glow: 2.2 }, 'out'],
      [0.42, { ...ROARING, lean: -0.24, y: -1.4, headY: -1, glow: 3 }, 'snap'],
      [0.8, { ...ROARING, lean: -0.18, y: 0, headY: -0.8, glow: 2 }],
      [1, {}],
    ]),
  },
];

export const AXE_MOVES: ClassMoves = { rest: REST, grip: SHOULDER_GRIP, attacks: ATTACKS, casts: CASTS };
