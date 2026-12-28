import type { ClassId } from '@ctl/shared';
import { ramp, rgb } from '../drawing/colors';
import type { Ramp } from '../drawing/colors';
import { TAU } from '../drawing/math';
import { Raster } from '../drawing/raster';
import {
  CENTER,
  drawArc,
  drawRing,
  drawCrescentIcon,
  drawSpark,
  drawSword,
  ICON_SIZE,
  ICON_STEEL,
  paintBackdrop,
  paintGlow,
  paintRays,
} from './skill-icon-kit';
import type { IconPainter } from './skill-icon-kit';
import { drawHood } from './crescent-skill-icons';
import { drawLotus, drawNote, drawZither } from './zither-skill-icons';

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
  the: [
    // Huyền Cốt: khúc xương đen ánh kim bắt chéo
    raster => {
      drawBadge(raster, ['#d8a878', '#7c4430', '#301820'], SILVER);
      paintRays(raster, CENTER, CENTER, 10, '#ffe0b8', 0.16);
      const bone = ramp('#30384c', '#7888a4', '#e8f0fc');
      for (const side of [-1, 1]) {
        const [x0, y0, x1, y1] = [CENTER - side * 10, 32, CENTER + side * 10, 12];
        raster.beginPart().capsule(x0, y0, 2.4, x1, y1, 2.4, bone);
        for (const [x, y] of [
          [x0, y0],
          [x1, y1],
        ]) {
          raster
            .beginPart()
            .ellipse(x - 2, y + (y > CENTER ? 0 : 1), 2.8, 2.8, bone)
            .ellipse(x + 2, y + (y > CENTER ? 1 : 0), 2.8, 2.8, bone);
        }
        raster.line(x0 + side * 3, y0 - 4, x1 - side * 3, y1 + 3, bone[2]);
      }
      paintGlow(raster, CENTER, CENTER, 8, '#ffd090', 0.7);
      drawSpark(raster, CENTER, CENTER, 2, rgb('#fff4d0'));
    },
    // Huyết Nộ: giọt máu sôi trong lửa
    raster => {
      drawBadge(raster, ['#ff8a60', '#b02838', '#380c20'], BRONZE);
      paintRays(raster, CENTER, 25, 12, '#ffc890', 0.18);
      raster
        .beginPart()
        .polygon(
          [12, 33, 10, 22, 14, 25, 16, 13, 21, 20, 25, 8, 29, 20, 33, 15, 33, 33],
          ramp('#c83818', '#ff8830', '#ffe080'),
          2,
        );
      raster
        .beginPart()
        .polygon(
          [CENTER, 14, 28, 24, 29, 30, 25, 35, 19, 35, 15, 30, 16, 24],
          ramp('#780c20', '#e02840', '#ff8a90'),
          2.4,
        );
      raster.line(18, 27, 18, 31, rgb('#ffd0d0'), 2).box(20, 23, 2, 2, rgb('#ffffff'));
      paintGlow(raster, CENTER, 16, 7, '#fff0c0', 0.55);
    },
  ],
  cung: [
    // Ưng Nhãn: mắt chim ưng
    raster => {
      drawBadge(raster, ['#f0d080', '#8c6030', '#2c1c20'], BRONZE);
      const feather = ramp('#4c2c20', '#8c5c38', '#d8a868');
      raster.beginPart().polygon([7, 20, 18, 9, 34, 11, 37, 20, 30, 17, 18, 18], feather, 2);
      raster.beginPart().polygon([8, 26, 16, 32, 28, 33, 35, 27, 28, 28, 18, 28], feather, 2);
      raster
        .beginPart()
        .polygon([9, 23, 17, 17, 28, 17, 36, 22, 28, 28, 17, 28], ramp('#e0b040', '#ffe070', '#fffbd0'), 1.6);
      raster.beginPart().ellipse(CENTER + 1, 22.4, 5.4, 5.4, ramp('#c06018', '#ff9c30', '#ffe080'));
      raster.beginPart().ellipse(CENTER + 1, 22.4, 2.6, 3.2, ramp('#140c14', '#241820', '#3c2c30'));
      raster.box(CENTER + 2, 19.6, 2, 2, rgb('#ffffff')).line(8, 20, 36, 18, rgb('#2c1814'), 2);
      paintGlow(raster, CENTER + 3, 20, 6, '#ffffff', 0.5);
    },
    // Phong Thể: chiếc lông vũ trong gió xoáy
    raster => {
      drawBadge(raster, ['#a8f8d8', '#2c8c88', '#0c3444'], SILVER);
      for (let k = 0; k < 3; k++) {
        const radius = 14 - k * 3.4;
        const from = k * 2 + 0.4;
        drawArc(
          raster,
          CENTER,
          CENTER,
          radius,
          radius * 0.9,
          from,
          from + 2.6,
          1.6,
          ramp('#2c9484', '#a0f4d8', '#ffffff'),
        );
      }
      const plume = ramp('#88b8c0', '#e8fcf8', '#ffffff');
      raster.beginPart().polygon([13, 33, 14, 22, 20, 13, 32, 9, 31, 18, 25, 26, 17, 31], plume, 2);
      raster
        .line(11, 35, 30, 11, rgb('#4c8c94'))
        .line(17, 26, 15, 22, rgb('#5c9ca0'))
        .line(22, 20, 20, 15, rgb('#5c9ca0'));
      paintGlow(raster, 28, 13, 8, '#ffffff', 0.55);
    },
  ],
  cam: [
    // Tri Âm: cây đàn dưới trăng, một nốt nhạc bay lên
    raster => {
      drawBadge(raster, ['#ffd0e0', '#b04c88', '#3c1848'], BRONZE);
      raster.beginPart().ellipse(27, 16, 7.4, 7.4, ramp('#e0b870', '#fff4cc', '#ffffff'));
      paintGlow(raster, 27, 16, 12, '#ffffff', 0.5);
      drawZither(raster, 8, 32, 36, 25, 4);
      drawNote(raster, 14, 22, 3.2);
    },
    // Thanh Tâm: sen trên mặt hồ lặng
    raster => {
      drawBadge(raster, ['#c8f4ff', '#4c94b8', '#143454'], SILVER);
      for (const width of [6, 10, 14]) {
        drawRing(raster, CENTER, 31, width, width * 0.26, '#d8f8ff');
      }
      drawLotus(raster, CENTER, 30, 15);
      paintGlow(raster, CENTER, 21, 8, '#ffffff', 0.5);
    },
  ],
  anh: [
    // Vô Ảnh Tâm: người trùm mũ dưới trăng khuyết, không để lại bóng
    raster => {
      drawBadge(raster, ['#d8c4ff', '#5c44a4', '#1c1240'], SILVER);
      drawArc(raster, CENTER, 21, 11.4, 11.4, 2.4, 7, 4, ramp('#a884e8', '#f0e4ff', '#ffffff'));
      drawHood(raster, CENTER, 24, 6.4, '#e0b0ff');
      paintGlow(raster, 13, 15, 7, '#ffffff', 0.5);
    },
    // Sát Ý: con mắt đỏ khép hờ trên lưỡi nguyệt nha
    raster => {
      drawBadge(raster, ['#c02850', '#580c30', '#1c0418'], BRONZE);
      paintRays(raster, CENTER, CENTER, 12, '#ff90a8', 0.16);
      raster
        .beginPart()
        .polygon([8, 22, 15, 17, 28, 17, 36, 22, 28, 27, 15, 27], ramp('#c8a8b8', '#fff0f4', '#ffffff'), 1.6);
      raster.beginPart().ellipse(CENTER, 22, 5, 5, ramp('#900c30', '#f0305c', '#ff9cac'));
      raster.beginPart().ellipse(CENTER, 22, 1.6, 4.6, ramp('#12040c', '#1c0814', '#2c1020'));
      raster.line(7, 21, 22, 14, rgb('#1c0814'), 3).line(22, 14, 37, 21, rgb('#1c0814'), 3);
      drawCrescentIcon(raster, CENTER, 28, Math.PI / 2, 1.05, ramp('#d8607c', '#6c1030', '#ffe8f0'));
      paintGlow(raster, CENTER, 21, 7, '#ff6080', 0.4);
    },
  ],
};
