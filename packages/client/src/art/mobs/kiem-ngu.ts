import { ramp, rgb } from '../drawing/colors';
import { lerp, pulse, sinTurn } from '../drawing/math';
import { BRIGHT_STEEL, INK, WHITE } from '../drawing/palette';
import type { Raster } from '../drawing/raster';
import type { MobArt, MobPose } from './mob-art';

const BACK = ramp('#1c3560', '#2f5f9e', '#6aa6e0');
const BELLY = ramp('#8ea6bc', '#d6e6f0', '#ffffff');
const FIN = ramp('#28407c', '#5474c8', '#a4c0ff');
const WATER = ramp('#2c78a8', '#58b8e0', '#c8f6ff');
const FOAM = rgb('#f0feff');
const GLINT = rgb('#ffe9a0');

interface Fish {
  /** Tâm thân cá, góc chúc đầu và độ cong của thân. */
  x: number;
  y: number;
  angle: number;
  bend: number;
}

/** Kiếm Ngư: mang theo một vũng nước mà bơi trên đá; phóng ra khỏi vũng là mắc cạn. */
export const kiemNgu: MobArt = {
  w: 104,
  h: 58,
  walkDuration: 0.56,
  dissolveColor: '#a8ecff',
  hasTail: true,
  draw(raster, pose, centerX, groundY) {
    const isStranded = pose.tail > 0;
    const isLeaping = pose.act > 0;
    drawFish(raster, isStranded ? strandedFish(pose, centerX, groundY) : swimmingFish(pose, centerX, groundY), pose);
    if (isLeaping) {
      drawWaterTrail(raster, pose, centerX, groundY);
    } else if (!isStranded) {
      drawPuddle(raster, pose, centerX, groundY);
    }
  },
};

function swimmingFish(pose: MobPose, centerX: number, groundY: number): Fish {
  const wiggle = sinTurn(pose.time) * (1 + pose.strideStrength);
  if (pose.act > 0) return { x: centerX, y: groundY - 12, angle: lerp(-0.2, 0.3, pose.act), bend: wiggle };
  return {
    x: centerX - 2 - pose.wind * 9 - pose.hurt * 4,
    y: groundY - 7.5 + pose.breath * 0.9 + pose.wind * 1.5,
    angle: -0.2 - pose.wind * 0.12 + pose.hurt * 0.4,
    bend: wiggle * 1.4 + pose.wind * 6,
  };
}
/** Giãy đành đạch hai cái rồi nằm thở. */
function strandedFish({ tail, time }: MobPose, centerX: number, groundY: number): Fish {
  const flop = Math.abs(Math.sin(time * Math.PI * 2.5)) * (1 - tail * 0.9);
  return { x: centerX, y: groundY - 5 - flop * 9, angle: 0.12 + flop * 0.35, bend: 1 + flop * 9 };
}

function drawFish(raster: Raster, { x, y, angle, bend }: Fish, pose: MobPose) {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  // along tính từ tâm về phía mũi kiếm; thân cong lên hai đầu
  const at = (along: number, side: number): [number, number] => {
    const lifted = side - ((along * along) / 420) * bend;
    return [x + cos * along - sin * lifted, y + sin * along + cos * lifted];
  };
  const sweep = sinTurn(pose.time * 2) * 2;
  raster
    .beginPart()
    .polygon([...at(-17, 0), ...at(-28, -10 + sweep), ...at(-24, 0), ...at(-28, 9 + sweep), ...at(-17, 2)], FIN, 1.6);
  raster.beginPart().polygon([...at(-2, 3), ...at(-9, 11), ...at(6, 4)], FIN, 1.4);
  raster
    .beginPart()
    .capsule(...at(-19, 0), 1.6, ...at(-9, 0), 4.6, BACK)
    .capsule(...at(-9, 0), 4.6, ...at(5, 0), 6.6, BACK)
    .capsule(...at(5, 0), 6.6, ...at(14, 0.6), 4.2, BACK);
  for (let along = -14; along < 15; along += 2) {
    const width = 1.6 + pulse((along + 16) / 34) * 2.2;
    raster.line(...at(along, width), ...at(along + 2, width), BELLY[1], 3);
  }
  // vây lưng xòe như cánh buồm, càng giận càng dựng
  const rise = 10 + pose.wind * 5 + pose.act * 3;
  raster
    .beginPart()
    .polygon([...at(-10, -3), ...at(-7, -rise * 0.7), ...at(3, -rise - 2), ...at(4, -8), ...at(9, -4)], FIN, 1.6);
  for (const along of [-6, -2, 2]) {
    raster.line(...at(along, -4), ...at(along + 1.4, -rise * 0.8), FIN[0]);
  }
  drawSword(raster, at, pose);
  drawHead(raster, at, pose);
}

