/** Phong thái riêng của mỗi phái: dáng chạy, thế thủ khi lâm trận, và trò hay làm lúc rảnh. */
import type { ClassId } from '@ctl/shared';
import { sinTurn } from '../../drawing/math';
import type { Pose } from '../pose';

/** Dáng chạy. */
export interface Gait {
  lean: number;
  /** Hạ thấp người bao nhiêu; âm là nhẹ bổng lên. */
  crouch: number;
  /** Sải chân, nhấc chân và nhún người gấp bao nhiêu lần mẫu chung. */
  stride: number;
  lift: number;
  bounce: number;
  /** Hết một vòng bước chân thì đi được bao xa. */
  cycleLength: number;
  /** Tay để thế nào khi chạy, đè lên cách cầm vũ khí. */
  arms?: (swing: number) => Partial<Pose>;
}
type FlairKey = [time: number, changes: Partial<Pose>, easing?: 'in' | 'out' | 'io' | 'snap'];
export interface Manner {
  gait: Gait;
  /** Thế thủ: vừa giao chiến xong, hay thấy trùm. */
  guard: Partial<Pose>;
  /** Trò lúc rảnh, bắt đầu và kết thúc ở thế nghỉ. */
  flair: { duration: number; frameCount: number; keys: FlairKey[] };
}

const CLOSED = { blink: 1 };
const SMILING = { blink: 4 };

/** Hai vòng quay nguyệt nha quanh ngón tay. */
const spinning = (turns: number): Partial<Pose> => ({
  weaponAngle: 0.35 + turns * Math.PI * 2,
  backGrip: -turns * Math.PI * 2,
});

