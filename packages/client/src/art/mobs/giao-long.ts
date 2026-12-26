import { darkenRamp, ramp, rgb } from '../drawing/colors';
import type { Ramp } from '../drawing/colors';
import { lerp, pulse, sinTurn, smooth } from '../drawing/math';
import { CRIMSON, INK, WHITE } from '../drawing/palette';
import type { Raster } from '../drawing/raster';
import type { MobArt, MobPose } from './mob-art';
import { drawLimb, drawTail, footStep, spline } from './mob-parts';

const SCALES = ramp('#154a5e', '#2a7f8e', '#74d2c4');
const FAR_SCALES = darkenRamp(SCALES, 0.68);
const BELLY = ramp('#a8925c', '#e8d8a4', '#fffae0');
const FIN = ramp('#26449a', '#4c80e6', '#b0d8ff');
const HORN = ramp('#7c5a30', '#d0a864', '#fff0c0');
const MANE = ramp('#9cc0dc', '#e4f4ff', '#ffffff');
const MOUTH = ramp('#6a1830', '#b03450', '#ec8090');
const FROST_BREATH = ramp('#5cc0ff', '#b8f0ff', '#ffffff');
const TOOTH: Ramp = [WHITE, WHITE, WHITE];
const UPPER_TOOTH: Ramp = [WHITE, WHITE, rgb('#e8e0c8')];
const OLD_STEEL = ramp('#4c4a58', '#86889a', '#c4cad8');
const OLD_GRIP = ramp('#4a2c24', '#74483a', '#a87058');
const RUST = rgb('#b06a40');

const SEGMENTS = 92;
/** Kiếm cổ cắm trên lưng: ở đốt nào, nghiêng bao nhiêu, dài bao nhiêu. */
const BURIED_SWORDS = [
  { segment: 30, angle: -1.9, length: 20 },
  { segment: 39, angle: -1.45, length: 25 },
  { segment: 50, angle: -1.75, length: 18 },
];

/** Một khung hình của con rồng. */
interface Dragon {
  raster: Raster;
  pose: MobPose;
  centerX: number;
  groundY: number;
  headX: number;
  headY: number;
  headTilt: number;
  /** Miệng há bao nhiêu điểm ảnh. */
  jaw: number;
  /** Đang gầm, phun hay lấy đà: mắt đỏ, họng sáng. */
  isEnraged: boolean;
  /** Từng đốt sống từ đuôi tới cổ: vị trí và hướng đi. */
  spine: [x: number, y: number, dirX: number, dirY: number][];
}

/** Thủ Kiếm Giao Long: thân rồng vảy ngọc cuộn trên nền Kiếm Trủng, lưng còn cắm kiếm cổ. */
export const giaoLong: MobArt = {
  w: 216,
  h: 138,
  walkDuration: 1.1,
  dissolveColor: '#8ae8ff',
  rushDuration: 0.5,
  hasHowl: true,
  hasTail: true,
  draw(raster, pose, centerX, groundY) {
    const { wind, howl, rush, hurt } = pose;
    const bite = pulse(pose.act * 1.1);
    const headX = centerX + 44 - wind * 16 + bite * 26 - howl * 6 + rush * 10 - hurt * 6 + sinTurn(pose.time) * 1.2;
    const headY = groundY - 66 + wind * 4 + bite * 34 - howl * 18 + rush * 22 + pose.breath * 1.4 + hurt * 4;
    const dragon: Dragon = {
      raster,
      pose,
      centerX,
      groundY,
      headX,
      headY,
      headTilt: 0.12 - howl * 0.55 + bite * 0.35 + wind * -0.12 + rush * 0.08,
      jaw: jawOpening(pose),
      isEnraged: wind > 0.3 || !!rush || !!howl,
      spine: spline(bodyCurve(pose, centerX, groundY, headX, headY, bite), SEGMENTS),
    };
    drawPaw(dragon, centerX - 40, groundY - 20, 0.5, FAR_SCALES);
    drawPaw(dragon, centerX + 24, groundY - 18, 0.1, FAR_SCALES);
    drawBackFins(dragon);
    drawBody(dragon);
    drawBuriedSwords(dragon);
    drawPaw(dragon, centerX - 47, groundY - 18, 0, SCALES);
    drawPaw(dragon, centerX + 14, groundY - 17, 0.6, SCALES, wind * 0.6);
    drawHead(dragon);
  },
};

