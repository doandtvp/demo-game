/** Ngũ Hành Luân Chuyển: mỗi hệ nổ bằng đúng chất liệu của mình. */
import { rgb } from '../drawing/colors';
import type { Spot } from '../drawing/curves';
import { hash2d, lerp, noise, smooth, TAU } from '../drawing/math';
import type { PixelFrame } from '../drawing/atlas';
import type { Painter } from '../drawing/painter';
import { tones } from '../drawing/tones';
import { CYAN_STOPS, FIRE_STOPS, LEAF_STOPS } from './color-field';
import { createSolidAnimation } from './effect-animation';
import { fillField } from './field-kit';

/** Mỗi hệ một đoạn chừng này khung trong cùng tấm hình: Kim, Thủy, Mộc, Hỏa, Thổ. */
export const ELEMENT_BURST_FRAMES = 7;
const BURST = { w: 136, h: 96, groundY: 90, x: 68 };
const METAL = tones('#8c7430', '#f0dc94', '#ffffff');
const GOLD_GLOW = [
  [0.8, rgb('#fffef0')],
  [0.56, rgb('#fff0a8')],
  [0.36, rgb('#ffcc50', 0.9)],
  [0.18, rgb('#e0862a', 0.5)],
] as const;
const WATER = tones('#1c5cb0', '#58b4f8', '#f0fcff');
const STEM = tones('#2c5c28', '#5ca848', '#c0ec84');
const LEAF = tones('#2c8038', '#80d858', '#f0ffc0');
const STONE = tones('#5c3c20', '#b08444', '#f4d494');
type BurstPainter = (light: PixelFrame, solid: Painter, t: number) => number | void;

