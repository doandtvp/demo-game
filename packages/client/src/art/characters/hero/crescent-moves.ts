/** Thế song nguyệt nha của Ảnh Tu: người thấp, một lưỡi thủ trước, một lưỡi sau lưng, chiêu lớn thì phóng ra bằng xích. */
import { clamp01, TAU } from '../../drawing/math';
import { BASE_POSE, poseTrack } from '../pose';
import type { Pose } from '../pose';
import type { ClassMoves, Move } from './class-moves';
import { CRESCENT_GRIP } from './grips';

/** Rạp người, hai lưỡi khum hai bên như đôi cánh khép. */
const REST: Pose = {
  ...BASE_POSE,
  lean: 0.22,
  y: 1,
  // tay trước buông thấp: vành lưỡi bậc cao to, giơ ngang ngực là che mất miệng
  upperArm: 1.24,
  forearm: 0.56,
  weaponAngle: 0.6,
  backUpperArm: 2.4,
  backForearm: 2.5,
  backGrip: 0,
  frontFootX: 5.4,
  backFootX: -5.4,
};

const WIDE: Partial<Pose> = { frontFootX: 7.5, backFootX: -7 };
const DEEP: Partial<Pose> = { frontFootX: 9.5, backFootX: -9 };
/** Mỗi tay một thế: vươn hết ra trước, hay gập giấu sau lưng. */
const BACK_BLADE_OUT: Partial<Pose> = { backUpperArm: 0.3, backForearm: 0.2, backGrip: 0.05 };
const FRONT_BLADE_HID: Partial<Pose> = { upperArm: 2.6, forearm: 2.7, weaponAngle: 2.8 };
/** Tay trước rút về ngang hông nhường chỗ cho tay sau, mũi vẫn chĩa ra trước. */
const FRONT_BLADE_LOW: Partial<Pose> = { upperArm: 2.1, forearm: 0.9, weaponAngle: 0.3 };
const BACK_BLADE_HID: Partial<Pose> = { backUpperArm: 2.7, backForearm: 2.8, backGrip: 0.1 };
/** Hai lưỡi bắt chéo trước ngực, và giang hết ra hai bên. */
const BLADES_CROSSED: Partial<Pose> = {
  upperArm: 0.9,
  forearm: -0.7,
  weaponAngle: -1,
  backUpperArm: 1.1,
  backForearm: -0.3,
  backGrip: -0.3,
};
const BLADES_SPREAD: Partial<Pose> = {
  upperArm: -0.1,
  forearm: -0.5,
  weaponAngle: -0.7,
  backUpperArm: 3.2,
  backForearm: 3.6,
  backGrip: 0.2,
};