function jawOpening({ act, rush, time, howl, wind }: MobPose) {
  if (act > 0.02 && act < 0.75) return 10 * (1 - act * 0.8);
  if (rush) return 9 + sinTurn(time * 2);
  return howl * 9 + wind * 5;
}
/** Đường cong của thân. Quật đuôi thì ba điểm đầu văng qua phía trước mặt. */
function bodyCurve(
  pose: MobPose,
  centerX: number,
  groundY: number,
  headX: number,
  headY: number,
  bite: number,
): [number, number][] {
  const lash = pulse(pose.tail);
  const wave = (phase: number) =>
    sinTurn(pose.stride + phase) * pose.strideStrength * 2.4 + sinTurn(pose.time + phase) * 1.1;
  return [
    [centerX - 92 + lash * 150, groundY - 26 - wave(0) - lash * 54],
    [centerX - 80 + lash * 96, groundY - 12 - lash * 66],
    [centerX - 62 + lash * 30, groundY - 9 - lash * 30],
    [centerX - 46, groundY - 17 - wave(0.2)],
    [centerX - 30, groundY - 30 - wave(0.35)],
    [centerX - 12, groundY - 26 - wave(0.5)],
    [centerX + 2, groundY - 14],
    [centerX + 18, groundY - 15 + wave(0.7) * 0.4],
    [centerX + 30, groundY - 30],
    [lerp(centerX + 25, headX - 14, 0.3 + bite * 0.4), lerp(groundY - 48, headY + 14, 0.55)],
    [headX - 9, headY + 6],
  ];
}
/** Bề dày thân tại đốt thứ i: đuôi nhọn, bụng to, thon lại ở cổ. */
function thicknessAt(segment: number) {
  const position = segment / SEGMENTS;
  if (position < 0.45) return lerp(1.2, 10.6, smooth(position / 0.45));
  if (position < 0.75) return lerp(10.6, 9.6, (position - 0.45) / 0.3);
  return lerp(9.6, 6.6, (position - 0.75) / 0.25);
}

