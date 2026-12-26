import { ramp, rgb } from '../drawing/colors';
import { pulse, sinTurn } from '../drawing/math';
import { INK, WHITE } from '../drawing/palette';
import type { MobArt } from './mob-art';
import { drawTail } from './mob-parts';

export const linhThu: MobArt = {
  w: 48,
  h: 34,
  walkDuration: 0.42,
  dissolveColor: '#8ae8ff',
  draw: (raster, pose, centerX, groundY) => {
    const fur = ramp('#665a74', '#93849f', '#bcb0c6');
    const belly = ramp('#a89cb0', '#d2c6d8', '#ece4f0');
    const pink = ramp('#b87868', '#e0a494', '#f4c8bc');
    const hop = pose.strideStrength * Math.max(0, sinTurn(pose.stride)) * 4;
    const x = centerX - 2 - pose.wind * 4 + pulse(pose.act * 1.3) * 8 - pose.hurt * 3;
    const y = groundY - 7 - hop + pose.wind * 1.5 + pose.breath * 0.4;
    const st = pose.strideStrength * sinTurn(pose.stride + 0.1) * 4;
    drawTail(
      raster,
      x - 7,
      y + 2,
      Math.PI + 0.25 - pose.wind * 0.6,
      7,
      2,
      1,
      0.55,
      pink,
      i => sinTurn(pose.time + i * 0.1 + pose.stride) * 0.24 - 0.12,
    );
    raster
      .beginPart()
      .ellipse(x - 4 - st * 0.7, groundY - 1 - hop * 0.7, 3, 1.4, pink)
      .beginPart()
      .ellipse(x + 5 + st * 0.6, groundY - 1 - hop * 0.4, 2.2, 1.2, pink);
    raster
      .beginPart()
      .ellipse(x - 1, y, 8.6, 6 - pose.wind * 0.6, fur, -0.12 - hop * 0.03)
      .ellipse(x + 0.5, y + 2.6, 6, 3, belly);
    raster
      .beginPart()
      .capsule(x - 4, y - 5, 1.1, x - 6, y - 9.5, 0.4, ramp('#4aa8d8', '#8ae8ff', '#ffffff'))
      .capsule(x - 1, y - 5.6, 1.2, x - 1, y - 11 - pose.wind, 0.4, ramp('#4aa8d8', '#8ae8ff', '#ffffff'));
    const hx = x + 7.5 + pose.wind * 0.5;
    const hy = y - 2.5 + pose.breath * 0.3 + pose.wind;
    const e = pose.time > 0.4 && pose.time < 0.5 ? 1 : 0;
    raster
      .beginPart()
      .ellipse(hx - 3, hy - 5 - e, 2.4, 3.2, fur, -0.3)
      .ellipse(hx - 3, hy - 4.6 - e, 1.3, 2, pink, -0.3);
    raster
      .beginPart()
      .ellipse(hx, hy, 5.2, 4.4, fur, 0.15)
      .ellipse(hx + 2.6, hy + 1.5, 3, 2.2, belly);
    raster
      .beginPart()
      .ellipse(hx + 0.6, hy - 5, 2.2, 3, fur, 0.15)
      .ellipse(hx + 0.7, hy - 4.6, 1.1, 1.8, pink, 0.15);
    if (pose.hurt) {
      raster.line(hx + 1, hy - 1, hx + 3, hy + 1, INK).line(hx + 3, hy - 1, hx + 1, hy + 1, INK);
    } else {
      raster.box(hx + 1, hy - 1.6, 2, 3, INK).dot(hx + 1, hy - 1.6, WHITE);
    }
    raster.dot(hx + 5.4, hy + 0.6, rgb('#e07a78'));
    if (pose.act > 0.1 && pose.act < 0.7) {
      raster.box(hx + 3, hy + 3, 2, 1, WHITE);
    }
    if (pose.wind) {
      raster.line(hx, hy - 3.4, hx + 3, hy - 2.4, INK);
    }
  },
};