export const CLASS_MANNERS: Record<ClassId, Manner> = {
  // lao thấp, kiếm kéo sau; rảnh thì soi lưỡi kiếm rồi chắp tay sau lưng
  kiem: {
    gait: { lean: 0.5, crouch: 1, stride: 1.08, lift: 1, bounce: 0.8, cycleLength: 62 },
    guard: {
      upperArm: 1.05,
      forearm: -0.25,
      weaponAngle: -0.42,
      backUpperArm: 2.7,
      backForearm: 4,
      lean: 0.1,
      frontFootX: 6.4,
      backFootX: -6,
    },
    flair: {
      duration: 3.4,
      frameCount: 34,
      keys: [
        [0, {}],
        [
          0.14,
          { upperArm: 1, forearm: -0.8, weaponAngle: -1.35, backUpperArm: 0.8, backForearm: -0.5, lean: -0.04 },
          'out',
        ],
        [
          0.24,
          {
            upperArm: 1,
            forearm: -0.8,
            weaponAngle: -1.3,
            backUpperArm: 0.7,
            backForearm: -0.7,
            headX: 0.6,
            glow: 0.2,
          },
        ],
        [
          0.44,
          {
            upperArm: 1,
            forearm: -0.8,
            weaponAngle: -1.3,
            backUpperArm: 0.2,
            backForearm: -1.3,
            headX: 0.6,
            headY: -0.5,
            glow: 1,
          },
        ],
        [0.54, { upperArm: 1, forearm: -0.7, weaponAngle: -1.2, backUpperArm: 0.4, backForearm: -0.8 }],
        [
          0.64,
          { upperArm: 1.7, forearm: 1.3, weaponAngle: 1.9, backUpperArm: 2.4, backForearm: 2.2, lean: -0.02 },
          'out',
        ],
        [
          0.74,
          {
            upperArm: 1.8,
            forearm: 1.4,
            weaponAngle: 2.2,
            backUpperArm: 2.5,
            backForearm: 1.2,
            headY: -1,
            lean: -0.08,
          },
        ],
        [
          0.9,
          {
            upperArm: 1.8,
            forearm: 1.4,
            weaponAngle: 2.2,
            backUpperArm: 2.5,
            backForearm: 1.2,
            headY: -1,
            lean: -0.08,
            ...CLOSED,
          },
        ],
        [1, {}],
      ],
    },
  },
  // lướt nhẹ, chân gần như không chạm; rảnh thì bấm đốt ngón tay cho lửa nhảy trên tay
  phap: {
    gait: { lean: 0.24, crouch: -1.4, stride: 0.5, lift: 0.4, bounce: 0.35, cycleLength: 75 },
    guard: {
      upperArm: 0.7,
      forearm: -0.2,
      weaponAngle: -1.15,
      backUpperArm: 0.5,
      backForearm: -0.35,
      lean: 0.06,
      frontFootX: 5,
      backFootX: -5,
      flourish: 1,
    },
    flair: {
      duration: 3.4,
      frameCount: 34,
      keys: [
        [0, {}],
        [0.14, { backUpperArm: 0.9, backForearm: -0.5, headX: 0.6 }, 'out'],
        [0.22, { backUpperArm: 0.9, backForearm: -0.6, headX: 0.6, flourish: 1 }],
        [0.4, { backUpperArm: 0.7, backForearm: -1, headX: 0.4, headY: -0.4, flourish: 1, ...SMILING }],
        [0.56, { backUpperArm: 1, backForearm: -0.4, headX: 0.6, flourish: 1, ...SMILING }],
        [0.72, { backUpperArm: 0.7, backForearm: -0.9, headX: 0.6, flourish: 1 }],
        [0.8, { backUpperArm: 0.9, backForearm: -0.5, flourish: 0 }],
        [1, {}],
      ],
    },
  },
  // chạy nặng; rảnh thì bẻ cổ hai bên rồi gồng tay khoe bắp
  the: {
    gait: { lean: 0.3, crouch: 0.4, stride: 1, lift: 1.05, bounce: 1.9, cycleLength: 52 },
    guard: {
      upperArm: 1.3,
      forearm: 0.35,
      weaponAngle: -0.75,
      backUpperArm: 1.1,
      backForearm: 0.2,
      lean: 0.16,
      frontFootX: 7,
      backFootX: -6.8,
    },
    flair: {
      duration: 3.2,
      frameCount: 32,
      keys: [
        [0, {}],
        [0.12, { headX: -1.4, headY: 0.7, lean: -0.06, ...CLOSED }, 'out'],
        [0.22, { headX: -1.4, headY: 0.7, lean: -0.06, ...CLOSED }],
        [0.3, { headX: 1.5, headY: 0.7, lean: 0.06, ...CLOSED }, 'snap'],
        [0.4, { headX: 1.5, headY: 0.7, lean: 0.06, ...CLOSED }],
        [0.52, { backUpperArm: 0.1, backForearm: -1.5, lean: -0.1, headX: 0.4, y: -0.4, blink: 2 }, 'out'],
        [0.62, { backUpperArm: -0.1, backForearm: -2, lean: -0.12, headX: 0.6, y: 0.4, ...SMILING }, 'snap'],
        [0.84, { backUpperArm: -0.1, backForearm: -2, lean: -0.12, headX: 0.6, y: 0.2, ...SMILING }],
        [1, {}],
      ],
    },
  },
  // cúi người, bước dài; rảnh thì thử dây cung rồi che tay nhìn xa
  cung: {
    gait: { lean: 0.46, crouch: 0.6, stride: 1.2, lift: 1, bounce: 1, cycleLength: 65 },
    guard: {
      upperArm: 0.32,
      forearm: 0.22,
      weaponAngle: 0.24,
      backUpperArm: 2.1,
      backForearm: 0.6,
      pull: 0.3,
      lean: 0.08,
      frontFootX: 6.4,
      backFootX: -6,
    },
    flair: {
      duration: 3.4,
      frameCount: 34,
      keys: [
        [0, {}],
        [0.1, { upperArm: 0.3, weaponAngle: 0.05, backUpperArm: 1.8, backForearm: 0.5, pull: 0.1 }, 'out'],
        [0.24, { upperArm: 0.2, weaponAngle: 0, backUpperArm: 2.4, backForearm: 0.3, pull: 0.5, blink: 2 }],
        [0.27, { upperArm: 0.24, weaponAngle: 0.1, backUpperArm: 2.6, backForearm: 1.2, pull: 0 }, 'snap'],
        [0.4, { upperArm: 0.8, forearm: 0.4, weaponAngle: 0.5, backUpperArm: 1.2, backForearm: 0 }],
        [
          0.5,
          {
            upperArm: 1,
            forearm: 0.6,
            weaponAngle: 0.7,
            backUpperArm: -0.3,
            backForearm: -0.7,
            lean: 0.12,
            headX: 0.8,
          },
          'out',
        ],
        [
          0.8,
          {
            upperArm: 1,
            forearm: 0.6,
            weaponAngle: 0.7,
            backUpperArm: -0.3,
            backForearm: -0.7,
            lean: 0.16,
            headX: 1.4,
            headY: -0.6,
          },
        ],
        [1, {}],
      ],
    },
  },
  // lụa bay thành vệt; rảnh thì lên dây, dạo vài nốt
  cam: {
    gait: { lean: 0.26, crouch: -0.6, stride: 0.74, lift: 0.7, bounce: 0.6, cycleLength: 64 },
    guard: {
      upperArm: 1.1,
      forearm: -0.2,
      weaponAngle: -0.7,
      lean: 0.06,
      frontFootX: 5,
      backFootX: -5,
    },
    flair: {
      duration: 3.6,
      frameCount: 36,
      keys: [
        [0, {}],
        [0.1, { upperArm: 0.8, forearm: -0.5, weaponAngle: -0.7, headX: 0.8, headY: 0.4 }, 'out'],
        [0.2, { upperArm: 0.7, forearm: -0.9, weaponAngle: -0.66, headX: 0.8, headY: 0.4 }],
        [0.28, { upperArm: 1.2, forearm: 0, weaponAngle: -0.62, flourish: 1, ...SMILING }, 'snap'],
        [0.38, { upperArm: 0.9, forearm: -0.7, weaponAngle: -0.6, headY: -0.5, flourish: 1, ...SMILING }],
        [0.46, { upperArm: 1.3, forearm: 0, weaponAngle: -0.62, flourish: 1, ...SMILING }, 'snap'],
        [0.58, { upperArm: 0.8, forearm: -0.8, weaponAngle: -0.58, headY: -0.6, headX: -0.4, flourish: 1, ...SMILING }],
        [0.68, { upperArm: 1.35, forearm: 0.05, weaponAngle: -0.62, flourish: 1, ...SMILING }, 'snap'],
        [0.84, { upperArm: 1.2, forearm: -0.5, weaponAngle: -0.8, flourish: 0 }],
        [1, {}],
      ],
    },
  },
  // khom sát đất, hai tay kéo ra sau; rảnh thì quay nguyệt nha rồi lùi vào bóng
  anh: {
    gait: {
      lean: 0.86,
      crouch: 3,
      stride: 1.1,
      lift: 0.8,
      bounce: 0.5,
      cycleLength: 56,
      arms: swing => ({
        upperArm: 2.95 + swing * 0.12,
        forearm: 3.1 + swing * 0.12,
        weaponAngle: 3.1 + swing * 0.12,
        backUpperArm: 2.9 - swing * 0.12,
        backForearm: 3.05 - swing * 0.12,
        backGrip: 0,
      }),
    },
    guard: {
      // lưỡi trước chúc xuống dưới cằm: hai vành bậc cao rất to, giơ lên là che kín mặt
      upperArm: 1.25,
      forearm: 0.3,
      weaponAngle: 0.5,
      backUpperArm: 2.6,
      backForearm: 3.3,
      backGrip: 0,
      lean: 0.42,
      y: 3,
      frontFootX: 7.4,
      backFootX: -7,
    },
    flair: {
      duration: 3.2,
      frameCount: 34,
      keys: [
        [0, {}],
        [0.12, { upperArm: 0.7, forearm: -0.4, backUpperArm: 1.6, backForearm: 0.4 }, 'out'],
        [0.4, { upperArm: 0.7, forearm: -0.4, backUpperArm: 1.6, backForearm: 0.4, ...spinning(3) }],
        [0.46, { upperArm: 0.9, forearm: 0.1, backUpperArm: 2, backForearm: 1.4, ...spinning(3) }, 'snap'],
        [
          0.6,
          {
            upperArm: 0.4,
            forearm: -1,
            backUpperArm: 0.6,
            backForearm: -0.8,
            ...spinning(3),
            y: 3.4,
            lean: 0.36,
            x: -1.6,
            flourish: 1,
          },
        ],
        [
          0.8,
          {
            upperArm: 0.4,
            forearm: -1,
            backUpperArm: 0.6,
            backForearm: -0.8,
            ...spinning(3),
            y: 3.6,
            lean: 0.4,
            x: -2,
            flourish: 1,
            blink: 2,
          },
        ],
        [1, { ...spinning(3) }],
      ],
    },
  },
};

/** Thở trong thế thủ: nông và nhanh hơn lúc nghỉ. */
export const guardBreath = (t: number) => ({ y: 1.3 + sinTurn(t * 2) * 0.35, sway: sinTurn(t * 2, 0.1) * 0.03 });