// ---------- Thân ----------
/** lift: nhấc chân lên bao nhiêu khi lấy đà. */
function drawPaw({ raster, pose, groundY }: Dragon, x: number, y: number, phase: number, scales: Ramp, lift = 0) {
  const [stepX, stepY] = footStep(x + 5, groundY - 2, pose.stride + phase, pose.strideStrength * 7, 7);
  const clawX = stepX + lift * 10;
  const clawY = stepY - lift * 20;
  const [kneeX, kneeY] = drawLimb(raster, x, y, clawX, clawY - 2, -3.4, 5, 3, scales);
  raster.line(kneeX - 2, kneeY, kneeX - 8, kneeY - 4, FIN[1], 2);
  raster.beginPart().ellipse(clawX + 1, clawY - 1, 4.4, 3, scales);
  for (const toe of [-3, 0.6, 4.2]) {
    raster.beginPart().capsule(clawX + toe + 1, clawY, 1.5, clawX + toe + 4, clawY + 1.4, 0.7, HORN);
  }
}
/** Vây lưng vẽ trước, thân đè lên chân vây. */
function drawBackFins({ raster, pose, spine }: Dragon) {
  for (let i = 6; i < SEGMENTS - 3; i += 3) {
    const [x, y, dirX, dirY] = spine[i];
    const thickness = thicknessAt(i);
    const taper = Math.sin(Math.PI * Math.min(1, (i / SEGMENTS) * 1.15 + 0.1));
    const height = thickness + (i % 2 ? 7 : 9.5) * taper + pose.wind * 2;
    raster
      .beginPart()
      .polygon(
        [
          ...[x - dirX * 3 + dirY * thickness * 0.6, y - dirY * 3 - dirX * thickness * 0.6],
          ...[x + dirX * 2.4 + dirY * thickness * 0.6, y + dirY * 2.4 - dirX * thickness * 0.6],
          ...[x - dirX * 5 + dirY * height, y - dirY * 5 - dirX * height],
        ],
        FIN,
        1,
      );
  }
}
function drawBody({ raster, spine }: Dragon) {
  raster.beginPart();
  for (let i = 1; i <= SEGMENTS; i++) {
    const [fromX, fromY] = spine[i - 1];
    const [toX, toY] = spine[i];
    raster.capsule(fromX, fromY, thicknessAt(i - 1), toX, toY, thicknessAt(i), SCALES);
  }
  // sọc bụng
  for (let i = 2; i <= SEGMENTS; i++) {
    const [x, y, dirX, dirY] = spine[i];
    const thickness = thicknessAt(i);
    const near = thickness * 0.5;
    const far = thickness * 0.9;
    const color = i % 4 === 0 ? BELLY[0] : BELLY[1];
    raster.line(x - dirY * near, y + dirX * near, x - dirY * far, y + dirX * far, color, 2);
  }
  for (let i = 4; i < SEGMENTS; i += 3) {
    const thickness = thicknessAt(i);
    if (thickness < 3) continue;
    for (const row of [-0.62, -0.26, 0.1]) {
      const across = thickness * (row + (i % 2 ? 0.16 : 0));
      const [spineX, spineY, dirX, dirY] = spine[i];
      const x = spineX + dirY * across;
      const y = spineY - dirX * across;
      raster
        .line(x - dirX * 1.6 - dirY, y - dirY * 1.6 + dirX, x + dirX, y + dirY, SCALES[0])
        .dot(x + dirX * 1.4 + dirY, y + dirY * 1.4 - dirX, SCALES[2]);
    }
  }
}
function drawBuriedSwords({ raster, pose, spine }: Dragon) {
  for (const { segment, angle, length } of BURIED_SWORDS) {
    const [spineX, spineY, dirX, dirY] = spine[segment];
    const depth = thicknessAt(segment) * 0.6;
    const x = spineX + dirY * depth;
    const y = spineY - dirX * depth;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const guardX = x + cos * length * 0.7;
    const guardY = y + sin * length * 0.7;
    const pommelX = x + cos * length;
    const pommelY = y + sin * length;
    raster.beginPart().capsule(x, y, 1.4, guardX, guardY, 1.2, OLD_STEEL);
    raster
      .beginPart()
      .capsule(guardX - sin * 3.4, guardY + cos * 3.4, 1, guardX + sin * 3.4, guardY - cos * 3.4, 1, HORN)
      .capsule(x + cos * length * 0.74, y + sin * length * 0.74, 1, pommelX, pommelY, 1, OLD_GRIP);
    raster
      .line(pommelX, pommelY, pommelX - 3 - sinTurn(pose.time), pommelY + 5, CRIMSON[1])
      .dot(x + cos * 5, y + sin * 5, RUST)
      .dot(x + cos * 9 + 1, y + sin * 9, RUST);
  }
}

// ---------- Đầu ----------
type OnHead = (x: number, y: number) => [number, number];

