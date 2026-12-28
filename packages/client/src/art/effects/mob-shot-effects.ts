/** Đạn và khí độc của quái. */
import { ramp, rgb } from '../drawing/colors';
import { hash2d, noise, smooth, TAU } from '../drawing/math';
import { WHITE } from '../drawing/palette';
import { BLOOD_STOPS, FIRE_STOPS, GREEN_STOPS, paintField, PINK_STOPS, RED_STOPS } from './color-field';
import { createAnimation } from './effect-animation';

export const foxfireEffect = () =>
  createAnimation({ w: 44, h: 34, frameCount: 10, duration: 0.36, loop: true, originX: 30 / 44 }, (raster, i) => {
    const t = i / 10;
    paintField(
      raster,
      (x, y) => {
        const dx = x - 30;
        const dy = y - 17;
        const back = Math.max(0, -dx);
        const w = back ? 9 * (1 - back / 34) : 9.4;
        const v =
          1.12 -
          Math.hypot(Math.max(0, dx), dy - Math.sin(back * 0.24 - t * TAU) * back * 0.09) / Math.max(0.5, w) -
          back * 0.012;
        return v <= 0 ? 0 : v + (noise(x * 0.24 + t * 10, y * 0.28, 10) - 0.5) * Math.min(0.9, back * 0.05);
      },
      PINK_STOPS,
    );
    raster.beginPart().ellipse(31, 17, 3.4, 3.4, ramp('#ffb0d8', '#ffffff', '#ffffff'));
  });

export const webShotEffect = () =>
  createAnimation({ w: 32, h: 32, frameCount: 8, duration: 0.4, loop: true }, (raster, i) => {
    const g = ((i / 8) * TAU) / 6;
    for (let k = 0; k < 6; k++) {
      const a = g + (k * TAU) / 6;
      raster.line(16, 16, 16 + Math.cos(a) * 13, 16 + Math.sin(a) * 13, WHITE);
      for (const d of [5, 9, 12.4]) {
        raster.line(
          16 + Math.cos(a) * d,
          16 + Math.sin(a) * d,
          16 + Math.cos(a + TAU / 6) * d,
          16 + Math.sin(a + TAU / 6) * d,
          rgb('#f0e4ec', d > 12 ? 0.95 : 0.75),
        );
      }
    }
    raster.beginPart().ellipse(16, 16, 4, 4, ramp('#c0a8b4', '#f4e8ee', '#ffffff'));
    raster.dot(15, 16, rgb('#d03048')).dot(17, 16, rgb('#d03048'));
  });

export const bloodShotEffect = () =>
  createAnimation({ w: 54, h: 22, frameCount: 8, duration: 0.3, loop: true, originX: 40 / 54 }, (raster, i) => {
    const t = i / 8;
    paintField(
      raster,
      (x, y) => {
        if (x > 46) return 0;
        const q = x / 40;
        const d = Math.abs(y - 11);
        return (
          Math.min(1, q) * 0.98 -
          (d / (1.4 + Math.min(1, q) * 5)) * 0.75 -
          Math.max(0, x - 38) * 0.09 +
          (noise(x * 0.24 - t * 8 + 80, y * 0.4, 8) - 0.5) * 0.5
        );
      },
      BLOOD_STOPS,
    );
    raster.beginPart().polygon([26, 9, 42, 7.5, 52, 11, 42, 14.5, 26, 13], [rgb('#c01830'), rgb('#ff6a7c'), WHITE], 1);
  });

export const crescentEffect = () =>
  createAnimation({ w: 74, h: 92, frameCount: 10, duration: 0.34, loop: true }, (raster, i) => {
    const t = i / 10;
    paintField(
      raster,
      (x, y) => {
        const v = (y - 46) / 41;
        const e = 1 - v * v;
        if (e <= 0) return 0;
        const d = 62 - v * v * 32 - x;
        if (d < 0) return d > -1.6 ? 0.6 * e : 0;
        return Math.max(
          Math.max(0, 1 - d / (6 + e * 9)) * (0.7 + e * 0.4),
          Math.max(0, 1 - d / (20 + e * 26)) * noise(x * 0.15 + t * 8, y * 0.3, 8) * 0.95 * e,
        );
      },
      BLOOD_STOPS,
    );
  });

