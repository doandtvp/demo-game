import { darkenRamp, ramp, rgb } from '../drawing/colors';
import type { Ramp } from '../drawing/colors';
import { lerp, sinTurn, smooth } from '../drawing/math';
import { GOLD, INK, WHITE } from '../drawing/palette';
import type { Raster } from '../drawing/raster';
import type { MobArt, MobPose } from './mob-art';
import { drawLimb, footStep } from './mob-parts';

const SKIN = ramp('#3c4a3c', '#66785a', '#a2b088');
const NECK = ramp('#7a7c58', '#b0ac7c', '#e0d8a8');
const ROCK = ramp('#3a3c4c', '#62667a', '#9ea4b4');
const MOSS = ramp('#2c5a40', '#4c8c54', '#92c878');
const SAND = ramp('#9c8258', '#d0b680', '#f2e2b0');
const TRUNK = ramp('#4c3424', '#7e5a3a', '#b48c5c');
const LEAF = ramp('#1f5a44', '#389060', '#86d088');
const WOOD = ramp('#4a2c1c', '#865430', '#c08a50');
const BARNACLE = ramp('#a09a90', '#dcd6c8', '#ffffff');
const SHELL_RIM = ramp('#2e3428', '#4e583e', '#7c885c');
const flat = (color: number): Ramp => [color, color, color];

/**
 * Ngao Đảo: con rùa vác cả một hòn đảo, trên đảo có cây và rương báu mở sẵn.
 * `howl` là rụt đầu rụt chân: bằng 1 thì chỉ còn thấy hòn đảo.
 */
export const ngaoDao: MobArt = {
  w: 150,
  h: 82,
  walkDuration: 1.1,
  dissolveColor: '#a8f0d0',
  hasHowl: true,
  draw(raster, pose, centerX, groundY) {
    const hidden = pose.howl;
    const bob = pose.strideStrength * Math.abs(sinTurn(pose.stride)) * 1.4;
    const x = centerX - 6 + pose.act * 2 - pose.wind * 2 - pose.hurt * 2;
    const y = groundY - 10 - bob - pose.breath * 0.7 + hidden * 4;
    drawTailStub(raster, x, y, hidden);
    drawLegs(raster, pose, x, y, groundY, true);
    drawHead(raster, pose, x, y);
    drawIsland(raster, pose, x, y);
    drawLegs(raster, pose, x, y, groundY, false);
    drawShellRim(raster, x, y);
    if (hidden > 0.55) {
      drawShore(raster, x, groundY, (hidden - 0.55) / 0.45);
    }
  },
};

function drawTailStub(raster: Raster, x: number, y: number, hidden: number) {
  if (hidden > 0.8) return;
  raster.beginPart().polygon([x - 34, y - 2, x - 46 + hidden * 12, y + 5, x - 32, y + 6], SKIN, 1.6);
}

function drawLegs(raster: Raster, pose: MobPose, x: number, y: number, groundY: number, isFar: boolean) {
  const tuck = pose.howl;
  if (tuck > 0.85) return;
  const color = isFar ? darkenRamp(SKIN) : SKIN;
  const hips = isFar ? [-20, 22] : [-26, 16];
  hips.forEach((hip, k) => {
    const phase = pose.stride + k * 0.5 + (isFar ? 0.25 : 0);
    const [footX, footY] = footStep(x + hip + (k ? 4 : -4), groundY - 2, phase, pose.strideStrength * 5, 4);
    const endX = lerp(footX, x + hip * 0.7, tuck);
    const endY = lerp(footY, y + 2, tuck);
    drawLimb(raster, x + hip * 0.85, y + 1, endX, endY, k ? -2 : 2, 6, 4.6, color);
    raster.beginPart().ellipse(endX + 2, endY, 5.4, 2.6, color);
    for (const claw of [0, 2.6, 5]) {
      raster.dot(endX + 1.4 + claw, endY + 1, BARNACLE[1]);
    }
  });
}

