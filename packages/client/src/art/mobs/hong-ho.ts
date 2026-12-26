import { darkenRamp, ramp, rgb } from '../drawing/colors';
import type { Ramp } from '../drawing/colors';
import { lerp, pulse, sinTurn, TAU } from '../drawing/math';
import { CRIMSON, GOLD, INK, WHITE } from '../drawing/palette';
import type { Raster } from '../drawing/raster';
import type { MobArt, MobPose } from './mob-art';
import { drawBrushTail, drawFlame, drawLimb, footStep } from './mob-parts';

interface Colors {
  fur: Ramp;
  darkFur: Ramp;
  tailTip: Ramp;
  sock: Ramp;
  innerEar: Ramp;
  eye: string;
}
const NORMAL: Colors = {
  fur: ramp('#9c3220', '#de5c36', '#ff9e70'),
  darkFur: ramp('#54181c', '#86282a', '#b84c3c'),
  tailTip: ramp('#f0cfae', '#fff4e2', '#ffffff'),
  sock: ramp('#54181c', '#86282a', '#b84c3c'),
  innerEar: ramp('#7a2030', '#c05060', '#f0a0a0'),
  eye: '#ffd24a',
};
const PINK = ramp('#e05088', '#ff9cc0', '#ffe4f0');
const LEADER: Colors = {
  fur: ramp('#b49cc0', '#f2e8f6', '#ffffff'),
  darkFur: ramp('#7c5c88', '#c0a4cc', '#e8d8f0'),
  tailTip: PINK,
  sock: CRIMSON,
  innerEar: PINK,
  eye: '#c83a6a',
};
const CREAM = ramp('#e4bfa4', '#ffeeda', '#ffffff');
const FOX_FIRE = ramp('#ff4a86', '#ff96bc', '#ffeef6');

/** Một khung hình của con cáo, (x, y) là giữa thân. */
interface Fox {
  raster: Raster;
  pose: MobPose;
  colors: Colors;
  groundY: number;
  x: number;
  y: number;
  headX: number;
  headY: number;
  /** Đang ở đâu trong cú vồ: 0 là chạm đất, 1 là cao nhất. */
  leap: number;
}

/** Hồng Vĩ Hồ: lông lửa, ba đuôi. Thủ lĩnh là Cửu Vĩ Hồ Cơ: lông trắng, chín đuôi, trâm vàng và lục lạc. */
export const hongHo: MobArt = {
  w: 92,
  h: 64,
  walkDuration: 0.44,
  dissolveColor: '#ff9ac0',
  draw(raster, pose, centerX, groundY) {
    const { wind, breath, stride, strideStrength } = pose;
    const leap = pulse(pose.act);
    const x = centerX + 7 - wind * 5 + leap * 9 - pose.hurt * 3;
    const bob = Math.abs(sinTurn(stride)) * strideStrength * 1.6;
    const y = groundY - 13.5 + wind * 3.4 + breath * 0.5 - leap * 4 - bob;
    const fox: Fox = {
      raster,
      pose,
      colors: pose.isLeader ? LEADER : NORMAL,
      groundY,
      x,
      y,
      headX: x + 13.5 + wind * 1.5 + leap * 2,
      headY: y - 8 + wind * 4 + breath * 0.5 + sinTurn(stride + 0.2) * strideStrength * 0.8,
      leap,
    };
    const { fur } = fox.colors;
    drawTails(fox);
    drawLeg(fox, -7, 0.2, darkenRamp(fur, 0.72), true);
    drawLeg(fox, 8, 0.66, darkenRamp(fur, 0.72), false);
    raster
      .beginPart()
      .capsule(x - 7, y, 4.8, x + 7, y - 1.4, 5.4, fur)
      .capsule(x - 5, y + 2.8, 2, x + 7, y + 2.4, 2.6, CREAM);
    raster.line(x - 9, y - 4.4, x + 2, y - 6, fur[2]);
    drawLeg(fox, -8, 0, fur, true);
    drawLeg(fox, 6.5, 0.46, fur, false);
    drawMarkings(fox);
    drawHead(fox);
    if (pose.isLeader) {
      drawJewelry(fox);
    }
    if (!pose.act) {
      drawOrbitingFlames(fox);
    }
  },
};