function drawHead(dragon: Dragon) {
  const { raster, pose, headX, headY, headTilt, jaw } = dragon;
  const cos = Math.cos(headTilt);
  const sin = Math.sin(headTilt);
  const at: OnHead = (x, y) => [headX + x * cos - y * sin, headY + x * sin + y * cos];
  drawMane(raster, at, pose.time);
  drawAntler(raster, at, 4, darkenRamp(HORN, 0.75));
  drawLowerJaw(raster, at, jaw);
  drawSkull(dragon, at);
  drawEye(raster, at, dragon.isEnraged);
  drawAntler(raster, at, 0, HORN);
  drawWhisker(dragon, at, 0, MANE);
  drawWhisker(dragon, at, 3, darkenRamp(MANE, 0.85));
  const beardSway = sinTurn(pose.time);
  raster
    .beginPart()
    .polygon([...at(8, 5 + jaw * 0.6), ...at(14, 6 + jaw * 0.9), ...at(7 + beardSway, 14 + jaw)], MANE, 1);
  if (dragon.isEnraged) {
    const size = 1.4 + (pose.wind + pose.howl) * 2 + pose.rush * 2.6;
    raster.ellipse(...at(17, 3 + jaw * 0.5), size + 1.2, size, FROST_BREATH);
  }
}
function drawMane(raster: Raster, at: OnHead, time: number) {
  const [x, y] = at(-6, -1);
  for (let k = 0; k < 7; k++) {
    const angle = Math.PI - 0.95 + k * 0.33;
    const length = 15 + (k % 2) * 6;
    const tipAngle = angle + sinTurn(time + k * 0.1) * 0.12;
    raster
      .beginPart()
      .polygon(
        [
          ...[x + Math.sin(angle) * 4, y - Math.cos(angle) * 4],
          ...[x - Math.sin(angle) * 4, y + Math.cos(angle) * 4],
          ...[x + Math.cos(tipAngle) * length, y + Math.sin(tipAngle) * length],
        ],
        MANE,
        1.4,
      );
  }
}
function drawAntler(raster: Raster, at: OnHead, shift: number, horn: Ramp) {
  raster
    .beginPart()
    .capsule(...at(-3 + shift, -6), 2, ...at(-12 + shift, -17), 1.5, horn)
    .capsule(...at(-12 + shift, -17), 1.5, ...at(-20 + shift, -22), 0.6, horn)
    .capsule(...at(-11 + shift, -15.6), 1.3, ...at(-10 + shift, -24), 0.6, horn)
    .capsule(...at(-7 + shift, -11), 1.1, ...at(-3 + shift, -17), 0.5, horn);
}
function drawLowerJaw(raster: Raster, at: OnHead, jaw: number) {
  raster.beginPart().capsule(...at(3, 4 + jaw * 0.35), 3.4, ...at(19, 4.6 + jaw), 2, BELLY);
  if (jaw <= 2) return;
  raster.beginPart().polygon([...at(3, 1), ...at(20, 2), ...at(18, 3 + jaw * 0.8), ...at(4, 4 + jaw * 0.4)], MOUTH, 1);
  for (const x of [9, 13, 17]) {
    const gumY = 3.6 + jaw * lerp(0.35, 0.95, x / 19);
    const tipY = 0.6 + jaw * lerp(0.35, 0.8, x / 19);
    raster.polygon([...at(x - 1.2, gumY), ...at(x + 1.2, gumY), ...at(x, tipY)], TOOTH, 0);
  }
}
function drawSkull({ raster, headX, headY, headTilt }: Dragon, at: OnHead) {
  raster.beginPart().ellipse(headX, headY, 9.4, 7.6, SCALES, headTilt);
  raster
    .beginPart()
    .capsule(...at(4, 0), 5.6, ...at(18, 0.4), 4, SCALES)
    .ellipse(...at(20, -1.6), 3.4, 3, SCALES, headTilt)
    .line(...at(6, 4), ...at(20, 3.8), BELLY[1], 2);
  for (const x of [7, 10.6, 14, 17.6, 20.6]) {
    const tipY = x === 10.6 ? 8.4 : 7.4;
    raster.polygon([...at(x - 1.3, 3.6), ...at(x + 1.3, 3.6), ...at(x, tipY)], UPPER_TOOTH, 0);
  }
  raster
    .box(...at(20.6, -2.6), 2, 1.6, INK)
    .line(...at(8, -4.4), ...at(18, -3.4), SCALES[2])
    .line(...at(9, -2), ...at(16, -1), SCALES[0]);
}
function drawEye(raster: Raster, at: OnHead, isEnraged: boolean) {
  const [x, y] = at(3, -2.8);
  raster.beginPart().polygon([...at(-3, -5.4), ...at(9, -6.4), ...at(6, -3.6)], FIN, 1);
  raster
    .ellipse(x, y, 2.4, 2, [INK, INK, INK])
    .box(x - 1, y - 1, 3, 2, rgb(isEnraged ? '#ff6a3a' : '#ffe45a'))
    .box(x, y - 1, 1, 2, INK);
}
function drawWhisker({ raster, pose, headTilt }: Dragon, at: OnHead, shift: number, color: Ramp) {
  const wave = (joint: number) => sinTurn(pose.time + joint * 0.12 + shift) * 0.22 + 0.13;
  drawTail(raster, ...at(18 + shift, 1), 0.5 + headTilt - pose.howl * 0.6, 8, 4, 0.9, 0.4, color, wave);
}
