/** Va chạm: tia trúng đòn, dậm đất, đỡ đòn. */
import { rgb, withAlpha } from '../drawing/colors';
import { hash2d, noise, smooth, TAU } from '../drawing/math';
import { ART_DENSITY } from '../drawing/painter';
import { WHITE } from '../drawing/palette';
import { BLOOD_STOPS, NEUTRAL_STOPS, paintField } from './color-field';
import { createAnimation, createPixelAnimation } from './effect-animation';
import { drawShard, ROCK } from './effect-shapes';

/** Vòng sóng loang sát đất: vành trước sắc và sáng, phía trong một vành mảnh đuổi theo, đứt dần khi sắp tan. */
export const shockwaveEffect = () =>
  createPixelAnimation({ w: 122, h: 42, frameCount: 14, duration: 0.4 }, (frame, i) => {
    const t = (i + 0.5) / 14;
    const reach = 0.16 + 0.82 * (1 - (1 - t) ** 2.4);
    const fade = 1 - t ** 1.6;
    paintField(
      frame,
      (x, y) => {
        const dx = (x - 61) / 59;
        const dy = (y - 21) / 18.4;
        const distance = Math.hypot(dx, dy);
        const behind = reach - distance;
        if (behind < -0.02 || behind > 0.34) return 0;
        const angle = Math.atan2(dy, dx) / TAU + 0.5;
        if (noise(angle * 60, distance * 9, 60) < (t - 0.4) * 1.45) return 0;
        const front = 1.08 - Math.abs(behind) / (0.085 * (1 - t * 0.55));
        const follower = t > 0.16 ? 0.62 - Math.abs(behind - 0.2) / 0.05 : 0;
        const haze = behind > 0 ? 0.24 * (1 - behind / 0.34) * (1 - t * 1.9) : 0;
        return Math.max(front, follower, haze) * fade;
      },
      NEUTRAL_STOPS,
      ART_DENSITY,
    );
  });

/** Sóng âm: vòng tròn mảnh nở ra, đứt nét dần. */
export const soundWaveEffect = () =>
  createAnimation({ w: 200, h: 200, frameCount: 12, duration: 0.55 }, (raster, i) => {
    const t = i / 11;
    const d = 14 + 82 * (1 - (1 - t) ** 1.8);
    paintField(
      raster,
      (x, y) => {
        const dx = x - 100;
        const dy = y - 100;
        const distance = Math.hypot(dx, dy);
        const q = d - distance;
        if (q < -0.8 || q > 12) return 0;
        const a = Math.atan2(dy, dx);
        const n = noise(((a + Math.PI) / TAU) * 26, i * 0.6, 26);
        if (n < t * 0.75) return 0;
        return (q < 1.4 ? 1 : q < 3 ? 0.55 : q > 7 && q < 8.4 ? 0.4 : 0) * (1 - t * 0.8);
      },
      [
        [0.75, rgb('#ffffff', 0.9)],
        [0.45, rgb('#ffffff', 0.55)],
        [0.18, rgb('#ffffff', 0.28)],
      ],
    );
  });

/** Lang Vương dậm đất. */
export const groundSlamEffect = () =>
  createAnimation({ w: 200, h: 72, frameCount: 16, duration: 0.62, originY: 66 / 72 }, (raster, i) => {
    const t = i / 15;
    const groundY = 66;
    paintField(
      raster,
      (x, y) => {
        const s = Math.abs(x - 100);
        const c = 12 + 78 * (1 - (1 - t) ** 2.2);
        const d = Math.abs(s - c);
        const hg = 34 * (1 - t) + 5;
        const g = (groundY - y) / hg;
        if (g < 0) return 0;
        return (1.1 - d / (16 + t * 12) - g * 0.8) * (0.55 + noise(x * 0.14, y * 0.16 + t * 4) * 0.9) * (1 - t * 0.6);
      },
      [
        [0.8, rgb('#fff6e4')],
        [0.58, rgb('#dccfe8', 0.95)],
        [0.38, rgb('#a294be', 0.8)],
        [0.2, rgb('#6c5f8c', 0.5)],
      ],
    );
    for (let k = 0; k < 18; k++) {
      const v = (hash2d(k, 1) - 0.5) * 170;
      const x = 100 + v * t;
      const y = groundY - (60 + hash2d(k, 2) * 90) * t + 150 * t * t;
      const q = 1 + hash2d(k, 3) * 3;
      if (y < groundY) {
        raster.box(x, y, q, q, rgb(k % 2 ? '#6a5f80' : '#9a8eb0'));
      }
    }
    if (t < 0.5) {
      for (let k = -6; k <= 6; k++) {
        const l = 16 * smooth(t * 4);
        raster.line(
          100 + k * 4,
          groundY,
          100 + k * (4 + l * 0.6),
          groundY - 2 + Math.abs(k) * 0.3,
          rgb('#ff7a50', 1 - t * 2),
        );
      }
    }
  });

