import { darkenRamp, ramp } from '../drawing/colors';
import { lerp, pulse, sinTurn, smooth } from '../drawing/math';
import { BONE, INK, WHITE } from '../drawing/palette';
import type { Raster } from '../drawing/raster';
import type { MobArt, MobPose } from './mob-art';

const SKIN = ramp('#173c48', '#2c6c74', '#6cb4a4');
const BELLY = ramp('#6c8c88', '#b0ccbc', '#ecf8e4');
const FIN = ramp('#244c68', '#3c88a0', '#9ce4d8');
const COMB = ramp('#781c2c', '#c43848', '#ff8c84');
const GULLET = ramp('#30101c', '#64202c', '#a83c40');
const EYE = ramp('#b8842c', '#ffd458', '#fffbd0');
const HOT = ramp('#d84c18', '#ff9c38', '#fff0a8');

/** Bản lề hàm, tính từ giữa hình và mặt boong. Đầu trên ngửa lên quanh điểm này khi há. */
const HINGE = { x: -34, y: -26 };
const GAPE_ANGLE = 0.62;

interface Maw {
  /** 0 là ngậm, 1 là há hết cỡ. */
  jaw: number;
  /** Má phồng, chuẩn bị phun nước. */
  puff: number;
  /** Đang nghẹn sắt nung. */
  choke: number;
}

/**
 * Ngư Tinh: cái đầu cá gác lên mũi thuyền, mào đỏ như mào gà. `howl` là há dần ra, `rush` là há sẵn chờ đớp,
 * `tail` là nghẹn sắt nung.
 */
export const nguTinh: MobArt = {
  w: 224,
  h: 184,
  below: 56,
  sinksAt: 18,
  walkDuration: 1.8,
  rushDuration: 0.9,
  hasHowl: true,
  hasTail: true,
  dissolveColor: '#9cf0dc',
  draw(raster, pose, centerX, groundY) {
    const maw = mawOf(pose);
    const x = centerX - 4 - pose.wind * 5 + pose.act * 6 * (1 - pose.act) * 4 - pose.hurt * 3;
    const y = groundY + 1;
    const heave = pose.breath * 1.2 - maw.puff * 3;
    const upper = upperJaw(x, y + heave, maw.jaw);
    drawNeck(raster, x, y, heave);
    if (maw.jaw > 0.04) {
      drawGullet(raster, x, y, maw, pose.time, upper);
    }
    drawLowerJaw(raster, x, y, maw);
    drawUpperHead(raster, maw, pose, upper);
    drawGills(raster, x, y + heave, pose, maw);
    drawFinHand(raster, x, y, pose);
  },
};

function mawOf({ wind, act, howl, rush, tail, time, breath }: MobPose): Maw {
  if (tail > 0) return { jaw: 0.3 + Math.abs(sinTurn(time * 2.5)) * 0.22, puff: 0.5, choke: 1 };
  if (rush > 0) return { jaw: 0.94 + sinTurn(time) * 0.06, puff: 0, choke: 0 };
  if (howl > 0) return { jaw: howl, puff: 0, choke: 0 };
  if (act > 0) return { jaw: pulse(act * 1.3) * 0.5, puff: 1 - smooth(act * 3), choke: 0 };
  return { jaw: Math.max(0, breath) * 0.05, puff: wind, choke: 0 };
}

type OnHead = (across: number, up: number) => [number, number];
/** Hệ tọa độ của nửa đầu trên, xoay quanh bản lề hàm. */
function upperJaw(x: number, y: number, jaw: number): OnHead {
  const angle = -jaw * GAPE_ANGLE;
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  return (across, up) => {
    const dx = across - HINGE.x;
    const dy = up - HINGE.y;
    return [x + HINGE.x + dx * cos - dy * sin, y + HINGE.y + dx * sin + dy * cos];
  };
}

