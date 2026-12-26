/** Hỏa: cầu lửa, vụ nổ, thiên thạch. */
import { ramp, rgb, withAlpha } from '../drawing/colors';
import { clamp01, hash2d, noise, smooth, TAU } from '../drawing/math';
import { Raster } from '../drawing/raster';
import { FIRE_STOPS, paintField, SMOKE_STOPS } from './color-field';
import { createAnimation } from './effect-animation';

export const fireballEffect = () =>
  createAnimation({ w: 54, h: 36, frameCount: 10, duration: 0.4, loop: true }, (raster, i) => {
    const t = i / 10;
    paintField(
      raster,
      (x, y) => {
        const dx = x - 37;
        const dy = y - 18;
        const core = 1 - Math.hypot(dx * (dx > 0 ? 1 : 0.42), dy) / 12.5;
        const n = noise(x * 0.2 + t * 10, y * 0.26 + 3, 10);
        return (
          clamp01(core * 1.25 + (n - 0.55) * (dx < 0 ? 0.95 : 0.35) * (1 - Math.abs(dy) / 17)) * (core > -0.6 ? 1 : 0)
        );
      },
      FIRE_STOPS,
    );
  });

export const explosionEffect = () =>
  createAnimation({ w: 128, h: 112, frameCount: 16, duration: 0.56 }, (raster, i) => {
    const t = i / 15;
    const radius = 14 + 38 * (1 - (1 - t) ** 3);
    paintField(
      raster,
      (x, y) => {
        const dx = x - 64;
        const dy = y - 62 + t * 10;
        const d = Math.hypot(dx, dy * 1.08);
        const n = noise(x * 0.11 + 5, y * 0.11 + t * 3.4) * 0.65 + noise(x * 0.24, y * 0.24 + t * 5) * 0.35;
        const v = 1.3 - (d / radius) * 0.92 - (1 - n) * (0.32 + t * 1.1) - t * 0.52;
        return v;
      },
      FIRE_STOPS,
    );
    if (t > 0.3) {
      const s = new Raster(raster.w, raster.h);
      paintField(
        s,
        (x, y) => {
          const d = Math.hypot(x - 64, y - 54 + t * 20);
          const n = noise(x * 0.1 + 9, y * 0.1 + t * 2);
          return (1.15 - d / (radius * 1.05)) * n * 1.7 - (t - 0.3) * 1.05;
        },
        SMOKE_STOPS,
      );
      for (let j = 0; j < s.pixels.length; j++) {
        if (!(raster.pixels[j] >>> 24)) {
          raster.pixels[j] = s.pixels[j];
        }
      }
    }
    if (t < 0.6) {
      for (let k = 0; k < 90; k++) {
        const a = (k / 90) * TAU;
        const q = 16 + 44 * smooth(t / 0.6);
        raster.dot(64 + Math.cos(a) * q, 64 + Math.sin(a) * q * 0.8, withAlpha(rgb('#ffd890'), 0.8 * (1 - t / 0.6)));
      }
    }
    for (let k = 0; k < 14; k++) {
      const a = hash2d(k, 1) * TAU;
      const v = 26 + hash2d(k, 2) * 40;
      const x = 64 + Math.cos(a) * v * (1 - (1 - t) ** 2);
      const y = 62 + Math.sin(a) * v * (1 - (1 - t) ** 2) + t * t * 26;
      if (t < 0.9) {
        raster.box(x, y, t < 0.5 ? 2 : 1, t < 0.5 ? 2 : 1, rgb(t < 0.35 ? '#fff0a8' : '#ffa040'));
      }
    }
  });

/** Thiên thạch: tảng đá nung đỏ kéo đuôi lửa lên góc trái, tâm đá nằm ở gốc. */
export const meteorEffect = () =>
  createAnimation(
    { w: 136, h: 160, frameCount: 10, duration: 0.36, loop: true, originX: 98 / 136, originY: 122 / 160 },
    (raster, i) => {
      const t = i / 10;
      const rockX = 98;
      const rockY = 122;
      paintField(
        raster,
        (x, y) => {
          const dx = x - rockX;
          const dy = y - rockY;
          const al = -(dx * 0.52 + dy * 0.854);
          const sd = dx * 0.854 - dy * 0.52;
          if (al < -22) return 0;
          const w = al < 0 ? Math.sqrt(Math.max(0, 1 - (al / 24) ** 2)) * 25 : 25 * (1 - al / 170) ** 0.8;
          const n = noise(sd * 0.1 + 20, al * 0.06 - t * 8, 999, 8);
          return (
            1.12 -
            (Math.abs(sd) / (w + 0.1)) * 0.72 -
            (Math.max(0, al) / 150) * 0.8 -
            (1 - n) * (0.2 + Math.max(0, al) / 110)
          );
        },
        FIRE_STOPS,
      );
      raster.beginPart().ellipse(rockX, rockY, 18, 17, ramp('#2c1618', '#5c302a', '#a85c40'));
      for (const [a, b, c, d] of [
        [-10, -4, -2, 3],
        [-2, 3, 6, -5],
        [-2, 3, 1, 12],
        [6, -5, 13, -2],
        [1, 12, 9, 10],
      ]) {
        raster.line(rockX + a, rockY + b, rockX + c, rockY + d, rgb(i % 2 ? '#ffd060' : '#ff9a30'), 2);
      }
      raster.beginPart().ellipse(rockX - 7, rockY - 7, 3.4, 2.6, [rgb('#2c1618'), rgb('#2c1618'), rgb('#4a2420')]);
    },
  );

