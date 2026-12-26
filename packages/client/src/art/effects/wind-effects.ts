/** Phong: luồng gió, long quyển, bụi chân. */
import { ramp, rgb } from '../drawing/colors';
import { clamp01, hash2d, noise, smooth, TAU } from '../drawing/math';
import { WHITE } from '../drawing/palette';
import { paintField, WIND_STOPS } from './color-field';
import { createAnimation } from './effect-animation';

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

export const tornadoEffect = () =>
  createAnimation({ w: 120, h: 132, frameCount: 14, duration: 0.42, loop: true, originY: 126 / 132 }, (raster, i) => {
    const t = i / 14;
    const groundY = 126;
    const half = (v: number) => 6 + 44 * v ** 0.85;
    const mid = (v: number) => 60 + Math.sin(v * 4.6 - t * TAU) * 6 * v;
    paintField(
      raster,
      (x, y) => {
        const v = 1 - y / groundY;
        if (v < 0 || v > 0.8 + 0.2 * noise(x * 0.16 + t * 9, 4, 9)) return 0;
        const u = (x - mid(v)) / half(v);
        if (Math.abs(u) > 1) return 0;
        const rim = Math.sqrt(1 - u * u);
        const q = y - rim * (2.5 + 9 * v);
        const n = noise(x * 0.05 + t * 9, y * 0.07, 9);
        const k = q * 0.07 + u * 0.7 - t + n * 0.5;
        const f = k - Math.floor(k);
        const th = Math.max(0, 1 - Math.abs(f - 0.5) / (0.12 + 0.4 * n));
        return 0.17 + th * (0.36 + 0.4 * (1 - Math.abs(u + 0.35))) * (0.55 + rim * 0.5) + (rim < 0.42 ? 0.16 : 0);
      },
      WIND_STOPS,
    );
    for (let k = 0; k < 7; k++) {
      const v = 0.12 + k * 0.13;
      const a = -t * TAU * 1 + k * 1.9;
      const w = half(v) + 5;
      const m = mid(v);
      const y = groundY - v * groundY;
      for (let j = 0; j < 26; j++) {
        const g = a + j * 0.075;
        if (Math.sin(g) > -0.15) {
          raster.dot(
            m + Math.cos(g) * w,
            y + Math.sin(g) * (3 + 9 * v),
            rgb(j > 17 ? '#ffffff' : '#c8f8e4', 0.35 + j / 40),
          );
        }
      }
    }
    for (let k = 0; k < 9; k++) {
      const v = 0.08 + hash2d(k, 1) * 0.8;
      const a = -t * TAU + k * 2.3;
      const w = half(v) + 7;
      if (Math.sin(a) > -0.2) {
        const x = mid(v) + Math.cos(a) * w;
        const y = groundY - v * groundY + Math.sin(a) * 8 * v;
        const s = Math.cos(a * 3) * 2;
        raster
          .beginPart()
          .polygon(
            [x - 3, y + s, x, y - 1.8, x + 3, y - s, x, y + 1.8],
            ramp(k % 2 ? '#4a7a30' : '#8a6430', k % 2 ? '#98d85a' : '#e8c878', '#ffffff'),
            0.6,
          );
      }
    }
    for (let k = 0; k < 90; k++) {
      const a = (k / 90) * TAU;
      if ((k + i * 2) % 15 < 9) {
        raster.dot(60 + Math.cos(a) * 26, groundY + Math.sin(a) * 4, rgb('#e4fff4', 0.9));
        raster.dot(60 + Math.cos(a + 0.6) * 38, groundY + Math.sin(a + 0.6) * 5, rgb('#a8f0d4', 0.6));
      }
    }
  });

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
