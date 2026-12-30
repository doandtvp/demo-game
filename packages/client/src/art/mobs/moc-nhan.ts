/** Mộc Nhân trong sân tập: thân gỗ chằng chịt vết chém, rơm lòi ở vai, mặt do trẻ con vẽ bằng than. */
import type { Spot } from '../drawing/curves';
import { hash2d, noise, sinTurn } from '../drawing/math';
import type { Painter } from '../drawing/painter';
import { tones, toneColor } from '../drawing/tones';
import type { MobArt } from './mob-art';

const LOG = tones('#6a4526', '#b07e4a', '#e6bf86');
const OLD_LOG = tones('#412a1c', '#74502f', '#a67c50');
/** Mặt cắt của khúc gỗ. */
const END_GRAIN = tones('#a87840', '#dcb478', '#f8e4b4');
const STRAW = tones('#8a6a34', '#caa254', '#f4dc94');
const ROPE = tones('#6e5630', '#b4935a', '#e8d09c');
const SCARF = tones('#7c1c26', '#c8383c', '#ff8a70');
const CHARCOAL = toneColor(tones('#1a141c', '#2c2430', '#4a4050'), 1);
const CUT = toneColor(LOG, 1);
const CHALK = toneColor(tones('#b4a894', '#ece4d0', '#ffffff'), 4);

/** Đổi chỗ trên hình nộm (gốc ở chân cọc) ra chỗ trên hình vẽ, có tính lúc nghiêng. */
type Place = (x: number, y: number) => Spot;

/** Khúc gỗ dựng: vân dọc uốn lượn, hai mép tối. Tô theo tọa độ của hình nộm nên lắc thì vân lắc theo. */
function drawLog(painter: Painter, at: Place, tilt: number, middleY: number, rx: number, ry: number) {
  const [cx, cy] = at(0, middleY);
  const [cos, sin] = [Math.cos(tilt), Math.sin(tilt)];
  const reach = Math.max(rx, ry) + 1;
  painter.shape(cx - reach, cy - reach, cx + reach, cy + reach, LOG, (px, py) => {
    const dx = px - cx;
    const dy = py - cy;
    const u = (dx * cos + dy * sin) / rx;
    const v = (dy * cos - dx * sin) / ry;
    // thùng gỗ: hai đầu bo tròn, giữa phình
    if (Math.abs(u) ** 2.4 + Math.abs(v) ** 5 > 1) return NaN;
    const grain = noise(u * 7 + noise(u * 2, v * 3) * 1.6, v * 1.7 + middleY) - 0.5;
    return 0.6 + u * 0.24 - u * u * 0.26 - v * 0.08 + grain * 0.26;
  });
  painter.endPart(2, 1);
}
function drawMarks(painter: Painter, at: Place) {
  // vết chém cũ: rãnh tối, mép dưới còn trắng gỗ
  for (const [x, y, length, slope] of [
    [-4.6, -22.6, 5, 0.5],
    [0.6, -20.4, 5, -0.42],
    [-3.4, -13.6, 4.4, 0.3],
    [1.4, -14.6, 3.6, 0.7],
  ]) {
    for (let step = 0; step <= length * 2; step++) {
      painter.dot(...at(x + step / 2, y + (step / 2) * slope), CUT);
      painter.dot(...at(x + step / 2, y + (step / 2) * slope + 0.5), toneColor(END_GRAIN, 4));
    }
  }
  // vòng ngắm vạch bằng phấn
  for (const radius of [1.4, 3]) {
    for (let step = 0; step < radius * 14; step++) {
      const angle = (step / (radius * 14)) * Math.PI * 2;
      if (hash2d(step, radius * 10) > 0.25) {
        painter.dot(...at(0.4 + Math.cos(angle) * radius, -17 + Math.sin(angle) * radius), CHALK);
      }
    }
  }
}
function drawRopeBand(painter: Painter, at: Place, y: number, half: number) {
  const band: Spot[] = [at(-half, y - 0.4), at(0, y + 0.5), at(half, y - 0.4)];
  painter
    .stroke(band, 0.95, 0.95, ROPE, (t, side) => 0.52 + side * 0.18 + Math.sin(t * 60 + side * 2) * 0.2)
    .endPart(2, 0);
}
/** Hai cánh tay là một thanh gỗ xuyên ngang, đầu cưa lộ vân tròn, rơm nhồi ở nách lòi ra. */
function drawArms(painter: Painter, at: Place, sway: number) {
  for (const side of [-1, 1]) {
    for (let straw = 0; straw < 7; straw++) {
      const rootY = -21 + (straw % 4) * 0.8;
      const tip = at(side * (7.6 + hash2d(straw, side + 5) * 3), rootY + (straw - 3) * 1.15 + sway * 0.3);
      const path: Spot[] = [at(side * 5, rootY), tip];
      painter.stroke(path, 0.45, 0.15, STRAW, () => 0.36 + hash2d(straw, 3) * 0.4);
    }
    painter.endPart(1, 0);
  }
  painter.capsule(...at(-13.4, -20.4), 1.75, ...at(13.4, -20), 1.75, OLD_LOG).endPart(2, 1);
  for (const side of [-1, 1]) {
    const [cx, cy] = at(side * 13.6, -20.2);
    painter.shape(cx - 3, cy - 3, cx + 3, cy + 3, END_GRAIN, (px, py) => {
      const distance = Math.hypot(px - cx, py - cy) / 2.7;
      if (distance > 1) return NaN;
      return distance > 0.84 ? 0.18 : 0.6 + Math.sin(distance * 13) * 0.18 + (px - cx) * 0.03;
    });
    painter.endPart(2, 0);
    painter.stroke([at(side * 10.2, -22.4), at(side * 10.2, -18.4)], 0.7, 0.7, ROPE, t => 0.5 + Math.sin(t * 22) * 0.2);
    painter.endPart(1, 0);
  }
}
/** Mặt vẽ than: hai dấu nhân lệch nhau, miệng cười răng sún, hai má tròn xoe. */
function drawFace(painter: Painter, at: Place) {
  const line = (x0: number, y0: number, x1: number, y1: number) => {
    const steps = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 3);
    for (let step = 0; step <= steps; step++) {
      const t = step / steps;
      painter.dot(...at(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t), CHARCOAL);
    }
  };
  line(-3.6, -34.6, -1.2, -32);
  line(-1.2, -34.8, -3.4, -31.8);
  line(1.6, -34.2, 4.2, -31.8);
  line(4, -34.6, 1.8, -31.6);
  // nét miệng nguệch ngoạc, một cái răng
  line(-2.6, -29.6, -1.4, -28.6);
  line(-1.4, -28.6, 1.8, -28.4);
  line(1.8, -28.4, 3.4, -29.9);
  line(0.2, -28.4, 0.2, -27.4);
  line(0.2, -27.4, 1.2, -27.4);
  line(1.2, -27.4, 1.2, -28.4);
  for (const x of [-4.4, 4.8]) {
    for (const [dx, dy] of [
      [0, 0],
      [0.5, 0.5],
      [0, 0.5],
      [0.5, 0],
    ]) {
      painter.dot(...at(x + dx, -30.6 + dy), toneColor(SCARF, 4));
    }
  }
}