/** Đuôi xòe quạt, vẽ từ hai mép vào giữa. Lửa hồ ly cháy ở chóp đuôi. */
function drawTails({ raster, pose, colors, x, y, leap }: Fox) {
  const { isLeader, wind, time } = pose;
  const count = isLeader ? 9 : 3;
  const tips = Array.from({ length: count }, (_, order) => {
    const index = order % 2 ? count - 1 - (order >> 1) : order >> 1;
    const spread = index / (count - 1);
    const angle = Math.PI - 0.3 + spread * (isLeader ? 2 : 1.35) + wind * 0.22 - leap * 0.3;
    const length = isLeader ? 27 + (index % 2) * 3 : 25;
    const curl = (joint: number) => sinTurn(time + spread * 0.45 - joint * 0.09) * 0.075 + (spread - 0.4) * 0.07;
    const fur = index % 2 ? colors.darkFur : colors.fur;
    return drawBrushTail(raster, x - 9, y - 1, angle, length, isLeader ? 3.5 : 4.3, fur, colors.tailTip, curl);
  });
  if (!isLeader && !wind) return;
  const flameSize = (isLeader ? 1.5 : 0.6) + wind * 1.3;
  for (const [order, tip] of tips.entries()) {
    if (isLeader && order % 2) continue;
    drawFlame(raster, tip[0], tip[1] - 2, flameSize, FOX_FIRE, time * 2 + order * 0.3);
  }
}

function drawLeg(
  { raster, pose, colors, groundY, x, y, leap }: Fox,
  hipX: number,
  phase: number,
  fur: Ramp,
  isHind: boolean,
) {
  const topX = x + hipX;
  const topY = y + 2;
  const [footX, footY] =
    leap > 0.05
      ? [topX + (isHind ? -9 : 10) * leap, y + lerp(groundY - 1 - y, 7, leap)]
      : footStep(topX, groundY - 1, pose.stride + phase, pose.strideStrength * 6.5, 5.5);
  drawLimb(raster, topX, topY, footX, footY - 1, isHind ? 2.2 : -1, isHind ? 3 : 2.2, 1.1, fur);
  raster
    .beginPart()
    .capsule(lerp(topX, footX, 0.62), lerp(topY, footY, 0.66), 1.4, footX, footY - 0.6, 1.2, colors.sock)
    .capsule(footX, footY - 0.4, 1.2, footX + 2, footY - 0.2, 0.9, colors.sock);
}

/** Vằn trên lưng; thủ lĩnh thì là hoa văn hồng. */
function drawMarkings({ raster, pose, colors, x, y }: Fox) {
  if (pose.isLeader) {
    const pink = colors.tailTip[1];
    raster.line(x - 8, y - 3, x - 2, y - 1, pink).line(x - 2, y - 1, x + 4, y - 4, pink);
    return;
  }
  for (const stripe of [-6, -2, 2]) {
    raster.line(x + stripe, y - 4.6, x + stripe - 2, y - 1, colors.darkFur[1]);
  }
}

