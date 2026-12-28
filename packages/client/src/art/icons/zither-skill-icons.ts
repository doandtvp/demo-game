import { ramp, rgb } from '../drawing/colors';
import type { Ramp } from '../drawing/colors';
import { WHITE } from '../drawing/palette';
import type { Raster } from '../drawing/raster';
import {
  CENTER,
  drawArc,
  drawLunge,
  drawRing,
  drawSpark,
  ICON_GOLD,
  paintBackdrop,
  paintGlow,
  paintRays,
} from './skill-icon-kit';
import type { IconPainter } from './skill-icon-kit';

const ROSE = ramp('#b83c7c', '#ff9cc8', '#ffffff');
const PETAL = ramp('#d8548c', '#ffaccc', '#fff4f8');
const LACQUER = ramp('#3c1828', '#7c3444', '#c06870');

/** Cổ cầm từ đuôi (x0, y0) tới đầu (x1, y1), nửa bề ngang là `size`. */
export function drawZither(raster: Raster, x0: number, y0: number, x1: number, y1: number, size: number) {
  const length = Math.hypot(x1 - x0, y1 - y0);
  const c = (x1 - x0) / length;
  const s = (y1 - y0) / length;
  const at = (u: number, n: number): [number, number] => [
    x0 + (x1 - x0) * u - s * n * size,
    y0 + (y1 - y0) * u + c * n * size,
  ];
  const outline = [0, 0.8, 0.18, 0.9, 0.22, 0.72, 0.28, 0.95, 0.68, 1.06, 0.72, 0.84, 0.78, 1.1, 1, 1.04];
  const edge = (side: number) =>
    Array.from({ length: outline.length / 2 }, (_, i) => at(outline[i * 2], outline[i * 2 + 1] * side));
  raster.beginPart().polygon([...edge(-1), ...edge(1).reverse()].flat(), LACQUER, 1.4);
  for (const n of [-0.5, 0, 0.5]) {
    raster.line(...at(0.06, n), ...at(0.9, n), rgb('#ffe8f0'));
  }
  raster.line(...at(0.9, -0.9), ...at(0.9, 0.9), ICON_GOLD[1], 2);
  for (const u of [0.32, 0.46, 0.6]) {
    raster.box(...at(u, -0.8), 1, 1, ICON_GOLD[2]);
  }
}

/** Nốt móc đơn, (x, y) là tâm bầu nốt. */
export function drawNote(raster: Raster, x: number, y: number, size: number, ink: Ramp = ROSE) {
  const stemX = x + size * 0.8;
  const top = y - size * 3.2;
  raster.beginPart().ellipse(x, y, size, size * 0.78, ink, -0.35);
  raster.line(stemX, y, stemX, top, ink[2], 2);
  raster
    .beginPart()
    .polygon(
      [stemX, top, stemX + size * 1.6, top + size, stemX + size * 1.3, top + size * 2.1, stemX, top + size],
      ink,
      0.8,
    );
}

/** Đóa sen nở, (x, y) là gốc các cánh. */
export function drawLotus(raster: Raster, x: number, y: number, size: number) {
  for (const [lean, length] of [
    [-1.2, 0.86],
    [1.2, 0.86],
    [-0.72, 1],
    [0.72, 1],
    [-0.3, 1.06],
    [0.3, 1.06],
    [0, 0.92],
  ]) {
    const angle = -Math.PI / 2 + lean;
    const at = (d: number, n: number): [number, number] => [
      x + (Math.cos(angle) * d - Math.sin(angle) * n) * size,
      y + (Math.sin(angle) * d + Math.cos(angle) * n) * size,
    ];
    raster
      .beginPart()
      .polygon([...at(0, 0), ...at(length * 0.5, -0.25), ...at(length, 0), ...at(length * 0.5, 0.25)], PETAL, 1.4);
  }
}

