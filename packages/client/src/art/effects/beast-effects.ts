/** Bóng thú và thân thể của Thể Tu: trâu linh khí, chuông sắt. */
import { rgb } from '../drawing/colors';
import type { Spot } from '../drawing/curves';
import { smooth, TAU } from '../drawing/math';
import { tones } from '../drawing/tones';
import type { ColorStops } from './color-field';
import { createPixelAnimation, createSolidAnimation } from './effect-animation';
import { fillField, ringHeat } from './field-kit';

const SPIRIT = tones('#7c2810', '#f08434', '#ffe4a0');
const FAR_SPIRIT = tones('#5c1c10', '#b85424', '#f4a860');
const HORN = tones('#a8602c', '#fff0c0', '#ffffff');
const EMBER_STOPS: ColorStops = [
  [0.7, rgb('#fff0b0', 0.9)],
  [0.44, rgb('#ffb050', 0.7)],
  [0.2, rgb('#f06c28', 0.44)],
];
/** Trâu rừng linh khí húc tới: đầu cúi sát, cặp sừng lớn chĩa thẳng, u vai cao, bờm lửa cháy ngược ra sau. */
const BULL = { w: 140, h: 88, groundY: 83 };
export const spiritBullEffect = () =>
  createSolidAnimation(
    { w: BULL.w, h: BULL.h, frameCount: 5, duration: 0.24, loop: true, originY: BULL.groundY / BULL.h },
    (light, solid, i) => {
      const t = i / 5;
      const stride = t * TAU;
      const bob = Math.sin(stride * 2) * 1.6;
      const muscle = (points: Spot[], from: number, to: number, glow: number, material = SPIRIT) =>
        solid.stroke(points, from, to, material, (q, side) => glow - side * 0.22 - q * 0.08).endPart(1, 1);
      const drawLeg = (x: number, hipY: number, phase: number, material: typeof SPIRIT) => {
        const swing = Math.sin(stride + phase) * 13;
        const lift = Math.max(0, Math.cos(stride + phase)) * 9;
        const hoof: Spot = [x + swing, BULL.groundY - 3 - lift];
        const knee: Spot = [x + swing * 0.35 + 3, (hipY + hoof[1]) / 2 + 2];
        muscle([[x, hipY], knee, hoof], 7.4, 2.6, 0.46, material);
        solid
          .plate(
            [
              hoof[0] - 3.4,
              hoof[1] + 3.4,
              hoof[0] - 2.6,
              hoof[1] - 1,
              hoof[0] + 2.8,
              hoof[1] - 1,
              hoof[0] + 4.4,
              hoof[1] + 3.4,
            ],
            FAR_SPIRIT,
            1,
          )
          .endPart(1, 1);
      };
      // luồng khí nóng kéo sau thân
      fillField(
        light,
        (x, y) => {
          if (x > 78) return 0;
          const lane = Math.abs(Math.sin(y * 0.2 + Math.sin(x * 0.07 - t * TAU) * 0.8));
          return (1.05 - Math.abs(y - 46) / 34) * (x / 78) * (lane > 0.72 ? 0.8 : 0.16);
        },
        EMBER_STOPS,
      );
      drawLeg(38, 54 + bob, 2.6, FAR_SPIRIT);
      drawLeg(82, 52 + bob, 4.2, FAR_SPIRIT);
      muscle(
        [
          [20, 42 + bob],
          [10, 34 + Math.sin(stride) * 5],
          [3, 44 + Math.sin(stride + 1) * 6],
        ],
        2,
        1,
        0.5,
      );
      solid.ellipse(36, 48 + bob, 19, 16, SPIRIT).endPart(1, 1);
      solid.capsule(38, 49 + bob, 14.4, 76, 46 + bob, 17, SPIRIT).endPart(0, 1);
      solid.ellipse(76, 36 + bob, 20, 18, SPIRIT, 0.2).endPart(1, 1);
      // bờm lửa từ gáy tới lưng
      for (let k = 0; k < 8; k++) {
        const x = 94 - k * 8;
        const y = 27 + bob + Math.max(0, k - 2) * 1.7 + (k === 0 ? 6 : 0);
        const reach = 22 + Math.sin(stride + k * 1.3) * 5 - k * 0.9;
        solid
          .stroke(
            [
              [x, y + 5],
              [x - reach * 0.45, y - 5],
              [x - reach, y - 12 - Math.sin(stride + k) * 3],
            ],
            3,
            0.2,
            k % 2 ? HORN : SPIRIT,
            (q, side) => 0.6 - side * 0.18 + q * 0.16,
            0.8,
          )
          .endPart(1, 1);
      }
      drawLeg(26, 54 + bob, 0, SPIRIT);
      drawLeg(72, 54 + bob, 1.6, SPIRIT);
      solid
        .stroke(
          [
            [96, 50 + bob],
            [110, 42 + bob],
            [124, 46 + bob],
            [131, 58 + bob],
          ],
          3,
          0.3,
          HORN,
          (q, side) => 0.3 - side * 0.16 + q * 0.2,
        )
        .endPart(1, 1);
      solid.capsule(84, 44 + bob, 16, 100, 58 + bob, 10.6, SPIRIT).endPart(1, 1);
      solid.capsule(100, 58 + bob, 10, 113, 69 + bob, 6.4, SPIRIT, 0.04).endPart(1, 1);
      solid.ellipse(116, 71 + bob, 6, 5, SPIRIT, 0.5, 0.08).endPart(1, 1);
      solid.ellipse(118.6, 71.4 + bob, 1.4, 1, FAR_SPIRIT, 0, -0.3).endPart(0, 0);
      // mắt rực, tai cụp, sừng gần
      solid.stroke(
        [
          [101, 58 + bob],
          [105.6, 60.4 + bob],
        ],
        1.5,
        1.1,
        HORN,
        () => 1,
      );
      solid
        .stroke(
          [
            [99, 55.4 + bob],
            [106.4, 58.4 + bob],
          ],
          0.8,
          0.6,
          FAR_SPIRIT,
          () => 0.04,
        )
        .endPart(0, 0);
      muscle(
        [
          [91, 50 + bob],
          [84, 54 + bob],
          [80, 52 + bob],
        ],
        3,
        0.8,
        0.44,
      );
      solid
        .stroke(
          [
            [93, 47 + bob],
            [104, 34 + bob],
            [121, 34 + bob],
            [136, 48 + bob],
          ],
          4.4,
          0.3,
          HORN,
          (q, side) => 0.54 - side * 0.26 + q * 0.16,
          0.6,
        )
        .endPart(1, 1);
      solid.outline(0.8);
      for (let k = 0; k < 5; k++) {
        const puff = (t + k * 0.2) % 1;
        solid.mote(122 + puff * 12, 72 + bob + (k % 2 ? 2 : -1) * puff * 3, rgb('#fff4d0', 0.7 * (1 - puff)));
      }
      return 0.92;
    },
  );

