/** Gà trống, gà mái, gà con trong sân: lông xếp vảy, cườm ở cổ, chân có ngón. Vẽ quay mặt sang phải. */
import { rgb } from '../drawing/colors';
import type { Spot } from '../drawing/curves';
import { hash2d, lerp, noise, sinTurn } from '../drawing/math';
import { litFrom } from '../drawing/painter';
import type { Painter } from '../drawing/painter';
import { tones } from '../drawing/tones';
import type { Tones } from '../drawing/tones';
import type { CritterClip } from './critter-clips';

const PUPIL = rgb('#140e18');
const SHINE = rgb('#fff8e8');
const LEG = tones('#8a5a1c', '#d8a23c', '#f8dc84');
const COMB = tones('#7c141c', '#d03034', '#ff8068');

interface FowlLook {
  /** Chiều cao cả con, tính bằng đơn vị game. */
  size: number;
  body: Tones;
  wing: Tones;
  hackle: Tones;
  tail: Tones;
  isRooster: boolean;
}
export const ROOSTER: FowlLook = {
  size: 23,
  body: tones('#3c1c18', '#7c3420', '#c06834'),
  wing: tones('#2c1c24', '#6c2c20', '#c8682c'),
  hackle: tones('#a04c18', '#e89a34', '#ffe08c'),
  tail: tones('#10202c', '#1f4a50', '#5cb09c'),
  isRooster: true,
};
export const HEN: FowlLook = {
  size: 19,
  body: tones('#6c3c24', '#b07444', '#e4b884'),
  wing: tones('#54301f', '#94582f', '#cc9458'),
  hackle: tones('#8c5428', '#cc8c4c', '#f4d09c'),
  tail: tones('#3c2420', '#6c4430', '#a87850'),
  isRooster: false,
};

/** Đang làm gì thì đầu ở đâu, cánh dang bao nhiêu. */
interface FowlMotion {
  peck: number;
  stride: number;
  flap: number;
  t: number;
}
export function fowlMotion(clip: CritterClip, t: number): FowlMotion {
  // mổ hai cái rồi ngẩng lên nuốt
  const peck = clip === 'act' ? Math.max(0, Math.sin(Math.min(1, t * 1.5) * Math.PI * 3)) ** 0.7 : 0;
  const isMoving = clip === 'walk' || clip === 'flee';
  const flap = clip === 'flee' ? 0.45 + 0.55 * Math.abs(sinTurn(t * 2)) : 0;
  return { peck, stride: isMoving ? sinTurn(t) : 0, flap, t };
}

/** Lông xếp như vảy cá: mỗi chiếc sáng ở giữa, viền dưới tối. */
function featherShade(x: number, y: number, width: number, height: number) {
  const row = Math.floor(y / height);
  const inRow = y / height - row;
  const across = (((x / width + (row % 2) * 0.5) % 1) + 1) % 1;
  const edge = Math.hypot((across - 0.5) * 1.7, inRow - 0.1);
  return edge > 0.84 ? -0.2 : 0.07 - inRow * 0.08;
}

