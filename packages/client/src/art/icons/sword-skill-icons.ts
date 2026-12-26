import { ramp, rgb } from '../drawing/colors';
import { WHITE } from '../drawing/palette';
import {
  CENTER,
  drawArc,
  drawLunge,
  drawRing,
  drawSpark,
  drawSword,
  ICON_GOLD,
  ICON_STEEL,
  paintBackdrop,
  paintGlow,
  paintRays,
} from './skill-icon-kit';
import type { IconPainter } from './skill-icon-kit';

export const SWORD_SKILL_ICONS: IconPainter[] = [
  // Kiếm Khí: vệt chém trăng khuyết
  raster => {
    paintBackdrop(raster, ['#2f7cb0', '#17466e', '#0b2340', '#071629'], 27, 20, 34);
    paintRays(raster, 14, 26, 9, '#7fd0ff', 0.12);
    drawArc(raster, 10, 22, 26, 21, -1.35, 1.35, 8.4, ramp('#2a86d8', '#7fdcff', '#ffffff'));
    drawArc(raster, 6, 22, 19, 15, -1, 1, 2.6, ramp('#1c5a9c', '#4cb0f0', '#c8f4ff'));
    paintGlow(raster, 33, 21, 14, '#c8f6ff', 0.6);
    drawSword(raster, 4, 37, 21, 17, 1.8);
    for (const [x, y, s] of [
      [39, 8, 2],
      [41, 32, 1],
      [30, 39, 1],
      [22, 5, 1],
    ]) {
      drawSpark(raster, x, y, s, rgb('#bff0ff'));
    }
  },
  // Kiếm Khí Hộ Thể: năm thanh kiếm xòe quanh chuông vàng
  raster => {
    paintBackdrop(raster, ['#e0b050', '#8a5a2a', '#32304c', '#141a30'], CENTER, 24, 30);
    paintRays(raster, CENTER, 25, 12, '#ffe9a0', 0.16);
    for (const a of [-2.62, -2.1, -1.57, -1.04, -0.52]) {
      drawSword(
        raster,
        CENTER + Math.cos(a) * 9,
        27 + Math.sin(a) * 9,
        CENTER + Math.cos(a) * 25,
        27 + Math.sin(a) * 24,
        1.5,
      );
    }
    raster
      .beginPart()
      .polygon(
        [CENTER - 9, 37, CENTER - 8, 25, CENTER - 4, 20, CENTER + 4, 20, CENTER + 8, 25, CENTER + 9, 37],
        ICON_GOLD,
        2.6,
      )
      .capsule(CENTER - 11, 38, 1.7, CENTER + 11, 38, 1.7, ICON_GOLD);
    raster.beginPart().ellipse(CENTER, 18, 2.4, 2.4, ICON_GOLD);
    raster.line(CENTER - 7, 28, CENTER + 7, 28, ICON_GOLD[0]).line(CENTER - 8, 32, CENTER + 8, 32, ICON_GOLD[0]);
    for (const x of [-4, 0, 4]) {
      raster.box(CENTER + x - 0.5, 29.6, 2, 2, ICON_GOLD[2]);
    }
    paintGlow(raster, CENTER - 3, 25, 8, '#fffbe0', 0.5);
    drawRing(raster, CENTER, 27, 19, 14, '#9fe4ff', 0.55, 6);
  },
  // Vạn Kiếm Quy Tông: mưa kiếm từ vòng trận trên trời
  raster => {
    paintBackdrop(raster, ['#6aaaf0', '#2c54a4', '#141e54', '#0a0e2a'], CENTER, 2, 46);
    paintGlow(raster, CENTER, 4, 24, '#a8e0ff', 0.7);
    drawRing(raster, CENTER, 5, 19, 4.4, '#d8f4ff');
    for (const [x, y, l, w] of [
      [5, 13, 16, 1.2],
      [39, 9, 17, 1.2],
      [12.5, 5, 24, 1.8],
      [32, 8, 24, 1.8],
    ] as const) {
      raster.line(x, 0, x, y, rgb('#a8dcff', 0.45), 2);
      drawSword(raster, x, y, x, y + l, w);
    }
    raster.box(CENTER - 2, 0, 4, 8, rgb('#d8f4ff', 0.5));
    drawSword(raster, CENTER, 4, CENTER, 41, 3.6);
    paintGlow(raster, CENTER, 41, 12, '#e8fbff', 0.85);
    for (const [x, y] of [
      [8, 38],
      [35, 38],
      [15, 41],
    ]) {
      drawSpark(raster, x, y, 1, rgb('#bfeaff'));
    }
  },
  // Truy Ảnh Bộ: thân ảnh lao đi để lại tàn ảnh
  raster => {
    paintBackdrop(raster, ['#7af0dc', '#1f8890', '#0f3a54', '#08182a'], 38, 19, 44);
    for (const [y, l, a] of [
      [6, 22, 0.35],
      [11, 30, 0.5],
      [38, 26, 0.45],
      [41, 16, 0.3],
    ] as const) {
      raster.line(1, y, 1 + l, y, rgb('#d0fff4', a), 1);
    }
    drawLunge(raster, 10, 18, ramp('#1c5c70', '#1f6c80', '#2a8494'), false);
    drawLunge(raster, 17, 18, ramp('#2a8c9c', '#38acb4', '#58ccc8'), false);
    drawLunge(raster, 25, 18, ramp('#0c1c34', '#1c3a58', '#7ae0e0'), true);
    raster
      .beginPart()
      .polygon([31, 12, 21, 9, 13, 12, 6, 9, 12, 15, 21, 14, 28, 16], ramp('#a02438', '#f0485c', '#ffa0a4'), 1);
    raster.beginPart().polygon([36, 17.4, 43, 18.6, 36, 20.4], ICON_STEEL, 0.6);
    raster.line(32, 19, 43, 18.6, WHITE, 2);
    paintGlow(raster, 42, 18, 13, '#f0fffc', 0.85);
    raster.box(33, 12, 2, 1, WHITE);
  },
  // Ngự Kiếm Truy Hồn: phi kiếm lượn vòng tìm địch
  raster => {
    paintBackdrop(raster, ['#8a6af0', '#4434a0', '#1e1856', '#0e0a2c'], 18, 26, 36);
    drawArc(raster, 20, 25, 15, 13, 0.6, 6.0, 3, ramp('#4a48d8', '#8ab0ff', '#f0f8ff'));
    drawArc(raster, 20, 25, 8.4, 7, 1.4, 6.6, 1.7, ramp('#5a3ac8', '#b49aff', '#ffffff'));
    drawSword(raster, 18, 34, 40, 5, 2.7, ramp('#4860c0', '#a8c8ff', '#ffffff'));
    paintGlow(raster, 39, 6, 13, '#ffffff', 0.7);
    drawRing(raster, 20, 25, 3, 3, '#ffd870', 1);
    raster.dot(20, 25, WHITE);
    for (const [x, y] of [
      [6, 10],
      [35, 34],
      [9, 38],
    ]) {
      drawSpark(raster, x, y, 1, rgb('#d0c8ff'));
    }
  },
  // Kiếm Vực: thanh kiếm khổng lồ trấn giữa trận
  raster => {
    paintBackdrop(raster, ['#ffd878', '#c06a3a', '#4a2450', '#180e28'], CENTER, 26, 34);
    paintRays(raster, CENTER, 34, 14, '#ffe9a0', 0.2, 0.2);
    raster.beginPart().ellipse(CENTER, 36, 20, 6.5, ramp('#3a1c50', '#64308a', '#8c50b8'));
    drawRing(raster, CENTER, 36, 19, 6, '#ffe9a0');
    drawRing(raster, CENTER, 36, 13, 4, '#ff9ae0', 1, 5);
    for (const [x, y] of [
      [6, 35],
      [38, 35],
      [12, 31],
      [32, 31],
    ] as const) {
      drawSword(raster, x, y - 15, x, y + 1, 1.2, ramp('#8a4a6c', '#f0a8b8', '#fff4f0'));
    }
    drawSword(
      raster,
      CENTER,
      1,
      CENTER,
      38,
      4,
      ramp('#a0603c', '#ffd88a', '#ffffff'),
      ramp('#6a2458', '#c84a9c', '#ffb0e8'),
    );
    paintGlow(raster, CENTER, 36, 12, '#fff8d0', 0.85);
    paintGlow(raster, CENTER, 10, 9, '#ffffff', 0.35);
  },
];