/** Chuông sắt trùm lên người: thân chuông có đai và núm, ngân ra ba vòng. */
const BELL_STOPS: ColorStops = [
  [0.84, rgb('#ffffff', 0.94)],
  [0.6, rgb('#d8e2f4', 0.86)],
  [0.38, rgb('#98a6c4', 0.72)],
  [0.18, rgb('#6c7898', 0.54)],
];
export const ironBellEffect = () =>
  createPixelAnimation({ w: 92, h: 84, frameCount: 7, duration: 0.42, originY: 74 / 84 }, (frame, i) => {
    const t = i / 6;
    const fade = 1 - smooth((t - 0.45) / 0.55);
    fillField(
      frame,
      (x, y) => {
        const v = (y - 12) / 60;
        const ring = ringHeat(Math.hypot((x - 46) / 1.05, (y - 44) / 0.92), 24 + 20 * t, 1.6) * (0.9 - t * 0.8);
        if (v < 0 || v > 1) return Math.max(0, ring) * fade;
        // vai chuông tròn, thân thẳng, miệng loe
        const half = v < 0.24 ? 19 * Math.sqrt(1 - ((0.24 - v) / 0.24) ** 2) : 19 + ((v - 0.24) / 0.76) ** 3 * 8;
        const u = (x - 46) / (half + 0.01);
        if (Math.abs(u) > 1) return Math.max(0, ring) * fade;
        const rim = 1.05 - (1 - Math.abs(u)) * half * 0.42;
        const bands = [0.3, 0.36, 0.72, 0.94].some(at => Math.abs(v - at) < 0.013) ? 0.72 : 0;
        const studs =
          v > 0.42 && v < 0.66 && Math.hypot(((u * 4 + 8) % 1) - 0.5, (((v - 0.42) * 12.5) % 1) - 0.5) < 0.24
            ? 0.66
            : 0;
        const gleam = Math.abs(u - 0.5) < 0.07 ? 0.9 : 0.22 + (u > 0 ? 0.18 : 0);
        return Math.max(rim, bands, studs, gleam, ring) * fade;
      },
      BELL_STOPS,
    );
  });

/** Kim thân vỡ: vầng sáng vàng nở ra rồi rỗng ruột. Mảnh vàng do nơi gọi ném. */
export const shatterEffect = () =>
  createPixelAnimation({ w: 164, h: 116, frameCount: 9, duration: 0.5, originY: 98 / 116 }, (frame, i) => {
    const t = i / 8;
    const out = smooth(t * 1.5 + 0.1);
    const fade = 1 - smooth((t - 0.45) / 0.55);
    fillField(
      frame,
      (x, y) => {
        const [dx, dy] = [(x - 82) / 80, (y - 78) / 62];
        const distance = Math.hypot(dx, dy);
        const rays = Math.abs(Math.cos(Math.atan2(dy, dx) * 9)) ** 6 * 0.3 * (1 - t);
        const ring = 1.1 - Math.abs(distance - out * 0.9) / (0.16 * (1.2 - t));
        const core = (1.2 - distance / (0.62 - t * 0.44 + rays)) * Math.max(0, 1.1 - t * 1.6);
        return Math.max(ring * 0.86, core) * fade;
      },
      [
        [0.84, rgb('#fffef0')],
        [0.62, rgb('#fff0a8')],
        [0.42, rgb('#ffcc50', 0.95)],
        [0.24, rgb('#e0862a', 0.75)],
        [0.12, rgb('#8c4a1c', 0.4)],
      ],
    );
  });
