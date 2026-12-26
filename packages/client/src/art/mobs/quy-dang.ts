import { darkenRamp, ramp, rgb } from '../drawing/colors';
import { sinTurn, smooth } from '../drawing/math';
import { CRIMSON, GOLD, INK, WHITE } from '../drawing/palette';
import type { MobArt } from './mob-art';

/** Quỷ Đăng: lồng đèn giấy có hồn, tay khói, phồng lên rồi nổ. */
export const quyDang: MobArt = {
  w: 76,
  h: 82,
  walkDuration: 1.1,
  flies: true,
  dissolveColor: '#ffb050',
  draw: (r, pose, centerX, groundY) => {
    const s = 1 + smooth(pose.wind) * 0.42 + sinTurn(pose.time * 3) * pose.wind * 0.04;
    const x = centerX - pose.hurt * 3;
    const y = groundY - 27 + sinTurn(pose.time) * 1.4 - pose.wind * 3;
    const hot = pose.wind + pose.act;
    const pa = ramp(
      hot > 0.5 ? '#e0502a' : '#9c2c1c',
      hot > 0.5 ? '#ff9a50' : '#e06038',
      hot > 0.5 ? '#ffe8a0' : '#ffb468',
    );
    const rb = rgb(hot > 0.5 ? '#c03818' : '#7a2016');
    const sm = ramp('#2f8c90', '#6cd8d0', '#d0fff4');
    const wood = ramp('#2a1a18', '#4a3028', '#7a5444');
    const rx = 11.5 * s;
    const ry = 12 * s;
    for (let k = 0; k < 5; k++) {
      const q = (pose.time + k / 5) % 1;
      const a = 0.55 * (1 - q);
      r.box(x - 2 + sinTurn(q + k * 0.3) * (3 + q * 5), y + ry + 5 + q * 13, 2 + (1 - q) * 3, 2, rgb('#6cd8d0', a));
    }
    const hand = (d: number, up: number) => {
      const bx = x + d * rx * 0.86;
      const by = y + 3;
      const ex = bx + d * (6 + pose.wind * 3);
      const ey = by + 3 - up;
      const ramp = d < 0 ? darkenRamp(sm, 0.8) : sm;
      r.beginPart().capsule(bx, by, 1.4, ex, ey, 1.8, ramp).ellipse(ex, ey, 2.6, 2.4, ramp);
      for (const f of [-0.7, 0, 0.7]) {
        r.capsule(
          ex,
          ey,
          1,
          ex + Math.cos((-Math.PI / 2) * (up > 3 ? 1 : -0.4) + f) * 5 + d,
          ey + Math.sin((-Math.PI / 2) * (up > 3 ? 1 : -0.4) + f) * 5,
          0.5,
          ramp,
        );
      }
    };
    hand(-1, pose.wind * 9 + sinTurn(pose.time + 0.3) * 2);
    r.beginPart().capsule(x, y - ry - 6, 0.8, x, y - ry - 2, 0.8, wood);
    let cx = x;
    let cy = y - ry - 6;
    for (let k = 0; k < 5; k++) {
      const nx = cx - 1.4 - sinTurn(pose.time + k * 0.1) * 0.7;
      const ny = cy - 2.6;
      r.beginPart().ellipse((cx + nx) / 2, (cy + ny) / 2, 1.2, 1.6, ramp('#4a4a5a', '#7a7c90', '#b0b4c8'));
      cx = nx;
      cy = ny;
    }
    r.beginPart().ellipse(x, y, rx, ry, pa);
    for (let k = -3; k <= 3; k++) {
      const v = k / 3.6;
      const w = Math.sqrt(1 - v * v) * rx;
      for (let q = -w + 1; q < w; q += 1) {
        r.dot(x + q, y + v * ry + (1 - (q / w) ** 2) * 1.2, rb);
      }
    }
    const fk = 0.85 + sinTurn(pose.time * 4) * 0.1;
    r.ellipse(x + 1, y + 2, rx * 0.5 * fk, ry * 0.52 * fk, [pa[2], pa[2], rgb('#fff0b8')]);
    r.beginPart()
      .polygon(
        [
          x - rx * 0.62,
          y - ry * 0.82,
          x + rx * 0.62,
          y - ry * 0.82,
          x + rx * 0.46,
          y - ry - 3,
          x - rx * 0.46,
          y - ry - 3,
        ],
        wood,
        1.4,
      )
      .line(x - rx * 0.6, y - ry * 0.84, x + rx * 0.6, y - ry * 0.84, GOLD[1]);
    r.beginPart().polygon(
      [
        x - rx * 0.46,
        y + ry * 0.86,
        x + rx * 0.46,
        y + ry * 0.86,
        x + rx * 0.36,
        y + ry + 3,
        x - rx * 0.36,
        y + ry + 3,
      ],
      wood,
      1.4,
    );
    // mặt cắt giấy: mắt xếch, miệng răng cưa
    const ey = rgb(hot > 0.5 ? '#ffffff' : '#fff2a0');
    const my = y + 4 * s;
    const op = 1.6 + pose.wind * 3 + (pose.time > 0.7 && pose.time < 0.8 ? 1 : 0);
    for (const d of [-1, 1]) {
      r.polygon(
        [x + 1 + d * 2 * s, y - 1.5 * s, x + 1 + d * 7 * s, y - 5.4 * s, x + 1 + d * 6 * s, y + 0.2 * s],
        [INK, INK, INK],
        0,
      ).line(x + 1 + d * 3.4 * s, y - 1.8 * s, x + 1 + d * 5.8 * s, y - 3.4 * s, ey, 1 + Math.round(pose.wind));
    }
    r.polygon(
      [x - 6.5 * s, my - 1, x + 8 * s, my - 1.6, x + 5 * s, my + op + 1, x - 3.4 * s, my + op + 1],
      [INK, INK, INK],
      0,
    );
    for (let k = 0; k < 5; k++) {
      r.polygon(
        [x - 5 * s + k * 2.7 * s, my - 1, x - 3 * s + k * 2.7 * s, my - 1, x - 4 * s + k * 2.7 * s, my + 1 + pose.wind],
        [ey, ey, ey],
        0,
      );
    }
    if (pose.wind > 0.3) {
      r.box(x - 2, my + 1, 5, op - 1, rgb('#ffb040'));
    }
    if (pose.wind > 0.5) {
      for (const [a, b, c, d] of [
        [-8, -6, -4, -1],
        [8, -7, 5, -2],
        [6, 7, 9, 3],
      ]) {
        r.line(x + a * s, y + b * s, x + c * s, y + d * s, WHITE);
      }
    }
    r.beginPart()
      .polygon(
        [
          x - rx * 0.96,
          y - 6,
          x - rx * 0.96 + 4,
          y - 7,
          x - rx * 0.96 + 4 + sinTurn(pose.time) * 1.2,
          y + 6,
          x - rx * 0.96 + sinTurn(pose.time) * 1.2,
          y + 7,
        ],
        ramp('#c8a850', '#f4dc8c', '#fff8cc'),
        0.6,
      )
      .line(x - rx * 0.96 + 2, y - 4, x - rx * 0.96 + 1.6, y + 3, CRIMSON[1])
      .dot(x - rx * 0.96 + 1, y - 1, CRIMSON[1])
      .dot(x - rx * 0.96 + 3, y - 2, CRIMSON[1]);
    for (const d of [-2, 0, 2]) {
      const q = sinTurn(pose.time + d * 0.1) * 1.4;
      r.line(x + d, y + ry + 3, x + d + q, y + ry + 9 + (d ? 0 : 3), CRIMSON[d ? 1 : 2]);
    }
    hand(1, pose.wind * 11 + sinTurn(pose.time) * 2 + 2);
  },
};
