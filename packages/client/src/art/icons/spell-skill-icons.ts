import { ramp, rgb } from '../drawing/colors';
import { lerp } from '../drawing/math';
import { WHITE } from '../drawing/palette';
import { CENTER, drawArc, drawBolt, drawRing, drawSpark, paintBackdrop, paintGlow, paintRays } from './skill-icon-kit';
import type { IconPainter } from './skill-icon-kit';

export const SPELL_SKILL_ICONS: IconPainter[] = [
  // Hỏa Cầu Thuật
  raster => {
    paintBackdrop(raster, ['#ff9a3c', '#a83a18', '#4a1020', '#1e0812'], 29, 29, 40);
    for (const [k, c] of [
      [1, ramp('#a81c10', '#e8481a', '#ff8a30')],
      [0.68, ramp('#e8601a', '#ff9a28', '#ffc850')],
      [0.38, ramp('#ffb040', '#ffe070', '#fff8c8')],
    ] as const) {
      raster.beginPart();
      for (const [x, y, w] of [
        [3, 13, 4],
        [9, 4, 5],
        [20, 2, 4],
        [2, 24, 3],
        [31, 5, 3],
      ]) {
        const mx = lerp(28, x, 0.55) + (y - 14) * 0.1;
        const my = lerp(28, y, 0.55) - 2;
        raster
          .capsule(28, 28, 10.6 * k, mx, my, w * 1.4 * k, c)
          .capsule(mx, my, w * 1.4 * k, lerp(28, x, 0.4 + k * 0.6), lerp(28, y, 0.4 + k * 0.6), 0.5, c);
      }
    }
    raster.beginPart().ellipse(28.6, 28.6, 11.6, 11.6, ramp('#e8501a', '#ff8a24', '#ffc040'));
    for (const [R, c] of [
      [9.4, '#ffa830'],
      [7, '#ffd050'],
      [4.6, '#fff0a0'],
      [2.4, '#ffffff'],
    ] as const) {
      raster.ellipse(30, 30.4, R, R, [rgb(c), rgb(c), rgb(c)]);
    }
    drawArc(raster, 29, 29, 10.6, 10.6, -0.6, 1.9, 1.5, ramp('#d8300e', '#ff6a1c', '#ffb050'));
    paintGlow(raster, 29, 29, 20, '#ffe080', 0.35);
    for (const [x, y] of [
      [4, 5],
      [36, 12],
      [13, 38],
      [7, 33],
      [40, 18],
    ]) {
      raster.box(x, y, 2, 2, rgb('#ffd870'));
    }
  },
  // Băng Phược
  raster => {
    paintBackdrop(raster, ['#a8ecff', '#3a8ac4', '#173c74', '#0a1a3c'], CENTER, 26, 32);
    paintRays(raster, CENTER, 30, 10, '#e0faff', 0.16);
    const ic = ramp('#2f7cc0', '#90e0ff', '#ffffff');
    for (const [a, l, w] of [
      [-2.55, 18, 3.4],
      [-0.6, 18, 3.4],
      [-2.05, 25, 4.2],
      [-1.08, 25, 4.2],
      [-1.57, 33, 5.4],
    ] as const) {
      const c = Math.cos(a);
      const s = Math.sin(a);
      const bx = CENTER + c * 3;
      const by = 37 + s * 2;
      const tipX = CENTER + c * l;
      const tipY = 38 + s * l;
      raster
        .beginPart()
        .polygon(
          [
            bx - s * -w,
            by + c * -w,
            tipX - c * 6 - s * -w * 0.8,
            tipY - s * 6 + c * -w * 0.8,
            tipX,
            tipY,
            tipX - c * 6 + s * -w * 0.8,
            tipY - s * 6 - c * -w * 0.8,
            bx + s * -w,
            by - c * -w,
          ],
          ic,
          w * 0.8,
        );
      raster.line(bx, by, tipX - c * 3, tipY - s * 3, rgb('#d8f8ff'));
    }
    raster.beginPart().ellipse(CENTER, 40, 18, 3.6, ic);
    for (const [x, y] of [
      [8, 9],
      [36, 12],
    ]) {
      drawSpark(raster, x, y, 3, rgb('#e8fcff'));
      raster
        .dot(x - 2, y - 2, WHITE)
        .dot(x + 2, y - 2, WHITE)
        .dot(x - 2, y + 2, WHITE)
        .dot(x + 2, y + 2, WHITE);
    }
    paintGlow(raster, CENTER, 20, 12, '#ffffff', 0.35);
  },
  // Lôi Trận
  raster => {
    paintBackdrop(raster, ['#8a5ae0', '#4a2a90', '#1e1450', '#0c0824'], CENTER, 34, 40);
    raster.beginPart();
    for (const [x, y, s] of [
      [6, 8, 7],
      [16, 5, 8],
      [28, 6, 8.6],
      [38, 8, 7],
      [22, 10, 7],
    ]) {
      raster.ellipse(x, y, s, s * 0.72, ramp('#2c2450', '#54488c', '#8c80c8'));
    }
    drawRing(raster, CENTER, 37, 18, 5, '#d8b8ff');
    drawRing(raster, CENTER, 37, 11, 3, '#ffe070', 1, 5);
    const y = ramp('#9a5cff', '#ffe25a', '#ffffff');
    drawBolt(raster, [10, 12, 6, 21, 11, 22, 7, 34], 1.7, y);
    drawBolt(raster, [36, 12, 32, 20, 38, 22, 36, 34], 1.7, y);
    drawBolt(raster, [24, 11, 17, 23, 26, 23, 20, 38], 3.6, y);
    paintGlow(raster, 20, 37, 13, '#fff4c0', 0.85);
    for (const [x, q] of [
      [12, 40],
      [29, 41],
      [34, 38],
    ]) {
      drawSpark(raster, x, q, 1, rgb('#ffe890'));
    }
  },
  // Long Quyển Phong
  raster => {
    paintBackdrop(raster, ['#c8f8e4', '#4cb098', '#1a5a54', '#0a2628'], CENTER, 16, 38);
    const shades = ['#1c6a64', '#3a9c8c', '#74d4b8', '#c0f8e0', '#ffffff'].map(s => rgb(s));
    raster.beginPart();
    for (let y = 4; y < 41; y++) {
      const t = (y - 4) / 37;
      const w = lerp(18.5, 2.6, t ** 0.72) + Math.sin(y * 1.1) * 0.8;
      const cx = CENTER + Math.sin(t * 4.6) * 2.8;
      for (let x = Math.ceil(cx - w); x <= cx + w; x++) {
        const u = (x - cx) / w;
        const b = Math.sin(y * 0.86 - u * 2.1 - Math.abs(u) * 0.8);
        const v = 1.7 - u * 1.3 + b * 1.7;
        raster.dot(x, y, shades[Math.max(0, Math.min(4, Math.round(v)))]);
      }
    }
    raster.beginPart().ellipse(CENTER, 6, 15, 2.8, ramp('#0e4244', '#1c6a64', '#3a9c8c'));
    drawArc(raster, CENTER, 6, 18, 4.2, 0.1, 3.04, 1.4, ramp('#74d4b8', '#c0f8e0', '#ffffff'));
    for (const [x, y, c] of [
      [5, 25, '#ffe070'],
      [37, 24, '#8ae85a'],
      [33, 36, '#ffe070'],
      [10, 37, '#8ae85a'],
    ] as const) {
      raster.beginPart().polygon([x - 3, y + 1, x, y - 2, x + 3, y - 1, x, y + 2], [rgb(c), rgb(c), WHITE], 0.5);
    }
    drawArc(raster, CENTER, 40, 15, 2.6, 0.2, 2.9, 1.2, ramp('#74d4b8', '#c0f8e0', '#ffffff'));
  },
  // Thuấn Di: tan ở đây, hiện ở kia
  raster => {
    paintBackdrop(raster, ['#ff9af0', '#8a3ac0', '#2e1466', '#120828'], 32, 21, 38);
    drawArc(raster, 32, 22, 9, 17, 0, 6.28, 2.3, ramp('#c84af0', '#ff9aff', '#ffffff'));
    for (let y = -16; y <= 16; y++) {
      const w = 7 * Math.sqrt(1 - (y / 17) ** 2);
      raster.line(32 - w, 22 + y, 32 + w, 22 + y, rgb('#2a0c50', 0.75));
    }
    drawRing(raster, 32, 22, 5, 11, '#ffb8ff', 0.9, 7);
    const o = ramp('#d8c8ff', '#ffffff', '#ffffff');
    raster
      .beginPart()
      .ellipse(29, 13, 3.6, 3.6, o)
      .capsule(28, 18, 3, 26, 26, 3, o)
      .capsule(26, 26, 2.4, 31, 33, 1.6, o)
      .capsule(26, 26, 2.2, 20, 34, 1.4, o)
      .capsule(28, 18, 1.6, 36, 21, 1.2, o);
    for (let k = 0; k < 34; k++) {
      const q = (k * 0.618) % 1;
      const x = 24 - q * 22;
      const y = 12 + ((k * 7.3) % 24);
      raster.box(x, y, q < 0.4 ? 2 : 1, q < 0.4 ? 2 : 1, rgb(k % 3 ? '#e0c8ff' : '#ff9af0', 1 - q * 0.6));
    }
    paintGlow(raster, 32, 22, 15, '#ffd8ff', 0.4);
  },
  // Thiên Hỏa Lưu Tinh
  raster => {
    paintBackdrop(raster, ['#ffb040', '#c03a20', '#4c1224', '#1a0814'], 16, 34, 42);
    const f = ramp('#d8300e', '#ff8a24', '#ffe070');
    const rk = ramp('#3a1c1c', '#6c3830', '#b06a4c');
    for (const [x, y, s] of [
      [36, 9, 2.4],
      [40, 24, 2],
    ] as const) {
      raster.beginPart().polygon([x + 7, y - 9, x + s, y + s, x - s, y - s], f, 1);
      raster.beginPart().ellipse(x, y, s, s, rk);
    }
    for (const [k, c] of [
      [1, f],
      [0.66, ramp('#ff8a24', '#ffb83c', '#ffe890')],
      [0.34, ramp('#ffd860', '#fff0a8', '#ffffff')],
    ] as const) {
      raster.beginPart();
      for (const [x, y] of [
        [42, 1],
        [32, 0],
        [43, 14],
      ]) {
        raster
          .capsule(18, 25, 10.4 * k, lerp(18, x, 0.5), lerp(25, y, 0.5), 7 * k, c)
          .capsule(
            lerp(18, x, 0.5),
            lerp(25, y, 0.5),
            7 * k,
            lerp(18, x, 0.45 + k * 0.55),
            lerp(25, y, 0.45 + k * 0.55),
            0.6,
            c,
          );
      }
    }
    raster
      .beginPart()
      .ellipse(17, 26, 10, 9.4, rk, 0.4)
      .ellipse(13, 23, 2.4, 1.8, [rk[0], rk[0], rk[0]])
      .ellipse(20, 29, 2, 1.6, [rk[0], rk[0], rk[0]]);
    raster
      .line(10, 30, 16, 27, rgb('#ffb040'))
      .line(16, 27, 15, 21, rgb('#ffb040'))
      .line(16, 27, 23, 31, rgb('#ff7a24'));
    drawArc(raster, 17, 26, 10.4, 9.8, 1.2, 3.4, 2, ramp('#ff7a1c', '#ffd050', '#ffffff'));
    paintGlow(raster, 11, 34, 13, '#fff0a0', 0.75);
    for (const [x, y] of [
      [4, 24],
      [27, 38],
      [5, 40],
      [33, 33],
    ]) {
      raster.box(x, y, 2, 2, rgb('#ffe070'));
    }
  },
];