export const darkOrbEffect = () =>
  createAnimation({ w: 38, h: 34, frameCount: 10, duration: 0.4, loop: true }, (raster, i) => {
    const t = i / 10;
    paintField(
      raster,
      (x, y) => {
        const dx = x - 23;
        const dy = y - 17;
        const d = Math.hypot(dx * (dx > 0 ? 1 : 0.55), dy);
        return 1.15 - d / 9.4 + (noise(x * 0.24 + t * 5, y * 0.28, 5) - 0.5) * 0.8;
      },
      RED_STOPS,
    );
  });

export const venomShotEffect = () =>
  createAnimation({ w: 30, h: 24, frameCount: 8, duration: 0.34, loop: true }, (raster, i) => {
    const t = i / 8;
    paintField(
      raster,
      (x, y) => {
        const dx = x - 19;
        const dy = y - 12;
        const a = t * TAU;
        const d = Math.hypot(dx * (dx > 0 ? 1 : 0.62) + Math.sin(a + dy) * 0.6, dy);
        return 1.1 - d / 7.2 + (dx < -3 ? (noise(x * 0.4 + t * 6, y * 0.5, 6) - 0.55) * 0.8 : 0);
      },
      GREEN_STOPS,
    );
  });

/** Thỏi sắt nung đỏ, vừa bay vừa lộn. */
export const ironShotEffect = () =>
  createAnimation({ w: 50, h: 32, frameCount: 8, duration: 0.32, loop: true, originX: 35 / 50 }, (raster, i) => {
    const t = i / 8;
    paintField(
      raster,
      (x, y) => {
        const back = Math.max(0, 35 - x);
        const width = 10 * (1 - back / 36);
        if (x > 46 || width <= 0) return 0;
        const heat = 1.05 - Math.hypot(Math.max(0, x - 35), y - 16) / width - back * 0.012;
        return heat + (noise(x * 0.22 + t * 8, y * 0.3, 8) - 0.5) * 0.7;
      },
      FIRE_STOPS,
    );
    const turn = (t * TAU) / 2;
    const corner = (x: number, y: number) => [
      35 + Math.cos(turn) * x - Math.sin(turn) * y,
      16 + Math.sin(turn) * x + Math.cos(turn) * y,
    ];
    raster
      .beginPart()
      .polygon(
        [...corner(-8, -4), ...corner(6, -5), ...corner(8, 3), ...corner(-6, 5)],
        ramp('#b03a10', '#ff8c30', '#fff2b8'),
        2,
      )
      .line(corner(-5, 0)[0], corner(-5, 0)[1], corner(5, -1)[0], corner(5, -1)[1], WHITE);
  });

/** Chiếc lông trắng lạnh như xương cá, mũi nhọn đi trước. */
export const featherShotEffect = () =>
  createAnimation({ w: 38, h: 18, frameCount: 6, duration: 0.3, loop: true, originX: 26 / 38 }, (raster, i) => {
    const flutter = Math.sin((i / 6) * TAU) * 1.4;
    raster
      .beginPart()
      .polygon(
        [36, 9, 26, 5, 12, 4 + flutter, 5, 7 + flutter, 9, 10, 14, 13 - flutter, 27, 12],
        ramp('#8fb8b8', '#e6f6f0', '#ffffff'),
        1.4,
      )
      .line(2, 9 + flutter, 36, 9, rgb('#5a8c94'));
    for (const x of [12, 17, 22]) {
      raster.line(x, 9, x - 4, 6 + flutter * 0.5, rgb('#a8ccc8')).line(x, 9, x - 4, 12 - flutter * 0.5, rgb('#a8ccc8'));
    }
    raster.outline();
  });

export const smokeEffect = () =>
  createAnimation({ w: 72, h: 72, frameCount: 12, duration: 0.5 }, (raster, i) => {
    const t = i / 11;
    paintField(
      raster,
      (x, y) => {
        let v = 0;
        for (let k = 0; k < 9; k++) {
          const a = k * 0.7 + 0.3;
          const d = (k % 3 ? 9 : 2) + 15 * smooth(t);
          const cx = 36 + Math.cos(a) * d;
          const cy = 40 + Math.sin(a) * d * 0.72 - t * 12;
          const s = 12 + hash2d(k, 2) * 6 + t * 6;
          v = Math.max(v, 1 - Math.hypot(x - cx, y - cy) / s);
        }
        return v <= 0 ? 0 : v * 1.6 - t * 1.02 + (noise(x * 0.16, y * 0.16 + t * 2) - 0.5) * 0.55;
      },
      [
        [0.72, WHITE],
        [0.46, rgb('#ffffff', 0.82)],
        [0.26, rgb('#e0d4e8', 0.62)],
        [0.1, rgb('#b8a4c8', 0.36)],
      ],
    );
  });