/** Đầu mỏ quặp, mắt lim dim; vận đòn thì rụt cổ, cắn thì vươn dài ra. */
function drawHead(raster: Raster, pose: MobPose, x: number, y: number) {
  const { howl, wind, act, hurt } = pose;
  if (howl > 0.9) return;
  const bite = act > 0 ? (act < 0.3 ? smooth(act / 0.3) : 1 - smooth((act - 0.3) / 0.7)) : 0;
  const reach = lerp(17 - wind * 9 + bite * 15 - hurt * 7, -10, howl);
  const headX = x + 30 + reach;
  const headY = y - 9 + pose.breath * 0.8 - wind * 5 + bite * 4 + howl * 7;
  const neckY = y - 3;
  raster
    .beginPart()
    .capsule(x + 26, neckY, 7, (x + 26 + headX) / 2, (neckY + headY) / 2 + 1.5, 6, NECK)
    .capsule((x + 26 + headX) / 2, (neckY + headY) / 2 + 1.5, 6, headX - 3, headY + 1, 5.4, NECK);
  for (let fold = 0; fold < 3; fold++) {
    const t = 0.25 + fold * 0.24;
    const foldX = lerp(x + 28, headX - 3, t);
    raster.line(foldX, neckY + 4 - fold * 2, foldX + 1.4, neckY - 4 - fold * 2, NECK[0]);
  }
  const jaw = wind * 3.4 + (bite > 0.4 ? 0.6 : bite * 6);
  raster.beginPart().ellipse(headX + 2, headY + 3.6 + jaw, 6.6, 2.8, darkenRamp(SKIN), 0.1 + jaw * 0.05);
  raster.beginPart().ellipse(headX, headY, 8.6, 6.6, SKIN, 0.05);
  // mỏ quặp
  raster
    .beginPart()
    .polygon(
      [headX + 4, headY - 3.4, headX + 10.4, headY - 1.6, headX + 11.6, headY + 5.6, headX + 7.4, headY + 2.6],
      SAND,
      1.4,
    );
  raster.line(headX - 5, headY + 2.8, headX + 8, headY + 2.8, INK).dot(headX + 9, headY - 0.4, INK);
  drawEye(raster, headX + 2.4, headY - 2.4, wind > 0 || act > 0);
  // râu rêu
  for (const [offset, length] of [
    [-3, 5],
    [0, 7],
    [3, 4],
  ]) {
    const swing = sinTurn(pose.time + offset * 0.1) * 1.2;
    raster.line(headX + offset, headY + 5 + jaw, headX + offset - 1 + swing, headY + 5 + jaw + length, MOSS[1]);
  }
}
function drawEye(raster: Raster, x: number, y: number, isAwake: boolean) {
  raster.beginPart().ellipse(x, y, 2.6, isAwake ? 2.6 : 1.7, [rgb('#c89a30'), rgb('#ffd860'), WHITE]);
  raster.box(x + 0.4, y - 1, 1.2, isAwake ? 2.6 : 1.8, INK).line(x - 3, y - 2.6, x + 2.8, y - 1.8, SKIN[0], 2);
}

