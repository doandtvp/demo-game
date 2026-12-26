/** Kiếm khí và phi kiếm. */
import { ramp, rgb, withAlpha } from '../drawing/colors';
import { clamp01, hash2d, noise, smooth, TAU } from '../drawing/math';
import { WHITE } from '../drawing/palette';
import { CYAN_STOPS, paintField } from './color-field';
import { createAnimation } from './effect-animation';
import { drawBlade, EFFECT_GOLD, SPIRIT_BLADE } from './effect-shapes';

/** Kiếm khí: lưỡi trăng sáng, đuôi khí loang về sau. */
export const swordWaveEffect = () =>
  createAnimation({ w: 64, h: 72, frameCount: 10, duration: 0.34, loop: true }, (raster, i) => {
    const t = i / 10;
    paintField(
      raster,
      (x, y) => {
        const v = (y - 36) / 31;
        const e = 1 - v * v;
        if (e <= 0) return 0;
        const front = 54 - v * v * 26;
        const d = front - x;
        if (d < 0) return d > -1.4 ? 0.5 * e : 0;
        const body = Math.max(0, 1 - d / (5 + e * 7));
        const wisp = Math.max(0, 1 - d / (18 + e * 24)) * noise(x * 0.16 + t * 8, y * 0.34, 8) * 0.95;
        return Math.max(body * (0.72 + e * 0.4), wisp * e * 0.86);
      },
      CYAN_STOPS,
    );
  });

/** Vệt chém rộng bay theo đòn thứ ba. */
export const swordSweepEffect = () =>
  createAnimation({ w: 104, h: 80, frameCount: 9, duration: 0.24 }, (raster, i) => {
    const t = i / 8;
    const head = -2.2 + smooth(t * 1.25) * 3.6;
    const fade = 1 - smooth((t - 0.45) / 0.55);
    paintField(
      raster,
      (x, y) => {
        const dx = (x - 40) / 58;
        const dy = (y - 40) / 37;
        const rr = Math.hypot(dx, dy);
        const th = Math.atan2(dy, dx);
        const b = head - th;
        if (b < 0 || b > 2.5 || rr > 1) return 0;
        const w = 0.34 * Math.sin(Math.min(1, b / 0.5) * 1.57) * (1 - b / 2.5) + 0.02;
        const d = 1 - rr;
        return d < w ? (1 - (d / w) * 0.62) * (1 - b / 2.9) * fade + (d < 0.03 ? 0.2 * fade : 0) : 0;
      },
      [
        [0.8, WHITE],
        [0.56, rgb('#ffffff', 0.85)],
        [0.36, rgb('#ffffff', 0.62)],
        [0.18, rgb('#ffffff', 0.36)],
        [0.07, rgb('#ffffff', 0.16)],
      ],
    );
  });

/** Phi kiếm linh khí rơi: thân kiếm sáng và vệt đuôi. */
export const spiritSwordEffect = () =>
  createAnimation({ w: 20, h: 96, frameCount: 6, duration: 0.2, loop: true, originY: 94 / 96 }, (raster, i) => {
    const t = i / 6;
    paintField(
      raster,
      (x, y) => {
        const d = Math.abs(x - 10);
        const q = y / 60;
        if (y > 62) return 0;
        return (q - d / (4.6 + q)) * (0.62 + noise(x * 0.4, y * 0.12 - t * 6, 99, 6) * 0.5) * 0.8;
      },
      CYAN_STOPS,
    );
    raster.beginPart().polygon([8, 54, 12, 54, 12, 84, 10, 94, 8, 84], [rgb('#8ad4ff'), rgb('#dcf6ff'), WHITE], 0.8);
    raster.line(10, 54, 10, 90, WHITE);
    raster.box(5, 52, 11, 2, rgb('#ffe29a')).box(9, 45, 3, 7, rgb('#b8842e')).box(9, 43, 3, 2, rgb('#ffe29a'));
  });