export const ZITHER_SKILL_ICONS: IconPainter[] = [
  // Sát Âm: ba lưỡi sóng âm bật ra từ dây đàn
  raster => {
    paintBackdrop(raster, ['#ff9cc8', '#a83c7c', '#4c1c50', '#1c0c2c'], 10, 34, 46);
    drawZither(raster, 1, 25, 21, 43, 5);
    for (const [radius, thickness] of [
      [14, 2],
      [23, 3],
      [33, 4.6],
    ]) {
      drawArc(raster, 8, 36, radius, radius, -1.36, -0.2, thickness, ROSE);
    }
    paintGlow(raster, 34, 14, 13, '#ffffff', 0.6);
    drawSpark(raster, 38, 6, 2, rgb('#ffe0f0'));
  },
  // Hồi Xuân Khúc: sen nở trong ánh xuân
  raster => {
    paintBackdrop(raster, ['#e8ffb8', '#7cc864', '#2c7454', '#0c2c34'], CENTER, 24, 34);
    paintRays(raster, CENTER, 30, 14, '#f4ffd8', 0.26);
    raster.beginPart().ellipse(CENTER, 37, 19, 4.4, ramp('#1c5c4c', '#3c9c74', '#8ce0a8'));
    drawLotus(raster, CENTER, 37, 22);
    drawNote(raster, 9, 14, 3, ramp('#58a848', '#f4ffd8', '#ffffff'));
    drawNote(raster, 32, 10, 2.6, ramp('#58a848', '#f4ffd8', '#ffffff'));
    paintGlow(raster, CENTER, 27, 11, '#ffffff', 0.55);
  },
  // Thất Huyền: bảy dây căng chéo, một đường cắt ngang qua
  raster => {
    paintBackdrop(raster, ['#e864a8', '#7c2c78', '#341850', '#100a24'], CENTER, CENTER, 34);
    for (let k = 0; k < 7; k++) {
      const x = 6 + k * 7;
      raster
        .line(x, 0, x - 14, 44, rgb('#e8589c', 0.8), 3)
        .line(x, 0, x - 14, 44, k % 2 ? rgb('#ffd8ea') : WHITE, k === 3 ? 2 : 1);
    }
    drawArc(raster, 10, -4, 40, 40, 0.16, 1.36, 5, ROSE);
    paintGlow(raster, 36, 26, 14, '#ffffff', 0.7);
    for (const [x, y] of [
      [7, 9],
      [39, 38],
      [18, 40],
    ]) {
      drawSpark(raster, x, y, 2, rgb('#ffe0f0'));
    }
  },
  // Lăng Ba: lướt trên mặt nước, sóng tỏa dưới chân
  raster => {
    paintBackdrop(raster, ['#ffd0e4', '#d070a8', '#484c94', '#101c44'], 32, 10, 46);
    for (const [y, width] of [
      [33, 12],
      [37, 18],
      [41, 24],
    ]) {
      drawRing(raster, CENTER - 2, y, width, 2.6, '#d8ecff');
    }
    drawLunge(raster, 29, 12, ramp('#7c2c5c', '#d86c9c', '#ffc8dc'), false);
    drawArc(raster, 22, 26, 20, 13, 2.3, 4.4, 2.6, ROSE);
    drawArc(raster, 24, 30, 24, 15, 2.5, 4.1, 1.8, ROSE);
    paintGlow(raster, CENTER, 36, 12, '#ffffff', 0.5);
  },
  // Trấn Hồn Khúc: trăng khuyết và giấc ngủ
  raster => {
    paintBackdrop(raster, ['#a08ce8', '#4c3c98', '#241c5c', '#0c0a28'], 17, 18, 38);
    drawArc(raster, 21, 19, 12, 13, 1.1, 5.1, 6, ramp('#c8a860', '#fff0b8', '#ffffff'));
    const cloud = ramp('#6c60b8', '#b0a4ec', '#e8e0ff');
    raster.beginPart().ellipse(12, 38, 11, 5, cloud).ellipse(24, 36, 9, 5.6, cloud).ellipse(35, 39, 10, 4.6, cloud);
    for (const [x, y, size] of [
      [24, 21, 5],
      [30, 12, 6],
      [36, 3, 5],
    ]) {
      raster
        .line(x, y, x + size, y, WHITE, 2)
        .line(x + size, y, x, y + size, WHITE, 2)
        .line(x, y + size, x + size, y + size, WHITE, 2);
    }
    paintGlow(raster, 10, 20, 10, '#fff8d8', 0.4);
  },
  // Cửu Tiêu Hoàn Bội: cây đàn trong cột sáng, nốt nhạc bay quanh
  raster => {
    paintBackdrop(raster, ['#fff4c8', '#ffb0b8', '#a8408c', '#2c1048'], CENTER, 14, 42);
    paintRays(raster, CENTER, 2, 18, '#ffffff', 0.32);
    raster.beginPart().ellipse(CENTER, 38, 19, 4.4, ramp('#8c3470', '#d868a0', '#ffc0dc'));
    drawRing(raster, CENTER, 38, 19, 4.4, '#ffffff');
    drawZither(raster, 6, 32, 38, 17, 6);
    drawNote(raster, 9, 16, 3.2, ramp('#c87820', '#fff4c0', '#ffffff'));
    drawNote(raster, 22, 12, 2.8, ramp('#c87820', '#fff4c0', '#ffffff'));
    drawNote(raster, 35, 35, 2.6, ramp('#c87820', '#fff4c0', '#ffffff'));
    paintGlow(raster, CENTER, 25, 14, '#ffffff', 0.5);
  },
];
