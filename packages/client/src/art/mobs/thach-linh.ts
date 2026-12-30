/** Thạch Linh: tảng đá sống có mầm cây trên đầu. Thủ lĩnh Cự Nham Tướng đội trên vai cả một mảnh đảo mây. */
import { lerp, pulse, sinTurn, smooth } from '../drawing/math';
import type { Painter } from '../drawing/painter';
import { tones } from '../drawing/tones';
import type { Spot } from '../drawing/curves';
import type { Tones } from '../drawing/tones';
import type { MobArt, MobPose } from './mob-art';
import { footStep } from './mob-parts';
import { drawRock } from './rocks';

interface GolemLook {
  stone: Tones;
  /** Đá nằm khuất: tay chân phía sau, khớp nối, bụng. */
  shaded: Tones;
  moss: Tones;
  /** Lửa trong khe nứt, lõi ngực và mắt. */
  ember: Tones;
}
const COMMON: GolemLook = {
  stone: tones('#3a4256', '#6e7a90', '#b8c4d2'),
  shaded: tones('#282d3e', '#4d566a', '#828fa2'),
  moss: tones('#2c5a34', '#5c9444', '#b0d86c'),
  ember: tones('#8a2414', '#f07a34', '#ffe29a'),
};
const LEADER: GolemLook = {
  stone: tones('#352f48', '#645a7c', '#aa9cc0'),
  shaded: tones('#221d30', '#443c58', '#746a8c'),
  moss: tones('#1f5a48', '#3f9a72', '#a4e4a8'),
  ember: tones('#a02c10', '#ff8a2c', '#fff0a8'),
};
const LEAF = tones('#1f6a44', '#46a45a', '#b8ec84');
const TRUNK = tones('#3a2420', '#6e4a34', '#a87c50');
const WATER = tones('#3c86b4', '#8cd0ea', '#f0fcff');
const CLOUD = tones('#8fa4c8', '#cfdcf0', '#ffffff');
const GOLD = tones('#7a4a1c', '#d8a03c', '#ffeaa0');

/** Bút, dáng và những số mà bộ phận nào cũng cần. */
interface Golem {
  painter: Painter;
  pose: MobPose;
  look: GolemLook;
  x: number;
  y: number;
  /** Khe nứt sáng tới đâu: rực lên lúc lấy đà và ra đòn. */
  glow: number;
}

function drawVein({ painter, look, glow }: Golem, spots: Spot[]) {
  painter.stroke(spots, 0.42, 0.2, look.ember, (t, side) => glow + 0.05 - Math.abs(side) * 0.2 - t * 0.2);
  painter.endPart(1, 0);
}

function drawLegs({ painter, pose, look, x, y }: Golem, groundY: number) {
  for (const isBack of [true, false]) {
    const tone = isBack ? look.shaded : look.stone;
    const phase = pose.stride + (isBack ? 0.5 : 0);
    const [footX, footY] = footStep(x + (isBack ? 6 : -6), groundY - 3, phase, pose.strideStrength * 5, 5);
    const shin = { tones: look.shaded, seed: isBack ? 5 : 6, rotation: 0.2 };
    drawRock(painter, (x + (isBack ? 5 : -5) + footX) / 2, (y + 11 + footY) / 2 - 0.5, 4.2, 4.6, shin);
    const moss = { tones: look.moss, cover: 0.1 };
    drawRock(painter, footX + 0.8, footY + 0.2, 6, 3.7, { tones: tone, seed: isBack ? 7 : 8, rotation: 0.03, moss });
    for (const toe of [-1, 1]) {
      drawRock(painter, footX + 2.6 + toe * 1.8, footY + 1.6, 1.9, 1.5, { tones: tone, seed: 12 + toe });
    }
  }
}