/** Kiếm nhỏ của kiếm trận hộ thân. */
export const orbitingSwordEffect = () =>
  createAnimation({ w: 14, h: 38, frameCount: 1, duration: 1, loop: true }, raster => {
    paintField(raster, (x, y) => 0.42 - Math.hypot((x - 7) / 7, (y - 19) / 19) * 0.42, CYAN_STOPS);
    raster
      .polygon([5, 10, 9, 10, 9, 28, 7, 35, 5, 28], [rgb('#8ad4ff'), rgb('#dcf6ff'), WHITE], 0.8)
      .line(7, 10, 7, 32, WHITE)
      .box(3, 9, 8, 2, rgb('#ffe29a'))
      .box(6, 4, 2, 5, rgb('#b8842e'));
  });

/** Phi kiếm bay ngang, đuôi sáng dài. */
export const flyingSwordEffect = () =>
  createAnimation({ w: 84, h: 20, frameCount: 8, duration: 0.24, loop: true }, (raster, i) => {
    const t = i / 8;
    paintField(
      raster,
      (x, y) => {
        if (x > 58) return 0;
        const q = x / 56;
        return (q - Math.abs(y - 10) / (3.4 + q * 2.4)) * (0.55 + noise(x * 0.14 - t * 6, y * 0.4, 99) * 0.6);
      },
      CYAN_STOPS,
    );
    raster.beginPart().polygon([50, 7, 72, 7, 83, 10, 72, 13, 50, 13], SPIRIT_BLADE, 0.8).line(50, 10, 80, 10, WHITE);
    raster
      .beginPart()
      .box(48, 4, 3, 12, EFFECT_GOLD[1])
      .box(48, 4, 1, 12, EFFECT_GOLD[2])
      .box(40, 9, 8, 3, rgb('#7a4a34'))
      .box(38, 8, 3, 5, EFFECT_GOLD[1]);
  });

/** Kiếm Vực: vòng kiếm khí trên mặt đất, sáu thanh kiếm mọc lên rồi lặn xuống theo vòng. */
export const swordDomainEffect = () =>
  createAnimation({ w: 232, h: 92, frameCount: 20, duration: 1.2, loop: true, originY: 68 / 92 }, (raster, i) => {
    const t = i / 20;
    const cy = 68;
    const at = (a: number, d: number) => [116 + Math.cos(a) * d, cy + Math.sin(a) * d * 0.2] as const;
    paintField(
      raster,
      (x, y) => {
        const d = Math.hypot((x - 116) / 108, (y - cy) / 21.6);
        return d > 1 ? 0 : 0.1 + d * d * 0.12;
      },
      [
        [0.16, rgb('#5ac8ff', 0.3)],
        [0.08, rgb('#3a7ce0', 0.2)],
      ],
    );
    for (const [d, c, al] of [
      [108, '#ffffff', 1],
      [104, '#8ae0ff', 0.7],
      [70, '#ffe29a', 0.8],
      [36, '#ffffff', 0.55],
    ] as const) {
      for (let k = 0; k < 420; k++) {
        const [x, y] = at((k / 420) * TAU, d);
        raster.dot(x, y, withAlpha(rgb(c), al));
      }
    }
    for (let k = 0; k < 6; k++) {
      const a = (t * TAU) / 6 + (k * TAU) / 6;
      const [x0, y0] = at(a, 70);
      const [x1, y1] = at(a + TAU / 3, 70);
      raster.line(x0, y0, x1, y1, rgb('#ffe29a', 0.5));
    }
    const l = Array.from({ length: 10 }, (_, k) => ({ a: (k / 10) * TAU + 0.2, u: (t + k * 0.3) % 1 })).sort(
      (p, q) => Math.sin(p.a) - Math.sin(q.a),
    );
    for (const s of l) {
      const [x, y] = at(s.a, 92);
      const h = Math.sin(s.u * Math.PI);
      if (h > 0.08) {
        drawBlade(raster, x, y + 1, 30 * h, 2, SPIRIT_BLADE, 0.5 + h * 0.5);
        for (let q = 0; q < 5; q++) {
          raster.dot(x + (hash2d(q, i) - 0.5) * 9, y - 36 * h - q * 3, rgb('#c8f4ff', h * 0.8));
        }
      }
    }
  });