type OnFish = (along: number, side: number) => [number, number];

function drawHead(raster: Raster, at: OnFish, pose: MobPose) {
  const [eyeX, eyeY] = at(11, -1.6);
  raster.beginPart().ellipse(eyeX, eyeY, 2.2, 2.2, [rgb('#e0c060'), rgb('#fff0a0'), WHITE]);
  if (pose.hurt > 0.4 || pose.tail > 0.75) {
    raster.line(eyeX - 1, eyeY - 1, eyeX + 1, eyeY + 1, INK).line(eyeX + 1, eyeY - 1, eyeX - 1, eyeY + 1, INK);
  } else {
    raster.box(eyeX, eyeY - 0.6, 1.6, 1.8, INK);
  }
  raster.line(...at(9, -4.6), ...at(13, -3), BACK[0]).line(...at(5, -2), ...at(4, 3), BACK[0]);
}
/** Mỏ là một thanh kiếm thật: có sống, có lưỡi, ánh lên khi sắp phóng. */
function drawSword(raster: Raster, at: OnFish, { wind, act }: MobPose) {
  raster
    .beginPart()
    .polygon([...at(15, -2.2), ...at(35, -0.6), ...at(40, 0.8), ...at(34, 1.6), ...at(15, 3)], BRIGHT_STEEL, 1)
    .line(...at(17, 0.4), ...at(36, 0.6), BRIGHT_STEEL[0]);
  raster.beginPart().polygon([...at(14, -4.4), ...at(17, -4.8), ...at(18, 4.6), ...at(15, 4.4)], FIN, 0.8);
  if (wind > 0.25 || (act > 0 && act < 0.6)) {
    const [tipX, tipY] = at(39, 0.6);
    const size = 2 + wind * 3;
    raster
      .line(tipX - size, tipY, tipX + size, tipY, GLINT)
      .line(tipX, tipY - size, tipX, tipY + size, GLINT)
      .dot(tipX, tipY, WHITE);
  }
}

/** Vũng nước ôm nửa thân dưới, có sóng nhỏ chạy theo hướng bơi. */
function drawPuddle(raster: Raster, pose: MobPose, centerX: number, groundY: number) {
  const x = centerX - 2 - pose.wind * 6;
  const width = 24 - pose.wind * 3;
  raster.beginPart().ellipse(x, groundY - 1.5, width, 4.4, WATER);
  for (let k = 0; k < 6; k++) {
    const offset = -width + 4 + k * ((width * 2 - 8) / 5);
    const wave = Math.max(0, sinTurn(pose.time + k * 0.21)) * (1.6 + pose.strideStrength * 2 + pose.wind * 2.4);
    raster.capsule(x + offset - 3, groundY - 3, 1.6, x + offset + 1, groundY - 4 - wave, 1.2, WATER);
    raster.line(x + offset - 1, groundY - 5 - wave, x + offset + 2, groundY - 5 - wave, FOAM);
  }
  raster.line(x - width * 0.6, groundY, x + width * 0.4, groundY, WATER[2]);
}
function drawWaterTrail(raster: Raster, { act }: MobPose, centerX: number, groundY: number) {
  for (let k = 0; k < 12; k++) {
    const fall = (act * 1.4 + k * 0.13) % 1;
    const x = centerX - 24 - ((k * 7) % 21) * (0.6 + act * 0.5);
    const size = 2.4 * (1 - fall) + 0.8;
    raster.box(x, groundY - 14 + ((k * 5) % 9) + fall * 10, size, size, k % 3 ? WATER[1] : FOAM);
  }
}
