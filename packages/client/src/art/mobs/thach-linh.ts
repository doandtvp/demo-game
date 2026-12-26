import { ramp, rgb } from '../drawing/colors';
import type { Ramp } from '../drawing/colors';
import { lerp, pulse, sinTurn, smooth } from '../drawing/math';
import { GOLD } from '../drawing/palette';
import type { MobArt } from './mob-art';
import { footStep } from './mob-parts';

export const thachLinh: MobArt = {
  w: 80,
  h: 70,
  walkDuration: 0.95,
  dissolveColor: '#ff7a58',
  draw: (raster, pose, centerX, groundY) => {
    const isLeader = pose.isLeader;
    const M1 = isLeader ? ramp('#33303e', '#544e64', '#847c98') : ramp('#5a6474', '#8893a4', '#bcc6d4');
    const darkStone = isLeader ? ramp('#201c28', '#3a3444', '#544e64') : ramp('#3c4452', '#5f6a7a', '#8893a4');
    const ho = rgb(pose.wind || pose.act ? '#ffd070' : isLeader ? '#ff8a3a' : '#ff6a50');
    const ms = isLeader ? ramp('#a03018', '#ff7a30', '#ffe08a') : ramp('#4a7040', '#70a05c', '#9cc880');
    const cry = ramp('#1c6a98', '#4cc4e8', '#e0faff');
    const x = centerX - pose.wind * 2 + pulse(pose.act) * 3 - pose.hurt * 2;
    const bob = pose.strideStrength * Math.abs(sinTurn(pose.stride)) * 1.6;
    const y = groundY - 21 - bob + pose.breath * 0.7 + pulse(pose.act) * 2;
    const fl = pose.breath * 0.6;
    for (const [o, ramp] of [
      [0.5, darkStone],
      [0, M1],
    ] as const) {
      const [fx, fy] = footStep(x + (o ? 6 : -6), groundY - 3, pose.stride + o, pose.strideStrength * 5, 5);
      raster.beginPart().capsule(x + (o ? 5 : -5), y + 11, 3, fx, fy - 4, 3.2, darkStone);
      raster.beginPart().ellipse(fx + 1, fy, 5, 3.6, ramp);
    }
    const arm = (d: number, ang: number, ramp: Ramp) => {
      const sx = x + d * 13;
      const sy = y - 3;
      const ex = sx + Math.cos(ang) * 8;
      const ey = sy + Math.sin(ang) * 8;
      const a2 = ang + (d > 0 ? 0.25 : 0.2);
      const hx = ex + Math.cos(a2) * 8;
      const hy = ey + Math.sin(a2) * 8;
      if (isLeader) {
        for (const [q, l] of [
          [-0.9, 9],
          [-0.3, 12],
          [0.35, 8],
        ]) {
          const u = -Math.PI / 2 + q * 0.8 + d * 0.35;
          raster
            .beginPart()
            .polygon(
              [
                sx - Math.sin(u) * -2,
                sy + Math.cos(u) * -2,
                sx + Math.sin(u) * -2,
                sy - Math.cos(u) * -2,
                sx + Math.cos(u) * l,
                sy + Math.sin(u) * l,
              ],
              cry,
              0.7,
            );
        }
      }
      raster.beginPart().ellipse(sx, sy, 4.6, 4.4, ramp);
      raster
        .beginPart()
        .capsule(
          ex - Math.cos(ang) * 2,
          ey - Math.sin(ang) * 2,
          3,
          ex + Math.cos(a2) * 2,
          ey + Math.sin(a2) * 2,
          3.2,
          darkStone,
        );
      raster
        .beginPart()
        .ellipse(hx, hy, 5.8, 5.2, ramp, a2)
        .dot(hx - 2, hy - 2, ramp[2])
        .line(hx - 1, hy + 2, hx + 2, hy - 1, ho);
    };
    arm(-1, 2.0 - pose.strideStrength * sinTurn(pose.stride) * 0.35 + pose.breath * 0.05, darkStone);
    raster
      .beginPart()
      .polygon(
        [
          x - 13,
          y - 7,
          x - 6,
          y - 13,
          x + 7,
          y - 13,
          x + 14,
          y - 6,
          x + 12,
          y + 7,
          x + 6,
          y + 13,
          x - 7,
          y + 13,
          x - 12,
          y + 6,
        ],
        M1,
        3,
      );
    raster
      .beginPart()
      .polygon(
        [x - 11, y - 6, x - 5, y - 11, x + 2, y - 10, x - 3, y - 2, x - 9, y + 1],
        isLeader ? ramp('#4a4458', '#6e667e', '#a098b4') : ramp('#7a8596', '#a8b3c2', '#d0d8e2'),
        1,
      );
    if (isLeader) {
      raster
        .line(x - 9, y - 4, x - 5, y + 3, ho)
        .line(x - 5, y + 3, x - 8, y + 9, ho)
        .line(x - 5, y + 3, x + 1, y + 2, ho)
        .line(x + 8, y - 8, x + 9, y + 1, ho)
        .line(x + 9, y + 1, x + 5, y + 8, ho);
      raster.beginPart().polygon([x - 12, y + 6, x + 11, y + 6, x + 8, y + 10, x - 9, y + 10], GOLD, 1);
      raster
        .beginPart()
        .ellipse(x, y + 8, 2.6, 2.6, GOLD)
        .ellipse(x, y + 8, 1.4, 1.4, ms);
    }
    raster
      .line(x + 2, y - 10, x + 5, y - 3, darkStone[0])
      .line(x + 5, y - 3, x + 1, y + 2, ho)
      .line(x + 1, y + 2, x + 5, y + 8, ho)
      .line(x - 3, y - 2, x + 1, y + 2, ho)
      .line(x + 5, y - 3, x + 10, y - 1, darkStone[0]);
    raster.ellipse(x + 1.5, y + 1.6, 2 + pose.wind * 1.2, 2 + pose.wind * 1.2, ramp('#e0503c', '#ff9a60', '#fff0c0'));
    raster
      .beginPart()
      .ellipse(x - 7, y - 11, 5, 2, ms)
      .ellipse(x - 11, y - 8, 3, 1.8, ms);
    const hy = y - 18 + fl - pose.wind * 1.5;
    const hx = x + 4 + pose.act;
    raster
      .beginPart()
      .polygon(
        [hx - 7, hy + 4, hx - 7.5, hy - 2, hx - 3, hy - 6.5, hx + 4, hy - 6, hx + 7.5, hy - 1, hx + 6, hy + 4.6],
        M1,
        2,
      );
    raster
      .box(hx - 2, hy - 1.4, 10, 3, darkStone[0])
      .box(hx, hy - 0.8, 2, 2, ho)
      .box(hx + 5, hy - 0.8, 2, 2, ho)
      .ellipse(hx - 3, hy - 5.6, 3, 1.4, ms);
    if (isLeader) {
      raster
        .beginPart()
        .capsule(hx - 5, hy - 4, 2, hx - 10, hy - 9, 1.5, darkStone)
        .capsule(hx - 10, hy - 9, 1.5, hx - 9, hy - 15, 0.6, GOLD);
      raster
        .beginPart()
        .capsule(hx + 5, hy - 4, 2, hx + 10, hy - 9, 1.5, darkStone)
        .capsule(hx + 10, hy - 9, 1.5, hx + 10, hy - 15, 0.6, GOLD);
      raster.beginPart().polygon([hx - 2, hy - 5.6, hx + 0.6, hy - 14, hx + 3, hy - 5.6], cry, 0.8);
      raster.line(hx - 6, hy - 2.4, hx + 6.6, hy - 2.4, GOLD[1], 2);
    }
    arm(
      1,
      pose.act
        ? lerp(-1.6, 1.25, smooth(pose.act * 3.2))
        : lerp(1.1 + pose.strideStrength * sinTurn(pose.stride) * 0.35 - pose.breath * 0.05, -1.75, smooth(pose.wind)),
      M1,
    );
    if (pose.act > 0.3 && pose.act < 0.8) {
      for (const d of [-7, 0, 7]) {
        raster.box(x + 24 + d, groundY - 2 - pulse(pose.act) * (5 + (d % 3)), 2, 2, darkStone[2]);
      }
    }
  },
};
