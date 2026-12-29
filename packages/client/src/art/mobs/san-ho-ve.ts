import { mixColor, ramp, rgb } from '../drawing/colors';
import type { Ramp } from '../drawing/colors';
import { lerp, pulse, sinTurn } from '../drawing/math';
import type { Raster } from '../drawing/raster';
import type { MobArt, MobPose } from './mob-art';
import { drawLimb, footStep } from './mob-parts';

const CORAL = ramp('#94283c', '#e25c58', '#ffb898');
const DARK_CORAL = ramp('#5c1c34', '#a83c4c', '#d8706c');
const PALE = ramp('#c08478', '#f4d8c4', '#fffaf0');
const ROCK = ramp('#2c3048', '#4c5878', '#8898b8');
const EMBER_DIM = rgb('#c8501c');
const EMBER_BRIGHT = rgb('#fff0a8');

/** San Hô Vệ: khối san hô đứng dậy canh cung, hai nắm đấm to như búa, giáp ngực là vỏ sò. */
export const sanHoVe: MobArt = {
  w: 100,
  h: 78,
  walkDuration: 0.84,
  dissolveColor: '#ff9c70',
  draw: drawCoralGuard,
};

function drawCoralGuard(raster: Raster, pose: MobPose, centerX: number, groundY: number) {
  const { stride, strideStrength, breath, wind, act, hurt } = pose;
  const strike = pulse(Math.min(1, act * 1.7));
  const x = centerX - hurt * 4 + strike * 6 - wind * 3 * (1 - act);
  const bob = Math.abs(sinTurn(stride)) * 1.4 * strideStrength;
  const y = groundY - 23 - breath * 0.7 - bob + strike * 2.4;
  const lean = strike * 4 - wind * 2 - hurt * 3;
  // càng bị dồn hay càng lấy đà thì lửa trong kẽ nứt càng sáng
  const heat = Math.min(1, 0.25 + wind * 0.75 + hurt * 0.75 + (act ? 0.6 * (1 - act) : 0) + (breath + 1) * 0.08);
  const ember = mixColor(EMBER_DIM, EMBER_BRIGHT, heat);

  drawFanCoral(raster, x - 7 + lean * 0.4, y - 7, -2.3, DARK_CORAL);
  drawArm(raster, { x: x + 3 + lean, y: y - 6 }, armReach(pose, true), DARK_CORAL, ember);
  for (const side of [1, -1]) {
    const phase = side > 0 ? stride + 0.5 : stride;
    const [footX, footY] = footStep(centerX - hurt * 2 + side * 4.4, groundY, phase, 5 * strideStrength, 3);
    drawLimb(raster, x + side * 4, y + 7, footX, footY - 3, side * 0.8, 4.6, 4, side > 0 ? DARK_CORAL : CORAL);
    raster.beginPart().ellipse(footX + 1.4, footY - 2, 5, 2.6, ROCK);
  }
  drawBody(raster, x, y, lean, ember);
  drawHead(raster, x + 4 + lean * 1.4, y - 14 + breath * 0.3, ember);
  drawArm(raster, { x: x - 3 + lean, y: y - 5 }, armReach(pose, false), CORAL, ember);
  raster.beginPart().ellipse(x - 5 + lean, y - 7.4, 6, 4.8, CORAL);
  for (const [dx, dy] of [
    [-8, -8],
    [-5, -10],
    [-2, -8],
    [-6, -6],
  ]) {
    raster.dot(x + dx + lean, y + dy, PALE[1]).dot(x + dx + 1 + lean, y + dy + 1, CORAL[0]);
  }
}

/** Nắm đấm nằm đâu so với vai: thường thì buông, lấy đà thì giơ quá đầu, đánh thì giáng xuống trước mặt. */
function armReach({ stride, strideStrength, wind, act }: MobPose, isBack: boolean) {
  const swing = sinTurn(stride, isBack ? 0 : 0.5) * 5 * strideStrength;
  const rest = { x: (isBack ? 6 : 1) + swing, y: 15 };
  const raised = { x: isBack ? 2 : -5, y: -17 };
  const slammed = { x: isBack ? 17 : 20, y: 17 };
  if (act) {
    const fall = Math.min(1, act * 4.5);
    const back = Math.max(0, (act - 0.62) / 0.38);
    return {
      x: lerp(lerp(raised.x, slammed.x, fall), rest.x, back),
      y: lerp(lerp(raised.y, slammed.y, fall ** 2), rest.y, back),
    };
  }
  return { x: lerp(rest.x, raised.x, wind), y: lerp(rest.y, raised.y, wind) };
}