/** Thanh kiếm trấn vực: bổ xuống, cắm đất rồi đứng yên phát sáng. */
export const swordPillarEffect = () =>
  createAnimation({ w: 64, h: 150, frameCount: 14, duration: 0.5, originY: 146 / 150 }, (raster, i) => {
    const t = Math.min(1, i / 5);
    const y = 146 - (1 - t * t) * 90;
    if (i < 6) {
      for (let k = -9; k <= 9; k++) {
        raster.line(
          32 + k,
          0,
          32 + k,
          y - 70,
          withAlpha(rgb(Math.abs(k) < 4 ? '#ffffff' : '#8ae0ff'), 0.55 * (1 - Math.abs(k) / 10)),
        );
      }
    }
    drawBlade(raster, 32, y, 88, 6.4, ramp('#4a8cd0', '#a8e4ff', '#ffffff'));
    raster
      .line(28, y - 80, 28, y - 24, rgb('#e8fcff'))
      .box(30, y - 62, 4, 4, rgb('#ffe29a'))
      .box(30, y - 50, 4, 4, rgb('#ffe29a'))
      .box(30, y - 38, 4, 4, rgb('#ffe29a'));
    if (i >= 5) {
      const q = (i - 5) / 8;
      for (let k = 0; k < 14; k++) {
        const a = -0.1 - hash2d(k, 2) * 2.9;
        const l = 8 + 26 * q * hash2d(k, 5);
        raster.box(
          32 + Math.cos(a) * l,
          146 + Math.sin(a) * l + q * q * 12,
          2,
          2,
          withAlpha(rgb(k % 2 ? '#c8f4ff' : '#b8a890'), 1 - q),
        );
      }
    }
  });

/** Vệt chém của Truy Ảnh: một đường sáng căng ngang rồi tắt. */
export const swordStreakEffect = () =>
  createAnimation({ w: 168, h: 40, frameCount: 10, duration: 0.32 }, (raster, i) => {
    const t = i / 9;
    paintField(
      raster,
      (x, y) => {
        const u = x / 167;
        const w = Math.sin(Math.PI * Math.min(1, u * 1.04)) ** 0.7;
        const s = clamp01((t * 3.2 - u) * 5) * clamp01((u - (t - 0.45) * 2.2) * 5);
        const d = Math.abs(y - 20 - Math.sin(u * 3.1) * -3) / (9 * w * (1 - t * 0.7) + 0.2);
        return (1 - d) * s * (0.8 + noise(x * 0.09 + t * 6, y * 0.4) * 0.35) + (d < 0.3 ? 0.3 * s : 0);
      },
      CYAN_STOPS,
    );
  });

/** Kiếm cổ rơi từ trần hang. */
export const fallingSwordEffect = () =>
  createAnimation({ w: 44, h: 150, frameCount: 12, duration: 0.5, originY: 146 / 150 }, (raster, i) => {
    const t = i / 11;
    const y = i < 4 ? 146 - (3 - i) * 44 : 146;
    if (i < 5) {
      for (let k = -5; k <= 5; k++) {
        raster.line(22 + k, 0, 22 + k, Math.max(0, y - 60), rgb('#a8fff4', 0.4 * (1 - Math.abs(k) / 6)));
      }
    }
    const a = t > 0.7 ? 1 - (t - 0.7) / 0.3 : 1;
    drawBlade(raster, 22, y, 62, 4.6, ramp('#2a7c90', '#8ae8e4', '#f0ffff'), a);
    if (i >= 3) {
      for (let k = 0; k < 12; k++) {
        const g = -0.1 - hash2d(k, 3) * 2.9;
        const l = 26 * (t - 0.2) * (0.5 + hash2d(k, 4));
        raster.box(22 + Math.cos(g) * l, 146 + Math.sin(g) * l, 2, 2, rgb(k % 2 ? '#c8fff4' : '#6c98a4', 1 - t));
      }
    }
  });
