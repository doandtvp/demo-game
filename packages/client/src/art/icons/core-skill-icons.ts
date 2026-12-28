/** Biểu tượng thần thông Kim Đan, mỗi phái một hình. Nền sáng vàng hơn chiêu thường để nhìn là biết chiêu lớn. */
import type { ClassId } from '@ctl/shared';
import { ramp, rgb } from '../drawing/colors';
import type { Ramp } from '../drawing/colors';
import { TAU } from '../drawing/math';
import { WHITE } from '../drawing/palette';
import type { Raster } from '../drawing/raster';
import { drawHood } from './crescent-skill-icons';
import {
  CENTER,
  drawArc,
  drawArrow,
  drawCrescentIcon,
  drawRing,
  drawSpark,
  drawSword,
  ICON_GOLD,
  paintBackdrop,
  paintGlow,
  paintRays,
} from './skill-icon-kit';
import type { IconPainter } from './skill-icon-kit';

const CORE_GOLD: Ramp = ramp('#d88a24', '#ffd860', '#fffbe0');

/** Viên kim đan có vân mây. */
function drawCore(raster: Raster, x: number, y: number, radius: number) {
  raster.beginPart().ellipse(x, y, radius, radius, CORE_GOLD);
  drawArc(raster, x, y, radius * 0.6, radius * 0.6, 0.4, 3.4, radius * 0.24, ramp('#a85c14', '#d8902c', '#ffe48a'));
  paintGlow(raster, x - radius * 0.3, y - radius * 0.4, radius * 1.1, '#ffffff', 0.7);
}

function drawFlame(raster: Raster, x: number, y: number, size: number, colors: Ramp) {
  raster
    .beginPart()
    .polygon(
      [
        x,
        y - size * 1.5,
        x + size * 0.8,
        y - size * 0.3,
        x + size * 0.6,
        y + size * 0.6,
        x,
        y + size,
        x - size * 0.6,
        y + size * 0.6,
        x - size * 0.8,
        y - size * 0.2,
      ],
      colors,
      size * 0.4,
    );
}