/** Phần cổ to như cái chum trồi lên từ mạn thuyền. */
function drawNeck(raster: Raster, x: number, y: number, heave: number) {
  // vây lưng gai xòe phía sau
  raster
    .beginPart()
    .polygon(
      [
        ...[x - 92, y - 30],
        ...[x - 94, y - 72 + heave],
        ...[x - 78, y - 70 + heave],
        ...[x - 66, y - 100 + heave],
        ...[x - 50, y - 90 + heave],
        ...[x - 38, y - 108 + heave],
        ...[x - 26, y - 76 + heave],
      ],
      FIN,
      3,
    );
  for (const [topX, topY] of [
    [-92, -70],
    [-66, -98],
    [-38, -106],
  ]) {
    raster.line(x + topX * 0.7 - 10, y - 46, x + topX, y + topY + heave, FIN[0], 2);
  }
  raster.beginPart().capsule(x - 78, y + 62, 24, x - 42, y - 40 + heave, 35, SKIN);
  drawScales(raster, x - 80, y - 44 + heave, 5, 6);
  // yếm cá trắng gối lên mạn thuyền
  raster.beginPart().capsule(x - 58, y + 60, 12, x - 44, y - 6, 15, BELLY);
  for (let fold = 0; fold < 5; fold++) {
    raster.line(x - 60, y - 6 + fold * 8, x - 36, y - 9 + fold * 8, BELLY[0]);
  }
}
function drawScales(raster: Raster, left: number, top: number, columns: number, rows: number) {
  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      const x = left + column * 9 + (row % 2) * 4.5;
      const y = top + row * 8;
      raster
        .line(x - 3, y, x, y + 3, SKIN[0])
        .line(x, y + 3, x + 3, y, SKIN[0])
        .dot(x, y + 1, SKIN[2]);
    }
  }
}

/** Trong họng: đỏ sẫm, sâu hun hút; đang nghẹn thì cục sắt sáng rực lên ở đấy. */
function drawGullet(raster: Raster, x: number, y: number, { choke }: Maw, time: number, upper: OnHead) {
  raster
    .beginPart()
    .polygon(
      [x - 40, y - 26, ...upper(-36, -38), ...upper(20, -38), ...upper(46, -30), x + 44, y - 16, x - 10, y - 12],
      GULLET,
      4,
    );
  raster.ellipse(x - 20, y - 27, 11, 9, [INK, INK, GULLET[0]]);
  raster.beginPart().capsule(x - 14, y - 17, 6, x + 26, y - 16 + sinTurn(time) * 1.4, 3.6, COMB);
  if (choke > 0) {
    const throb = 1 + Math.abs(sinTurn(time * 3)) * 0.3;
    raster.beginPart().ellipse(x - 16, y - 26, 8 * throb, 6.4 * throb, HOT);
  }
}

function drawLowerJaw(raster: Raster, x: number, y: number, { puff }: Maw) {
  raster.beginPart().capsule(x - 34, y - 14, 16 + puff * 3, x + 36, y - 12, 10, SKIN);
  raster.beginPart().capsule(x - 22, y - 5, 7 + puff * 3, x + 32, y - 5, 5, BELLY);
  for (let tooth = 0; tooth < 6; tooth++) {
    const toothX = x - 4 + tooth * 8.4;
    raster
      .beginPart()
      .polygon([toothX - 3, y - 20, toothX + 3, y - 20, toothX + 0.6, y - 28 - (tooth % 2) * 3], BONE, 1);
  }
  // hà bám và rong
  for (const [dx, dy] of [
    [2, -9],
    [10, -13],
    [24, -8],
  ]) {
    raster.box(x + dx, y + dy, 3, 2, BONE[1]).dot(x + dx + 1, y + dy, BONE[0]);
  }
}

