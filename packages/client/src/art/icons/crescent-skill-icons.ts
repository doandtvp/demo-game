import { drawLinks } from '../drawing/chain';
import { ramp, rgb } from '../drawing/colors';
import type { Ramp } from '../drawing/colors';
import { lerp, TAU } from '../drawing/math';
import { WHITE } from '../drawing/palette';
import type { Raster } from '../drawing/raster';
import {
  CENTER,
  drawArc,
  drawCrescentIcon,
  drawSpark,
  ICON_GOLD,
  paintBackdrop,
  paintGlow,
  paintRays,
} from './skill-icon-kit';
import type { IconPainter } from './skill-icon-kit';

const CHAIN = ramp('#4a4068', '#b0a4d8', '#ffffff');
const CLOAK = ramp('#120a20', '#2a1a48', '#5c3c94');
const MOON = ramp('#8a5ce0', '#dcc8ff', '#ffffff');
const PALE = ramp('#a89cc8', '#ece4fc', '#ffffff');
const NIGHT_STEEL = ramp('#a48ce0', '#4c3490', '#ffffff');

/** Đầu trùm mũ nhìn thẳng, mặt chìm trong tối chỉ còn đôi mắt. */
export function drawHood(raster: Raster, x: number, y: number, size: number, eye: string, cloak: Ramp = CLOAK) {
  raster
    .beginPart()
    .polygon(
      [
        x,
        y - size * 1.25,
        x + size * 0.8,
        y - size * 0.6,
        x + size,
        y + size * 0.5,
        x + size * 1.7,
        y + size * 1.7,
        x - size * 1.7,
        y + size * 1.7,
        x - size,
        y + size * 0.5,
        x - size * 0.8,
        y - size * 0.6,
      ],
      cloak,
      2,
    );
  raster.beginPart().ellipse(x, y + size * 0.1, size * 0.66, size * 0.74, ramp('#06030c', '#0c0716', '#140c24'));
  for (const side of [-1, 1]) {
    raster.box(x + side * size * 0.3 - 1.5, y, 3, 2, rgb(eye)).dot(x + side * size * 0.3, y, WHITE);
  }
}

/** Lưỡi hái của Vô Thường, cán chạy từ góc dưới lên vai. */
function drawScythe(raster: Raster) {
  raster.beginPart().capsule(12, 44, 1.6, 35, 36, 1.6, ramp('#2a1a40', '#6a4a90', '#b898e0'));
  raster
    .beginPart()
    .polygon([32, 34, 38, 32, 41, 26, 40, 18, 36, 11, 29, 5, 32, 12, 34, 19, 34, 25, 32, 30], MOON, 1.4);
  raster.line(30, 6, 33, 12, WHITE).line(33, 12, 35, 19, WHITE);
  raster.beginPart().ellipse(35, 36, 2.6, 2.6, ICON_GOLD);
}

const drawChainLine = (raster: Raster, x0: number, y0: number, x1: number, y1: number, sag = 0) =>
  drawLinks(
    raster,
    t => ({ x: lerp(x0, x1, t), y: lerp(y0, y1, t) + Math.sin(Math.PI * t) * sag }),
    Math.round(Math.hypot(x1 - x0, y1 - y0) / 4.6),
    CHAIN,
  );

