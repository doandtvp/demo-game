import { darkenRamp, ramp, rgb } from '../drawing/colors';
import type { Ramp } from '../drawing/colors';
import { clamp01, lerp, pulse, sinTurn, smooth } from '../drawing/math';
import { GOLD, INK, PINK } from '../drawing/palette';
import type { MobArt } from './mob-art';
import { drawLimb, footStep } from './mob-parts';

export const trucYeu: MobArt = {
  w: 72,
  h: 64,
  walkDuration: 0.6,
  dissolveColor: '#c8ff8a',
  draw: (raster, pose, centerX, groundY) => {
    const isLeader = pose.isLeader;
    const bam = isLeader ? ramp('#5a4a8a', '#8a72bc', '#c8b0ec') : ramp('#4f8a3c', '#7cb858', '#b8e088');
    const jt = isLeader ? GOLD : ramp('#33602a', '#4f8240', '#7cae5c');
    const lf = isLeader ? ramp('#2a7a6a', '#4cc098', '#b0f4d0') : ramp('#3f8a38', '#68b84e', '#a8e078');
    const x = centerX - pose.wind * 3 + pulse(pose.act * 1.2) * 5 - pose.hurt * 3;
    const sw =
      pose.breath * 0.02 +
      pose.strideStrength * sinTurn(pose.stride) * 0.05 -
      pose.wind * 0.18 +
      pulse(pose.act) * 0.24 -
      pose.hurt * 0.25;
    const y0 = groundY - 10 - pose.strideStrength * Math.abs(sinTurn(pose.stride)) * 1.4;
    for (const [o, ramp] of [
      [0.5, darkenRamp(bam)],
      [0, bam],
    ] as const) {
      const [fx, fy] = footStep(x + (o ? 3 : -3), groundY - 1, pose.stride + o, pose.strideStrength * 5, 4);
      drawLimb(raster, x + (o ? 2.5 : -2.5), y0, fx, fy, -1, 1.9, 1.6, ramp);
      for (const d of [-2.4, 0, 2.6]) {
        raster.line(fx, fy, fx + d, fy + 1, jt[1]);
      }
    }
    const stalkPoint = (d: number, n = 0): [number, number] => {
      const a = -Math.PI / 2 + sw * (0.4 + d / 26);
      return [x + Math.cos(a) * d - Math.sin(a) * n, y0 + Math.sin(a) * d + Math.cos(a) * n];
    };
    const arm = (n: number, ang: number, ramp: Ramp, big: boolean) => {
      const s = stalkPoint(15, n);
      const e: [number, number] = [s[0] + Math.cos(ang) * 7, s[1] + Math.sin(ang) * 7];
      const a2 = ang + (big ? 0.35 : 0.5);
      const h: [number, number] = [e[0] + Math.cos(a2) * 7, e[1] + Math.sin(a2) * 7];
      raster
        .beginPart()
        .capsule(...s, 1.7, ...e, 1.5, ramp)
        .capsule(...e, 1.5, ...h, 1.2, ramp);
      raster.beginPart();
      for (const d of [-0.55, 0, 0.55]) {
        raster.polygon(
          [
            h[0] - Math.sin(a2 + d),
            h[1] + Math.cos(a2 + d),
            h[0] + Math.sin(a2 + d),
            h[1] - Math.cos(a2 + d),
            h[0] + Math.cos(a2 + d) * 6,
            h[1] + Math.sin(a2 + d) * 6,
          ],
          lf,
          0.6,
        );
      }
    };
    if (isLeader) {
      // tóc lá dài buông sau lưng
      for (let k = 0; k < 6; k++) {
        const b = stalkPoint(20, -2 - k * 0.6);
        const q = sinTurn(pose.time + k * 0.12) * 2 - pose.strideStrength * 3;
        raster
          .beginPart()
          .polygon(
            [
              b[0] + 2,
              b[1] - 1,
              b[0] - 2 - k * 1.2,
              b[1] + 3,
              b[0] - 3 - k * 2.6 + q,
              b[1] + 20 - k * 1.6,
              b[0] - 1 - k * 1.8 + q * 0.5,
              b[1] + 9,
            ],
            k % 2 ? lf : darkenRamp(lf, 0.72),
            0.8,
          );
      }
    }
    arm(-4, 2.3 + pose.strideStrength * sinTurn(pose.stride) * 0.5 + pose.breath * 0.08, darkenRamp(bam), false);
    raster.beginPart();
    for (let k = 0; k < 3; k++) {
      raster.capsule(...stalkPoint(k * 7.4), 4.9, ...stalkPoint(k * 7.4 + 6), 4.9, bam);
    }
    for (let k = 0; k < 4; k++) {
      raster.capsule(
        ...stalkPoint(k * 7.3 - 0.6, -5.4),
        1,
        ...stalkPoint(k * 7.3 - 0.6, 5.6),
        1,
        isLeader ? GOLD : ramp('#2c5426', '#3f6e36', '#c8f098'),
      );
    }
    raster
      .line(...stalkPoint(2, -3), ...stalkPoint(5, -3), bam[2])
      .line(...stalkPoint(17, -3.6), ...stalkPoint(20, -3.6), bam[2]);
    raster.beginPart();
    for (let k = 0; k < 6; k++) {
      const a = -Math.PI / 2 - 1.15 + k * 0.45 + sinTurn(pose.time + k * 0.13) * 0.09 + sw * 2;
      const b = stalkPoint(21, (k - 2.5) * 1.6);
      const l = 9 + (k % 2) * 4;
      raster.polygon([b[0] - 1.6, b[1], b[0] + 1.6, b[1], b[0] + Math.cos(a) * l, b[1] + Math.sin(a) * l], lf, 0.8);
    }
    if (isLeader) {
      // váy lá và vòng hoa trên đầu
      raster.beginPart();
      for (let k = 0; k < 6; k++) {
        const b = stalkPoint(1, -5 + k * 2);
        const q = sinTurn(pose.time + k * 0.1) * 0.8 - pose.strideStrength * 1.4;
        raster.polygon(
          [b[0] - 1.8, b[1], b[0] + 1.8, b[1], b[0] + (k - 2.5) * 1.6 + q, b[1] + 9 - (k % 2) * 2],
          k % 2 ? lf : PINK,
          0.9,
        );
      }
      const f = [stalkPoint(22, -6), stalkPoint(24, -2.4), stalkPoint(24.6, 1.6), stalkPoint(23, 5.4)];
      for (const [k, c] of f.entries()) {
        raster.beginPart();
        for (let j = 0; j < 5; j++) {
          const a = j * 1.257 + k;
          raster.ellipse(c[0] + Math.cos(a) * 2.2, c[1] + Math.sin(a) * 2.2, 1.5, 1.5, PINK);
        }
        raster.ellipse(c[0], c[1], 1.1, 1.1, GOLD);
      }
    }
    const e1 = stalkPoint(12.5, 0);
    const e2 = stalkPoint(12.5, 4);
    const ey = rgb(pose.wind || pose.act ? '#ff6a40' : isLeader ? '#ff9ae0' : '#ffe870');
    raster
      .box(e1[0] - 1, e1[1] - 1.5, 3, 3, INK)
      .dot(e1[0], e1[1], ey)
      .dot(e1[0] + 1, e1[1], ey)
      .box(e2[0] - 0.5, e2[1] - 1.5, 2, 3, INK)
      .dot(e2[0], e2[1], ey);
    const mo = stalkPoint(7, 2.4);
    if (pose.wind || pose.act) {
      raster.ellipse(mo[0], mo[1], 2.2, 1.8, [INK, INK, INK]);
    } else {
      raster.line(...stalkPoint(7, 0), ...stalkPoint(7.6, 4), INK);
    }
    arm(
      3.4,
      pose.act
        ? lerp(-1.7, 0.75, smooth(pose.act * 3)) + clamp01(pose.act * 2 - 1) * 0.6
        : lerp(1.15 - pose.strideStrength * sinTurn(pose.stride) * 0.6 + pose.breath * 0.08, -1.95, smooth(pose.wind)),
      bam,
      true,
    );
  },
};
