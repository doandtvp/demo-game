import { darkenRamp, ramp, rgb } from '../drawing/colors';
import type { Ramp } from '../drawing/colors';
import { lerp, sinTurn, smooth } from '../drawing/math';
import { INK, WHITE } from '../drawing/palette';
import type { Raster } from '../drawing/raster';
import type { MobArt, MobPose } from './mob-art';
import { drawLimb, footStep } from './mob-parts';

const LIMB = ramp('#7c2a30', '#bf4e40', '#f49a6c');
const BELLY = ramp('#b06a58', '#e2a484', '#ffd8b4');
/** Mai và càng dát mảnh sao vỡ: đá xanh sẫm, khe nứt còn sáng. */
const STAR_ROCK = ramp('#1f2748', '#39477a', '#7f97d2');
const STAR_EDGE = ramp('#4c5fa0', '#8fb0ee', '#e2f2ff');
const CRACK = rgb('#7ff2ff');
const SAND = ramp('#a88f68', '#d8c294', '#f6e8c4');

/** Toái Giáp Giải: con cua khoác mảnh sao rơi, càng trước to hơn cả thân, giơ lên là thành khiên. */
export const toaiGiapGiai: MobArt = {
  w: 108,
  h: 62,
  walkDuration: 0.42,
  dissolveColor: '#8fdcff',
  draw(raster, pose, centerX, groundY) {
    const sway = pose.strideStrength * sinTurn(pose.stride) * 1.2;
    const x = centerX - 5 + sway - pose.wind * 3 + slamProgress(pose) * 4 - pose.hurt * 3;
    const y = groundY - 11 + pose.breath * 0.7 + pose.wind * 1.5 + slamProgress(pose) * 2;
    drawLegs(raster, pose, x, y, groundY, true);
    drawSmallClaw(raster, pose, x, y);
    drawShell(raster, x, y);
    drawFace(raster, pose, x, y);
    drawLegs(raster, pose, x, y, groundY, false);
    drawGreatClaw(raster, pose, x, y, groundY);
  },
};

/** Càng bổ xuống rất nhanh rồi nằm lại đó: khung cuối là lúc kẹt trong cát. */
const slamProgress = ({ act }: MobPose) => smooth(Math.min(1, act / 0.24));

function drawLegs(raster: Raster, pose: MobPose, x: number, y: number, groundY: number, isFar: boolean) {
  const color = isFar ? darkenRamp(LIMB) : LIMB;
  const hips = isFar ? [-11, -4, 5, 11] : [-13, -6, 3];
  hips.forEach((hip, k) => {
    const spread = hip < 0 ? -9 + k : 6 + k;
    const phase = pose.stride + k * 0.27 + (isFar ? 0.5 : 0);
    const [footX, footY] = footStep(x + hip + spread, groundY - 0.5, phase, pose.strideStrength * 3.4, 4);
    drawLimb(raster, x + hip * 0.8, y + 2, footX, footY, hip < 0 ? 6 : -6, 2.3, 0.7, color);
  });
}

function drawShell(raster: Raster, x: number, y: number) {
  raster.beginPart().ellipse(x, y + 1.5, 17, 7, BELLY);
  raster
    .beginPart()
    .polygon(
      [
        ...[x - 19, y],
        ...[x - 15, y - 8],
        ...[x - 7, y - 12.5],
        ...[x + 4, y - 13],
        ...[x + 13, y - 9],
        ...[x + 18, y - 1],
        ...[x + 10, y + 2.5],
        ...[x - 11, y + 2.5],
      ],
      STAR_ROCK,
      3,
    );
  // mảnh sao mọc trên lưng, mỗi mảnh nghiêng một phía
  for (const [offset, height, tilt, width] of [
    [-12, 9, -4, 3.4],
    [-5.5, 14, -2.5, 4],
    [1.5, 11, 1, 3.4],
    [8, 7.5, 3, 3],
  ]) {
    const base = y - 10.5 + Math.abs(offset) * 0.22;
    raster
      .beginPart()
      .polygon(
        [x + offset - width, base + 2, x + offset + tilt, base - height, x + offset + width, base + 2],
        STAR_EDGE,
        width * 0.9,
      );
  }
  raster
    .line(x - 13, y - 4, x - 7, y - 7, CRACK)
    .line(x - 7, y - 7, x - 4, y - 3, CRACK)
    .line(x + 2, y - 9, x + 6, y - 5, CRACK)
    .line(x + 6, y - 5, x + 12, y - 5.5, CRACK)
    .line(x - 16, y + 1.6, x + 14, y + 1.6, STAR_ROCK[0]);
}

