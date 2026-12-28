import { darkenRamp, ramp, rgb } from '../drawing/colors';
import type { Ramp } from '../drawing/colors';
import { cosTurn, lerp, pulse, sinTurn, smooth } from '../drawing/math';
import { GOLD, INK } from '../drawing/palette';
import type { Raster } from '../drawing/raster';
import type { MobArt, MobPose } from './mob-art';

const PLUME = ramp('#8cb0b4', '#dcf0ec', '#ffffff');
const QUILL = ramp('#4c8c98', '#94d4d0', '#dcfff4');
const COMB = ramp('#841c30', '#dc3c4c', '#ff9890');
const SCALE = ramp('#2c6474', '#4ca0a4', '#a4ecd8');
const GILL = rgb('#247084');
const FISH_EYE = ramp('#a8c4c0', '#f0fff4', '#ffffff');

/**
 * Gà gáy giả: nhìn xa là gà trống trắng, nhìn gần thì cổ có mang, chân có vảy, đuôi là đuôi cá.
 * `howl` là rướn cổ lấy hơi, `rush` là bổ nhào, `tail` là nằm bẹp dưới đất.
 */
export const bachKe: MobArt = {
  w: 116,
  h: 106,
  below: 10,
  walkDuration: 0.56,
  rushDuration: 0.22,
  flies: true,
  hasHowl: true,
  hasTail: true,
  dissolveColor: '#d8fff4',
  draw(raster, pose, centerX, groundY) {
    const isDown = pose.tail > 0;
    const flap = wingLift(pose);
    const bob = pose.wind || pose.rush || isDown ? 0 : cosTurn(pose.stride + 0.2) * 2.2;
    const x = centerX - 2 + pose.rush * 4 - pose.hurt * 5;
    const y = isDown ? groundY - 11 : groundY - 24 - bob - pose.howl * 3 + pose.rush * 4;
    const tilt = pose.rush * 0.55 - pose.howl * 0.3 - pose.wind * 0.12;
    drawFishTail(raster, x, y, tilt, pose);
    drawWing(raster, x + 4, y - 5, flap * 0.92, darkenRamp(PLUME, 0.82), darkenRamp(QUILL, 0.8));
    if (!isDown) {
      drawLegs(raster, x, y, pose);
    }
    raster.beginPart().ellipse(x - 2, y, 16, 11.4, PLUME, tilt);
    raster.beginPart().ellipse(x + 6, y + 3, 9, 7.6, PLUME, tilt);
    drawNeckAndHead(raster, x, y, tilt, pose);
    drawWing(raster, x - 1, y - 3, flap, PLUME, QUILL);
  },
};

function wingLift({ wind, act, rush, tail, howl, time, stride }: MobPose) {
  if (tail) return -0.12 + Math.max(0, sinTurn(time * 3)) * 0.22;
  if (rush) return 0.2 + cosTurn(stride) * 0.08;
  if (howl) return 0.55 + howl * 0.35 + sinTurn(time * 4) * 0.05;
  if (wind) return 0.7 + wind * 0.25;
  if (act) return lerp(0.95, -0.75, smooth(act * 3));
  return cosTurn(stride) * 0.85;
}

/** Cánh: lông tơ phía trong, năm chiếc lông cánh dài phía ngoài. `lift` 1 là giơ thẳng, -1 là quạt xuống. */
function drawWing(raster: Raster, x: number, y: number, lift: number, plume: Ramp, quill: Ramp) {
  const up = Math.abs(lift) < 0.14 ? 0.14 * (lift < 0 ? -1 : 1) : lift;
  for (let k = 4; k >= 0; k--) {
    const spread = k / 4;
    const rootX = x - 4 - spread * 7;
    const rootY = y - up * (18 - spread * 6);
    const tipX = x - 4 - spread * 29;
    const tipY = y - up * (49 - spread * 26) + spread * 3;
    raster.beginPart().capsule(rootX, rootY, 3.2, tipX, tipY, 1.6, k % 2 ? plume : quill);
  }
  // hai lớp lông tơ gối lên gốc lông cánh
  for (const [k, reach] of [22, 13].entries()) {
    for (let tuft = 0; tuft < 4; tuft++) {
      const tuftX = x + 3 - tuft * 5;
      const tuftY = y - up * (reach - tuft * (3 - k));
      raster.beginPart().capsule(x + 3 - tuft * 3.6, y + 1, 3.4, tuftX - 1, tuftY, 2.8, k ? plume : quill);
    }
  }
}

