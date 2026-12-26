import { darkenRamp, ramp, rgb } from '../drawing/colors';
import type { Ramp } from '../drawing/colors';
import { cosTurn, lerp, sinTurn } from '../drawing/math';
import { WHITE } from '../drawing/palette';
import type { MobArt } from './mob-art';

export const vanHac: MobArt = {
  w: 72,
  h: 62,
  walkDuration: 0.7,
  flies: true,
  dissolveColor: '#d8f0ff',
  draw: (raster, pose, centerX, groundY) => {
    const wh = ramp('#b4c4da', '#eaf1f8', '#ffffff');
    const bk = ramp('#1c2030', '#343a50', '#565e78');
    const lg = ramp('#94402f', '#cc6450', '#e88c74');
    const f = pose.wind ? -0.9 + sinTurn(pose.time * 3) * 0.08 : pose.act ? 0.35 : cosTurn(pose.stride);
    const x = centerX - 4 + pose.act * 3 - pose.hurt * 2;
    const y = groundY - 17 - cosTurn(pose.stride + 0.1) * (pose.wind || pose.act ? 0 : 2) - pose.wind * 3;
    const wing = (d: number, ramp: Ramp) => {
      const s: [number, number] = [x + d, y - 2];
      const e: [number, number] = [x - 5 + d, y - 5 + f * 10];
      const t: [number, number] = [x - 17 + d, y - 3 + f * 21];
      raster.beginPart();
      for (let k = 0; k < 5; k++) {
        const q = k / 4;
        const a: [number, number] = [lerp(e[0], t[0], q), lerp(e[1], t[1], q)];
        raster.polygon(
          [a[0] + 3, a[1], a[0] - 2, a[1] - 0.6 * Math.sign(f || 1), a[0] - 8 + q * 3, a[1] + 7 - q * 3 + f * 2.4],
          bk,
          0.6,
        );
      }
      raster
        .beginPart()
        .polygon([s[0] + 6, s[1], ...e, ...t, t[0] + 1, t[1] + 3, e[0] - 1, e[1] + 7, s[0] - 6, s[1] + 4], ramp, 0.8)
        .line(...s, ...e, WHITE)
        .line(...e, ...t, WHITE);
    };
    wing(3, darkenRamp(wh, 0.86));
    raster.beginPart();
    for (const o of [0, 2.6]) {
      const a = 2.6 - pose.act * 1.2 + sinTurn(pose.stride + o * 0.1) * 0.08;
      raster.capsule(x - 6 + o, y + 3, 0.7, x - 6 + o + Math.cos(a) * 13, y + 3 + Math.sin(a) * 13, 0.55, lg);
    }
    raster.beginPart().polygon([x - 7, y - 2, x - 18, y + 1 + f, x - 16, y + 4 + f, x - 7, y + 3], bk);
    raster.beginPart().ellipse(x - 1, y, 9, 5, wh, -0.12);
    const hx = x + 14 + pose.act * 8 - pose.wind * 6;
    const hy = y - 11 + pose.act * 13 - pose.wind * 3 + pose.breath * 0.5;
    raster.beginPart();
    let px = x + 6;
    let py = y - 1;
    for (let i = 1; i <= 6; i++) {
      const q = i / 6;
      const nx = (1 - q) ** 2 * (x + 6) + 2 * q * (1 - q) * (x + 14 - pose.wind * 3) + q * q * hx;
      const ny = (1 - q) ** 2 * (y - 1) + 2 * q * (1 - q) * (y - 1 + pose.wind * 3) + q * q * hy;
      raster.capsule(px, py, lerp(3, 1.5, q), nx, ny, lerp(3, 1.5, q), i > 4 ? bk : wh);
      px = nx;
      py = ny;
    }
    raster.beginPart().ellipse(hx + 0.6, hy, 3.2, 2.8, wh);
    raster.box(hx - 1, hy - 3.4, 4, 2, rgb('#e04848'));
    const op = pose.act > 0.05 ? 1 : 0;
    raster
      .beginPart()
      .capsule(hx + 3, hy + 0.4 - op, 1, hx + 10, hy + 1.4 - op * 1.6, 0.4, ramp('#a87a30', '#deae54', '#ffe09a'));
    if (op) {
      raster.capsule(hx + 3, hy + 1.6, 0.8, hx + 9, hy + 3.6, 0.4, ramp('#a87a30', '#deae54', '#ffe09a'));
    }
    raster.box(hx + 1, hy - 0.6, 1, 2, rgb(pose.wind || pose.act ? '#ff3040' : '#a01c30'));
    wing(-1, wh);
  },
};