/** Một cánh tay từ vai tới nắm đấm. side: -1 là tay khuất phía sau, 1 là tay trước. */
function drawArm(golem: Golem, side: -1 | 1, angle: number) {
  const { painter, look, x, y } = golem;
  const tone = side < 0 ? look.shaded : look.stone;
  const seed = side < 0 ? 20 : 30;
  const shoulderX = x + side * 13;
  const shoulderY = y - 4;
  const elbowX = shoulderX + Math.cos(angle) * 8;
  const elbowY = shoulderY + Math.sin(angle) * 8;
  const bend = angle + (side > 0 ? 0.25 : 0.2);
  const alongX = Math.cos(bend);
  const alongY = Math.sin(bend);
  const fistX = elbowX + alongX * 8.6;
  const fistY = elbowY + alongY * 8.6;
  const upper = { tones: look.shaded, seed: seed + 1, rotation: angle };
  drawRock(painter, (shoulderX + elbowX) / 2, (shoulderY + elbowY) / 2, 4.6, 3.2, upper);
  const fore = { tones: tone, seed: seed + 2, rotation: bend };
  drawRock(painter, lerp(elbowX, fistX, 0.35), lerp(elbowY, fistY, 0.35), 5, 4, fore);
  drawVein(golem, [
    [elbowX, elbowY],
    [lerp(elbowX, fistX, 0.4) + 0.6, lerp(elbowY, fistY, 0.4) - 0.6],
    [lerp(elbowX, fistX, 0.62), lerp(elbowY, fistY, 0.62) + 1],
  ]);
  const fistMoss = side < 0 ? { tones: look.moss, cover: 0.3 } : undefined;
  drawRock(painter, fistX, fistY, 5.4, 5.2, { tones: tone, seed: seed + 3, rotation: bend, moss: fistMoss });
  for (const finger of [-1, 0, 1]) {
    const fingerX = fistX + alongX * 3.6 - alongY * finger * 3;
    const fingerY = fistY + alongY * 3.6 + alongX * finger * 3;
    drawRock(painter, fingerX, fingerY, 2.3, 2, { tones: tone, seed: seed + 6 + finger, rotation: bend });
  }
  const shoulderMoss = { tones: look.moss, cover: 0.62 };
  drawRock(painter, shoulderX, shoulderY, 6, 5.4, { tones: tone, seed, rotation: side * 0.3, moss: shoulderMoss });
}

/** Gai đá trên lưng, bụng, hai tảng ngực và mạch lửa chạy giữa các tảng. */
function drawTorso(golem: Golem) {
  const { painter, look, x, y } = golem;
  const { stone, shaded, moss } = look;
  for (const [offsetX, offsetY, length, rotation] of [
    [-11, -11, 6, -2.1],
    [-6, -14, 8, -1.85],
    [0, -14, 6, -1.65],
  ]) {
    const spikeX = x + offsetX + Math.cos(rotation) * length * 0.5;
    const spikeY = y + offsetY + Math.sin(rotation) * length * 0.5;
    drawRock(painter, spikeX, spikeY, length * 0.8, 2.5, { tones: shaded, seed: 40 + length, rotation });
  }
  drawRock(painter, x + 0.5, y + 7, 10.6, 7.6, { tones: shaded, seed: 50 });
  const leftChest = { tones: stone, seed: 51, rotation: -0.15, moss: { tones: moss, cover: 0.42 } };
  drawRock(painter, x - 5.4, y - 3, 9, 9.2, leftChest);
  const rightChest = { tones: stone, seed: 52, rotation: 0.2, moss: { tones: moss, cover: 0.2 } };
  drawRock(painter, x + 6, y - 2.6, 8.4, 8.8, rightChest);
  drawRock(painter, x + 3, y + 7.4, 6.4, 4.6, { tones: stone, seed: 53, rotation: 0.1 });
  const veins: Spot[][] = [
    [
      [0.8, -10],
      [0.2, -5],
      [1, -1],
    ],
    [
      [1, 3],
      [-2, 7],
      [-1, 12],
    ],
    [
      [-1, 1],
      [-6, 3.4],
      [-10, 1.6],
    ],
    [
      [3, 1],
      [8, 3],
      [11.5, 1],
    ],
  ];
  for (const spots of veins) {
    drawVein(
      golem,
      spots.map(([offsetX, offsetY]): Spot => [x + offsetX, y + offsetY]),
    );
  }
}

/** Viên hổ phách trong ngực, phồng lên khi lấy đà. */
function drawCore({ painter, pose, look, x, y, glow }: Golem) {
  const radius = 3.2 + pose.wind * 1.2;
  const socket = { tones: look.shaded, seed: 60, rotation: 0.3, lift: -0.1 };
  drawRock(painter, x + 1.2, y + 0.8, radius + 1.5, radius + 1.4, socket);
  painter.shape(x - 6, y - 7, x + 8, y + 8, look.ember, (px, py) => {
    const u = (px - x - 1.2) / radius;
    const v = (py - y - 0.8) / radius;
    if (Math.abs(u) + Math.abs(v) * 0.86 > 1.06) return NaN;
    const facet = (u + v * 0.2 > 0 ? 0.62 : 0.42) + (v < 0 ? 0.2 : 0);
    const heart = Math.abs(u) + Math.abs(v) < 0.4 ? 0.24 : 0;
    return facet + heart + (glow - 0.62) * 0.4;
  });
  painter.endPart(2, 0);
}

