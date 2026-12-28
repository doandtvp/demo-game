import { ramp, rgb } from '../drawing/colors';
import { TAU } from '../drawing/math';
import { WHITE } from '../drawing/palette';
import {
  CENTER,
  drawArc,
  drawArrow,
  drawBow,
  drawLunge,
  drawRing,
  drawSpark,
  ICON_GOLD,
  paintBackdrop,
  paintGlow,
  paintRays,
} from './skill-icon-kit';
import type { IconPainter } from './skill-icon-kit';

const LEAF = ramp('#2c7c48', '#9cec7c', '#ffffff');
const GALE = ramp('#1c7c74', '#8cf0d0', '#ffffff');
const FROST = ramp('#2c64b8', '#a0e0ff', '#ffffff');

export const BOW_SKILL_ICONS: IconPainter[] = [
  // Truy Hồn Tiễn: ba mũi tên lượn vòng tìm địch
  raster => {
    paintBackdrop(raster, ['#6ce8c8', '#1c8480', '#103c50', '#081826'], 34, 14, 42);
    drawArc(raster, 8, 40, 30, 30, -1.5, -0.5, 3, GALE);
    drawArc(raster, 2, 34, 28, 26, -1.3, -0.4, 2.2, GALE);
    drawArc(raster, 16, 44, 26, 28, -1.5, -0.6, 2.2, GALE);
    drawArrow(raster, 14, 20, 36, 6, 6, GALE);
    drawArrow(raster, 9, 32, 33, 20, 6, GALE);
    drawArrow(raster, 19, 41, 40, 31, 6, GALE);
    paintGlow(raster, 37, 6, 10, '#ffffff', 0.6);
    for (const [x, y] of [
      [6, 10],
      [24, 36],
      [42, 18],
    ]) {
      drawSpark(raster, x, y, 1, rgb('#d8fff0'));
    }
  },
  // Định Thân Tiễn: mũi tên cắm xuống, vòng phù chú khóa chân
  raster => {
    paintBackdrop(raster, ['#a0e4ff', '#3c7cc8', '#1c3470', '#0c1434'], CENTER, 32, 38);
    paintRays(raster, CENTER, 34, 12, '#d8f4ff', 0.14);
    raster.beginPart().ellipse(CENTER, 36, 19, 5.6, ramp('#1c3c7c', '#3468b4', '#5c94dc'));
    drawRing(raster, CENTER, 36, 19, 5.6, '#e0f8ff');
    drawRing(raster, CENTER, 36, 12, 3.6, '#a0e4ff', 1, 8);
    drawArrow(raster, CENTER, 3, CENTER, 38, 8, FROST);
    raster
      .beginPart()
      .polygon(
        [CENTER + 1, 13, CENTER + 11, 15, CENTER + 10, 25, CENTER + 1, 23],
        ramp('#c8a048', '#ffe9a0', '#fffbe0'),
        1,
      )
      .line(CENTER + 4, 16, CENTER + 7, 22, rgb('#d04038'), 2);
    for (const side of [-1, 1]) {
      raster.line(CENTER + side * 17, 34, CENTER + side * 3, 27, rgb('#d8f4ff'));
    }
    paintGlow(raster, CENTER, 36, 10, '#ffffff', 0.7);
  },
  // Xuyên Vân Tiễn: mũi tên xé mây
  raster => {
    paintBackdrop(raster, ['#c8f8a0', '#4ca45c', '#1c5444', '#0a2028'], 36, 10, 46);
    const cloud = ramp('#7cb8a0', '#d0f0e0', '#ffffff');
    raster.beginPart().ellipse(8, 12, 7, 4, cloud).ellipse(14, 9, 5, 4, cloud);
    raster.beginPart().ellipse(33, 36, 8, 4.4, cloud).ellipse(26, 38, 6, 3.6, cloud);
    for (const side of [-1, 1]) {
      raster
        .beginPart()
        .polygon(
          [39, 5, 26 + side * 9, 18 + side * 9, 18 + side * 12, 27 + side * 10, 24 + side * 6, 18 + side * 6],
          LEAF,
          1,
        );
    }
    drawArrow(raster, 4, 40, 40, 4, 11, LEAF);
    raster.line(8, 36, 32, 12, WHITE, 2);
    paintGlow(raster, 39, 5, 13, '#ffffff', 0.85);
  },
  // Hồi Yến Bộ: chim én lượn ngược, người lùi lại phía sau
  raster => {
    paintBackdrop(raster, ['#b8fff0', '#3ca0a0', '#184860', '#0a1a30'], 10, 16, 44);
    drawLunge(raster, 30, 17, ramp('#1c5460', '#2c7c80', '#58b0a8'), false);
    drawArc(raster, 26, 22, 18, 15, 2.2, 5.6, 2.6, GALE);
    const swallow = ramp('#14284c', '#2c5084', '#e8f8ff');
    raster
      .beginPart()
      .polygon([4, 14, 12, 15, 24, 4, 19, 16, 34, 20, 20, 21, 25, 34, 13, 21, 6, 18], swallow, 2)
      .polygon([4, 14, 0, 16, 5, 17], ICON_GOLD, 0.5);
    raster.beginPart().ellipse(12, 18.6, 4, 1.8, ramp('#c0d8e8', '#ffffff', '#ffffff'));
    raster.box(7, 15, 1, 1, WHITE);
    paintGlow(raster, 8, 15, 10, '#ffffff', 0.45);
  },
  // Lạc Tinh Vũ: tên rơi như sao sa
  raster => {
    paintBackdrop(raster, ['#4c5cc0', '#2c2c78', '#141c48', '#0a0c24'], 30, 2, 48);
    for (const [x, y] of [
      [5, 5],
      [15, 3],
      [38, 9],
      [30, 4],
      [42, 24],
    ]) {
      drawSpark(raster, x, y, 1, rgb('#d8e8ff'));
    }
    for (const [x, y, l, s] of [
      [18, 4, 17, 5],
      [38, 6, 20, 5],
      [29, 9, 26, 7.5],
      [12, 15, 18, 5],
    ] as const) {
      raster.line(x + 5, y - 9, x, y, rgb('#c8ffb0', 0.5), 2);
      drawArrow(raster, x, y, x - l * 0.46, y + l * 0.9, s, LEAF);
    }
    raster.beginPart().ellipse(CENTER - 3, 40, 18, 3.4, ramp('#1c5444', '#3c9460', '#a8f090'));
    paintGlow(raster, 17, 34, 12, '#f0ffe0', 0.7);
  },
  // Xạ Nhật Tiễn: giương cung bắn mặt trời
  raster => {
    paintBackdrop(raster, ['#fff0a0', '#ff9838', '#b03838', '#30102c'], 33, 11, 40);
    paintRays(raster, 33, 11, 14, '#fff4c0', 0.3);
    raster.beginPart().ellipse(33, 11, 9, 9, ramp('#ff9830', '#ffe070', '#ffffff'));
    for (let k = 0; k < 12; k++) {
      const angle = (k / 12) * TAU;
      raster.line(
        33 + Math.cos(angle) * 11,
        11 + Math.sin(angle) * 11,
        33 + Math.cos(angle) * 14,
        11 + Math.sin(angle) * 14,
        rgb('#fff0b0'),
      );
    }
    drawBow(raster, 19, 26, -0.8, 15, 9, ramp('#6c1c2c', '#d84c3c', '#ffb080'));
    drawArrow(raster, 11, 34, 30, 14, 7, ramp('#ff8820', '#fff0a0', '#ffffff'));
    paintGlow(raster, 30, 14, 10, '#ffffff', 0.7);
  },
];