/** Khiên đỡ đòn. */
export const shieldBlockEffect = () =>
  createAnimation({ w: 56, h: 72, frameCount: 8, duration: 0.24, originX: 0.55 }, (raster, i) => {
    const t = i / 7;
    paintField(
      raster,
      (x, y) => {
        const v = (y - 36) / 32;
        const e = 1 - v * v;
        if (e <= 0) return 0;
        const d = Math.abs(x - 26 - e * 12);
        return (1 - d / (3 + 5 * (1 - t))) * (1.1 - t) * e;
      },
      [
        [0.7, WHITE],
        [0.44, rgb('#ffe9b0', 0.95)],
        [0.22, rgb('#e8a83c', 0.7)],
        [0.08, rgb('#a86a24', 0.35)],
      ],
    );
    for (let k = 0; k < 9; k++) {
      const a = (k - 4) * 0.34;
      const l = 10 + 22 * smooth(t);
      raster.line(
        36 + Math.cos(a) * l * 0.5,
        36 + Math.sin(a) * l * 0.5,
        36 + Math.cos(a) * l,
        36 + Math.sin(a) * l,
        withAlpha(rgb('#fff0c0'), 1 - t),
      );
    }
  });

/** Gai đá trồi lên. */
export const stoneSpikesEffect = () =>
  createAnimation({ w: 68, h: 78, frameCount: 14, duration: 0.62, originY: 74 / 78 }, (raster, i) => {
    const t = i / 13;
    const groundY = 74;
    const up = t < 0.16 ? smooth(t / 0.16) : t > 0.62 ? 1 - smooth((t - 0.62) / 0.38) : 1;
    for (const [x, h, w, l] of [
      [18, 34, 6, -7],
      [50, 36, 6, 7],
      [27, 52, 7, -3],
      [42, 48, 7, 4],
      [34, 64, 8, 0],
    ]) {
      if (h * up > 3) {
        drawShard(raster, x, groundY, h * up, w * (0.6 + up * 0.4), l * up, ROCK);
      }
    }
    raster.outline();
    if (t < 0.5) {
      for (let k = 0; k < 14; k++) {
        const a = -0.2 - hash2d(k, 4) * 2.7;
        const v = 60 + hash2d(k, 5) * 60;
        const x = 34 + Math.cos(a) * v * t;
        const y = groundY + Math.sin(a) * v * t + 130 * t * t;
        if (y < groundY) {
          raster.box(x, y, 2 + hash2d(k, 6) * 2, 2, rgb(k % 2 ? '#8a8098' : '#c0b8d0'));
        }
      }
    }
  });

/** Cột máu phun từ huyết trận. */
export const bloodSpoutEffect = () =>
  createAnimation({ w: 66, h: 168, frameCount: 16, duration: 0.6, originY: 162 / 168 }, (raster, i) => {
    const t = i / 15;
    const groundY = 162;
    const height = 150 * smooth(Math.min(1, t * 4));
    const f = t > 0.55 ? 1 - (t - 0.55) / 0.45 : 1;
    paintField(
      raster,
      (x, y) => {
        const up = groundY - y;
        if (up < 0 || up > height + 8) return 0;
        const w = (17 + 5 * Math.sin(up * 0.06 + t * 9)) * (0.4 + f * 0.6) + Math.max(0, 14 - up) * 0.8;
        const d = Math.abs(x - 33 - Math.sin(up * 0.07 - t * 12) * 2.4) / w;
        return (1.08 - d) * f * (0.66 + noise(x * 0.16, y * 0.06 + t * 9) * 0.62) - Math.max(0, up - height + 24) / 40;
      },
      BLOOD_STOPS,
    );
    for (let k = 0; k < 16; k++) {
      const a = -0.5 - hash2d(k, 1) * 2.1;
      const v = 50 + hash2d(k, 2) * 90;
      const x = 33 + Math.cos(a) * v * t * 0.6;
      const y = groundY - 20 + Math.sin(a) * v * t + 140 * t * t;
      if (y < groundY) {
        raster.box(x, y, 2, 2, rgb(k % 2 ? '#ff5a6c' : '#a01028'));
      }
    }
  });