function drawHead(golem: Golem) {
  const { painter, pose, look, x, y } = golem;
  const headX = x + 4.4 + pose.act;
  const headY = y - 17.4 + pose.breath * 0.6 - pose.wind * 1.5;
  drawRock(painter, headX + 1.4, headY + 4, 5.8, 3, { tones: look.shaded, seed: 71, rotation: 0.05 });
  const skull = { tones: look.stone, seed: 70, rotation: 0.05, moss: { tones: look.moss, cover: 0.5 } };
  drawRock(painter, headX, headY - 0.8, 7.8, 6.4, skull);
  // khe mắt tối, hai con mắt lửa rồi gờ mày đè lên trên
  const isSlit = (px: number, py: number) =>
    Math.abs(py - headY - 0.8) < 1.5 - Math.abs(px - headX - 2.6) * 0.09 && px > headX - 2.8 && px < headX + 7.4;
  painter.shape(headX - 3, headY - 1, headX + 8, headY + 2.4, look.shaded, (px, py) => (isSlit(px, py) ? 0.04 : NaN));
  painter.endPart(1, 0);
  for (const offset of [0.4, 5]) {
    const eyeX = headX + offset;
    painter.shape(eyeX - 1.6, headY - 1, eyeX + 1.6, headY + 2.4, look.ember, (px, py) => {
      const distance = Math.hypot((px - eyeX) / 1.5, (py - headY - 0.8) / 0.95);
      return distance > 1 ? NaN : 0.98 - distance * 0.42;
    });
    painter.endPart(0, 0);
  }
  const brow = { tones: look.stone, seed: 72, rotation: 0.08, lift: 0.06 };
  drawRock(painter, headX + 2.8, headY - 1.7, 5.6, 1.5, brow);
  if (pose.isLeader) {
    drawHorns(golem, headX, headY);
  } else {
    drawSprout(golem, headX, headY);
  }
}

/** Mầm cây mọc trên đầu, đung đưa theo nhịp thở. */
function drawSprout({ painter, pose }: Golem, headX: number, headY: number) {
  const sway = pose.breath * 0.7;
  const tipX = headX - 1.7 + sway * 0.4;
  const stem: Spot[] = [
    [headX - 2, headY - 6.6],
    [headX - 2.4, headY - 9],
    [tipX, headY - 11],
  ];
  painter.stroke(stem, 0.35, 0.3, LEAF, () => 0.4).endPart(1, 0);
  for (const side of [-1, 1]) {
    const leaf: Spot[] = [
      [tipX, headY - 10.8],
      [headX - 1.7 + side * 2 + sway, headY - 12.8],
      [headX - 1.7 + side * 4 + sway, headY - 12],
    ];
    painter.stroke(leaf, 0.3, 0.2, LEAF, (_, across) => 0.56 + across * 0.2 + side * 0.1, 0.95).endPart(1, 0);
  }
}

/** Cặp sừng đá bịt vàng của thủ lĩnh. */
function drawHorns({ painter, look }: Golem, headX: number, headY: number) {
  for (const side of [-1, 1]) {
    const rootX = headX + 0.6 + side * 5.4;
    const bendX = rootX + side * 4.4;
    drawRock(painter, (rootX + bendX) / 2, headY - 6, 3.6, 2.1, {
      tones: look.shaded,
      seed: 80 + side,
      rotation: side * -0.75,
    });
    const tip: Spot[] = [
      [bendX - side * 0.4, headY - 7.6],
      [bendX + side * 1, headY - 11],
      [bendX - side * 0.6, headY - 15],
    ];
    painter.stroke(tip, 1.7, 0.2, GOLD, (t, across) => 0.5 + across * 0.22 + t * 0.3).endPart(2, 1);
  }
}