export const mocNhan: MobArt = {
  w: 52,
  h: 50,
  walkDuration: 1,
  wobbles: true,
  dissolveColor: '#e6bf86',
  paint: (painter, pose, centerX, groundY) => {
    const tilt = pose.hurt ? Math.sin(pose.hurt * 11) * (1 - pose.hurt) * 0.42 : pose.breath * 0.02;
    const [cos, sin] = [Math.cos(tilt), Math.sin(tilt)];
    const at: Place = (x, y) => [centerX + x * cos - y * sin, groundY + x * sin + y * cos];
    const sway = pose.breath + pose.hurt * 6 * Math.sin(pose.hurt * 20);
    // đế chữ thập và cọc, đứng yên khi thân lắc
    painter.capsule(centerX - 9.4, groundY - 1.2, 1.7, centerX + 9.4, groundY - 1.2, 1.7, OLD_LOG).endPart(1, 1);
    painter.ellipse(centerX - 1, groundY - 0.6, 4.4, 1.7, OLD_LOG, 0, -0.1).endPart(1, 1);
    painter.capsule(centerX, groundY - 2, 1.9, ...at(0, -11), 1.9, OLD_LOG).endPart(1, 1);

    const tail: Spot[] = [
      at(-3.4, -26),
      at(-7.4 - sway * 0.6, -24.6),
      at(-10.4 - sway, -20.6 + sinTurn(pose.time) * 0.8),
    ];
    drawArms(painter, at, sway);
    drawLog(painter, at, tilt, -16.6, 7, 9.2);
    drawMarks(painter, at);
    painter.endPart(0, 0);
    drawRopeBand(painter, at, -23.4, 6.2);
    drawRopeBand(painter, at, -11, 6.2);
    painter.stroke(tail, 0.8, 1.3, SCARF, (t, side) => 0.5 + side * 0.22 - t * 0.1).endPart(1, 0);
    drawLog(painter, at, tilt, -32, 6.4, 5.9);
    // vài cọng rơm làm tóc
    for (let straw = 0; straw < 6; straw++) {
      const lean = (straw - 2.5) * 0.9;
      const path: Spot[] = [
        at(lean * 0.4, -37.2),
        at(lean + sway * 0.2, -39.4),
        at(lean * 1.9 + sway * 0.5, -40.4 + Math.abs(lean) * 0.5),
      ];
      painter.stroke(path, 0.45, 0.15, STRAW, () => 0.42 + hash2d(straw, 9) * 0.36);
    }
    painter.endPart(1, 0);
    drawFace(painter, at);
    painter.endPart(0, 0);
    const knot: Spot[] = [at(-5, -26.8), at(0, -25.4), at(5, -26.6)];
    painter.stroke(knot, 1.5, 1.4, SCARF, (t, side) => 0.5 + side * 0.24 + Math.sin(t * 16) * 0.08).endPart(2, 0);
    painter.ellipse(...at(-3.6, -25.8), 1.5, 1.4, SCARF).endPart(1, 0);
  },
};