export function drawFowl(painter: Painter, look: FowlLook, ground: number, middle: number, motion: FowlMotion) {
  const { size, body, wing, hackle, isRooster } = look;
  const { peck, stride, flap } = motion;
  const bob = Math.abs(stride) * size * 0.03;
  // mổ thì cả thân chúc xuống, đuôi vểnh lên, xoay quanh hông
  const tip = peck * 0.62;
  const [cos, sin] = [Math.cos(tip), Math.sin(tip)];
  const at = (x: number, y: number): Spot => {
    const dx = x + 0.02;
    const dy = y - 0.3;
    return [middle + (dx * cos + dy * sin - 0.02) * size, ground - (dy * cos - dx * sin + 0.3) * size - bob];
  };
  drawFowlLeg(painter, size, ground, middle, -stride, true);
  drawFowlTail(painter, look, at);

  // thân hình thuyền: ức đầy, lưng dốc lên về phía đuôi
  const blobs = [
    { x: 0, y: 0.42, rx: 0.27, ry: 0.17, turn: -0.16 },
    { x: 0.15, y: 0.42, rx: 0.15, ry: 0.17, turn: 0.2 },
    { x: -0.19, y: 0.49, rx: 0.14, ry: 0.11, turn: -0.4 },
  ].map(blob => {
    const [cx, cy] = at(blob.x, blob.y);
    return { ...blob, cx, cy, rx: blob.rx * size, ry: blob.ry * size, turn: blob.turn + tip };
  });
  const [bodyX, bodyY] = at(0, 0.42);
  painter.shape(bodyX - size * 0.45, bodyY - size * 0.36, bodyX + size * 0.45, bodyY + size * 0.36, body, (x, y) => {
    let best = NaN;
    let closest = 1;
    for (const { cx, cy, rx, ry, turn } of blobs) {
      const [c, s] = [Math.cos(turn), Math.sin(turn)];
      const u = ((x - cx) * c + (y - cy) * s) / rx;
      const v = ((y - cy) * c - (x - cx) * s) / ry;
      const distance = u * u + v * v;
      if (distance < closest) {
        closest = distance;
        best = litFrom(u * c - v * s, u * s + v * c);
      }
    }
    return best + featherShade(x - bodyX, y - bodyY, size * 0.1, size * 0.075);
  });
  painter.endPart(1, 1);
  drawFowlLeg(painter, size, ground, middle, stride, false);

  const headX = 0.29 + peck * 0.16;
  const headY = (isRooster ? 0.88 : 0.82) - peck * (isRooster ? 0.47 : 0.45);
  drawHackle(painter, hackle, size, at, headX, headY);
  drawFowlHead(painter, look, at, headX, headY, tip + peck * 0.7);
  drawFowlWing(painter, wing, size, at, flap);
}
/** Đùi lông, cẳng mảnh có khớp, ba ngón trước một ngón sau. */
function drawFowlLeg(painter: Painter, size: number, ground: number, middle: number, stride: number, isFar: boolean) {
  const lift = Math.max(0, stride) * size * 0.07;
  const hipX = middle + (isFar ? 0.05 : -0.03) * size;
  const footX = hipX + stride * size * 0.13;
  const heel: Spot = [hipX + stride * size * 0.03 - size * 0.05, ground - size * 0.17 - lift * 0.4];
  const foot: Spot = [footX, ground - lift - 0.3];
  const dim = isFar ? -0.2 : 0;
  painter.stroke(
    [[hipX, ground - size * 0.28], heel, foot],
    size * 0.018 + 0.08,
    0.26,
    LEG,
    (_, side) => 0.5 + side * 0.2 + dim,
  );
  for (const [reach, rise] of [
    [0.1, 0],
    [0.075, 0.025],
    [-0.05, 0],
  ]) {
    painter.stroke(
      [foot, [footX + reach * size, ground - lift - 0.2 - rise * size]],
      0.32,
      0.22,
      LEG,
      () => 0.52 + dim,
    );
  }
  painter.endPart(1, 0);
}
function drawFowlTail(painter: Painter, { size, tail, isRooster }: FowlLook, at: (x: number, y: number) => Spot) {
  const plumes = isRooster
    ? [
        // lông cong như lưỡi liềm, dài ngắn khác nhau
        [0.34, 0.5, -0.24, 0.05],
        [0.44, 0.42, -0.34, 0.045],
        [0.5, 0.28, -0.42, 0.045],
        [0.48, 0.12, -0.42, 0.04],
        [0.4, 0.0, -0.34, 0.035],
      ]
    : [
        [0.14, 0.26, -0.07, 0.05],
        [0.19, 0.23, -0.1, 0.05],
        [0.22, 0.17, -0.13, 0.05],
        [0.22, 0.09, -0.14, 0.045],
      ];
  plumes.forEach(([back, up, , width], i) => {
    const root = at(-0.24, 0.5);
    const crest = at(-0.24 - back * 0.55, 0.52 + up + (isRooster ? 0.08 : 0.02));
    const end = isRooster ? at(-0.24 - back, 0.42 + up * 0.55) : at(-0.24 - back, 0.54 + up);
    const shade = (t: number, side: number) =>
      0.4 + side * 0.24 + (i % 2 ? 0.1 : 0) + (t > 0.3 && t < 0.55 ? 0.16 : 0) - t * 0.08;
    painter.stroke([root, crest, end], size * 0.03, size * 0.016, tail, shade, size * width).endPart(1, 1);
  });
}
/** Lông cườm từ gáy xòe xuống vai, từng sợi nhọn đầu. */
function drawHackle(
  painter: Painter,
  hackle: Tones,
  size: number,
  at: (x: number, y: number) => Spot,
  headX: number,
  headY: number,
) {
  painter
    .stroke(
      [at(headX, headY), at(lerp(0.22, headX, 0.5) + 0.01, lerp(0.56, headY, 0.5)), at(0.12, 0.48)],
      size * 0.062,
      size * 0.14,
      hackle,
      (_, side) => 0.42 + side * 0.24,
    )
    .endPart(1, 1);
  for (let strand = 0; strand < 11; strand++) {
    const across = strand / 10 - 0.5;
    const root = at(headX - 0.02 + across * 0.07, headY - 0.07);
    const end = at(0.13 + across * 0.3, 0.42 - Math.cos(across * 3) * 0.05 + (strand % 2) * 0.035);
    const middle = at((headX + 0.13 + across * 0.3) / 2 + 0.015, (headY + 0.42) / 2 + 0.03);
    painter.stroke(
      [root, middle, end],
      size * 0.014,
      0.12,
      hackle,
      (t, side) => 0.62 + side * 0.2 - t * 0.2 + across * 0.2,
      size * 0.014,
    );
    if (strand % 3 === 2) {
      painter.endPart(1, 0);
    }
  }
  painter.endPart(1, 0);
}
function drawFowlHead(
  painter: Painter,
  { size, hackle, isRooster }: FowlLook,
  at: (x: number, y: number) => Spot,
  headX: number,
  headY: number,
  turn: number,
) {
  const [cx, cy] = at(headX, headY);
  const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
  const onHead = (x: number, y: number): Spot => [cx + (x * cos + y * sin) * size, cy - (y * cos - x * sin) * size];
  // mào răng cưa: gà trống cao, gà mái thấp
  const crest = isRooster ? 1 : 0.55;
  [-0.075, -0.035, 0.005, 0.045].forEach((x, i) => {
    const height = (0.1 + (i === 1 || i === 2 ? 0.045 : 0)) * crest;
    painter.stroke(
      [onHead(x + 0.01, 0.03), onHead(x - 0.006, 0.045 + height)],
      size * 0.024,
      size * 0.008,
      COMB,
      (_, side) => 0.5 + side * 0.24,
    );
  });
  painter.endPart(1, 0);
  painter.ellipse(cx, cy, size * 0.078, size * 0.07, hackle, turn).endPart(1, 1);
  const [faceX, faceY] = onHead(0.035, -0.005);
  painter.ellipse(faceX, faceY, size * 0.045, size * 0.04, COMB, turn, 0.06).endPart(0, 0);
  painter
    .stroke(
      [onHead(0.062, 0.006), onHead(0.105, 0.002), onHead(0.13, -0.022)],
      size * 0.026,
      0.14,
      LEG,
      (_, side) => 0.6 - side * 0.16,
    )
    .endPart(1, 0);
  const [wattleX, wattleY] = onHead(0.05, -0.085);
  painter
    .ellipse(wattleX, wattleY, size * 0.024 * (isRooster ? 1.2 : 0.8), size * (isRooster ? 0.055 : 0.032), COMB)
    .endPart(1, 0);
  const eye = onHead(0.032, 0.012);
  painter.dot(...eye, PUPIL).dot(eye[0] + 0.5, eye[1], SHINE);
}
/** Cánh khép: lông vai xếp vảy, lông dài xuôi về phía đuôi. Hoảng thì dang lên quạt. */
function drawFowlWing(painter: Painter, wing: Tones, size: number, at: (x: number, y: number) => Spot, flap: number) {
  const feathers = 6;
  for (let i = 0; i < feathers; i++) {
    const part = i / (feathers - 1);
    const root = at(0.08 - part * 0.05, 0.46 + flap * 0.04 - part * 0.05);
    const end = flap
      ? at(-0.16 - part * 0.12, 0.5 + flap * (0.62 - part * 0.34))
      : at(-0.29 + part * 0.07, 0.47 - part * 0.12);
    const middle: Spot = [(root[0] + end[0]) / 2, (root[1] + end[1]) / 2 + size * (flap ? -0.02 : 0.03)];
    const shade = (t: number, side: number) => 0.46 + side * 0.26 - (t > 0.82 ? 0.18 : 0) + (i % 2 ? 0.05 : 0);
    painter.stroke([root, middle, end], size * 0.045, size * 0.022, wing, shade, size * 0.012).endPart(1, 1);
  }
  const [shoulderX, shoulderY] = at(0.06, 0.45 + flap * 0.05);
  painter.shape(
    shoulderX - size * 0.16,
    shoulderY - size * 0.13,
    shoulderX + size * 0.16,
    shoulderY + size * 0.13,
    wing,
    (x, y) => {
      const u = (x - shoulderX) / (size * 0.13);
      const v = (y - shoulderY) / (size * 0.095);
      if (u * u + v * v > 1) return NaN;
      return litFrom(u, v) + featherShade(x - shoulderX, y - shoulderY, size * 0.07, size * 0.05) * 1.2;
    },
  );
  painter.endPart(1, 1);
}