/** Ba nhịp đánh thường: hất ngược bằng tay trước, chém xuống bằng tay sau, rồi hai lưỡi bắt chéo. */
const ATTACKS: Move[] = [
  {
    duration: 0.3,
    pose: poseTrack(REST, [
      [0, { upperArm: 2.3, forearm: 2.2, weaponAngle: 2.4, lean: 0.32, y: 2, blink: 2 }],
      [0.14, { ...BACK_BLADE_HID, upperArm: 2.2, forearm: 2, weaponAngle: 2.0, lean: 0.38, y: 2.6, blink: 2 }],
      [
        0.4,
        {
          ...WIDE,
          ...BACK_BLADE_HID,
          upperArm: -0.1,
          forearm: -0.4,
          weaponAngle: -0.5,
          lean: 0.3,
          x: 3,
          y: 1,
          blink: 2,
        },
        'out',
      ],
      [
        0.62,
        { ...WIDE, ...BACK_BLADE_HID, upperArm: -0.4, forearm: -0.8, weaponAngle: -0.95, lean: 0.2, x: 3, blink: 2 },
      ],
      [1, {}],
    ]),
  },
  {
    duration: 0.3,
    pose: poseTrack(REST, [
      [0, { ...FRONT_BLADE_LOW, backUpperArm: -1.6, backForearm: -2, backGrip: -0.3, lean: 0, blink: 2 }],
      [
        0.14,
        { ...FRONT_BLADE_LOW, backUpperArm: -1.8, backForearm: -2.3, backGrip: -0.4, lean: -0.06, x: -1, blink: 2 },
      ],
      [0.42, { ...WIDE, ...FRONT_BLADE_LOW, ...BACK_BLADE_OUT, lean: 0.46, x: 4, y: 2.2, blink: 2 }, 'out'],
      [
        0.64,
        {
          ...WIDE,
          ...FRONT_BLADE_LOW,
          ...BACK_BLADE_OUT,
          backUpperArm: 0.6,
          backForearm: 0.5,
          lean: 0.42,
          x: 4,
          y: 2.2,
          blink: 2,
        },
      ],
      [
        0.84,
        {
          ...WIDE,
          ...FRONT_BLADE_LOW,
          backUpperArm: 1.5,
          backForearm: 0.2,
          backGrip: 1.5,
          lean: 0.34,
          x: 2,
          y: 1.6,
          blink: 2,
        },
      ],
      [1, {}],
    ]),
  },
  {
    duration: 0.44,
    pose: poseTrack(REST, [
      [0, { y: 2, lean: 0.3, blink: 2 }],
      [
        0.22,
        {
          upperArm: -2.1,
          forearm: -2.5,
          weaponAngle: -2.6,
          backUpperArm: -1.7,
          backForearm: -2.1,
          backGrip: -0.1,
          lean: -0.2,
          y: -4,
          frontFootX: 4,
          frontFootY: -6,
          backFootX: -3,
          backFootY: -2,
          headX: -1,
          blink: 2,
          glow: 1,
        },
        'out',
      ],
      [
        0.42,
        {
          ...DEEP,
          upperArm: 0.35,
          forearm: 0.3,
          weaponAngle: 0.55,
          backUpperArm: -0.1,
          backForearm: -0.2,
          backGrip: -0.2,
          lean: 0.6,
          x: 5,
          y: 3.6,
          blink: 2,
          glow: 1,
          pull: 1,
        },
        'out',
      ],
      [
        0.68,
        {
          ...DEEP,
          upperArm: 0.6,
          forearm: 0.6,
          weaponAngle: 0.9,
          backUpperArm: -0.3,
          backForearm: -0.5,
          backGrip: -0.2,
          lean: 0.54,
          x: 5,
          y: 3.6,
          blink: 2,
          pull: 0.7,
        },
      ],
      [
        0.86,
        {
          ...WIDE,
          ...FRONT_BLADE_LOW,
          backUpperArm: -1.2,
          backForearm: -1.8,
          backGrip: 0,
          lean: 0.34,
          x: 2,
          y: 1.6,
          blink: 2,
        },
      ],
      [1, { backGrip: REST.backGrip - TAU }],
    ]),
  },
];

/** Nguyệt Nha Vũ: dang hai lưỡi xoay tròn, mỗi vòng hai lưỡi đổi bên. */
const WHIRL_SECONDS = 0.82;
const WHIRL_TURNS = 5;
const whirl = (t: number): Pose => {
  const side = Math.cos(t * WHIRL_TURNS * TAU);
  const isInFront = side > 0;
  const tilt = 0.16 * Math.sin(t * WHIRL_TURNS * TAU);
  const [front, back] = isInFront ? [0, Math.PI] : [Math.PI, 0];
  return {
    ...REST,
    upperArm: front + tilt,
    forearm: front + tilt,
    weaponAngle: front + tilt,
    backUpperArm: back - tilt,
    backForearm: back - tilt,
    backGrip: 0,
    lean: 0.1 * side,
    y: 1.6,
    headX: side,
    frontFootX: 5 + side * 1.5,
    backFootX: -5 + side * 1.5,
    blink: 2,
    glow: 1,
    pull: clamp01(Math.min(t / 0.14, (1 - t) / 0.1)),
  };
};