/** Thiên thạch chạm đất: cột lửa hình nấm, đá văng, vành lửa loang. */
export const meteorImpactEffect = () =>
  createAnimation({ w: 248, h: 176, frameCount: 16, duration: 0.85, originY: 168 / 176 }, (raster, i) => {
    const t = i / 15;
    const groundY = 168;
    const radius = 30 + 62 * (1 - (1 - t) ** 3);
    paintField(
      raster,
      (x, y) => {
        const dx = x - 124;
        const up = groundY - y;
        if (up < 0) return 0;
        const h = 40 + 110 * (1 - (1 - t) ** 2.4);
        const stem = 1.15 - Math.abs(dx) / (22 + 20 * (1 - t) + up * 0.08) - Math.max(0, up - h * 0.7) / 30;
        const cap = 1.2 - Math.hypot(dx / (radius * 0.82), (up - h * 0.72) / (radius * 0.52));
        const base = 1.3 - Math.hypot(dx / (radius * 1.3), up / (24 + 12 * (1 - t))) + t * 0.12;
        if (Math.max(stem, cap, base) < 0.12) return 0;
        const n = noise(x * 0.075, y * 0.075 + t * 3.6) * 0.62 + noise(x * 0.18, y * 0.18 + t * 5) * 0.38;
        return Math.max(stem, cap, base) * 1.05 - (1 - n) * (0.34 + t * 1.05) - t * 0.42 + (t < 0.12 ? 0.6 : 0);
      },
      FIRE_STOPS,
    );
    if (t > 0.28) {
      const s = new Raster(raster.w, raster.h);
      paintField(
        s,
        (x, y) => {
          const n = noise(x * 0.07 + 9, y * 0.07 + t * 2);
          return (
            (1.15 - Math.hypot((x - 124) / (radius * 1.1), (groundY - 70 - t * 50 - y) / (radius * 0.8))) * n * 1.7 -
            (t - 0.28) * 0.95
          );
        },
        SMOKE_STOPS,
      );
      for (let j = 0; j < s.pixels.length; j++) {
        if (!(raster.pixels[j] >>> 24)) {
          raster.pixels[j] = s.pixels[j];
        }
      }
    }
    const q = 16 + 104 * smooth(t * 1.7);
    if (t < 0.6) {
      for (let k = 0; k < 260; k++) {
        const a = (k / 260) * TAU;
        for (let z = 0; z < 3; z++) {
          raster.dot(
            124 + Math.cos(a) * (q - z * 2),
            groundY - 2 + Math.sin(a) * (q - z * 2) * 0.05,
            withAlpha(rgb(z ? '#ff9a3a' : '#fff4c0'), 1 - t / 0.6),
          );
        }
      }
    }
    for (let k = 0; k < 24; k++) {
      const a = -0.25 - hash2d(k, 1) * 2.64;
      const v = 80 + hash2d(k, 2) * 120;
      const x = 124 + Math.cos(a) * v * t;
      const y = groundY + Math.sin(a) * v * t + 150 * t * t;
      const z = 2 + hash2d(k, 3) * 4;
      if (y < groundY) {
        raster.box(x, y, z, z, rgb('#4a2c28'));
        if (t < 0.6) {
          raster.box(x, y, z * 0.6, z * 0.6, rgb('#ffa040'));
        }
      }
    }
  });

/** Lửa cháy lan trên mặt đất. */
export const groundFireEffect = () =>
  createAnimation({ w: 176, h: 46, frameCount: 12, duration: 0.6, loop: true, originY: 42 / 46 }, (raster, i) => {
    const t = i / 12;
    paintField(
      raster,
      (x, y) => {
        const e = 1 - ((x - 88) / 88) ** 2;
        const up = (43 - y) / (34 * (0.45 + 0.55 * noise(x * 0.06 + 7, 3)));
        return up < -0.05
          ? 0
          : (noise(x * 0.12, y * 0.12 + t * 8, 999, 8) * 1.25 - up * 0.95 + 0.18) * clamp01(e * 1.6);
      },
      FIRE_STOPS,
    );
  });
