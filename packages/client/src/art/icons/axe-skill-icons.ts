import { ramp, rgb } from '../drawing/colors';
import { TAU } from '../drawing/math';
import { WHITE } from '../drawing/palette';
import {
  CENTER,
  drawArc,
  drawAxe,
  drawRing,
  drawSpark,
  ICON_STEEL,
  paintBackdrop,
  paintGlow,
  paintRays,
} from './skill-icon-kit';
import type { IconPainter } from './skill-icon-kit';

const ROCK = ramp('#3c2c2c', '#7c6050', '#c8a888');
const EMBER_BLADE = ramp('#b84818', '#ffb050', '#fff8d8');

export const AXE_SKILL_ICONS: IconPainter[] = [
  // Khai Sơn Phủ: rìu bổ xuống, đất nứt toác một đường
  raster => {
    paintBackdrop(raster, ['#f0a050', '#a04c28', '#4c2220', '#1c1018'], 14, 30, 38);
    paintRays(raster, 13, 34, 11, '#ffd890', 0.16);
    raster.beginPart().polygon([0, 36, 14, 33, 44, 36, 44, 44, 0, 44], ROCK, 2);
    raster
      .beginPart()
      .polygon([10, 35, 20, 36, 28, 38, 44, 40, 44, 42, 28, 41, 18, 39], ramp('#ff7a20', '#ffd060', '#ffffff'), 1);
    for (const [x, h, w, l] of [
      [25, 11, 3, 2],
      [32, 15, 3.4, 3],
      [39, 10, 3, 3],
    ]) {
      raster.beginPart().polygon([x - w, 37, x + l - 1, 37 - h, x + l + 1, 37 - h + 1, x + w, 38], ROCK, 1.2);
    }
    drawAxe(raster, 27, 3, 11, 32, 10, ICON_STEEL, 1);
    paintGlow(raster, 12, 34, 11, '#fff0b8', 0.8);
  },
  // Huyền Thiết Thân: thân người đúc bằng sắt, đứng chống rìu
  raster => {
    paintBackdrop(raster, ['#c8b090', '#6c5a5c', '#302c3c', '#14121e'], CENTER, 20, 32);
    paintRays(raster, CENTER, 20, 14, '#ffd8a0', 0.13);
    const iron = ramp('#343c4c', '#74849c', '#dce8f4');
    raster
      .beginPart()
      .capsule(CENTER - 7, 40, 4, CENTER - 5, 30, 4.4, iron)
      .capsule(CENTER + 7, 40, 4, CENTER + 5, 30, 4.4, iron);
    raster.beginPart().polygon([9, 17, 35, 17, 30, 32, 14, 32], iron, 3);
    raster.beginPart().capsule(10, 19, 4.4, 8, 29, 3.4, iron).capsule(34, 19, 4.4, 36, 29, 3.4, iron);
    raster.beginPart().ellipse(CENTER, 10.6, 5.4, 5.8, iron);
    raster.line(CENTER, 19, CENTER, 30, iron[0]).line(14, 23, 30, 23, iron[0]).line(15, 27, 29, 27, iron[0]);
    raster.box(CENTER - 3, 10, 2, 2, rgb('#ffb850')).box(CENTER + 2, 10, 2, 2, rgb('#ffb850'));
    paintGlow(raster, 15, 17, 8, '#ffffff', 0.5);
    drawRing(raster, CENTER, 24, 20, 17, '#ffc080', 0.8, 9);
  },
  // Chấn Địa: rơi từ trên cao xuống, sóng đất lan hai bên
  raster => {
    paintBackdrop(raster, ['#ffc870', '#b45a30', '#502838', '#1a1020'], CENTER, 34, 40);
    for (const [x, a] of [
      [10, 0.3],
      [16, 0.45],
      [28, 0.45],
      [34, 0.3],
    ] as const) {
      raster.line(x, 0, x, 22, rgb('#fff0c8', a), 2);
    }
    raster.beginPart().ellipse(CENTER, 38, 21, 5, ramp('#4c2c28', '#8a5a40', '#d09868'));
    drawRing(raster, CENTER, 37, 20, 5, '#ffe0a0');
    drawRing(raster, CENTER, 37, 13, 3.2, '#ffffff', 0.9);
    drawAxe(raster, CENTER, 2, CENTER, 37, 12, ICON_STEEL, 1);
    paintGlow(raster, CENTER, 36, 13, '#fff4c8', 0.8);
    for (const [x, y] of [
      [5, 27],
      [39, 26],
      [9, 20],
      [36, 18],
    ]) {
      raster.beginPart().polygon([x - 2, y, x, y - 3, x + 3, y - 1, x + 1, y + 2], ROCK, 0.8);
    }
  },
  // Man Ngưu Xung: đầu trâu bằng khí húc thẳng tới
  raster => {
    paintBackdrop(raster, ['#ffb060', '#b8402c', '#50182c', '#1c0a1a'], CENTER, 24, 34);
    paintRays(raster, CENTER, 25, 16, '#ffd8a0', 0.22);
    const hide = ramp('#5c2018', '#b45030', '#f0a068');
    for (const side of [-1, 1]) {
      raster
        .beginPart()
        .capsule(CENTER + side * 6, 15, 3.4, CENTER + side * 14, 14, 3, ICON_STEEL)
        .capsule(CENTER + side * 14, 14, 3, CENTER + side * 18.4, 8, 2, ICON_STEEL)
        .capsule(CENTER + side * 18.4, 8, 2, CENTER + side * 17, 2, 0.7, ICON_STEEL);
      raster.beginPart().ellipse(CENTER + side * 13, 20.6, 4.6, 2.2, hide);
    }
    raster.beginPart().polygon([12, 13, 32, 13, 32, 23, 28, 33, 16, 33, 12, 23], hide, 3);
    raster.beginPart().polygon([16, 12, 28, 12, 25, 19, 22, 16, 19, 19], ramp('#3c1418', '#6c2820', '#a04830'), 1);
    raster.beginPart().ellipse(CENTER, 33, 7.6, 5, ramp('#a05c48', '#e0a080', '#ffe0c8'));
    for (const side of [-1, 1]) {
      const x = CENTER + side * 5.4;
      raster.line(x - side * 3, 23, x + side * 2, 20, rgb('#2c0c10'), 2);
      raster.box(x - 1, 23, 3, 2, rgb('#fff080'));
      raster.box(CENTER + side * 3 - 1, 32, 2, 2, rgb('#4c1818'));
    }
    drawRing(raster, CENTER, 37.4, 3.4, 3.2, '#ffd860');
    paintGlow(raster, CENTER, 14, 9, '#fff0c8', 0.45);
    for (const side of [-1, 1]) {
      for (let k = 0; k < 3; k++) {
        raster
          .beginPart()
          .ellipse(
            CENTER + side * (11 + k * 4),
            38 - k * 1.4,
            3.4 - k * 0.7,
            2.4 - k * 0.4,
            ramp('#a87c60', '#e8c8a0', '#ffffff'),
          );
      }
    }
  },
  // Toàn Phong Phủ: rìu quét tròn thành lốc
  raster => {
    paintBackdrop(raster, ['#ffb060', '#94482c', '#3c2034', '#140c1c'], CENTER, CENTER, 32);
    drawArc(raster, CENTER, CENTER, 17, 16, 0.4, 3.0, 4.4, EMBER_BLADE);
    drawArc(raster, CENTER, CENTER, 17, 16, 3.5, 6.1, 4.4, EMBER_BLADE);
    drawArc(raster, CENTER, CENTER, 9.4, 9, 1.8, 4.2, 2, ramp('#8a3820', '#e08048', '#ffd8a0'));
    drawArc(raster, CENTER, CENTER, 9.4, 9, 5, 7.2, 2, ramp('#8a3820', '#e08048', '#ffd8a0'));
    drawAxe(raster, 13, 32, 34, 9, 9, ICON_STEEL, 1);
    paintGlow(raster, 35, 9, 9, '#ffffff', 0.55);
    for (let k = 0; k < 6; k++) {
      const angle = (k / 6) * TAU + 0.3;
      drawSpark(raster, CENTER + Math.cos(angle) * 20, CENTER + Math.sin(angle) * 19, 1, rgb('#ffe0a8'));
    }
  },
  // Khai Thiên Nhất Phủ: nhát chém xẻ đôi bầu trời
  raster => {
    paintBackdrop(raster, ['#fff0b0', '#f08838', '#8a2438', '#200c28'], 24, 22, 36);
    raster.beginPart().polygon([30, 0, 38, 0, 20, 44, 14, 44], ramp('#ff9030', '#ffe890', '#ffffff'), 2);
    raster.line(34, 0, 17, 44, WHITE, 2);
    drawArc(raster, 8, 24, 30, 25, -1.4, 0.9, 6, EMBER_BLADE);
    drawAxe(raster, 5, 40, 29, 11, 11.5, EMBER_BLADE, 1);
    paintGlow(raster, 33, 10, 14, '#ffffff', 0.75);
    for (const [x, y, s] of [
      [40, 30, 2],
      [8, 8, 2],
      [36, 39, 1],
      [18, 4, 1],
    ]) {
      drawSpark(raster, x, y, s, rgb('#fff0c0'));
    }
  },
];
