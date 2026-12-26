/** Chim, cỏ, bướm trong cảnh. */
import { rgb } from '../drawing/colors';
import { hash2d, TAU } from '../drawing/math';
import { WHITE } from '../drawing/palette';
import { createAnimation } from './effect-animation';

export const birdEffect = () =>
  createAnimation({ w: 16, h: 12, frameCount: 8, duration: 0.7, loop: true }, (raster, i) => {
    const f = Math.cos((i / 8) * TAU);
    const c = rgb('#2a3a48', 0.75);
    for (const s of [-1, 1]) {
      raster.line(8, 6, 8 + s * 3, 5 - f * 2, c).line(8 + s * 3, 5 - f * 2, 8 + s * 7, 6 - f * 4.4, c);
    }
    raster.dot(8, 7, c);
  });

export const grassEffect = () =>
  createAnimation({ w: 18, h: 16, frameCount: 14, duration: 1, originY: 1 }, (raster, i) => {
    const b = i < 12 ? Math.sin((i / 12) * TAU) * 2 : i === 12 ? -6 : 6;
    for (let k = 0; k < 6; k++) {
      const x = 4 + k * 2;
      const l = 6 + hash2d(k, 3) * 7;
      const o = b * (0.6 + hash2d(k, 4) * 0.6) + (hash2d(k, 6) - 0.5) * 3;
      const c = [rgb('#d8d8d8'), rgb('#ffffff'), rgb('#b8b8b8')][k % 3];
      const d = Math.abs(b) > 3 ? 0.62 : 1;
      let px = x;
      let py = 15;
      for (let s = 1; s <= 4; s++) {
        const q = s / 4;
        const nx = x + o * q * q;
        const ny = 15 - l * d * q;
        raster.line(px, py, nx, ny, c);
        px = nx;
        py = ny;
      }
    }
  });

export const butterflyEffect = () =>
  createAnimation({ w: 10, h: 10, frameCount: 6, duration: 0.36, loop: true }, (raster, i) => {
    const f = Math.abs(Math.cos((i / 6) * Math.PI));
    for (const s of [-1, 1]) {
      raster
        .box(s > 0 ? 5 : 5 - Math.round(3 * f), 3, Math.max(1, Math.round(3 * f)), 3, WHITE)
        .box(s > 0 ? 5 : 5 - Math.round(2 * f), 6, Math.max(1, Math.round(2 * f)), 2, rgb('#d0d0d0'));
    }
    raster.box(5, 3, 1, 5, rgb('#3a2f3f'));
  });