/** Tuyệt kỹ: mỗi chiêu một thế riêng, theo thứ tự chiêu của đạo tu. */
const CASTS: Move[] = [
  // Câu Hồn: phóng một lưỡi đi rồi giật mạnh về, lưỡi kia vẫn giấu sau lưng
  {
    duration: 0.52,
    isLunge: true,
    pose: poseTrack(REST, [
      [0, { ...BACK_BLADE_HID, upperArm: -1.8, forearm: -2.4, weaponAngle: -2.7, lean: -0.1, blink: 2 }],
      [
        0.1,
        {
          ...WIDE,
          ...BACK_BLADE_HID,
          weaponShown: 0,
          upperArm: -0.1,
          forearm: -0.05,
          lean: 0.4,
          x: 3,
          y: 1.6,
          blink: 2,
        },
        'snap',
      ],
      [
        0.32,
        {
          ...DEEP,
          ...BACK_BLADE_HID,
          weaponShown: 0,
          upperArm: 0,
          forearm: 0,
          lean: 0.46,
          x: 4,
          y: 2.4,
          blink: 2,
          glow: 1,
        },
      ],
      [
        0.58,
        {
          ...DEEP,
          ...BACK_BLADE_HID,
          weaponShown: 0,
          upperArm: 2.4,
          forearm: 2.2,
          lean: -0.24,
          x: -2,
          y: 2.6,
          blink: 2,
          glow: 1,
        },
        'out',
      ],
      [0.74, { ...WIDE, ...BACK_BLADE_HID, ...FRONT_BLADE_LOW, lean: -0.1, y: 1.6, blink: 2 }],
      [1, {}],
    ]),
  },
  // Độn Ảnh: hai lưỡi bắt chéo trước ngực rồi thụp xuống tan vào bóng
  {
    duration: 0.5,
    pose: poseTrack(REST, [
      [0, { blink: 1 }],
      [
        0.28,
        {
          upperArm: 1.2,
          forearm: -0.5,
          weaponAngle: -2.38,
          backUpperArm: 0.9,
          backForearm: -0.4,
          backGrip: -0.5,
          lean: 0.04,
          y: -0.6,
          blink: 1,
          glow: 1,
        },
        'out',
      ],
      [
        0.62,
        {
          ...DEEP,
          ...FRONT_BLADE_HID,
          weaponAngle: 3 - TAU,
          ...BACK_BLADE_HID,
          lean: 0.7,
          y: 5.6,
          blink: 2,
          glow: 1,
        },
        'out',
      ],
      [1, {}],
    ]),
  },
  { duration: WHIRL_SECONDS, pose: whirl },
  // Di Hình Hoán Vị: hiện ra trên cao, hai lưỡi cùng cắm xuống lưng địch
  {
    duration: 0.5,
    isLunge: true,
    pose: poseTrack(REST, [
      [
        0,
        {
          upperArm: -1.7,
          forearm: -2,
          weaponAngle: -2.2,
          backUpperArm: -1.5,
          backForearm: -1.8,
          backGrip: -0.2,
          y: 3,
          blink: 2,
          glow: 1,
        },
      ],
      [
        0.2,
        {
          upperArm: -1.8,
          forearm: -2.2,
          weaponAngle: -2.5,
          backUpperArm: -1.5,
          backForearm: -1.9,
          backGrip: -0.2,
          lean: -0.14,
          y: -5,
          frontFootX: 5,
          frontFootY: -7,
          backFootX: -4,
          backFootY: -4,
          blink: 2,
          glow: 1.4,
        },
        'out',
      ],
      [
        0.4,
        {
          ...DEEP,
          upperArm: 0.5,
          forearm: 0.45,
          weaponAngle: 0.6,
          backUpperArm: 0.2,
          backForearm: 0.1,
          backGrip: 0.1,
          lean: 0.6,
          x: 3,
          y: 3.8,
          blink: 2,
          glow: 1,
        },
        'snap',
      ],
      [
        0.7,
        {
          ...DEEP,
          upperArm: 0.6,
          forearm: 0.55,
          weaponAngle: 0.7,
          backUpperArm: 0.3,
          backForearm: 0.2,
          backGrip: 0.1,
          lean: 0.54,
          x: 3,
          y: 3.8,
          blink: 2,
        },
      ],
      [
        0.86,
        {
          ...WIDE,
          ...FRONT_BLADE_LOW,
          backUpperArm: 1.5,
          backForearm: 0.2,
          backGrip: 1.5,
          lean: 0.34,
          x: 2,
          y: 1.6,
          blink: 2,
        },
      ],
      [1, {}],
    ]),
  },
  // Tỏa Hồn Liên: cắm hai lưỡi xuống bóng mình rồi giật ngược lên
  {
    duration: 0.84,
    pose: poseTrack(REST, [
      [0, { y: 0, blink: 2 }],
      [
        0.14,
        {
          upperArm: -0.9,
          forearm: -1.4,
          weaponAngle: 1.9,
          backUpperArm: -1.3,
          backForearm: -1.7,
          backGrip: 3.4,
          lean: -0.16,
          y: -2.4,
          blink: 2,
          glow: 1,
        },
        'out',
      ],
      [
        0.27,
        {
          ...DEEP,
          upperArm: 0.4,
          forearm: 0.6,
          weaponAngle: 1.05,
          backUpperArm: 1.1,
          backForearm: 0.4,
          backGrip: 1.75,
          lean: 0.5,
          x: 1,
          y: 3.4,
          blink: 2,
          glow: 1.6,
        },
        'snap',
      ],
      [
        0.54,
        {
          ...DEEP,
          upperArm: 0.42,
          forearm: 0.62,
          weaponAngle: 1.1,
          backUpperArm: 1.12,
          backForearm: 0.42,
          backGrip: 1.75,
          lean: 0.48,
          x: 1,
          y: 3.4,
          blink: 1,
          glow: 1.4,
        },
      ],
      [
        0.7,
        {
          ...WIDE,
          upperArm: -0.5,
          forearm: -1.0,
          weaponAngle: -0.8,
          backUpperArm: -2.2,
          backForearm: -2.4,
          backGrip: 0,
          lean: -0.08,
          y: 0.6,
          blink: 2,
          glow: 1.4,
          pull: 0.8,
        },
        'snap',
      ],
      [
        0.86,
        {
          ...WIDE,
          upperArm: -0.6,
          forearm: -1.1,
          weaponAngle: -0.9,
          backUpperArm: -2.3,
          backForearm: -2.5,
          backGrip: 0,
          lean: -0.04,
          y: 0.8,
          blink: 2,
          pull: 0.4,
        },
      ],
      [1, { backGrip: REST.backGrip - TAU }],
    ]),
  },
  // Vô Thường Đoạt Mệnh: đứng lặng, hai lưỡi giơ chéo sau đầu, rồi gặt ngang một nhát
  {
    duration: 0.92,
    pose: poseTrack(REST, [
      [0, { y: 0, blink: 1 }],
      [
        0.16,
        {
          upperArm: -1.6,
          forearm: -2,
          weaponAngle: -2.1,
          backUpperArm: -2,
          backForearm: -2.3,
          backGrip: 0.9,
          lean: -0.12,
          y: -0.8,
          headY: -0.6,
          blink: 1,
          glow: 1.6,
        },
        'out',
      ],
      [
        0.38,
        {
          ...WIDE,
          upperArm: -1.8,
          forearm: -2.3,
          weaponAngle: -2.5,
          backUpperArm: -1.9,
          backForearm: -2.3,
          backGrip: 0.9,
          lean: -0.26,
          x: -2,
          y: 0.4,
          blink: 1,
          glow: 2.2,
        },
      ],
      [
        0.47,
        {
          ...DEEP,
          upperArm: 0.15,
          forearm: 0,
          weaponAngle: 0.15,
          backUpperArm: 3 - TAU,
          backForearm: 3.1 - TAU,
          backGrip: 0,
          lean: 0.6,
          x: 6,
          y: 3.8,
          blink: 2,
          glow: 2,
          pull: 1,
        },
        'snap',
      ],
      [
        0.76,
        {
          ...DEEP,
          upperArm: 0.3,
          forearm: 0.2,
          weaponAngle: 0.4,
          backUpperArm: 3 - TAU,
          backForearm: 3.1 - TAU,
          backGrip: 0,
          lean: 0.54,
          x: 6,
          y: 3.8,
          blink: 2,
          glow: 1,
          pull: 0.8,
        },
      ],
      [
        0.88,
        {
          ...WIDE,
          ...FRONT_BLADE_LOW,
          backUpperArm: 2.8 - TAU,
          backForearm: 2.8 - TAU,
          lean: 0.34,
          x: 2,
          y: 2,
          blink: 2,
        },
      ],
      [1, { backUpperArm: REST.backUpperArm - TAU, backForearm: REST.backForearm - TAU }],
    ]),
  },
  // Bách Quỷ Dạ Hành: bắt chéo hai lưỡi trước ngực rồi giang ra thả lũ quỷ
  {
    duration: 0.8,
    pose: poseTrack(REST, [
      [0, { ...WIDE, ...BLADES_CROSSED, lean: 0.3, y: 2.4, blink: 2 }],
      [0.34, { ...WIDE, ...BLADES_CROSSED, lean: 0.44, y: 4.2, headY: 0.8, blink: 1, glow: 2.4 }, 'out'],
      [0.45, { ...DEEP, ...BLADES_SPREAD, lean: -0.1, y: -1, headY: -0.8, blink: 2, glow: 3 }, 'snap'],
      [0.8, { ...DEEP, ...BLADES_SPREAD, lean: 0, y: 0.6, headY: -0.6, blink: 2, glow: 1.6 }],
      [1, {}],
    ]),
  },
];

export const CRESCENT_MOVES: ClassMoves = { rest: REST, grip: CRESCENT_GRIP, attacks: ATTACKS, casts: CASTS };
