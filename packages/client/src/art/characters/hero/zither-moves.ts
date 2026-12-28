/** Thế đàn của Cầm Tu: tay sau đỡ đàn dựng chéo trước ngực, tay trước gảy. */
import { BASE_POSE, poseTrack } from '../pose';
import type { Pose } from '../pose';
import type { ClassMoves, Move } from './class-moves';
import { ZITHER_GRIP } from './grips';

/** Tay sau đỡ đàn, đầu đàn chếch lên; để ngang thì trông như chĩa súng. */
const HOLD: Partial<Pose> = { pull: 1, backUpperArm: 0.95, backForearm: 0.25, weaponAngle: -0.62 };
const REST: Pose = {
  ...BASE_POSE,
  ...HOLD,
  weaponAngle: -0.95,
  upperArm: 1.15,
  forearm: -0.35,
  frontFootX: 3.2,
  backFootX: -3.6,
};

/** Bàn tay ở chỗ nào trên dây: 0 là sát người, 1 là đầu đàn. */
const pluckAt = (reach: number): Partial<Pose> => ({
  ...HOLD,
  upperArm: 1.5 - reach * 0.85,
  forearm: 0.05 - reach * 0.45,
  blink: 2,
});
/** Tay vừa gảy bật lên khỏi dây. */
const flickAt = (reach: number, height = 0.8): Partial<Pose> => ({
  ...pluckAt(reach),
  forearm: 0.05 - reach * 0.45 - height,
});
const FIRM: Partial<Pose> = { frontFootX: 6, backFootX: -5.6 };
const DEEP: Partial<Pose> = { frontFootX: 8, backFootX: -7.4, y: 3 };
const SOARING: Partial<Pose> = { frontFootX: 2, frontFootY: -4, backFootX: -5, backFootY: -7, headY: -0.6 };
/** Ngồi xếp bằng, đàn đặt trên gối. */
const SEATED: Partial<Pose> = {
  ...HOLD,
  weaponAngle: -0.12,
  sit: 1,
  y: 7.4,
  lean: 0.02,
  backUpperArm: 1.1,
  backForearm: 0.2,
};

/** Ba nhịp đánh thường: gảy ra, gảy vào, rồi quét cả bảy dây. */
const ATTACKS: Move[] = [
  {
    duration: 0.4,
    pose: poseTrack(REST, [
      [0, { ...pluckAt(0.1), ...FIRM, lean: 0.02 }],
      [0.18, { ...pluckAt(0.2), ...FIRM, lean: 0, glow: 0.4 }],
      [0.3, { ...flickAt(1, 1.2), ...FIRM, lean: 0.14, x: 1, glow: 1 }, 'snap'],
      [0.62, { ...flickAt(0.9, 1), ...FIRM, lean: 0.12, x: 1, glow: 0.3 }],
      [1, {}],
    ]),
  },
  {
    duration: 0.4,
    pose: poseTrack(REST, [
      [0, { ...pluckAt(0.8), ...FIRM, lean: 0.1 }],
      [0.18, { ...pluckAt(0.9), ...FIRM, lean: 0.14, x: 1, glow: 0.4 }],
      [0.3, { ...flickAt(0, 1.9), ...FIRM, lean: -0.04, glow: 1 }, 'snap'],
      [0.62, { ...flickAt(0.1, 1.6), ...FIRM, lean: -0.02, glow: 0.3 }],
      [1, {}],
    ]),
  },
  {
    duration: 0.52,
    pose: poseTrack(REST, [
      [0, { ...flickAt(0.1, 0.6), ...FIRM, lean: -0.06 }],
      [
        0.16,
        { ...HOLD, upperArm: -0.3, forearm: -1.3, blink: 2, ...FIRM, lean: -0.22, x: -1, y: -0.6, glow: 0.8 },
        'out',
      ],
      [0.28, { ...pluckAt(1), ...DEEP, lean: 0.26, x: 2, weaponAngle: -0.42, glow: 1.6 }, 'snap'],
      [0.62, { ...flickAt(1, 0.4), ...DEEP, lean: 0.22, x: 2, weaponAngle: -0.42, glow: 0.6 }],
      [1, {}],
    ]),
  },
];

