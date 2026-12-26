import type { ClassId } from '@ctl/shared';
import { ramp, rgb } from '../drawing/colors';
import type { Ramp } from '../drawing/colors';
import { TAU } from '../drawing/math';
import { Raster } from '../drawing/raster';
import {
  CENTER,
  drawArc,
  drawRing,
  drawSpark,
  drawSword,
  ICON_SIZE,
  ICON_STEEL,
  paintBackdrop,
  paintGlow,
  paintRays,
} from './skill-icon-kit';
import type { IconPainter } from './skill-icon-kit';

/** Bị động: huy hiệu tròn trên nền tối để phân biệt với chiêu bấm. */
function drawBadge(raster: Raster, colors: string[], rim: Ramp) {
  paintBackdrop(raster, ['#3a2c30', '#261c24', '#17121c'], CENTER, CENTER, 30);
  raster.beginPart().ellipse(CENTER, CENTER, 19.4, 19.4, rim);
  raster.ellipse(CENTER, CENTER, 17, 17, [rgb('#1a1220'), rgb('#1a1220'), rgb('#1a1220')]);
  const inside = new Raster(ICON_SIZE, ICON_SIZE);
  paintBackdrop(inside, colors, CENTER, CENTER, 18);
  for (let y = 0; y < ICON_SIZE; y++) {
    for (let x = 0; x < ICON_SIZE; x++) {
      if (Math.hypot(x - CENTER, y - CENTER) < 15.8) {
        raster.pixels[y * ICON_SIZE + x] = inside.pixels[y * ICON_SIZE + x];
      }
    }
  }
  for (let k = 0; k < 8; k++) {
    const angle = (k / 8) * TAU;
    raster.box(CENTER + Math.cos(angle) * 18 - 0.5, CENTER + Math.sin(angle) * 18 - 0.5, 2, 2, rim[2]);
  }
}

const BRONZE = ramp('#6a4220', '#c08a40', '#ffe09a');

const SILVER = ramp('#4c5870', '#98a8c0', '#f0f8ff');