/** Đuôi cá trong mờ thay cho lông đuôi. */
function drawFishTail(raster: Raster, x: number, y: number, tilt: number, { time, stride, tail }: MobPose) {
  const sweep = sinTurn(time + stride * 0.5) * (tail ? 1 : 3);
  const rootX = x - 13;
  const rootY = y - 2 - tilt * 10;
  raster.beginPart().capsule(x - 8, y, 7, rootX - 6, rootY - 2, 4, SCALE);
  const tipX = rootX - 26;
  const rise = tail ? 6 : 20;
  raster
    .beginPart()
    .polygon(
      [
        ...[rootX - 4, rootY - 5],
        ...[tipX + 6, rootY - rise + sweep],
        ...[tipX - 2, rootY - rise * 0.8 + sweep],
        ...[tipX + 8, rootY - 2 + sweep * 0.4],
        ...[tipX - 1, rootY + rise * 0.6 - sweep],
        ...[tipX + 8, rootY + rise * 0.66 - sweep],
        ...[rootX - 4, rootY + 3],
      ],
      SCALE,
      2,
    );
  for (const spread of [-0.8, -0.36, 0.2, 0.52]) {
    raster.line(rootX - 5, rootY - 1, tipX + 3, rootY + rise * spread + sweep * 0.6, SCALE[0]);
  }
}

function drawLegs(raster: Raster, x: number, y: number, { rush, act, stride }: MobPose) {
  const reach = rush ? 13 : act * 5;
  for (const [k, offset] of [-3, 4].entries()) {
    const swing = sinTurn(stride + k * 0.3) * 1.2;
    const kneeX = x + offset + reach * 0.5;
    const kneeY = y + 13 - (rush ? 2 : 0);
    const footX = x + offset - 2 + reach + swing;
    const footY = y + 20 - (rush ? 1 : 0);
    raster
      .beginPart()
      .capsule(x + offset, y + 8, 3, kneeX, kneeY, 1.8, PLUME)
      .capsule(kneeX, kneeY, 1.6, footX, footY, 1.3, SCALE);
    for (const claw of [-3, 1.4, 5]) {
      raster.line(footX, footY, footX + claw, footY + 2.6, GOLD[1]);
    }
  }
}

function drawNeckAndHead(raster: Raster, x: number, y: number, tilt: number, pose: MobPose) {
  const { howl, rush, tail, wind, hurt, time, breath } = pose;
  const strain = howl > 0.9 ? sinTurn(time * 8) * 0.8 : 0;
  const headX = x + lerp(17, 13, howl) + rush * 9 + (tail ? 5 : 0) - wind * 4;
  const headY = y + lerp(-19, -31, howl) + rush * 17 + (tail ? 17 : 0) - wind * 2 + breath * 0.6 + strain;
  const baseX = x + 9;
  const baseY = y - 4 + tilt * 8;
  raster
    .beginPart()
    .capsule(baseX, baseY, 8.4, (baseX + headX) / 2 + howl * 2, (baseY + headY) / 2, 6 + howl * 3.4, PLUME);
  raster.capsule((baseX + headX) / 2 + howl * 2, (baseY + headY) / 2, 6 + howl * 3.4, headX, headY, 5.2, PLUME);
  // ba khe mang bên cổ, phập phồng lúc lấy hơi
  for (let slit = 0; slit < 3; slit++) {
    const along = 0.3 + slit * 0.17;
    const slitX = lerp(baseX, headX, along) + 1;
    const slitY = lerp(baseY, headY, along);
    raster.line(slitX - 2, slitY - 2, slitX + 2 + howl, slitY + 1.4, GILL, howl > 0.3 ? 2 : 1);
  }
  drawFace(raster, headX, headY, pose, hurt > 0.4 || tail > 0);
}

function drawFace(raster: Raster, x: number, y: number, { howl, act, rush, time }: MobPose, isDazed: boolean) {
  const flop = sinTurn(time) * 0.8;
  for (const [k, offset] of [-5, -1.4, 2.4].entries()) {
    const height = [6, 8, 6][k];
    raster.beginPart().capsule(x + offset, y - 4, 2.6, x + offset - 1.4 + flop, y - 4 - height, 2, COMB);
  }
  raster.beginPart().ellipse(x, y, 6.4, 6, PLUME);
  const gape = howl > 0 ? 1.4 + howl * 3.4 : pulse(act * 1.6) * 3 + rush * 2;
  const beakTilt = howl * 5;
  raster
    .beginPart()
    .polygon([x + 4, y - 2.4, x + 14, y - 0.4 - beakTilt - gape * 0.4, x + 5, y + 1.4 - gape * 0.2], GOLD, 1);
  raster.beginPart().polygon([x + 4, y + 1.4, x + 12, y + 2 - beakTilt * 0.6 + gape, x + 4.4, y + 4], GOLD, 1);
  raster.beginPart().capsule(x + 3.6, y + 5, 2.2, x + 3 + flop, y + 9.6, 2.6, COMB);
  // mắt cá: tròn, trắng dã, không có mí
  raster.beginPart().ellipse(x + 1.6, y - 1, 3.2, 3.2, FISH_EYE);
  if (isDazed) {
    raster.line(x - 0.4, y - 3, x + 3.6, y + 1, INK).line(x + 3.6, y - 3, x - 0.4, y + 1, INK);
  } else {
    raster.box(x + 1.4, y - 1.6, 2, 2, howl > 0.5 ? rgb('#d83048') : INK);
  }
}
