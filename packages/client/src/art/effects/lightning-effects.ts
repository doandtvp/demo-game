/** Lôi: tia sét, điểm sét đánh, lôi trường. */
import { rgb, withAlpha } from '../drawing/colors';
import { clamp01, hash2d, lerp, noise, seededRandom, smooth, TAU } from '../drawing/math';
import { WHITE } from '../drawing/palette';
import { paintField, VIOLET_STOPS } from './color-field';
import { createAnimation } from './effect-animation';

export const lightningBoltEffect = () => {
  // ba dáng sét nối tiếp nhau, mỗi dáng 9 khung
  return createAnimation({ w: 72, h: 280, frameCount: 27, duration: 0.3, originY: 1 }, (raster, i) => {
    const v = Math.floor(i / 9);
    const t = (i % 9) / 8;
    const rollHash = seededRandom(v * 91 + 7);
    const pts: [number, number][] = [];
    const jitter = seededRandom(v * 13 + i);
    let x = 36 + (rollHash() - 0.5) * 34;
    for (let y = 0; y < 280; y += 11) {
      pts.push([x + (jitter() - 0.5) * 3, y]);
      x = lerp(x + (rollHash() - 0.5) * 24, 36, (y / 280) * 0.5);
      x = Math.max(12, Math.min(60, x));
    }
    pts.push([36, 279]);
    const pw = t < 0.13 ? 0.35 : t < 0.3 ? 1 : t < 0.42 ? 0.5 : t < 0.55 ? 0.9 : 1 - (t - 0.55) / 0.5;
    const end = t < 0.13 ? pts.length * 0.7 : pts.length;
    const seg = (a: [number, number], b: [number, number], wd: number) => {
      for (const [k, c, al] of [
        [wd * 3.4, '#5a3ae0', 0.26],
        [wd * 2, '#a48cff', 0.55],
        [wd * 1.1, '#e4dcff', 0.95],
        [wd * 0.5, '#ffffff', 1],
      ] as const) {
        const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]));
        for (let s = 0; s <= n; s++) {
          const px = lerp(a[0], b[0], s / n);
          const py = lerp(a[1], b[1], s / n);
          const hw = Math.max(0.5, k * pw);
          for (let q = -hw; q <= hw; q++) {
            const pixelX = Math.round(px + q);
            const pixelY = Math.round(py);
            if (pixelX < 0 || pixelY < 0 || pixelX >= raster.w || pixelY >= raster.h) continue;
            const index = pixelY * raster.w + pixelX;
            const na = Math.round(al * clamp01(pw + 0.15) * 255);
            if (na > raster.pixels[index] >>> 24 || k < wd) {
              raster.pixels[index] = ((na << 24) | (rgb(c) & 0xffffff)) >>> 0;
            }
          }
        }
      }
    };
    if (pw <= 0.03) return;
    for (let k = 1; k < end; k++) {
      if (!(t > 0.7 && hash2d(k, i) < 0.4)) {
        seg(pts[k - 1], pts[k], 2.3);
      }
    }
    for (let b = 0; b < 5; b++) {
      const k = 3 + Math.floor(rollHash() * (pts.length - 8));
      let [bx, by] = pts[k];
      let d = rollHash() < 0.5 ? -1 : 1;
      for (let s = 0; s < 4; s++) {
        const nx = bx + d * (4 + rollHash() * 9);
        const ny = by + 6 + rollHash() * 9;
        if (t > 0.1 && t < 0.72) {
          seg([bx, by], [nx, ny], 0.8);
        }
        bx = nx;
        by = ny;
        if (rollHash() < 0.25) {
          d = -d;
        }
      }
    }
  });
};

/** Vụ chạm đất của sét. */
export const lightningStrikeEffect = () =>
  createAnimation({ w: 88, h: 44, frameCount: 10, duration: 0.32, originY: 40 / 44 }, (raster, i) => {
    const t = i / 9;
    const k = 1 - t;
    paintField(
      raster,
      (x, y) => {
        const dx = (x - 44) / (16 + t * 26);
        const dy = (y - 40) / (22 * k + 3);
        return (1.1 - Math.hypot(dx, dy)) * k * 1.3;
      },
      VIOLET_STOPS,
    );
    for (let a = 0; a < 9; a++) {
      const g = -0.15 - (a / 8) * 2.85;
      const l = 10 + 30 * smooth(t * 1.5);
      let x = 44;
      let y = 40;
      if (t < 0.7) {
        for (let s = 0; s < 5; s++) {
          const nx = 44 + (Math.cos(g) * l * (s + 1)) / 5 + (hash2d(a, s + i) - 0.5) * 7;
          const ny = 40 + (Math.sin(g) * l * (s + 1)) / 5 + (hash2d(s, a + i) - 0.5) * 5;
          if (s > 1 || t < 0.3) {
            raster.line(x, y, nx, ny, withAlpha(WHITE, k));
          }
          x = nx;
          y = ny;
        }
      }
    }
  });

/** Lôi trường nổ ở chỗ vừa thuấn di. */
export const lightningFieldEffect = () =>
  createAnimation({ w: 152, h: 128, frameCount: 14, duration: 0.5, originY: 96 / 128 }, (raster, i) => {
    const t = i / 13;
    const radius = 18 + 48 * (1 - (1 - t) ** 3);
    paintField(
      raster,
      (x, y) => {
        const d = Math.hypot(x - 76, (y - 62) * 1.25) / radius;
        const n = noise(x * 0.12 + t * 4, y * 0.12);
        return d > 1.05
          ? 0
          : Math.exp(-(((d - 0.92) / 0.09) ** 2)) * (1.1 - t * 0.8) +
              (1 - d) * (0.5 - t * 0.6) +
              (n - 0.6) * 0.5 * (1 - t);
      },
      VIOLET_STOPS,
    );
    for (let k = 0; k < 9; k++) {
      const a = (k / 9) * TAU + i * 0.4;
      let x = 76;
      let y = 62;
      if (t < 0.85 && hash2d(k, i) > 0.25) {
        for (let s = 1; s < 7; s++) {
          const q = (radius * s) / 6;
          const nx = 76 + Math.cos(a) * q + (hash2d(k, s + i) - 0.5) * 11;
          const ny = 62 + Math.sin(a) * q * 0.8 + (hash2d(s, k + i) - 0.5) * 9;
          raster.line(x, y, nx, ny, withAlpha(s % 2 ? WHITE : rgb('#d8c4ff'), 1 - t * 0.7), t < 0.4 ? 2 : 1);
          x = nx;
          y = ny;
        }
      }
    }
  });