export const PASSIVE_SKILL_ICONS: Record<ClassId, IconPainter[]> = {
  kiem: [
    // Kiếm Tâm Thông Minh: con mắt sáng, đồng tử là mũi kiếm
    raster => {
      drawBadge(raster, ['#6cd0f0', '#2a6a9c', '#122c50'], BRONZE);
      paintRays(raster, CENTER, CENTER, 12, '#d8faff', 0.14);
      raster
        .beginPart()
        .polygon(
          [7, CENTER, 14, 14, 22, 11.4, 30, 14, 37, CENTER, 30, 30, 22, 32.6, 14, 30],
          ramp('#a8c0d4', '#f0f8ff', '#ffffff'),
          2,
        );
      raster.beginPart().ellipse(CENTER, CENTER, 8.4, 8.4, ramp('#1c58a0', '#3aa0e8', '#a8f0ff'));
      raster.ellipse(CENTER, CENTER, 5.4, 5.4, [rgb('#0c1c3c'), rgb('#0c1c3c'), rgb('#0c1c3c')]);
      drawSword(raster, CENTER, 14, CENTER, 33, 1.7, ICON_STEEL);
      raster
        .line(8, CENTER - 1, 15, 14, rgb('#2a1a28'), 2)
        .line(15, 13, 22, 10.6, rgb('#2a1a28'), 2)
        .line(22, 10.6, 30, 13, rgb('#2a1a28'), 2)
        .line(30, 13, 36, CENTER - 1, rgb('#2a1a28'), 2);
      paintGlow(raster, 18, 18, 5, '#ffffff', 0.8);
    },
    // Thiết Cốt: nắm đấm sắt
    raster => {
      drawBadge(raster, ['#f0a060', '#94402c', '#3a1424'], SILVER);
      paintRays(raster, CENTER, 24, 10, '#ffe0a8', 0.18);
      const s = ramp('#3c4a60', '#8496b0', '#e8f4ff');
      raster.beginPart().polygon([14, 30, 30, 30, 32, 38, 12, 38], BRONZE, 2);
      raster.beginPart().polygon([11, 19, 31, 17, 33, 30, 13, 32], s, 3);
      for (let k = 0; k < 4; k++) {
        raster.beginPart().capsule(13.4 + k * 5, 14, 2.7, 13.8 + k * 5, 21, 2.7, s);
        raster.line(12 + k * 5, 12.6, 14 + k * 5, 12.2, s[2]);
      }
      raster.beginPart().capsule(12, 25, 2.8, 24, 26, 2.8, s);
      raster.line(13, 24, 22, 25, s[2]);
      for (const x of [16, 22, 28]) {
        raster.box(x, 34, 2, 2, BRONZE[2]);
      }
      paintGlow(raster, 15, 13, 7, '#ffffff', 0.55);
      drawSpark(raster, 33, 12, 2, rgb('#fff0c0'));
    },
  ],
  phap: [
    // Tụ Linh: đài sen hút linh khí
    raster => {
      drawBadge(raster, ['#90f0e0', '#2a8c90', '#10364c'], BRONZE);
      for (let k = 0; k < 3; k++) {
        drawArc(
          raster,
          CENTER,
          17,
          13 - k * 3,
          12 - k * 3,
          k * 2.1,
          k * 2.1 + 2.4,
          1.3,
          ramp('#2a9c98', '#8cf4e4', '#ffffff'),
        );
      }
      raster.beginPart().ellipse(CENTER, 17, 5, 5, ramp('#1c8ab0', '#6ae8ff', '#ffffff'));
      paintGlow(raster, CENTER, 17, 11, '#e8ffff', 0.6);
      const p = ramp('#c04a8c', '#ff9ac8', '#fff0f8');
      for (const [a, l] of [
        [-2.7, 11],
        [-0.44, 11],
        [-2.2, 11.4],
        [-0.94, 11.4],
        [-1.57, 10.6],
      ]) {
        const c = Math.cos(a);
        const s = Math.sin(a);
        raster
          .beginPart()
          .polygon(
            [
              CENTER,
              35,
              CENTER + c * l * 0.5 - s * 3,
              35 + s * l * 0.5 + c * 3,
              CENTER + c * l,
              35 + s * l,
              CENTER + c * l * 0.5 + s * 3,
              35 + s * l * 0.5 - c * 3,
            ],
            p,
            1.2,
          );
      }
      raster.beginPart().ellipse(CENTER, 35.4, 9, 1.8, ramp('#1c6a50', '#3aa878', '#a0f0c0'));
    },
    // Nguyên Thần: thần hồn ngồi thiền
    raster => {
      drawBadge(raster, ['#ffe9a8', '#a058c8', '#2c1458'], SILVER);
      paintRays(raster, CENTER, 19, 14, '#fff4c8', 0.2);
      drawRing(raster, CENTER, 15, 9, 9, '#ffe9a0');
      drawRing(raster, CENTER, 15, 11, 11, '#ffe9a0', 0.6, 5);
      const o = ramp('#8a78d8', '#e4dcff', '#ffffff');
      raster.beginPart().ellipse(CENTER, 34, 13, 3, ramp('#4a2a80', '#8a5ac8', '#d0a8ff'));
      raster
        .beginPart()
        .capsule(CENTER - 9, 32, 2.8, CENTER + 6, 33.4, 2.6, o)
        .capsule(CENTER + 9, 32, 2.8, CENTER - 6, 33.4, 2.6, o);
      raster.beginPart().polygon([CENTER - 5.6, 21, CENTER + 5.6, 21, CENTER + 4.6, 32, CENTER - 4.6, 32], o, 1.8);
      raster
        .beginPart()
        .capsule(CENTER - 5.4, 22, 1.9, CENTER - 8.6, 28, 1.7, o)
        .capsule(CENTER - 8.6, 28, 1.6, CENTER - 3, 30, 1.4, o);
      raster
        .beginPart()
        .capsule(CENTER + 5.4, 22, 1.9, CENTER + 8.6, 28, 1.7, o)
        .capsule(CENTER + 8.6, 28, 1.6, CENTER + 3, 30, 1.4, o);
      raster.beginPart().ellipse(CENTER, 15, 4.6, 5, o).ellipse(CENTER, 9.4, 2.2, 2, o);
      raster.box(CENTER - 0.5, 13, 1, 2, rgb('#ff5a86'));
      raster.ellipse(CENTER, 26, 2.2, 2.2, ramp('#ffb040', '#ffe070', '#ffffff'));
      paintGlow(raster, CENTER, 26, 8, '#fff0a0', 0.55);
    },
  ],
};