function drawFace(raster: Raster, pose: MobPose, x: number, y: number) {
  const isAngry = pose.wind > 0 || pose.act > 0;
  for (const [offset, height] of [
    [9, 9],
    [14.5, 7.5],
  ]) {
    const eyeX = x + offset + 1 - pose.hurt;
    const eyeY = y - height - 2 - pose.wind * 1.5 + pose.breath * 0.5;
    raster.beginPart().capsule(x + offset, y - 3, 1.3, eyeX, eyeY, 1.1, LIMB);
    raster.beginPart().ellipse(eyeX, eyeY - 1, 2.5, 2.7, [rgb('#d8c8b0'), WHITE, WHITE]);
    raster.box(eyeX + 0.4, eyeY - 1.6, 1.6, 2, INK);
    if (isAngry) {
      raster.line(eyeX - 2, eyeY - 3.6, eyeX + 2, eyeY - 2.6, INK);
    }
  }
  raster.line(x + 11, y + 1.4, x + 16, y + 0.4 + pose.wind, INK);
}

function drawSmallClaw(raster: Raster, pose: MobPose, x: number, y: number) {
  const reach = sinTurn(pose.time) * 1.2;
  const handX = x + 19 + pose.wind * 2;
  const handY = y + 3 + reach - pose.wind * 3;
  drawLimb(raster, x + 10, y, handX, handY, 3, 2.4, 2, darkenRamp(LIMB));
  raster.beginPart().ellipse(handX + 3, handY - 1, 4.2, 3, darkenRamp(LIMB), -0.3);
  raster.line(handX + 3, handY - 1, handX + 8, handY - 2.6, INK);
}

/** Càng lớn: đứng thì dựng trước mặt, vận đòn thì giơ quá đầu, bổ xong thì cắm vào cát. */
function drawGreatClaw(raster: Raster, pose: MobPose, x: number, y: number, groundY: number) {
  const slam = slamProgress(pose);
  const guard = { x: x + 24 + pose.breath * 0.4, y: y - 9 + sinTurn(pose.time) * 0.6, angle: -1.42 };
  const raised = { x: x + 12, y: y - 25, angle: -2.05 };
  const stuck = { x: x + 26, y: groundY - 8, angle: 0.62 };
  const isSlamming = pose.act > 0;
  const from = isSlamming ? raised : guard;
  const to = isSlamming ? stuck : raised;
  const t = isSlamming ? slam : pose.wind;
  const clawX = lerp(from.x, to.x, t) - pose.hurt * 4;
  const clawY = lerp(from.y, to.y, t) + pose.hurt * 3;
  const angle = lerp(from.angle, to.angle, t);
  drawLimb(raster, x + 12, y - 1, clawX, clawY, lerp(5, -6, isSlamming ? 1 - slam : pose.wind), 3.6, 3.2, LIMB);
  drawClawPlates(raster, clawX, clawY, angle);
  if (slam === 1) {
    drawSandBurst(raster, clawX + 11, groundY, pose.act);
  }
}

function drawClawPlates(raster: Raster, x: number, y: number, angle: number) {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const at = (along: number, side: number) => [x + cos * along - sin * side, y + sin * along + cos * side] as const;
  const plate = (points: [number, number][], color: Ramp, edge: number) =>
    raster.beginPart().polygon(
      points.flatMap(([along, side]) => at(along, side)),
      color,
      edge,
    );
  // ngón dưới, ngón trên, rồi tấm sao úp ngoài cùng
  plate(
    [
      [5, 4],
      [16, 8.5],
      [24, 4.5],
      [15, 3],
      [8, 0],
    ],
    LIMB,
    1.6,
  );
  plate(
    [
      [-3, -7],
      [6, -11],
      [17, -10],
      [25, -3],
      [17, -3.6],
      [9, 0],
      [8, 7],
      [0, 8],
      [-4, 3],
    ],
    LIMB,
    2,
  );
  plate(
    [
      [-2, -8],
      [6, -12.4],
      [16, -11],
      [13, -5],
      [7, -3],
      [6, 5],
      [0, 6.4],
      [-3, 1],
    ],
    STAR_ROCK,
    2.2,
  );
  plate(
    [
      [1, -6],
      [7, -9.6],
      [10, -6],
      [4, -1],
    ],
    STAR_EDGE,
    1.4,
  );
  raster.line(...at(2, 3), ...at(6, -3), CRACK).line(...at(6, -3), ...at(13, -7.4), CRACK);
}

function drawSandBurst(raster: Raster, x: number, groundY: number, act: number) {
  const fade = Math.max(0, 1 - (act - 0.24) / 0.7);
  raster.beginPart().ellipse(x, groundY, 9, 2.4, SAND);
  for (let k = 0; k < 7; k++) {
    const side = k - 3;
    raster.box(x + side * (3 + (1 - fade) * 3), groundY - 3 - fade * (9 - Math.abs(side) * 2), 2, 2, SAND[k % 3]);
  }
}
