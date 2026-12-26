import { darkenRamp, ramp, rgb } from '../drawing/colors';
import type { Ramp } from '../drawing/colors';
import { sinTurn } from '../drawing/math';
import { BONE, GOLD, INK, IRON } from '../drawing/palette';
import type { MobArt } from './mob-art';
import { drawLimb, drawTail, footStep } from './mob-parts';

export const sonTru: MobArt = {
  w: 72,
  h: 52,
  walkDuration: 0.62,
  rushDuration: 0.26,
  gallops: true,
  draw: (raster, pose, centerX, groundY) => {
    const isLeader = pose.isLeader;
    const fur = isLeader ? ramp('#3a2830', '#5c4450', '#84687a') : ramp('#4a3128', '#71503e', '#987258');
    const dk = isLeader ? ramp('#6a1620', '#b03034', '#f07a58') : ramp('#281a16', '#40291f', '#5c4032');
    const sn = ramp('#94604e', '#c08a74', '#dcac96');
    const bone = ramp('#cbb894', '#f4ead2', '#ffffff');
    const g = pose.strideStrength;
    const bob = g * sinTurn(pose.stride * 2) * 1.1;
    const x = centerX - 3 - pose.wind * 4 + pose.act * 2 - pose.hurt * 3;
    const y = groundY - 14 + bob + pose.breath * 0.5 + pose.wind * 1.5;
    const paw = pose.wind ? Math.max(0, Math.sin(pose.wind * 14)) * 4 : 0;
    const drawLeg = (hx: number, ph: number, ramp: Ramp, up = 0) => {
      const [fx, fy] = footStep(x + hx, groundY - 1, pose.stride + ph, g * 5.5, 5);
      drawLimb(raster, x + hx, y + 4, fx - up, fy - up * 0.8, 1.6, 3.2, 1.9, ramp);
      raster.beginPart().capsule(fx - up, fy - up * 0.8, 1.8, fx + 1.2 - up, fy + 0.3 - up * 0.8, 1.3, dk);
    };
    drawLeg(-8, 0.5, darkenRamp(fur));
    drawLeg(9, 0.05, darkenRamp(fur));
    drawTail(raster, x - 13, y - 2, Math.PI + 0.7, 4, 2, 1, 0.6, dk, i => sinTurn(pose.time * 2 + i * 0.15) * 0.4);
    raster
      .beginPart()
      .ellipse(x - 2, y, 13.5, 8.6, fur, 0.04)
      .ellipse(x - 3, y + 4, 10, 4, ramp('#5a3e32', '#85624e', '#a07c64'));
    drawLeg(-10, 0, fur);
    drawLeg(7, 0.55, fur, paw);
    const hd = pose.wind * 3 - pose.act * 1;
    const hx = x + 13;
    const hy = y + 0.5 + hd + g * sinTurn(pose.stride * 2 + 0.2) * 0.8;
    raster.beginPart();
    for (let k = 0; k < 8; k++) {
      const q = k / 7;
      const bx = x - 11 + q * 19;
      const h2 = 4.5 + (k % 2) * 1.6 + pose.wind * 2.6 + pose.act * 1.5;
      raster.polygon(
        [
          bx - 1.8,
          y - 5.8 - Math.sin(q * 3) * 2.2,
          bx + 2.6,
          y - 6 - Math.sin(q * 3) * 2.2,
          bx - 1.6 - pose.strideStrength * 1.4 - (isLeader ? sinTurn(pose.time * 2 + q) : 0),
          y - 6 - Math.sin(q * 3) * 2.4 - h2 * (isLeader ? 1.5 : 1),
        ],
        dk,
        0.8,
      );
    }
    if (isLeader) {
      // giáp sắt vá, đai xích và đầu lâu trên vai
      raster
        .beginPart()
        .polygon([x + 1, y - 8, x + 11, y - 7, x + 12, y + 1, x + 6, y + 5, x + 0.6, y + 1], IRON, 1.6)
        .line(x + 1, y + 0.6, x + 6, y + 4.4, GOLD[1])
        .line(x + 6, y + 4.4, x + 11.6, y + 0.8, GOLD[1]);
      for (const d of [2, 6, 10]) {
        raster.beginPart().polygon([x + d - 1.6, y - 6.6, x + d + 1.8, y - 6.4, x + d - 1, y - 12.4], IRON, 0.6);
      }
      raster
        .beginPart()
        .ellipse(x + 6, y - 2.4, 3, 2.8, BONE)
        .box(x + 4.4, y - 3, 1.4, 1.6, INK)
        .box(x + 6.8, y - 3, 1.4, 1.6, INK)
        .line(x + 5, y, x + 7.4, y, INK);
      raster.beginPart();
      for (let k = 0; k < 7; k++) {
        raster.ellipse(x - 11 + k * 1.9, y + 1 + Math.sin((k / 6) * Math.PI) * 5, 1.2, 1, k % 2 ? IRON : GOLD);
      }
      raster.line(x - 9, y - 4, x - 5, y + 1, rgb('#c8808a')).line(x - 7, y - 5, x - 4, y - 1, rgb('#c8808a'));
    }
    raster.beginPart().ellipse(hx, hy, 7.6, 6.8, fur, 0.2 + pose.wind * 0.3);
    raster.beginPart().polygon([hx - 4, hy - 5, hx - 3.6, hy - 11 + pose.act * 2, hx + 1, hy - 6], dk);
    raster
      .beginPart()
      .capsule(hx + 4, hy + 1.6, 3.6, hx + 8, hy + 2.4, 3, sn)
      .dot(hx + 10, hy + 1.6, INK)
      .dot(hx + 10, hy + 3.4, INK);
    raster
      .beginPart()
      .capsule(hx + 4, hy + 5, 1.2, hx + 8, hy + 3.4, 1, bone)
      .capsule(hx + 8, hy + 3.4, 1, hx + 9, hy - 1.4, 0.5, bone);
    if (isLeader) {
      raster
        .beginPart()
        .capsule(hx + 2, hy + 5.6, 1.6, hx + 10, hy + 4.6, 1.3, bone)
        .capsule(hx + 10, hy + 4.6, 1.3, hx + 13, hy - 5, 0.5, bone);
      raster.beginPart().capsule(hx + 6.6, hy + 4, 1.5, hx + 7.2, hy + 6.4, 1.5, GOLD);
      raster
        .beginPart()
        .ellipse(hx + 9.6, hy + 3.6, 1.7, 1.9, GOLD)
        .ellipse(hx + 9.6, hy + 3.6, 0.7, 0.9, [INK, INK, INK]);
      raster
        .beginPart()
        .polygon(
          [
            hx - 5,
            hy - 5,
            hx - 6,
            hy - 12,
            hx - 2.6,
            hy - 8.6,
            hx - 0.6,
            hy - 14,
            hx + 1.4,
            hy - 8.4,
            hx + 5.4,
            hy - 11,
            hx + 4,
            hy - 4.6,
          ],
          GOLD,
          0.9,
        )
        .dot(hx - 0.6, hy - 7, rgb('#ff4050'))
        .dot(hx, hy - 7, rgb('#ff9aa0'));
    }
    const ey = rgb(pose.wind || pose.act ? '#ff4030' : '#ffb84a');
    raster.box(hx + 1, hy - 2.4, 2, 2, ey).line(hx - 0.4, hy - 4, hx + 3.6, hy - 2.8, dk[0]);
    if (pose.wind > 0.3) {
      raster
        .dot(hx + 12, hy + 1 - pose.wind * 2, rgb('#ffffff', 0.7))
        .dot(hx + 13.5, hy - pose.wind * 3, rgb('#ffffff', 0.5));
    }
  },
};