function drawHead(fox: Fox) {
  const { raster, pose, colors, x, y, headX, headY } = fox;
  const { fur } = colors;
  const { wind, act } = pose;
  const jawDrop = act > 0.04 && act < 0.7 ? 3 : wind * 0.8;
  // cổ và chùm lông ức
  raster.beginPart().capsule(x + 7, y - 2.6, 4.6, headX - 1, headY + 1.6, 3.6, fur);
  raster
    .beginPart()
    .polygon(
      [
        ...[headX - 4, headY + 2],
        ...[headX + 3, headY + 3.4],
        ...[headX + 1, headY + 10],
        ...[headX - 2.4, headY + 8.4],
        ...[headX - 5, headY + 9.6],
      ],
      CREAM,
      1,
    );
  // tai xa
  raster
    .beginPart()
    .polygon(
      [
        ...[headX - 4.6, headY - 1.6],
        ...[headX - 6.6 - pose.strideStrength, headY - 11 + wind * 3],
        ...[headX + 0.4, headY - 4],
      ],
      darkenRamp(fur, 0.8),
    );
  raster
    .beginPart()
    .ellipse(headX, headY, 5.6, 4.7, fur, 0.1)
    .polygon([headX - 4, headY + 1, headX - 8, headY + 3.6, headX - 3, headY + 4], CREAM, 0.6);
  drawMuzzle(fox, jawDrop);
  // tai gần
  raster
    .beginPart()
    .polygon([headX - 2.4, headY - 3.2, headX - 1.2, headY - 13 + wind * 3.4, headX + 3.6, headY - 3.6], fur, 1)
    .polygon(
      [headX - 0.8, headY - 4.6, headX - 0.4, headY - 10 + wind * 3, headX + 1.8, headY - 4.6],
      colors.innerEar,
      0.4,
    );
  const eye = rgb(wind || act ? '#ff3a5a' : colors.eye);
  raster
    .line(headX + 1, headY - 0.2, headX + 4, headY - 1.4, INK, 2)
    .line(headX + 1.6, headY - 0.4, headX + 3.6, headY - 1.2, eye)
    .line(headX, headY + 0.8, headX + 1.4, headY + 0.6, rgb('#e03050'));
  raster.dot(headX + 1.6, headY - 4, rgb('#ff3050')).dot(headX + 2.2, headY - 3, rgb('#ff3050'));
}
function drawMuzzle({ raster, colors, headX, headY }: Fox, jawDrop: number) {
  if (jawDrop) {
    raster
      .beginPart()
      .capsule(headX + 3, headY + 2.4 + jawDrop * 0.5, 1.4, headX + 8, headY + 2.4 + jawDrop, 0.8, CREAM);
  }
  raster
    .beginPart()
    .capsule(headX + 3, headY + 1.2, 2.5, headX + 9, headY + 2, 1.1, colors.fur)
    .capsule(headX + 4, headY + 2.6, 1.3, headX + 8.6, headY + 2.7, 0.7, CREAM);
  raster.box(headX + 9.4, headY + 0.9, 1.6, 1.4, INK);
  if (jawDrop > 2) {
    raster.line(headX + 7.4, headY + 3, headX + 7.4, headY + 4.4, WHITE);
  }
}

/** Trâm vàng có tua, và vòng cổ lục lạc. */
function drawJewelry({ raster, pose, x, y, headX, headY }: Fox) {
  const { time } = pose;
  raster
    .beginPart()
    .ellipse(headX - 2.4, headY - 5, 2, 1.4, GOLD)
    .capsule(headX - 3, headY - 5.6, 0.7, headX - 8, headY - 8.6, 0.5, GOLD);
  raster.dot(headX - 8.4, headY - 9, WHITE);
  for (let bead = 0; bead < 4; bead++) {
    const swing = sinTurn(time + bead * 0.1) * 0.8;
    raster.dot(headX - 7.4 + swing, headY - 7 + bead * 1.6, rgb(bead % 2 ? '#ff5a86' : '#ffd870'));
  }
  raster.beginPart().capsule(x + 5, y - 6, 1.1, x + 9.4, y + 3, 1.1, GOLD);
  raster
    .beginPart()
    .ellipse(x + 9.6, y + 4.4, 1.9, 2.1, GOLD)
    .dot(x + 9.6, y + 5, CRIMSON[1]);
  for (const strand of [0, 2]) {
    const swing = sinTurn(time + strand * 0.1) * 1.2;
    raster.line(x + 9 + strand, y + 6.6, x + 8 + strand + swing, y + 10.6, CRIMSON[1]);
  }
}
/** Ba đốm lửa hồ ly bay quanh người, tụ lại khi lấy đà. */
function drawOrbitingFlames({ raster, pose, x, y }: Fox) {
  const radius = 23 - pose.wind * 6;
  for (let k = 0; k < 3; k++) {
    const angle = (pose.time + k / 3) * TAU;
    const isInFront = Math.sin(angle) > 0;
    const size = (isInFront ? 1.7 : 1.2) + pose.wind * 1.6;
    const flameX = x + Math.cos(angle) * radius;
    drawFlame(raster, flameX, y - 13 + Math.sin(angle) * 6, size, FOX_FIRE, pose.time * 3 + k * 0.33);
  }
}