/** Kim: mười một lưỡi vàng đâm tỏa ra như quạt, lưỡi dài xen lưỡi ngắn. */
const metalBurst: BurstPainter = (light, solid, t) => {
  const reach = smooth(t * 2.4 + 0.2);
  const leave = smooth((t - 0.45) / 0.55);
  fillField(light, (x, y) => (1.2 - Math.hypot((x - BURST.x) / 26, (y - BURST.groundY) / 16)) * (1 - t), GOLD_GLOW);
  for (let k = 0; k < 11; k++) {
    const angle = -Math.PI * ((k + 0.5) / 11);
    const length = (40 + (k % 2) * 24) * reach;
    const [cos, sin] = [Math.cos(angle), Math.sin(angle) * 0.94];
    const from = 8 + length * 0.7 * leave;
    if (length - from < 3) continue;
    const at = (d: number, n: number): Spot => [BURST.x + cos * d - sin * n, BURST.groundY - 4 + sin * d + cos * n];
    const waist = lerp(from, length, 0.4);
    solid.plate([...at(from, 0), ...at(waist, -3.4), ...at(length, 0)], METAL, 0.8, 0.16).endPart(0, 1);
    solid.plate([...at(from, 0), ...at(waist, 3.4), ...at(length, 0)], METAL, 0.8, -0.16).endPart(0, 1);
  }
  solid.outline(0.8);
  return 1 - smooth((t - 0.8) / 0.2) * 0.6;
};
/** Thủy: vương miện nước, ngọn nào cũng đứt giọt ở đầu. */
const waterBurst: BurstPainter = (light, solid, t) => {
  const height = 60 * Math.sin(Math.PI * Math.min(1, t * 0.9 + 0.14));
  const spread = 0.45 + 0.55 * smooth(t * 1.5);
  fillField(
    light,
    (x, y) => {
      const distance = Math.hypot((x - BURST.x) / (62 * spread), (y - BURST.groundY + 3) / 8.6);
      return (1.05 - Math.abs(distance - 0.7) * 2.6) * (0.6 + noise(x * 0.16, y * 0.3 + t * 6) * 0.5) * (1 - t * 0.6);
    },
    CYAN_STOPS,
  );
  const tongues = Array.from({ length: 13 }, (_, k) => ((k + 0.5) / 13) * TAU).sort(
    (a, b) => Math.sin(a) - Math.sin(b),
  );
  tongues.forEach((angle, k) => {
    const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
    const isFar = sin < 0;
    const rise = height * (0.62 + hash2d(k, 4) * 0.42) * (isFar ? 1.1 : 0.82);
    const foot: Spot = [BURST.x + cos * 36 * spread, BURST.groundY - 3 + sin * 5];
    const tip: Spot = [BURST.x + cos * 58 * spread, foot[1] - rise];
    solid
      .stroke(
        [foot, [BURST.x + cos * 41 * spread, foot[1] - rise * 0.6], tip],
        5,
        0.7,
        WATER,
        (q, side) => (isFar ? 0.3 : 0.5) + side * Math.sign(cos || 1) * 0.2 + q * 0.2,
      )
      .endPart(1, 1);
    solid.ellipse(tip[0] + cos * 5, tip[1] - 3 + 24 * t * t, 1.8, 2.3, WATER, 0, isFar ? -0.1 : 0.1).endPart(1, 1);
  });
  solid.outline(0.6);
  return 1 - smooth((t - 0.62) / 0.38);
};
/** Mộc: bảy mầm vọt lên xòe lá, gốc nở cỏ. */
const woodBurst: BurstPainter = (light, solid, t) => {
  const grown = smooth(t * 1.9 + 0.1);
  fillField(
    light,
    (x, y) => (0.8 - Math.hypot((x - BURST.x) / (62 * grown + 1), (y - BURST.groundY) / 7)) * (1 - t * 0.6),
    LEAF_STOPS,
  );
  for (const k of [0, 6, 1, 5, 2, 4, 3]) {
    const rootX = BURST.x + (k - 3) * 16;
    const height = (34 + hash2d(k, 4) * 26 + (3 - Math.abs(k - 3)) * 5) * grown;
    const bend = (k - 3) * 4.4 * grown;
    const top: Spot = [rootX + bend, BURST.groundY - height];
    solid
      .stroke(
        [[rootX, BURST.groundY], [rootX + bend * 0.2, BURST.groundY - height * 0.5], top],
        2,
        0.8,
        STEM,
        (_, side) => 0.5 + side * 0.24,
      )
      .endPart(1, 1);
    for (const [at, side] of [
      [0.4, -1],
      [0.62, 1],
      [0.8, -1],
      [1, 1],
    ]) {
      const [x, y] = [lerp(rootX, top[0], at), lerp(BURST.groundY, top[1], at)];
      const size = 11 * grown * (at === 1 ? 1.2 : 0.9);
      solid
        .stroke(
          [
            [x, y],
            [x + side * size * 0.6, y - size * 0.7],
            [x + side * size * 1.15, y - size * 0.55],
          ],
          0.6,
          0.1,
          LEAF,
          (_, q) => 0.54 + q * side * -0.26,
          2.2 * grown,
        )
        .endPart(1, 1);
    }
  }
  solid.outline(0.8);
  return 1 - smooth((t - 0.7) / 0.3);
};
/** Hỏa: năm lưỡi lửa bùng cao, lưỡi giữa cao nhất. */
const fireBurst: BurstPainter = (light, _, t) => {
  const height = 80 * Math.sin(Math.PI * Math.min(1, t * 0.8 + 0.2));
  fillField(
    light,
    (x, y) => {
      const up = BURST.groundY - y;
      if (up < 0) return 0;
      let best = 0;
      for (let k = -2; k <= 2; k++) {
        const tall = height * (1 - Math.abs(k) * 0.2);
        const sway = Math.sin(up * 0.09 + t * 9 + k * 2) * up * 0.08;
        const across = Math.abs(x - BURST.x - k * 15 * (0.6 + t * 0.5) - sway) / (12 * (1 - up / (tall + 2)) + 1);
        if (up < tall) best = Math.max(best, 1.24 - across * 0.62 - (up / tall) * 0.7);
      }
      return best * (1.08 - t * 0.6) - (1 - noise(x * 0.14, y * 0.1 + t * 7)) * t * 0.7;
    },
    FIRE_STOPS,
  );
};
/** Thổ: bảy cột đá trồi lên thành núi, vụn đá bắn. */
const earthBurst: BurstPainter = (light, solid, t) => {
  const grown = smooth(t * 2.6 + 0.12) * (1 - smooth((t - 0.76) / 0.24) * 0.9);
  fillField(
    light,
    (x, y) => (0.9 - Math.hypot((x - BURST.x) / 60, (y - BURST.groundY) / 8)) * (1 - t),
    GOLD_GLOW.slice(2),
  );
  for (const k of [0, 6, 1, 5, 2, 4, 3]) {
    const side = k - 3;
    const height = (68 - Math.abs(side) * 13) * grown * (0.9 + hash2d(k, 2) * 0.2);
    if (height < 4) continue;
    const x = BURST.x + side * 15;
    const lean = side * 3.4;
    const y = BURST.groundY;
    solid
      .plate(
        [
          x - 8,
          y,
          x - 6 + lean * 0.7,
          y - height * 0.72,
          x + lean,
          y - height,
          x + 1 + lean * 0.4,
          y - height * 0.4,
          x,
          y,
        ],
        STONE,
        1.2,
        -0.12,
      )
      .endPart(1, 1);
    solid
      .plate(
        [
          x,
          y,
          x + 1 + lean * 0.4,
          y - height * 0.4,
          x + lean,
          y - height,
          x + 6 + lean * 0.7,
          y - height * 0.6,
          x + 8,
          y,
        ],
        STONE,
        1.2,
        0.12,
      )
      .endPart(1, 1);
  }
  for (let k = 0; k < 12; k++) {
    const angle = -0.3 - hash2d(k, 8) * 2.5;
    const far = (22 + hash2d(k, 9) * 40) * smooth(t * 1.4);
    const [x, y] = [BURST.x + Math.cos(angle) * far, BURST.groundY - 8 + Math.sin(angle) * far + 30 * t * t];
    if (y < BURST.groundY) {
      solid.plate([x - 1.8, y, x, y - 1.8, x + 1.8, y + 0.2, x, y + 1.6], STONE, 0.8).endPart(0, 1);
    }
  }
  solid.outline();
};

const PAINTERS = [metalBurst, waterBurst, woodBurst, fireBurst, earthBurst];
export const elementBurstEffect = () =>
  createSolidAnimation(
    {
      w: BURST.w,
      h: BURST.h,
      frameCount: ELEMENT_BURST_FRAMES * PAINTERS.length,
      duration: 0.46 * PAINTERS.length,
      originY: BURST.groundY / BURST.h,
    },
    (light, solid, i) =>
      PAINTERS[Math.floor(i / ELEMENT_BURST_FRAMES)](
        light,
        solid,
        (i % ELEMENT_BURST_FRAMES) / (ELEMENT_BURST_FRAMES - 1),
      ),
  );
