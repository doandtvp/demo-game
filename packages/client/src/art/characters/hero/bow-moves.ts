/** Thế cung của Cung Tu: tay trước giương cung, tay sau kéo dây tới cằm rồi buông. */
import { BASE_POSE, poseTrack } from '../pose';
import type { Pose } from '../pose';
import type { ClassMoves, Move } from './class-moves';
import { BOW_GRIP } from './grips';

const REST: Pose = {
  ...BASE_POSE,
  upperArm: 0.6,
  forearm: 0,
  weaponAngle: 0.24,
  backUpperArm: 1.95,
  backForearm: 1.45,
  frontFootX: 3.8,
  backFootX: -4,
};

/** Giương cung về hướng `angle`, dây kéo tới mức `pull`. */
const aim = (angle: number, pull: number): Partial<Pose> => ({
  upperArm: angle + 0.06,
  forearm: angle,
  weaponAngle: angle,
  backUpperArm: angle + 1.7 + pull * 1.3,
  backForearm: angle + 0.5 - pull * 0.6,
  pull,
  blink: 2,
});
/** Vừa buông dây: tay sau bật ra, cánh cung giật nhẹ. */
const loose = (angle: number): Partial<Pose> => ({
  ...aim(angle, 0),
  weaponAngle: angle - 0.12,
  backUpperArm: angle + 3.05,
  backForearm: angle + 2.6,
});
const STANCE: Partial<Pose> = { frontFootX: 6.5, backFootX: -6 };
const LOW: Partial<Pose> = { frontFootX: 8, backFootX: -7.5, y: 3.6 };

/** Chín phát của Cửu Tinh, khớp nhịp 0,09 giây trong luật chơi; phát cuối giật mạnh nhất. */
const NINE_LOOSES = Array.from({ length: 9 }, (_, i): [number, Partial<Pose>][] => {
  const angle = 0.08 - i * 0.02;
  const isLast = i === 8;
  return [
    [0.12 + i * 0.09, { ...aim(angle, 0.95), ...LOW, lean: -0.14, x: -1, y: 3, glow: 2 }],
    [0.16 + i * 0.09, { ...loose(angle), ...LOW, lean: isLast ? 0.2 : -0.04, x: isLast ? 2 : 0, y: 2.6, glow: 2.6 }],
  ];
}).flat();

/** Ba nhịp đánh thường, buông dây lúc 0,12 giây; phát thứ ba kéo căng và giật mạnh hơn. */
const ATTACKS: Move[] = [
  {
    duration: 0.4,
    pose: poseTrack(REST, [
      [0, { ...aim(0.1, 0.4), ...STANCE, lean: 0.02 }],
      [0.2, { ...aim(0, 1), ...STANCE, lean: -0.08, x: -0.5 }, 'out'],
      [0.29, { ...aim(0, 1), ...STANCE, lean: -0.08, x: -0.5 }],
      [0.34, { ...loose(0), ...STANCE, lean: 0.06, x: 0.5, glow: 0.6 }, 'snap'],
      [0.62, { ...loose(0.05), ...STANCE, lean: 0.04, x: 0.5 }],
      [1, {}],
    ]),
  },
  {
    duration: 0.4,
    pose: poseTrack(REST, [
      [0, { ...aim(0.2, 0.4), ...STANCE, lean: 0.12, y: 1.4 }],
      [0.2, { ...aim(0.02, 1), ...STANCE, lean: 0.06, x: 1.5, y: 2 }, 'out'],
      [0.29, { ...aim(0.02, 1), ...STANCE, lean: 0.06, x: 1.5, y: 2 }],
      [0.34, { ...loose(0.02), ...STANCE, lean: 0.16, x: 2, y: 2, glow: 0.6 }, 'snap'],
      [0.62, { ...loose(0.08), ...STANCE, lean: 0.12, x: 2, y: 1.8 }],
      [1, {}],
    ]),
  },
  {
    duration: 0.52,
    pose: poseTrack(REST, [
      [0, { ...aim(-0.1, 0.5), ...STANCE, lean: -0.08 }],
      [0.14, { ...aim(0, 1), ...STANCE, backFootX: -8, lean: -0.24, x: -2, y: 1, glow: 1 }, 'out'],
      [0.22, { ...aim(0, 1), ...STANCE, backFootX: -8, lean: -0.26, x: -2, y: 1, glow: 1.4 }],
      [0.27, { ...loose(0), ...STANCE, frontFootX: 8, lean: 0.2, x: 3, y: 1.6, glow: 1 }, 'snap'],
      [0.6, { ...loose(0.06), ...STANCE, frontFootX: 8, lean: 0.16, x: 3, y: 1.6 }],
      [1, {}],
    ]),
  },
];