/** Tuyệt kỹ: mỗi chiêu một thế riêng, theo thứ tự chiêu của đạo tu. */
const CASTS: Move[] = [
  // Sát Âm: dựng đàn chéo như đỡ kiếm, giật mạnh một dây
  {
    duration: 0.48,
    isLunge: true,
    pose: poseTrack(REST, [
      [0, { ...pluckAt(0.3), ...FIRM, weaponAngle: -0.4, glow: 0.6 }],
      [0.2, { ...flickAt(0, 1.6), ...FIRM, weaponAngle: -0.75, lean: -0.24, x: -2, glow: 1.4 }, 'out'],
      [0.32, { ...flickAt(1, 0.2), ...DEEP, weaponAngle: -0.5, lean: 0.34, x: 4, glow: 1.6 }, 'snap'],
      [0.68, { ...flickAt(1, 0.3), ...DEEP, weaponAngle: -0.45, lean: 0.28, x: 4, glow: 0.4 }],
      [1, {}],
    ]),
  },
  // Hồi Xuân Khúc: nhắm mắt, người hơi bay lên theo tiếng đàn
  {
    duration: 1,
    pose: poseTrack(REST, [
      [0, { ...pluckAt(0.4), blink: 1 }],
      [
        0.16,
        { ...flickAt(0.2, 0.5), blink: 1, y: -2.4, headY: -0.4, lean: -0.05, frontFootY: -2, backFootY: -1 },
        'out',
      ],
      [0.34, { ...pluckAt(0.9), blink: 1, y: -3.4, lean: 0.06, frontFootY: -3, backFootY: -2, glow: 1 }],
      [0.5, { ...flickAt(0.7, 0.6), blink: 1, y: -3.8, lean: 0, frontFootY: -3, backFootY: -2, glow: 0.8 }],
      [0.66, { ...pluckAt(0.2), blink: 1, y: -3.4, lean: 0.04, frontFootY: -3, backFootY: -2, glow: 1 }],
      [0.84, { ...flickAt(0.4, 0.4), blink: 1, y: -1, glow: 0.4 }],
      [1, {}],
    ]),
  },
  // Thất Huyền: lướt tay qua đủ bảy dây rồi hất lên trời
  {
    duration: 1.02,
    pose: poseTrack(REST, [
      [0, { ...pluckAt(0), ...FIRM, glow: 0.5 }],
      [0.14, { ...pluckAt(1), ...FIRM, lean: 0.12, glow: 1.2 }],
      [0.26, { ...pluckAt(0), ...FIRM, lean: 0, glow: 1.2 }],
      [0.38, { ...pluckAt(1), ...FIRM, lean: 0.14, glow: 1.6 }],
      [
        0.5,
        { ...HOLD, upperArm: -0.9, forearm: -1.4, blink: 2, ...FIRM, lean: -0.16, y: -1, headY: -0.8, glow: 2 },
        'snap',
      ],
      [
        0.8,
        { ...HOLD, upperArm: -0.8, forearm: -1.3, blink: 2, ...FIRM, lean: -0.12, y: -0.6, headY: -0.6, glow: 1.2 },
      ],
      [1, {}],
    ]),
  },
  // Lăng Ba: cắp đàn sau lưng, người lướt nghiêng như trượt trên mặt nước
  {
    duration: 0.46,
    isLunge: true,
    pose: poseTrack(REST, [
      [0, { pull: 0, upperArm: 2.4, forearm: 2.4, weaponAngle: 2.9, lean: 0.3, y: 2, blink: 2 }],
      [
        0.22,
        {
          pull: 0,
          upperArm: 2.6,
          forearm: 2.8,
          weaponAngle: 2.95,
          backUpperArm: 0.1,
          backForearm: -0.3,
          lean: 0.55,
          x: 2,
          y: 1,
          frontFootX: 8,
          frontFootY: -3,
          backFootX: -9,
          backFootY: -5,
          blink: 2,
          glow: 1,
        },
        'out',
      ],
      [
        0.66,
        {
          pull: 0,
          upperArm: 2.6,
          forearm: 2.7,
          weaponAngle: 2.85,
          backUpperArm: 0.2,
          backForearm: -0.2,
          lean: 0.46,
          x: 2,
          y: 1,
          frontFootX: 7,
          frontFootY: -2,
          backFootX: -8,
          backFootY: -6,
          blink: 2,
          glow: 1,
        },
      ],
      [1, {}],
    ]),
  },
  // Trấn Hồn Khúc: ngồi xuống, tay ấn dây rất chậm
  {
    duration: 1.1,
    pose: poseTrack(REST, [
      [0, { ...pluckAt(0.5), ...DEEP, blink: 1 }],
      [0.14, { ...SEATED, upperArm: 0.6, forearm: -0.9, blink: 1, headY: 0.4, glow: 0.8 }, 'out'],
      [0.3, { ...SEATED, upperArm: 0.95, forearm: 0, blink: 1, headY: 0.8, glow: 1.6 }],
      [0.55, { ...SEATED, upperArm: 1.4, forearm: 0.1, blink: 1, headY: 1, glow: 1.2 }],
      [0.82, { ...SEATED, upperArm: 1, forearm: -0.4, blink: 1, headY: 0.6, glow: 0.8 }],
      [1, {}],
    ]),
  },
  // Cửu Tiêu Hoàn Bội: ngồi xếp bằng giữa không trung mà gảy
  {
    duration: 1.3,
    pose: poseTrack(REST, [
      [0, { ...flickAt(0.2, 0.8), y: -1, glow: 1 }],
      [0.14, { ...SEATED, y: -2, upperArm: 0.2, forearm: -1.1, headY: -0.6, blink: 1, glow: 1.8 }, 'out'],
      [0.28, { ...SEATED, y: -4, upperArm: 0.9, forearm: 0, blink: 1, glow: 2.4 }, 'snap'],
      [0.44, { ...SEATED, y: -4.6, upperArm: 1.45, forearm: 0, blink: 1, glow: 2 }],
      [0.6, { ...SEATED, y: -4.8, upperArm: 0.8, forearm: -0.1, blink: 1, glow: 2.4 }],
      [0.84, { ...SEATED, y: -3, upperArm: 0.3, forearm: -0.9, headY: -0.6, blink: 1, glow: 1.6 }],
      [1, {}],
    ]),
  },
  // Phượng Minh Cửu Thiên: bay lên quét cả bảy dây, người ngửa ra như phượng dang cánh
  {
    duration: 1.12,
    pose: poseTrack(REST, [
      [0, { ...pluckAt(0.1), ...DEEP, lean: 0.14 }],
      [0.2, { ...flickAt(0.1, 1.5), ...SOARING, lean: -0.1, y: -4, glow: 1.8 }, 'out'],
      [0.33, { ...flickAt(0.1, 1.7), ...SOARING, lean: -0.18, y: -6, glow: 2.6 }],
      [0.39, { ...flickAt(1, 1.7), ...SOARING, lean: 0.14, x: 1, y: -7, glow: 3 }, 'snap'],
      [0.76, { ...flickAt(1.1, 1.9), ...SOARING, lean: -0.06, y: -5.4, headY: -1, blink: 1, glow: 2 }],
      [1, {}],
    ]),
  },
];

export const ZITHER_MOVES: ClassMoves = { rest: REST, grip: ZITHER_GRIP, attacks: ATTACKS, casts: CASTS };