function drawUpperHead(raster: Raster, { jaw, puff, choke }: Maw, pose: MobPose, at: OnHead) {
  drawComb(raster, at, pose);
  // răng trên vẽ trước để chân răng nằm khuất trong môi
  for (let tooth = 0; tooth < 7; tooth++) {
    const across = -8 + tooth * 8.4;
    const length = jaw > 0.1 ? 10 + (tooth % 2) * 4 : 4;
    raster
      .beginPart()
      .polygon([...at(across - 3.4, -31), ...at(across + 3.4, -31), ...at(across + 1, -31 + length)], BONE, 1);
  }
  raster
    .beginPart()
    .capsule(...at(-36, -50), 27, ...at(14, -48), 21, SKIN)
    .capsule(...at(14, -48), 21, ...at(48, -38), 9.5, SKIN);
  raster.beginPart().capsule(...at(-14, -32), 4, ...at(50, -31.6), 3.4, BELLY);
  const [cheekX, cheekY] = at(-18, -36);
  raster.beginPart().ellipse(cheekX, cheekY, 13 + puff * 6, 9 + puff * 6, choke ? HOT : SKIN);
  for (const [across, up] of [
    [8, -60],
    [18, -56],
    [28, -52],
    [14, -50],
    [36, -46],
  ]) {
    const [spotX, spotY] = at(across, up);
    raster.box(spotX, spotY, 2, 2, SKIN[2]);
  }
  // lỗ mũi
  raster.line(...at(44, -42), ...at(48, -40), INK, 2);
  drawEye(raster, at, pose, choke);
}

/** Mào đỏ dựng trên đầu: nhìn từ xa trong sương thì tưởng đầu gà. */
function drawComb(raster: Raster, at: OnHead, { breath, wind, time }: MobPose) {
  for (const [k, across] of [-30, -18, -6, 6].entries()) {
    const height = [12, 19, 17, 11][k] + wind * 4 + breath * 0.8;
    const lean = sinTurn(time + k * 0.2) * 1.4;
    raster.beginPart().capsule(...at(across, -66), 6, ...at(across - 3 + lean, -68 - height), 3.6, COMB);
  }
}

function drawEye(raster: Raster, at: OnHead, { hurt, wind, howl, rush }: MobPose, choke: number) {
  const [x, y] = at(4, -52);
  raster.beginPart().ellipse(x, y, 10, 10, darkenRamp(SKIN, 0.7));
  raster.beginPart().ellipse(x, y, 8, 8, EYE);
  if (choke || hurt > 0.5) {
    raster.line(x - 5, y - 5, x + 5, y + 5, INK, 2).line(x + 5, y - 5, x - 5, y + 5, INK, 2);
    return;
  }
  const isAngry = wind > 0 || howl > 0 || rush > 0;
  raster.beginPart().ellipse(x + 2, y + 0.6, isAngry ? 2.2 : 3.4, 6, [INK, INK, INK]);
  raster.box(x + 3.4, y - 4, 2, 2, WHITE);
  // mí mắt sụp nửa chừng, lúc giận thì xếch lên
  const inner = isAngry ? 5 : 1;
  raster.line(x - 8, y - 7 + (isAngry ? -1 : 1), x + 8, y - 7 + inner, SKIN[0], 4);
}

function drawGills(raster: Raster, x: number, y: number, { time, tail }: MobPose, { puff }: Maw) {
  const open = 1.4 + Math.max(0, sinTurn(time)) * (tail ? 4 : 2) + puff * 2;
  for (let gill = 0; gill < 3; gill++) {
    const left = x - 48 - gill * 8;
    raster
      .beginPart()
      .polygon(
        [left, y - 52, left - 5, y - 38, left - 3, y - 20, left - 3 + open, y - 22, left - 4 + open, y - 38],
        GULLET,
        1,
      );
  }
}

/** Vây ngực xòe như bàn tay, bấu xuống mặt boong. */
function drawFinHand(raster: Raster, x: number, y: number, { wind, howl, breath }: MobPose) {
  const lift = lerp(0, 5, Math.max(wind, howl)) + Math.max(0, breath) * 0.6;
  raster
    .beginPart()
    .polygon(
      [
        ...[x - 40, y - 20],
        ...[x - 26, y - 22 - lift],
        ...[x - 2, y - 3],
        ...[x - 8, y - 1],
        ...[x - 16, y - 7],
        ...[x - 18, y],
        ...[x - 27, y - 6],
        ...[x - 32, y],
        ...[x - 42, y - 8],
      ],
      FIN,
      2.4,
    );
  for (const [tipX, tipY] of [
    [-4, -3],
    [-18, -2],
    [-32, -2],
  ]) {
    raster.line(x - 34, y - 18 - lift * 0.5, x + tipX, y + tipY, FIN[0]);
  }
}
