import { darkenRamp, ramp, rgb } from '../drawing/colors';
import type { Ramp } from '../drawing/colors';
import { lerp, pulse, sinTurn } from '../drawing/math';
import { INK, WHITE } from '../drawing/palette';
import type { Raster } from '../drawing/raster';
import type { MobPose } from './mob-art';
import { drawLimb, drawTail, footStep } from './mob-parts';

/** Sói: dùng chung cho Hắc Lang và Lang Vương, k là cỡ. */
export function drawWolf(
  raster: Raster,
  pose: MobPose,
  centerX: number,
  groundY: number,
  scale: number,
  fur: Ramp,
  darkFur: Ramp,
  belly: Ramp,
  eye: number,
) {
  const isBig = scale > 1;
  const stride = pose.strideStrength;
  const leap = pulse(pose.act);
  const rise = isBig ? leap * 3 : leap * 2;
  const x = centerX - pose.wind * 5 * scale + leap * 4 * scale - pose.hurt * 3 * scale;
  const arch = sinTurn(pose.stride) * stride;
  const y =
    groundY -
    15 * scale +
    pose.wind * 4 * scale -
    rise +
    pose.breath * 0.5 * scale -
    Math.abs(arch) * 1.2 * scale -
    pose.howl * 1.5 * scale;
  const pitch = -arch * 0.09 + pose.wind * 0.1 - leap * 0.16 - pose.howl * 0.12;
  const bodyPoint = (px: number, py: number): [number, number] => [
    x + (px * Math.cos(pitch) - py * Math.sin(pitch)) * scale,
    y + (px * Math.sin(pitch) + py * Math.cos(pitch)) * scale,
  ];
  const leg = (hx: number, ph: number, ramp: Ramp, hind: boolean) => {
    const [sx, sy] = bodyPoint(hx, 2);
    const q =
      leap > 0.05
        ? [sx + (hind ? -7 : 7) * scale * leap, sy + lerp(groundY - 1 - sy, 7 * scale, leap)]
        : footStep(sx, groundY - 1, pose.stride + ph, stride * 6.5 * scale, 5 * scale);
    const [fx, fy] = q;
    drawLimb(
      raster,
      sx,
      sy,
      fx - (hind ? 1 : 0) * scale,
      fy - 1.5 * scale,
      (hind ? 2.4 : -1.2) * scale,
      (hind ? 3.4 : 2.7) * scale,
      1.5 * scale,
      ramp,
    );
    raster
      .beginPart()
      .capsule(
        fx - 0.6 * scale,
        fy - 0.6 * scale,
        1.4 * scale,
        fx + 1.6 * scale,
        fy - 0.3 * scale,
        1.1 * scale,
        darkFur,
      );
    if (isBig) {
      for (const d of [2, 4]) {
        raster.line(fx + d * scale * 0.9, fy - 1, fx + d * scale * 0.9 + 1, fy, WHITE);
      }
    }
  };
  const [tx, ty] = bodyPoint(-12, -2);
  const te = drawTail(
    raster,
    tx,
    ty,
    Math.PI + 0.35 - pose.wind * 0.5 - leap * 0.2 + pose.howl * 0.4,
    6,
    2.6 * scale,
    2.4 * scale,
    1 * scale,
    darkFur,
    i => sinTurn(pose.time + pose.stride - i * 0.12) * 0.13 + (isBig ? 0.06 : 0.02),
  );
  raster.beginPart().capsule(te[0], te[1], 1.6 * scale, te[0] - 2 * scale, te[1] + 0.4 * scale, 0.6 * scale, belly);
  leg(-9, 0.18, darkenRamp(fur, 0.7), true);
  leg(8, 0.62, darkenRamp(fur, 0.7), false);
  raster.beginPart().capsule(...bodyPoint(-9, -1), 5 * scale, ...bodyPoint(7, -1.4), 6.2 * scale, fur);
  raster.beginPart().capsule(...bodyPoint(-7, 3), 2.2 * scale, ...bodyPoint(7, 3.4), 2.8 * scale, belly);
  leg(-10, 0, fur, true);
  leg(7, 0.45, fur, false);
  const spk = isBig ? 9 : 6;
  raster.beginPart();
  for (let i = 0; i < spk; i++) {
    const q = i / (spk - 1);
    const a = bodyPoint(-8 + q * 17, -5.4 - Math.sin(q * 3) * 1.2);
    const h = (4 + Math.sin(q * 3.1) * 2.6 + (i % 2) * 1.2 + pose.wind * 2.4 + pose.howl * 2) * scale;
    raster.polygon(
      [a[0] - 1.6 * scale, a[1] + 1, a[0] + 2.2 * scale, a[1] + 1, a[0] - (2.6 + stride + leap * 2) * scale, a[1] - h],
      isBig && i % 3 === 1 ? ramp('#7a1c30', '#c03850', '#ff7088') : darkFur,
      0.8,
    );
  }
  const [nx, ny] = bodyPoint(10, -3);
  const hx = nx + (3.5 - pose.howl * 1.6) * scale;
  const hy = ny - (3.2 - pose.wind * 3.4 + pose.howl * 4.6) * scale + sinTurn(pose.stride + 0.2) * stride * scale;
  const ha = pose.howl ? -1 * pose.howl : pose.wind * 0.18;
  const headPoint = (a: number, b: number): [number, number] => [
    hx + (a * Math.cos(ha) - b * Math.sin(ha)) * scale,
    hy + (a * Math.sin(ha) + b * Math.cos(ha)) * scale,
  ];
  const jaw =
    pose.act > 0.02 ? 3.4 * (1 - pose.act * 0.7) : pose.howl ? 2.4 * pose.howl : pose.wind * 1.6 + (isBig ? 0.6 : 0);
  raster
    .beginPart()
    .capsule(...bodyPoint(6, -2), 5.4 * scale, hx - 1 * scale, hy + 1 * scale, 4.4 * scale, fur)
    .capsule(...bodyPoint(8, 2), 3 * scale, hx, hy + 4 * scale, 2 * scale, belly);
  raster.beginPart().polygon([...headPoint(-4.4, -2.5), ...headPoint(-5.4, -10.5), ...headPoint(-0.4, -4)], darkFur);
  raster.beginPart().ellipse(hx, hy, 4.9 * scale, 4.5 * scale, fur, ha);
  raster
    .beginPart()
    .capsule(...headPoint(3, 3 + jaw * 0.6), 1.3 * scale, ...headPoint(8, 3 + jaw), 0.9 * scale, darkFur);
  if (jaw > 0.8) {
    raster.polygon(
      [...headPoint(3, 1.4), ...headPoint(8.4, 2), ...headPoint(7, 2.4 + jaw * 0.8), ...headPoint(3, 2.4 + jaw * 0.6)],
      ramp('#7a1c30', '#b03048', '#d05068'),
    );
  }
  raster.beginPart().capsule(...headPoint(2.6, 0.4), 2.5 * scale, ...headPoint(8.6, 1), 1.6 * scale, belly);
  raster.box(...headPoint(9.4, -0.4), scale * 1.3, scale * 1.3, INK);
  for (const a of [5, 7.6]) {
    const t = headPoint(a, 2.6);
    raster.line(t[0], t[1], t[0], t[1] + (isBig ? 2 : 1), WHITE);
  }
  raster
    .beginPart()
    .polygon([...headPoint(-1.6, -3.4), ...headPoint(-0.8, -10.4), ...headPoint(3, -3.6)], fur)
    .line(...headPoint(0.2, -5), ...headPoint(0, -8), darkFur[0]);
  const e = headPoint(2.2, -1.2);
  raster
    .box(e[0] - scale * 0.3, e[1] - scale * 0.5, 2 * scale - (isBig ? 1 : 0), 1.4 * scale, eye)
    .line(...headPoint(0, -2.8), ...headPoint(4, -1.6), darkFur[0], isBig ? 2 : 1);
  if (isBig) {
    raster.dot(e[0] + 1, e[1], WHITE);
    raster.line(...headPoint(-1, 0), ...headPoint(1.4, 3.4), rgb('#ff4058'));
    const s = bodyPoint(2, -2);
    const s2 = bodyPoint(-4, 0);
    raster
      .line(s[0], s[1], s[0] + 5, s[1] + 9, rgb('#ff4058'))
      .line(s2[0], s2[1], s2[0] + 4, s2[1] + 8, rgb('#ff4058'));
    const g2 = bodyPoint(9, 3.4);
    raster.beginPart().ellipse(g2[0], g2[1], 3.4, 3.4, ramp('#2aa89c', '#58e6d8', '#d8fffa'));
  }
  if (pose.wind > 0.2 && isBig) {
    for (let i = 0; i < 4; i++) {
      const s = headPoint(9 + i * 1.6, 3 + i);
      raster.dot(s[0], s[1] - pose.wind * 3, rgb('#ff8a9a', 0.7));
    }
  }
}