/** Tuyệt kỹ: mỗi chiêu một thế riêng, theo thứ tự chiêu của đạo tu. */
const CASTS: Move[] = [
  // Truy Hồn Tiễn: chếch cung lên, buông liền ba mũi
  {
    duration: 0.54,
    pose: poseTrack(REST, [
      [0, { ...aim(-0.3, 0.5), ...STANCE, lean: -0.05 }],
      [0.2, { ...aim(-0.5, 1), ...STANCE, lean: -0.18, x: -1, glow: 0.8 }, 'out'],
      [0.27, { ...loose(-0.5), ...STANCE, lean: -0.08 }, 'snap'],
      [0.36, { ...aim(-0.42, 0.9), ...STANCE, lean: -0.14, glow: 0.8 }],
      [0.41, { ...loose(-0.42), ...STANCE, lean: -0.04 }, 'snap'],
      [0.49, { ...aim(-0.34, 0.9), ...STANCE, lean: -0.1, glow: 0.8 }],
      [0.55, { ...loose(-0.34), ...STANCE, lean: 0.04, x: 1 }, 'snap'],
      [0.74, { ...loose(-0.28), ...STANCE, lean: 0.04, x: 1 }],
      [1, {}],
    ]),
  },
  // Định Thân Tiễn: hạ thấp người ngắm vào chân địch
  {
    duration: 0.5,
    pose: poseTrack(REST, [
      [0, { ...aim(0.2, 0.5), ...LOW, y: 2, lean: 0.1 }],
      [0.2, { ...aim(0.05, 1), ...LOW, lean: 0.04, glow: 1 }, 'out'],
      [0.28, { ...aim(0.05, 1), ...LOW, lean: 0.04, glow: 1.4 }],
      [0.34, { ...loose(0.05), ...LOW, lean: 0.14, x: 1 }, 'snap'],
      [0.7, { ...loose(0.1), ...LOW, lean: 0.12, x: 1 }],
      [1, {}],
    ]),
  },
  // Xuyên Vân Tiễn: ngả hẳn ra sau kéo căng, buông dây thì cả người đổ tới
  {
    duration: 0.62,
    pose: poseTrack(REST, [
      [0, { ...aim(-0.05, 0.6), ...STANCE, lean: -0.1, glow: 0.8 }],
      [0.18, { ...aim(0, 1), frontFootX: 7, backFootX: -8.5, lean: -0.32, x: -3, y: 1.6, glow: 1.6 }, 'out'],
      [0.25, { ...aim(0, 1), frontFootX: 7, backFootX: -8.5, lean: -0.34, x: -3, y: 1.6, glow: 2 }],
      [0.31, { ...loose(0), frontFootX: 9, backFootX: -8, lean: 0.3, x: 4, y: 2.4, glow: 1 }, 'snap'],
      [0.68, { ...loose(0.04), frontFootX: 9, backFootX: -8, lean: 0.24, x: 4, y: 2.2 }],
      [1, {}],
    ]),
  },
  // Hồi Yến Bộ: bật lùi như chim én, người ngả ra sau mà cung vẫn chĩa tới
  {
    duration: 0.54,
    isLunge: true,
    pose: poseTrack(REST, [
      [0, { ...aim(0.1, 0.7), lean: 0.2, y: 3, frontFootX: 6, backFootX: -5 }],
      [
        0.18,
        {
          ...aim(0.05, 1),
          lean: -0.42,
          x: -2,
          y: -4,
          frontFootX: 8,
          frontFootY: -8,
          backFootX: 2,
          backFootY: -6,
          glow: 1,
        },
        'out',
      ],
      [
        0.24,
        { ...loose(0.05), lean: -0.4, x: -2, y: -4.4, frontFootX: 8, frontFootY: -8, backFootX: 2, backFootY: -6 },
      ],
      [
        0.4,
        {
          ...aim(0.08, 1),
          lean: -0.3,
          x: -2,
          y: -3,
          frontFootX: 7,
          frontFootY: -6,
          backFootX: -2,
          backFootY: -4,
          glow: 1,
        },
      ],
      [0.5, { ...loose(0.08), ...LOW, lean: 0, x: -2, y: 1.6 }, 'snap'],
      [0.72, { ...loose(0.12), ...LOW, lean: 0.1, x: -1, y: 3 }],
      [1, {}],
    ]),
  },
  // Lạc Tinh Vũ: bắn thẳng lên trời, đứng ngước theo chờ mưa tên rơi
  {
    duration: 1.05,
    pose: poseTrack(REST, [
      [0, { ...aim(-0.7, 0.5), ...STANCE, lean: -0.06, glow: 1 }],
      [0.16, { ...aim(-1.3, 1), ...STANCE, lean: -0.22, y: 1, headY: -0.8, glow: 1.8 }, 'out'],
      [0.27, { ...aim(-1.32, 1), ...STANCE, lean: -0.24, y: 1.2, headY: -0.8, glow: 2.2 }],
      [0.31, { ...loose(-1.32), ...STANCE, lean: -0.12, y: -0.6, headY: -1, glow: 1 }, 'snap'],
      [0.78, { ...loose(-1.2), ...STANCE, lean: -0.1, y: 0, headY: -1 }],
      [1, {}],
    ]),
  },
  // Xạ Nhật Tiễn: quỳ xuống giương cung, dồn linh lực vào một mũi tên
  {
    duration: 1.16,
    pose: poseTrack(REST, [
      [0, { ...aim(0.2, 0.4), ...LOW, y: 2.4, lean: 0.05, glow: 0.6 }],
      [0.2, { ...aim(0, 0.9), ...LOW, y: 4.6, lean: -0.14, x: -1, glow: 1.4 }, 'out'],
      [0.58, { ...aim(0, 1), ...LOW, y: 4.8, lean: -0.24, x: -2, glow: 3 }],
      [0.63, { ...loose(0), ...LOW, y: 4, lean: 0.24, x: 3, glow: 2 }, 'snap'],
      [0.84, { ...loose(0.04), ...LOW, y: 4, lean: 0.18, x: 3 }],
      [1, {}],
    ]),
  },
  // Cửu Tinh Liên Châu: chín lần buông dây liền nhau, tay kéo không kịp hạ xuống
  {
    duration: 1,
    pose: poseTrack(REST, [[0, { ...aim(0.1, 0.8), ...LOW, lean: -0.1, glow: 1.4 }], ...NINE_LOOSES, [1, {}]]),
  },
];

export const BOW_MOVES: ClassMoves = { rest: REST, grip: BOW_GRIP, attacks: ATTACKS, casts: CASTS };