export const CORE_SKILL_ICONS: Record<ClassId, IconPainter> = {
  // kim đan hóa kiếm lớn chém dọc
  kiem(raster) {
    paintBackdrop(raster, ['#fff0a0', '#e09a34', '#7c3a24', '#28122c'], CENTER, 12, 38);
    paintRays(raster, CENTER, 11, 12, '#fffbe0', 0.28);
    drawSword(raster, CENTER, 1, CENTER, 42, 5.4, CORE_GOLD, ramp('#8c2c3c', '#e85a5c', '#ffc0a8'));
    drawCore(raster, CENTER, 11, 6.6);
    paintGlow(raster, CENTER, 41, 11, '#ffffff', 0.8);
    drawArc(raster, CENTER, 40, 17, 4.4, 3.3, 6.1, 2, CORE_GOLD);
  },
  // năm viên năm hệ xoay quanh kim đan
  phap(raster) {
    paintBackdrop(raster, ['#fff4c0', '#9a6ae0', '#38226c', '#120a2c'], CENTER, CENTER, 32);
    drawRing(raster, CENTER, CENTER, 15, 15, '#fff0c0', 0.9);
    const orbs: Ramp[] = [
      ramp('#b88a34', '#f8e8b0', '#ffffff'),
      ramp('#2c6cc8', '#6cc0ff', '#e4faff'),
      ramp('#2c8c40', '#7ce060', '#f0ffc8'),
      ramp('#c0301c', '#ff7a38', '#ffe890'),
      ramp('#6c4a34', '#c89868', '#fff0d0'),
    ];
    orbs.forEach((colors, i) => {
      const angle = (i / orbs.length) * TAU - Math.PI / 2;
      const [x, y] = [CENTER + Math.cos(angle) * 14.6, CENTER + Math.sin(angle) * 14.6];
      paintGlow(raster, x, y, 8, '#ffffff', 0.4);
      raster.beginPart().ellipse(x, y, 5, 5, colors);
      raster.box(x - 2, y - 3, 2, 1, WHITE);
    });
    drawCore(raster, CENTER, CENTER, 5.6);
  },
  // tượng kim cang ngồi thiền trong hào quang nứt sáng
  the(raster) {
    paintBackdrop(raster, ['#fff0a0', '#e08a2c', '#80301c', '#2c0e18'], CENTER, 20, 32);
    paintRays(raster, CENTER, 20, 16, '#fffbe0', 0.32);
    drawRing(raster, CENTER, 17, 15, 15, '#fff8d0', 0.95);
    raster.beginPart().polygon([7, 41, 11, 31, 33, 31, 37, 41], CORE_GOLD, 3);
    raster.beginPart().polygon([12, 33, 10, 21, 17, 17, 27, 17, 34, 21, 32, 33], CORE_GOLD, 3);
    raster.beginPart().capsule(11, 23, 3, 17, 31, 2.6, CORE_GOLD).capsule(17, 31, 2.6, 21, 26, 2, CORE_GOLD);
    raster.beginPart().capsule(33, 23, 3, 27, 31, 2.6, CORE_GOLD).capsule(27, 31, 2.6, 23, 26, 2, CORE_GOLD);
    raster.beginPart().ellipse(CENTER, 11, 5.4, 6, CORE_GOLD).ellipse(CENTER, 4.6, 2.4, 2.2, CORE_GOLD);
    raster
      .box(18, 11, 3, 1, rgb('#7a3410'))
      .box(24, 11, 3, 1, rgb('#7a3410'))
      .box(CENTER - 1, 7, 2, 2, rgb('#e84838'));
    for (const [x, y] of [
      [5, 8],
      [38, 12],
      [40, 30],
    ]) {
      drawSpark(raster, x, y, 2, rgb('#fffbe0'));
    }
  },
  // chòm chín sao nối thành mũi tên
  cung(raster) {
    paintBackdrop(raster, ['#a8d0ff', '#3c5cc0', '#181c5c', '#080a24'], 32, 11, 44);
    const stars: [number, number][] = [
      [5, 39],
      [10, 30],
      [14, 37],
      [18, 27],
      [23, 31],
      [25, 19],
      [31, 23],
      [32, 12],
    ];
    stars.forEach(([x, y], i) => {
      const next = stars[i + 1];
      if (next) {
        raster.line(x, y, next[0], next[1], rgb('#a8c8ff', 0.6));
      }
    });
    drawArrow(raster, 6, 38, 39, 5, 8, CORE_GOLD);
    for (const [x, y] of stars) {
      drawSpark(raster, x, y, 2, rgb('#ffe890'));
    }
    paintGlow(raster, 37, 7, 13, '#fff8d8', 0.9);
    drawSpark(raster, 38, 6, 5, rgb('#ffffff'));
  },
  // phượng hoàng xòe cánh
  cam(raster) {
    paintBackdrop(raster, ['#fff0b0', '#f08a58', '#8c2850', '#280c30'], CENTER, 18, 34);
    paintRays(raster, CENTER, 18, 14, '#fff8d0', 0.26);
    const plume: Ramp = ramp('#c02850', '#ff8a4c', '#ffeca0');
    for (const side of [-1, 1]) {
      for (let k = 4; k >= 0; k--) {
        const angle = -1.15 + k * 0.4;
        const length = 20 - k * 1.6;
        const [x, y] = [CENTER + side * Math.cos(angle) * length, 21 + Math.sin(angle) * length];
        raster.beginPart().capsule(CENTER + side * 3, 21, 2.8, x, y, 1.5, plume);
      }
      raster.beginPart().capsule(CENTER + side, 30, 2, CENTER + side * 7, 42, 1.2, plume);
    }
    raster.beginPart().capsule(CENTER, 30, 2, CENTER, 43, 1.4, plume);
    raster.beginPart().ellipse(CENTER, 23, 4.6, 8, CORE_GOLD).ellipse(CENTER, 12.4, 3.6, 3.8, CORE_GOLD);
    for (const lean of [-3, 0, 3]) {
      raster.line(CENTER, 9, CENTER + lean, 3, rgb('#fff4b0'));
    }
    raster.box(CENTER - 2, 12, 1, 2, rgb('#4a1430')).box(CENTER + 1, 12, 1, 2, rgb('#4a1430'));
    paintGlow(raster, CENTER, 20, 11, '#ffffff', 0.35);
  },
  // người trùm mũ giữa vòng quỷ lửa
  anh(raster) {
    paintBackdrop(raster, ['#d0a8ff', '#6434b4', '#2a1054', '#0c041c'], CENTER, 22, 32);
    paintRays(raster, CENTER, 24, 10, '#f0e0ff', 0.14);
    const wisp: Ramp = ramp('#6a3cc8', '#c8a8ff', '#ffffff');
    for (const [x, y, size] of [
      [7, 13, 5],
      [37, 13, 5],
      [6, 31, 4.4],
      [38, 31, 4.4],
      [CENTER, 6, 4.6],
    ]) {
      drawFlame(raster, x, y, size, wisp);
      raster.box(x - 2, y, 1, 2, rgb('#1c0838')).box(x + 1, y, 1, 2, rgb('#1c0838'));
    }
    drawHood(raster, CENTER, 25, 8.4, '#ffd860');
    drawCrescentIcon(raster, 13, 38, Math.PI * 0.8, 0.8, ramp('#5a38a8', '#d8c0ff', '#ffffff'));
    drawCrescentIcon(raster, 31, 38, Math.PI * 0.2, 0.8, ramp('#5a38a8', '#d8c0ff', '#ffffff'));
    raster.beginPart().ellipse(CENTER, 37, 2.6, 2.6, ICON_GOLD);
  },
};