export const CRESCENT_SKILL_ICONS: IconPainter[] = [
  // Câu Hồn: lưỡi nguyệt nha phóng theo xích, ngoạm lấy đốm hồn
  raster => {
    paintBackdrop(raster, ['#b890f0', '#5a38a0', '#261648', '#0e0820'], 31, 13, 38);
    paintRays(raster, 31, 13, 12, '#e8d8ff', 0.16);
    drawChainLine(raster, 0, 43, 17, 27, 1);
    raster
      .beginPart()
      .ellipse(33, 12, 6, 6.4, ramp('#3c98c0', '#a0f0ff', '#ffffff'))
      .capsule(34, 16, 4, 41, 24, 0.8, ramp('#3c98c0', '#a0f0ff', '#ffffff'));
    raster.box(31, 11, 2, 3, rgb('#1c3c64')).box(35, 11, 2, 3, rgb('#1c3c64'));
    drawCrescentIcon(raster, 17, 27, -0.78, 1.5, NIGHT_STEEL);
    paintGlow(raster, 33, 11, 11, '#e0ffff', 0.5);
    drawSpark(raster, 9, 11, 2, rgb('#e8d8ff'));
  },
  // Độn Ảnh: áo choàng đang tan thành khói
  raster => {
    paintBackdrop(raster, ['#8a68c8', '#443074', '#1e1238', '#0c0618'], CENTER, 16, 32);
    drawHood(raster, CENTER, 18, 11, '#d8a0ff');
    for (const [x, y, size] of [
      [5, 34, 5],
      [12, 39, 6],
      [21, 41, 6],
      [31, 39, 6],
      [39, 34, 5],
      [35, 27, 3],
      [8, 26, 3],
    ]) {
      raster.beginPart().ellipse(x, y, size, size * 0.8, ramp('#2c1c4c', '#543c8c', '#9478d4'));
    }
    for (const [x, y] of [
      [38, 18],
      [41, 12],
      [5, 17],
      [36, 7],
      [9, 9],
    ]) {
      raster.box(x, y, 2, 2, rgb('#7858b8'));
    }
    paintGlow(raster, CENTER, 18, 9, '#c890ff', 0.3);
  },
  // Nguyệt Nha Vũ: hai lưỡi ở hai đầu xích quay thành vòng trăng
  raster => {
    paintBackdrop(raster, ['#a07ce0', '#4c3090', '#221444', '#0c0820'], CENTER, CENTER, 31);
    drawArc(raster, CENTER, CENTER, 19, 19, 2.9, 5.2, 3.4, MOON);
    drawArc(raster, CENTER, CENTER, 19, 19, -0.24, 2.06, 3.4, MOON);
    drawChainLine(raster, 12, 22, 32, 22);
    raster.beginPart().ellipse(CENTER, CENTER, 3.4, 3.4, ramp('#5a4a78', '#a898cc', '#ffffff'));
    drawCrescentIcon(raster, 31, 22, 0, 1.05, NIGHT_STEEL);
    drawCrescentIcon(raster, 13, 22, Math.PI, 1.05, NIGHT_STEEL);
    paintGlow(raster, 13, 9, 9, '#ffffff', 0.5);
    for (let k = 0; k < 5; k++) {
      const angle = (k / 5) * TAU + 0.5;
      drawSpark(raster, CENTER + Math.cos(angle) * 20, CENTER + Math.sin(angle) * 19, 1, rgb('#e0ccff'));
    }
  },
  // Di Hình Hoán Vị: bóng mờ bên này, người thật đã ở bên kia
  raster => {
    paintBackdrop(raster, ['#c0a0f0', '#5c3c9c', '#281848', '#100a20'], 30, 18, 36);
    drawHood(raster, 11, 17, 7, '#b8a0e0', ramp('#4c3880', '#6c54a8', '#9880d0'));
    raster.beginPart().ellipse(11, 36, 11, 3.4, ramp('#140a26', '#24143e', '#6c48b8'));
    drawArc(raster, CENTER, 21, 15, 15, -2.7, -0.5, 2.6, MOON);
    raster.beginPart().polygon([33, 9, 39, 15, 31, 17], MOON, 1);
    raster.beginPart().ellipse(31, 38, 13, 4, ramp('#0c0618', '#180c2c', '#8058d0'));
    drawHood(raster, 31, 23, 8.4, '#ff5c80');
    drawCrescentIcon(raster, 24, 34, 2.8, 1.2, NIGHT_STEEL);
    paintGlow(raster, 31, 22, 9, '#e0c0ff', 0.25);
  },
  // Tỏa Hồn Liên: hai sợi xích chéo siết lấy một đốm hồn
  raster => {
    paintBackdrop(raster, ['#a484e0', '#4c3488', '#201440', '#0c081c'], CENTER, CENTER, 32);
    raster.beginPart().ellipse(CENTER, 39, 20, 4.4, ramp('#0e061c', '#1c1034', '#7c54cc'));
    raster
      .beginPart()
      .polygon([CENTER, 6, 29, 17, 31, 26, 27, 33, 17, 33, 13, 26, 15, 17], ramp('#2c84b0', '#8ce4fc', '#f0ffff'), 3);
    raster.box(18, 21, 3, 4, rgb('#143454')).box(24, 21, 3, 4, rgb('#143454')).box(20, 28, 5, 2, rgb('#143454'));
    paintGlow(raster, CENTER, 20, 12, '#ffffff', 0.35);
    drawChainLine(raster, 1, 7, 43, 38);
    drawChainLine(raster, 43, 7, 1, 38);
    raster.beginPart().ellipse(CENTER, 22.5, 4.4, 4.4, ramp('#5a4a78', '#b0a0d0', '#ffffff'));
    raster.box(CENTER - 1, 21, 2, 4, rgb('#1c1030'));
  },
  // Vô Thường Đoạt Mệnh: mặt trắng mũ cao, lưỡi hái lớn kề trước ngực
  raster => {
    paintBackdrop(raster, ['#e0c0ff', '#7c4cc0', '#301858', '#100820'], 20, 18, 36);
    paintRays(raster, 20, 20, 13, '#f0e0ff', 0.17);
    raster.beginPart().polygon([4, 44, 9, 30, 20, 26, 31, 30, 37, 44], CLOAK, 3);
    raster.beginPart().polygon([12, 15, 14, 0, 26, 0, 28, 15], PALE, 2.4);
    raster.box(11, 13, 19, 3, rgb('#5c38a8')).line(20, 2, 20, 9, rgb('#5c38a8'), 3);
    raster.beginPart().ellipse(20, 21, 7.6, 7.4, PALE);
    raster.beginPart().capsule(12, 17, 2.4, 10, 32, 1.4, CLOAK).capsule(28, 17, 2.4, 30, 32, 1.4, CLOAK);
    raster
      .box(15, 19, 4, 2, rgb('#c01c48'))
      .box(22, 19, 4, 2, rgb('#c01c48'))
      .box(19, 25, 3, 9, rgb('#d83058'))
      .line(19, 25, 19, 32, rgb('#ff90a4'));
    drawScythe(raster);
    paintGlow(raster, 38, 19, 9, '#ffffff', 0.5);
  },
];