/** Mảnh đảo mây trên vai thủ lĩnh: vách đá, cỏ, cây thông cong và dòng thác đổ xuống lưng. */
function drawIsland({ painter, pose, look, x, y }: Golem) {
  const centerX = x - 13;
  const top = y - 14 + pose.breath * 0.4;
  drawRock(painter, centerX + 1, top + 5, 7, 5.4, { tones: look.shaded, seed: 91, rotation: 0.4 });
  drawRock(painter, centerX, top + 1, 11, 4.6, {
    tones: look.stone,
    seed: 90,
    moss: { tones: look.moss, cover: 0.95 },
  });
  const trunk: Spot[] = [
    [centerX + 1, top - 2],
    [centerX - 1.6, top - 6],
    [centerX + 1.4, top - 10],
    [centerX + 0.4, top - 14],
  ];
  painter.stroke(trunk, 1.1, 0.5, TRUNK, (_, across) => 0.5 + across * 0.3).endPart(2, 1);
  const sway = pose.breath * 0.4;
  for (const [offsetX, offsetY, width] of [
    [-3.6, -8.4, 5],
    [4.6, -10.4, 4.8],
    [0.4, -15, 5.4],
  ]) {
    painter.ellipse(centerX + offsetX + sway, top + offsetY, width, 2.3, LEAF).endPart(2, 1);
    painter
      .ellipse(centerX + offsetX + 0.8 + sway, top + offsetY - 1.3, width * 0.62, 1.3, LEAF, 0, 0.14)
      .endPart(0, 0);
  }
  // nước trôi xuống theo thời gian, vệt sáng tối chạy dọc dòng thác
  const flow = pose.time * 2;
  const fall: Spot[] = [
    [centerX - 6, top - 0.6],
    [centerX - 9, top + 1.4],
    [centerX - 9.6, top + 8],
    [centerX - 9.4, top + 15],
  ];
  const ripple = (t: number, across: number) => 0.62 + sinTurn(t * 3 - flow + across * 0.2) * 0.2 + across * 0.12;
  painter.stroke(fall, 1.3, 1.7, WATER, ripple).endPart(2, 0);
  for (const [offsetX, offsetY, radius] of [
    [-11.4, 15.4, 2.3],
    [-7.6, 16, 2.7],
    [-9.6, 17, 2.4],
  ]) {
    const puff = radius + sinTurn(pose.time, offsetX * 0.1) * 0.25;
    painter.ellipse(centerX + offsetX, top + offsetY, puff, puff * 0.8, CLOUD, 0, 0.08).endPart(1, 0);
  }
}

/** Mảnh đá văng lên khi nắm đấm chạm đất. */
function drawShards({ painter, pose, look, x }: Golem, groundY: number) {
  if (pose.act <= 0.3 || pose.act >= 0.85) return;
  const rise = pulse((pose.act - 0.3) / 0.55);
  for (const [offset, height, size] of [
    [15, 7, 1.7],
    [21, 11, 2.1],
    [27, 8, 1.6],
    [31, 4, 1.3],
  ]) {
    const shard = { tones: look.stone, seed: 100 + offset, rotation: pose.act * offset };
    drawRock(painter, x + offset, groundY - 2 - rise * height, size, size * 0.8, shard);
  }
}

export const thachLinh: MobArt = {
  w: 80,
  h: 74,
  walkDuration: 0.95,
  dissolveColor: '#ff7a58',
  paint: (painter, pose, centerX, groundY) => {
    const bob = pose.strideStrength * Math.abs(sinTurn(pose.stride)) * 1.6;
    const isStriking = pose.wind > 0.2 || pose.act > 0;
    const golem: Golem = {
      painter,
      pose,
      look: pose.isLeader ? LEADER : COMMON,
      x: centerX - pose.wind * 2 + pulse(pose.act) * 3 - pose.hurt * 2,
      y: groundY - 21 - bob + pose.breath * 0.7 + pulse(pose.act) * 2,
      glow: 0.62 + pose.breath * 0.1 + (isStriking ? 0.3 : 0),
    };
    const swing = pose.strideStrength * sinTurn(pose.stride) * 0.35 - pose.breath * 0.05;
    drawLegs(golem, groundY);
    drawArm(golem, -1, 2 - swing);
    if (pose.isLeader) {
      drawIsland(golem);
    }
    drawTorso(golem);
    drawCore(golem);
    drawHead(golem);
    const isPunching = pose.act > 0;
    const reach = isPunching ? smooth(pose.act * 3.2) : smooth(pose.wind);
    drawArm(golem, 1, isPunching ? lerp(-1.6, 1.25, reach) : lerp(1.1 + swing, -1.75, reach));
    drawShards(golem, groundY);
  },
};