interface Spot {
  x: number;
  y: number;
}
function drawArm(raster: Raster, shoulder: Spot, reach: Spot, coral: Ramp, ember: number) {
  const fistX = shoulder.x + reach.x;
  const fistY = shoulder.y + reach.y;
  drawLimb(raster, shoulder.x, shoulder.y, fistX, fistY, reach.y < 0 ? 4 : -4, 3.4, 3.6, coral);
  raster.beginPart().ellipse(fistX, fistY + 1, 6.4, 5.8, coral);
  // gai san hô cụt trên mu nắm đấm
  for (const angle of [-2.6, -1.9, -1.2, -0.5]) {
    raster.capsule(
      fistX + Math.cos(angle) * 5,
      fistY + 1 + Math.sin(angle) * 4.6,
      1.3,
      fistX + Math.cos(angle) * 8.4,
      fistY + 1 + Math.sin(angle) * 7.6,
      0.8,
      PALE,
    );
  }
  raster.line(fistX - 3, fistY + 2, fistX, fistY + 0.4, ember).line(fistX, fistY + 0.4, fistX + 2.6, fistY + 3, ember);
}

function drawBody(raster: Raster, x: number, y: number, lean: number, ember: number) {
  raster
    .beginPart()
    .ellipse(x + lean * 0.4, y + 4, 9, 7, CORAL)
    .ellipse(x + lean * 0.8, y - 3, 11, 9, CORAL);
  // vỏ sò úp trước ngực làm giáp
  const shellX = x + 3.6 + lean * 0.8;
  raster
    .beginPart()
    .polygon(
      [
        ...[shellX - 6, y - 7],
        ...[shellX - 2, y - 10],
        ...[shellX + 4, y - 9.6],
        ...[shellX + 7, y - 5],
        ...[shellX + 4, y + 3],
        ...[shellX - 0.6, y + 5.4],
        ...[shellX - 5, y + 1],
      ],
      PALE,
      1.8,
    );
  for (const edge of [-4.6, -1.4, 2, 5]) {
    raster.line(shellX, y + 4.6, shellX + edge, y - 7 + Math.abs(edge) * 0.3, PALE[0]);
  }
  // kẽ nứt có lửa ngầm
  raster
    .line(x - 7 + lean, y - 2, x - 4 + lean * 0.6, y + 1, ember)
    .line(x - 4 + lean * 0.6, y + 1, x - 6 + lean * 0.4, y + 5, ember)
    .line(x - 4 + lean * 0.6, y + 1, x - 1 + lean * 0.4, y + 7, ember)
    .line(x + 2 + lean * 0.4, y + 8, x + 5 + lean * 0.4, y + 6, ember);
}

/** Đầu là tảng đá có khe mắt, trên mọc sừng san hô. */
function drawHead(raster: Raster, x: number, y: number, ember: number) {
  drawAntler(raster, x - 3, y - 4, -2.1, CORAL);
  raster.beginPart().ellipse(x, y, 6.6, 6, ROCK);
  raster.polygon([x - 6, y - 2, x + 6.4, y - 3, x + 5, y - 6.4, x - 4, y - 6.4], ROCK, 1.4);
  raster
    .line(x + 0.4, y + 0.4, x + 6, y, rgb('#141626'), 2)
    .dot(x + 2, y + 0.6, ember)
    .dot(x + 3, y + 0.6, ember)
    .dot(x + 5.6, y + 0.4, ember);
  drawAntler(raster, x + 2, y - 5, -1.15, CORAL);
}
function drawAntler(raster: Raster, x: number, y: number, angle: number, coral: Ramp) {
  raster.beginPart();
  let [fromX, fromY] = [x, y];
  for (let joint = 0; joint < 3; joint++) {
    const bend = angle + joint * (angle < -1.57 ? 0.28 : -0.2);
    const toX = fromX + Math.cos(bend) * 4.4;
    const toY = fromY + Math.sin(bend) * 4.4;
    raster.capsule(fromX, fromY, 1.7 - joint * 0.3, toX, toY, 1.4 - joint * 0.3, coral);
    const twig = bend + (joint % 2 ? 0.9 : -0.9);
    raster.capsule(toX, toY, 1, toX + Math.cos(twig) * 3.6, toY + Math.sin(twig) * 3.6, 0.7, PALE);
    [fromX, fromY] = [toX, toY];
  }
}
/** Quạt san hô mọc sau lưng, gân đan như lưới. */
function drawFanCoral(raster: Raster, x: number, y: number, angle: number, coral: Ramp) {
  raster.beginPart();
  for (let rib = -2; rib <= 2; rib++) {
    const direction = angle + rib * 0.3;
    const reach = 17 - Math.abs(rib) * 2;
    raster.capsule(x, y, 1.4, x + Math.cos(direction) * reach, y + Math.sin(direction) * reach, 0.8, coral);
  }
  for (const reach of [7, 11, 14]) {
    for (let rib = -2; rib < 2; rib++) {
      const [from, to] = [angle + rib * 0.3, angle + (rib + 1) * 0.3];
      raster.line(
        x + Math.cos(from) * reach,
        y + Math.sin(from) * reach,
        x + Math.cos(to) * reach,
        y + Math.sin(to) * reach,
        coral[1],
      );
    }
  }
}
