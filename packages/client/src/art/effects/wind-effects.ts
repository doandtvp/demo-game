/** Phong: luồng gió, long quyển, bụi chân. */
import { rgb } from '../drawing/colors';
import { clamp01, hash2d, noise, smooth, TAU } from '../drawing/math';
import { WHITE } from '../drawing/palette';
import { paintField, WIND_STOPS } from './color-field';
import { tones } from '../drawing/tones';
import { createAnimation, createSolidAnimation } from './effect-animation';
import { fillField } from './field-kit';

const GREEN_LEAF = tones('#2c5c24', '#78b844', '#dcf89c');
const DRY_LEAF = tones('#6c4418', '#d09448', '#ffe4a0');
const PEBBLE = tones('#4a4048', '#8c8078', '#d8ccb8');
const DUST_STOPS = [
  [0.7, rgb('#f0e4cc', 0.8)],
  [0.46, rgb('#cfbc9c', 0.62)],
  [0.24, rgb('#a48c70', 0.4)],
] as const;

export const gustEffect = () =>
  createAnimation(
    { w: 56, h: 44, frameCount: 10, duration: 0.34, loop: true, originX: 0.62, originY: 41 / 44 },
    (raster, i) => {
      const t = i / 10;
      paintField(
        raster,
        (x, y) => {
          const g = 1 - y / 43;
          const front = 50 - g * g * 16;
          const d = front - x;
          if (d < 0) return 0;
          const hgt = clamp01(1.25 - g * (0.8 + d / 26));
          return (
            hgt * (noise(x * 0.17 + t * 7, y * 0.2 - x * 0.05, 7) * 0.9 + 0.3) * (1 - d / 56) +
            (d < 3 && g < 0.86 ? 0.35 : 0)
          );
        },
        [
          [0.9, WHITE],
          [0.7, rgb('#e0d4ff')],
          [0.52, rgb('#a894e8', 0.9)],
          [0.36, rgb('#6a54b4', 0.7)],
          [0.22, rgb('#463688', 0.4)],
        ],
      );
    },
  );

/** Long quyển: hai lớp dải gió, lớp sau tối lớp trước sáng, giữa rỗng nhìn thấu được; đất đá cuộn ở chân. */
const TWISTER = { w: 120, h: 132, groundY: 126 };
export const tornadoEffect = () =>
  createSolidAnimation(
    { w: TWISTER.w, h: TWISTER.h, frameCount: 9, duration: 0.4, loop: true, originY: TWISTER.groundY / TWISTER.h },
    (light, solid, i) => {
      const t = i / 9;
      const { groundY } = TWISTER;
      const half = (v: number) => 5 + 46 * v ** 0.9;
      const middle = (v: number) => 60 + Math.sin(v * 4.6 - t * TAU) * 6 * v;
      /** Dải gió ở mặt trước (1) hay mặt sau (-1) của phễu. */
      const bandAt = (x: number, y: number, side: 1 | -1) => {
        const v = 1 - y / groundY;
        if (v < 0.01 || v > 0.97) return 0;
        const u = (x - middle(v)) / half(v);
        if (Math.abs(u) > 1) return 0;
        const depth = Math.sqrt(1 - u * u);
        const level = v * 9 + depth * side * 0.7 + (Math.asin(u) / Math.PI) * side + t * (side > 0 ? 1 : -1);
        const band = level - Math.floor(level);
        const ragged = noise(x * 0.09 + t * 9, y * 0.12, 9) * 0.16;
        const thickness = 0.24 + ragged + (1 - v) * 0.14;
        const body = 1 - Math.abs(band - 0.5) / thickness;
        const top = v > 0.86 ? (0.97 - v) * 9 : 1;
        return body > 0 ? (0.34 + body * 0.5 + u * side * 0.2 + (1 - depth) * 0.2) * Math.min(1, top) : 0;
      };
      fillField(light, (x, y) => bandAt(x, y, -1) * 0.6, WIND_STOPS);
      fillField(light, (x, y) => bandAt(x, y, 1), WIND_STOPS);
      // bụi cuộn ở chân
      fillField(
        light,
        (x, y) => {
          const d = Math.hypot((x - 60) / 34, (y - groundY + 2) / 7);
          return d < 1 ? (1.1 - d) * (0.35 + noise(x * 0.16 + t * 9, y * 0.3, 9) * 0.7) : 0;
        },
        DUST_STOPS,
      );
      for (let k = 0; k < 12; k++) {
        const v = 0.06 + hash2d(k, 1) * 0.84;
        const angle = -t * TAU + k * 2.3;
        const isFront = Math.sin(angle) > -0.2;
        if (!isFront) continue;
        const [x, y] = [middle(v) + Math.cos(angle) * (half(v) + 5), groundY - v * groundY + Math.sin(angle) * 8 * v];
        const turn = Math.cos(angle * 3) * 2.4;
        if (k % 3) {
          solid
            .stroke(
              [
                [x - 3.4, y + turn],
                [x, y - 0.6],
                [x + 3.4, y - turn],
              ],
              0.3,
              0.1,
              k % 2 ? GREEN_LEAF : DRY_LEAF,
              (_, side) => 0.56 + side * 0.26,
              1.5,
            )
            .endPart(0, 1);
        } else {
          solid.plate([x - 2.2, y, x - 0.4, y - 2, x + 2, y - 0.6, x + 1.2, y + 1.8], PEBBLE, 1).endPart(0, 1);
        }
      }
      solid.outline(0.7);
    },
  );

export const dustEffect = () =>
  createAnimation({ w: 30, h: 24, frameCount: 9, duration: 0.42, originY: 20 / 24 }, (raster, i) => {
    const t = i / 8;
    const d = smooth(t);
    for (let k = 0; k < 4; k++) {
      const x = 8 + k * 5 + (hash2d(k, 2) - 0.5) * 6 * d;
      const y = 19 - hash2d(k, 3) * 9 * d;
      const q = (2.4 + hash2d(k, 4) * 2) * (0.7 + d * 0.8) * (1 - Math.max(0, t - 0.45) * 1.6);
      if (q > 0.5) {
        raster.ellipse(x, y, q, q * 0.86, [
          rgb('#cfc4b4', 0.7 * (1 - t)),
          rgb('#e8e0d0', 0.8 * (1 - t)),
          rgb('#ffffff', 0.9 * (1 - t)),
        ]);
      }
    }
  });