const DOWN_YELLOW = tones('#b8842c', '#f4cc54', '#fff4bc');
/** Gà con: cục lông tơ mép xù, cánh bé tí. */
export function drawChick(painter: Painter, clip: CritterClip, t: number) {
  const { peck, stride, flap } = fowlMotion(clip, t);
  const ground = 11.2;
  const bob = Math.abs(stride) * 0.5;
  for (const side of [-1, 1]) {
    const footX = 6 + side * 0.9 + side * stride * 1.2;
    painter.stroke(
      [
        [6 + side * 0.7, ground - 3],
        [footX, ground - 0.3 - Math.max(0, side * stride) * 0.8],
      ],
      0.3,
      0.26,
      LEG,
      () => 0.44,
    );
    painter.stroke(
      [
        [footX - 0.3, ground - 0.3],
        [footX + 1, ground - 0.3],
      ],
      0.3,
      0.2,
      LEG,
      () => 0.54,
    );
  }
  painter.endPart(1, 0);
  const fluff = (cx: number, cy: number, radius: number, lift: number) => {
    painter.shape(cx - radius - 1, cy - radius - 1, cx + radius + 1, cy + radius + 1, DOWN_YELLOW, (x, y) => {
      const angle = Math.atan2(y - cy, x - cx);
      const ragged = radius * (0.9 + hash2d(Math.floor((angle + 4) * 5), Math.round(cx)) * 0.2);
      const distance = Math.hypot(x - cx, y - cy) / ragged;
      return distance > 1
        ? NaN
        : litFrom(((x - cx) / ragged) * 0.8, ((y - cy) / ragged) * 0.8) + lift + (noise(x * 1.6, y * 1.6) - 0.5) * 0.24;
    });
    painter.endPart(1, 1);
  };
  fluff(5.8, ground - 4.4 - bob, 2.9, 0);
  painter
    .stroke(
      [
        [5.6, ground - 5 - bob],
        [4.2, ground - 4.6 - bob - flap * 2],
        [2.8, ground - 4 - bob - flap * 3.4],
      ],
      0.9,
      0.3,
      DOWN_YELLOW,
      (_, side) => 0.38 + side * 0.2,
    )
    .endPart(1, 1);
  const headX = 8.2 + peck * 1;
  const headY = ground - 7.6 - bob + peck * 4.6;
  fluff(headX, headY, 2, 0.06);
  painter
    .stroke(
      [
        [headX + 1.5, headY + 0.3],
        [headX + 2.9, headY + 0.6 + peck * 0.8],
      ],
      0.5,
      0.14,
      LEG,
      () => 0.6,
    )
    .endPart(1, 0);
  painter
    .dot(headX + 0.7, headY - 0.3, PUPIL)
    .dot(headX + 0.7, headY + 0.2, PUPIL)
    .dot(headX + 1.2, headY - 0.3, SHINE);
}