/** Hòn đảo trên lưng: vách đá, vạt cát, cây dương nghiêng và cái rương mở nắp. */
function drawIsland(raster: Raster, pose: MobPose, x: number, y: number) {
  drawPine(raster, pose, x - 14, y - 27);
  raster
    .beginPart()
    .polygon(
      [
        ...[x - 38, y],
        ...[x - 35, y - 11],
        ...[x - 27, y - 17],
        ...[x - 21, y - 27],
        ...[x - 9, y - 30],
        ...[x + 1, y - 23],
        ...[x + 14, y - 22],
        ...[x + 26, y - 15],
        ...[x + 34, y - 5],
        ...[x + 35, y + 1],
      ],
      ROCK,
      4,
    );
  raster
    .line(x - 27, y - 15, x - 21, y - 6, ROCK[0])
    .line(x - 21, y - 6, x - 24, y - 1, ROCK[0])
    .line(x - 6, y - 24, x - 3, y - 12, ROCK[0])
    .line(x - 3, y - 12, x - 9, y - 4, ROCK[0])
    .line(x + 16, y - 17, x + 13, y - 7, ROCK[0]);
  // mặt đá hứng nắng và mặt khuất
  raster
    .polygon([x - 26, y - 15, x - 20, y - 25, x - 13, y - 26, x - 19, y - 14], flat(ROCK[2]), 0)
    .polygon([x + 2, y - 20, x + 12, y - 19, x + 9, y - 9, x + 3, y - 12], flat(ROCK[0]), 0)
    .polygon([x + 18, y - 15, x + 25, y - 12, x + 22, y - 6], flat(ROCK[2]), 0);
  // rêu phủ mép trên, cát ở vạt trước
  for (const [mossX, mossY, width] of [
    [-30, -12, 6],
    [-21, -24, 5],
    [-13, -29, 7],
    [28, -11, 5],
  ]) {
    raster.beginPart().ellipse(x + mossX, y + mossY, width, 2.6, MOSS, 0.1);
    raster.line(x + mossX - 2, y + mossY + 2, x + mossX - 2, y + mossY + 5, MOSS[1]);
  }
  raster.beginPart().ellipse(x + 11, y - 21.5, 13, 3, SAND, 0.14);
  drawChest(raster, x + 12, y - 23, pose.time);
  for (const [offsetX, offsetY, size] of [
    [-31, -4, 2.2],
    [-27, -7, 1.6],
    [25, -4, 2],
    [21, -7, 1.5],
    [3, -6, 1.8],
  ]) {
    raster
      .beginPart()
      .polygon(
        [
          ...[x + offsetX - size * 1.3, y + offsetY + size],
          ...[x + offsetX - size * 0.6, y + offsetY - size],
          ...[x + offsetX + size * 0.6, y + offsetY - size],
          ...[x + offsetX + size * 1.3, y + offsetY + size],
        ],
        BARNACLE,
        1,
      )
      .line(
        x + offsetX - size * 0.4,
        y + offsetY - size + 1,
        x + offsetX + size * 0.4,
        y + offsetY - size + 1,
        BARNACLE[0],
      );
  }
}
function drawPine(raster: Raster, { time, strideStrength, stride }: MobPose, x: number, y: number) {
  const sway = sinTurn(time) * 0.8 + strideStrength * sinTurn(stride) * 1.6;
  const topX = x - 9 + sway;
  raster
    .beginPart()
    .capsule(x, y + 2, 2.4, x + 1, y - 8, 2, TRUNK)
    .capsule(x + 1, y - 8, 2, topX + 4, y - 18, 1.4, TRUNK);
  for (const [offsetX, offsetY, width] of [
    [7, -13, 8],
    [-6, -17, 10],
    [3, -23, 9],
  ]) {
    raster
      .beginPart()
      .ellipse(topX + 4 + offsetX + sway * 0.5, y + offsetY, width, 3.6, LEAF)
      .ellipse(topX + 2 + offsetX + sway * 0.5, y + offsetY - 2.4, width * 0.6, 2.8, LEAF);
  }
}
/** Mồi nhử: nắp mở sẵn, vàng lấp lánh. */
function drawChest(raster: Raster, x: number, y: number, time: number) {
  raster.beginPart().polygon([x - 7, y - 6, x - 9.4, y - 13, x + 3, y - 13.6, x + 6, y - 6], WOOD, 1.4);
  raster.beginPart().ellipse(x, y - 5.6, 5.8, 2.4, GOLD);
  raster
    .beginPart()
    .polygon([x - 7, y - 5, x + 7, y - 5, x + 6, y + 2, x - 6, y + 2], WOOD, 1.4)
    .line(x - 7, y - 4.6, x + 6.6, y - 4.6, GOLD[1])
    .box(x - 1, y - 4, 2.6, 3, GOLD[2]);
  if (time % 0.5 < 0.2) {
    raster.line(x + 1, y - 10, x + 5, y - 10, WHITE).line(x + 3, y - 12, x + 3, y - 8, WHITE);
  }
}
/** Vành mai rùa lộ dưới vách đá: chỗ duy nhất cho biết đây không phải đảo. */
function drawShellRim(raster: Raster, x: number, y: number) {
  raster
    .beginPart()
    .polygon(
      [
        ...[x - 40, y - 1],
        ...[x + 36, y - 1],
        ...[x + 33, y + 4],
        ...[x + 20, y + 6],
        ...[x - 22, y + 6],
        ...[x - 37, y + 4],
      ],
      SHELL_RIM,
      2.4,
    );
  for (let k = 0; k < 7; k++) {
    raster.line(x - 32 + k * 10, y, x - 30 + k * 9.6, y + 5, SHELL_RIM[0]);
  }
}
/** Lúc giả làm đảo thì vành mai vùi trong cát và bọt nước. */
function drawShore(raster: Raster, x: number, groundY: number, amount: number) {
  raster.beginPart().ellipse(x - 2, groundY - 1, 43 * amount, 5 * amount, SAND);
  for (let k = 0; k < 9; k++) {
    raster.line(x - 40 + k * 9, groundY + 1, x - 35 + k * 9, groundY + 1, rgb('#dff8ff', 0.8 * amount));
  }
}
