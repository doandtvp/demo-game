import { darkenRamp, ramp, rgb } from '../drawing/colors';
import { lerp, pulse, sinTurn } from '../drawing/math';
import { INK, WHITE } from '../drawing/palette';
import type { MobArt } from './mob-art';
import { footStep } from './mob-parts';

/** Huyết Văn Chu: tám chân gập nhọn, bụng in hoa máu hình mặt quỷ. */
export const huyetChu: MobArt = {
  w: 100,
  h: 66,
  walkDuration: 0.5,
  dissolveColor: '#ff5a78',
  rushDuration: 0.3,
  draw: (r, pose, centerX, groundY) => {
    const bd = ramp('#341a30', '#5e3450', '#9a5c76');
    const lg = ramp('#4a2030', '#8a4050', '#d08a84');
    const bl = ramp('#8c1230', '#e23250', '#ffa0ac');
    const air = Math.max(pose.rush, pose.act * 0.4);
    const x = centerX + 2 - pose.wind * 3 + pulse(pose.act) * 5 - pose.hurt * 3;
    const y =
      groundY -
      15 +
      pose.breath * 0.7 +
      pose.wind * 4 -
      air * 3 +
      Math.abs(sinTurn(pose.stride * 2)) * pose.strideStrength * 0.8;
    const legs = (far: boolean, from: number, to: number) => {
      for (let i = from; i < to; i++) {
        const bx = x + 1 + i * 2.6;
        const by = y + 1 - (far ? 1.6 : 0);
        const rest = [-29, -15, 15, 28][i] + (far ? 4.5 : 0);
        const ph = pose.stride + (i % 2 ? 0.5 : 0) + (far ? 0.25 : 0);
        const s = footStep(x + rest, groundY - 1, ph, pose.strideStrength * 5, 5);
        const lift = i === 3 ? pose.wind * 17 + (pose.hurt ? 6 : 0) : 0;
        const ramp = far ? darkenRamp(lg, 0.62) : lg;
        const f: [number, number] =
          air > 0.1
            ? [
                x + rest * lerp(1, 0.86, air) + sinTurn(pose.time * 2 + i * 0.2) * 1.5,
                y + lerp(groundY - y, 14, air) + Math.abs(i - 1.5) * 2,
              ]
            : [s[0] - (lift ? 4 * pose.wind : 0), s[1] - lift];
        const kx = x + [-25, -15, 11, 20][i] + (far ? 4 : 0) + (f[0] - x - rest) * 0.5;
        const ky = y + [-13, -19, -14, -12][i] - lift * 0.7 + air * 5 + pose.breath * 0.5 + (f[1] - groundY + 1) * 0.3;
        r.beginPart().capsule(bx, by, 1.6, kx, ky, 1.1, ramp);
        r.beginPart().capsule(kx, ky, 1.2, f[0], f[1], 0.35, ramp);
        r.ellipse(kx, ky, 1.6, 1.4, far ? darkenRamp(bl, 0.6) : bl);
        const u = lerp(kx, f[0], 0.4);
        const v = lerp(ky, f[1], 0.4);
        r.box(u - 0.6, v, 1.6, 2, bl[far ? 0 : 1]);
      }
    };
    legs(true, 0, 4);
    legs(false, 0, 2);
    const ax = x - 12;
    const ay = y - 5.5 - pose.wind * 3 + air * 2;
    const br = 1 + pose.breath * 0.015;
    for (let i = 0; i < 10; i++) {
      const a = Math.PI + 0.2 + i * 0.27;
      r.beginPart().polygon(
        [
          ax + Math.cos(a - 0.1) * 11,
          ay + Math.sin(a - 0.1) * 8.8,
          ax + Math.cos(a) * 14.6,
          ay + Math.sin(a) * 12.4,
          ax + Math.cos(a + 0.1) * 11,
          ay + Math.sin(a + 0.1) * 8.8,
        ],
        bd,
        0.4,
      );
    }
    r.beginPart().ellipse(ax, ay, 12.4 * br, 10 * br, bd, -0.16);
    r.ellipse(ax + 0.6, ay + 0.4, 8, 7, bl, -0.1).ellipse(
      ax + 0.6,
      ay,
      6.2,
      5.4,
      ramp('#e0b0a0', '#ffe6d4', '#ffffff'),
      -0.1,
    ); // mặt quỷ
    r.polygon([ax - 5, ay - 2.8, ax, ay - 0.2, ax - 3.6, ay + 1.4], [INK, INK, INK], 0)
      .polygon([ax + 6, ay - 3.2, ax + 1.6, ay - 0.2, ax + 5, ay + 1], [INK, INK, INK], 0)
      .box(ax - 3.4, ay - 0.6, 1, 1, bl[1])
      .box(ax + 3.6, ay - 1, 1, 1, bl[1])
      .polygon([ax - 3, ay + 2.4, ax + 4.4, ay + 2, ax + 3, ay + 4.6, ax - 1.6, ay + 4.8], [INK, INK, INK], 0);
    for (const d of [-1.6, 0.6, 2.8]) {
      r.box(ax + d, ay + 2.4, 1, 1.2, WHITE);
    }
    r.beginPart().capsule(ax - 11, ay + 4, 1.6, ax - 14.6, ay + 6 + pose.breath, 0.6, bd);
    r.beginPart()
      .ellipse(x + 4, y, 6.8, 5.2, bd, 0.08)
      .line(x + 1, y - 4, x + 7, y - 4, bl[1])
      .line(x + 4, y - 4.6, x + 4, y - 1, bl[0]);
    legs(false, 2, 4);
    const hx = x + 11 + pose.act * 2;
    const hy = y + 0.8 + pose.wind * 1.6 + pose.breath * 0.3;
    r.beginPart().ellipse(hx, hy, 4.8, 4.2, bd);
    const op = pose.wind * 1.8 + (pose.act && pose.act < 0.6 ? 2.4 : 0);
    for (const d of [0, 2.6]) {
      r.beginPart().capsule(
        hx + 1 + d,
        hy + 2.6,
        1.3,
        hx + 2.6 + d + op * 0.6,
        hy + 7.4 - op * 0.5,
        0.5,
        ramp('#8a6a58', '#e8d4b8', '#ffffff'),
      );
    }
    if (pose.wind > 0.2) {
      r.dot(hx + 5, hy + 9 + pose.wind * 2, rgb('#9cff6a')).dot(hx + 3, hy + 8, rgb('#9cff6a'));
    }
    const e = rgb(pose.wind || pose.act || pose.rush ? '#ffe45a' : '#ff4a5e');
    r.box(hx + 1, hy - 2.4, 2, 2, e)
      .box(hx + 3.4, hy - 1.6, 1.4, 2, e)
      .dot(hx + 1, hy - 2.4, WHITE);
    r.dot(hx - 1, hy - 3, e)
      .dot(hx - 2, hy - 1.4, e)
      .dot(hx + 2.6, hy - 3.6, e)
      .dot(hx + 0.4, hy + 0.4, e);
  },
};
