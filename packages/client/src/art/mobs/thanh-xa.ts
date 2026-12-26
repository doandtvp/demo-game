import { ramp, rgb } from '../drawing/colors';
import { lerp, pulse, sinTurn } from '../drawing/math';
import { INK, WHITE } from '../drawing/palette';
import type { MobArt } from './mob-art';

export const thanhXa: MobArt = {
  w: 66,
  h: 46,
  walkDuration: 0.7,
  dissolveColor: '#c6ff5a',
  draw: (raster, pose, centerX, groundY) => {
    const sk = ramp('#24705e', '#3da58a', '#7ed8b4');
    const bl = ramp('#98c89c', '#cdf0c4', '#f0ffe4');
    const segments = 13;
    const pts: [number, number][] = [];
    const str = pulse(pose.act * 1.4);
    const x0 = centerX - 24 + pose.wind * 5;
    raster.beginPart();
    for (let i = 0; i <= segments; i++) {
      const q = i / segments;
      pts.push([
        x0 + q * (30 - pose.wind * 8),
        groundY -
          3.4 -
          Math.max(0, sinTurn(q * 1.25 - pose.stride - pose.time * (1 - pose.strideStrength))) *
            (2.2 + pose.strideStrength * 1.6) *
            Math.sin(q * Math.PI) -
          pose.wind * 2,
      ]);
    }
    for (let i = 1; i <= segments; i++) {
      raster.capsule(
        ...pts[i - 1],
        lerp(0.6, 3.6, Math.min(1, (i - 1) / 6)),
        ...pts[i],
        lerp(0.6, 3.6, Math.min(1, i / 6)),
        sk,
      );
    }
    for (let i = 3; i < segments; i += 2) {
      raster.box(pts[i][0] - 1, pts[i][1] - 3, 2, 1, rgb('#1b5648'));
    }
    const [bx, by] = pts[segments];
    const hx = bx + 5 - pose.wind * 7 + str * 14 + pose.breath * 0.6 - pose.hurt * 5;
    const hy = groundY - 19 + pose.breath * 0.8 - pose.wind * 4 + str * 8 + pose.hurt * 2;
    const mx = bx + 5 - pose.wind * 2 + str * 3;
    const my = (by + hy) / 2;
    raster.beginPart();
    let px = bx;
    let py = by;
    for (let i = 1; i <= 7; i++) {
      const q = i / 7;
      const nx = (1 - q) ** 2 * bx + 2 * q * (1 - q) * (mx + 4) + q * q * hx;
      const ny = (1 - q) ** 2 * by + 2 * q * (1 - q) * my + q * q * hy;
      raster.capsule(px, py, lerp(3.6, 2.8, q), nx, ny, lerp(3.6, 2.8, q), sk);
      raster.line(px + 1.6, py + 0.8, nx + 1.6, ny + 0.8, bl[1], 2);
      px = nx;
      py = ny;
    }
    const hood = 3.4 + pose.wind * 3;
    raster.beginPart().polygon([hx - 2, hy + 7, hx - hood - 1.4, hy, hx - 2, hy - 4.4, hx + 2, hy + 1], sk);
    raster.beginPart().ellipse(hx + 1.4, hy - 1, 5.6, 3.9, sk, -0.05 + pose.wind * -0.35);
    raster
      .beginPart()
      .polygon([hx - 1, hy - 4, hx + 1, hy - 9 - pose.wind, hx + 2.6, hy - 4], ramp('#b8402c', '#e86848', '#ffa888'));
    if (pose.act > 0.05 && pose.act < 0.75) {
      raster
        .beginPart()
        .polygon([hx + 2, hy + 1, hx + 8, hy + 5, hx + 2, hy + 4], sk)
        .polygon([hx + 2, hy, hx + 7, hy - 1, hx + 7, hy + 3], ramp('#8a2438', '#c04058', '#e07080'));
      raster.line(hx + 6, hy, hx + 6, hy + 2.4, WHITE);
    } else if (pose.time % 0.5 > 0.32 && !pose.wind) {
      raster
        .line(hx + 6, hy + 0.6, hx + 10, hy + 0.6 + sinTurn(pose.time * 6), rgb('#ff5a6a'))
        .dot(hx + 11, hy - 0.4, rgb('#ff5a6a'));
    }
    if (pose.wind) {
      raster.ellipse(hx + 5.6, hy + 1.6, 1 + pose.wind * 2.2, 1 + pose.wind * 2, ramp('#7ac83a', '#b8f05a', '#f0ffb0'));
    }
    raster
      .box(hx + 1.6, hy - 2.6, 2, 2, rgb('#ffe870'))
      .dot(hx + 2.6, hy - 2, INK)
      .line(hx + 0.6, hy - 4, hx + 4, hy - 3, sk[0]);
  },
};
