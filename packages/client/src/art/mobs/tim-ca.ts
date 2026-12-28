import { ramp, rgb } from '../drawing/colors';
import type { Ramp } from '../drawing/colors';
import { lerp, pulse, sinTurn, smooth } from '../drawing/math';
import { INK } from '../drawing/palette';
import type { Raster } from '../drawing/raster';
import type { MobArt, MobPose } from './mob-art';
import { drawLimb } from './mob-parts';

const FLESH = ramp('#64142c', '#b03048', '#f07c80');
const VESSEL = ramp('#38184c', '#6c3c80', '#b080bc');
const ARTERY = ramp('#7c1c28', '#d04448', '#ffa48c');
const FAT = ramp('#b08c60', '#e4cc98', '#fff4d0');
const GLAND = ramp('#5c7418', '#a8c834', '#ecff90');
const GLOW = ramp('#e04c38', '#ff9c5c', '#fff0b8');

/**
 * Tim Ngư Tinh: treo giữa khoang bụng bằng gân và mạch máu. `wind` là căng máu, `act` là co bóp,
 * `howl` là mấy cái túi dịch vị phồng lên trước khi trào.
 */
export const timCa: MobArt = {
  w: 116,
  h: 228,
  walkDuration: 1,
  hasHowl: true,
  dissolveColor: '#ff9c9c',
  draw(raster, pose, centerX, groundY) {
    const size = swellOf(pose);
    const x = centerX + pose.hurt * sinTurn(pose.time * 6) * 3;
    const y = groundY - 30 - (size - 1) * 10;
    drawTendons(raster, x, y, groundY, size);
    drawVessels(raster, x, y, size, pose);
    drawChambers(raster, x, y, size, pose);
    drawGlands(raster, x, y, size, pose);
  },
};

/** Tim nghỉ thì đập hai nhịp ngắn liền nhau; ra đòn thì căng lên rồi thắt lại. */
function swellOf({ wind, act, howl, time }: MobPose): number {
  if (act > 0) return lerp(1.18, 0.86, smooth(act * 4)) + smooth((act - 0.4) / 0.6) * 0.14;
  if (wind > 0) return 1 + wind * 0.18;
  if (howl > 0) return 1 + howl * 0.06 + sinTurn(time * 5) * 0.03;
  return 1 + pulse(time / 0.22) * 0.09 + pulse((time - 0.26) / 0.2) * 0.06;
}

/** Gân neo quả tim xuống nền và ra hai bên vách. */
function drawTendons(raster: Raster, x: number, y: number, groundY: number, size: number) {
  for (const [side, reach, footY] of [
    [-1, 50, groundY],
    [1, 50, groundY],
    [-1, 30, groundY],
    [1, 32, groundY],
  ]) {
    drawLimb(raster, x + side * 14 * size, y + 12, x + side * reach, footY, side * -4, 4, 2.4, FAT);
    raster.beginPart().ellipse(x + side * reach, footY - 1, 6, 2.6, FLESH);
  }
}

/** Mạch máu bò lên tận nóc khoang bụng, nên khung hình cao bằng cả khoang. */
function drawVessels(raster: Raster, x: number, y: number, size: number, { time }: MobPose) {
  const top = y - 26 * size;
  const sway = sinTurn(time) * 1.4;
  const vein: [number, number, number][] = [
    [x - 9, top + 8, 6.4 * size],
    [x - 17, top - 14, 5.4],
    [x - 32 + sway, top - 54, 4.6],
    [x - 26 + sway, top - 100, 4.2],
    [x - 38, -6, 5.4],
  ];
  const artery: [number, number, number][] = [
    [x + 6, top + 6, 7.4 * size],
    [x + 8, top - 14, 6.6],
    [x + 22 - sway, top - 40, 5.6],
    [x + 20 - sway, top - 90, 5],
    [x + 36, -6, 6.4],
  ];
  const cord: [number, number, number][] = [
    [x - 1, top + 6, 5],
    [x - 3 + sway, top - 60, 3.4],
    [x + 1, -6, 5],
  ];
  drawTube(raster, cord, FLESH);
  drawTube(raster, vein, VESSEL);
  drawTube(raster, artery, ARTERY);
  // máu dồn lên theo mạch
  for (let k = 0; k < 4; k++) {
    const along = ((time + k) / 4) * (artery.length - 1);
    const part = Math.min(artery.length - 2, Math.floor(along));
    const [from, to] = [artery[part], artery[part + 1]];
    const blend = along - part;
    raster.ellipse(lerp(from[0], to[0], blend), lerp(from[1], to[1], blend), 3, 4, [ARTERY[1], ARTERY[2], ARTERY[2]]);
  }
}
function drawTube(raster: Raster, points: [number, number, number][], color: Ramp) {
  raster.beginPart();
  for (let k = 1; k < points.length; k++) {
    raster.capsule(...points[k - 1], ...points[k], color);
  }
}

function drawChambers(raster: Raster, x: number, y: number, size: number, { wind, act, howl }: MobPose) {
  // hai tâm nhĩ rồi tới tâm thất chúc mũi xuống
  raster.beginPart().ellipse(x - 14 * size, y - 16 * size, 13 * size, 12 * size, FLESH, -0.3);
  raster.beginPart().ellipse(x + 15 * size, y - 16 * size, 12 * size, 11 * size, FLESH, 0.3);
  raster.beginPart().capsule(x - 4 * size, y - 3 * size, 23 * size, x + 4 * size, y + 18 * size, 9 * size, FLESH);
  raster.beginPart().capsule(x - 19 * size, y - 9 * size, 3, x + 19 * size, y - 11 * size, 3, FAT);
  for (const [fromX, fromY, midX, midY, toX, toY] of [
    [-14, -4, -8, 6, -6, 18],
    [-3, -6, 2, 6, 0, 20],
    [12, -6, 12, 4, 7, 14],
    [2, 6, 9, 9, 13, 5],
    [-8, 6, -15, 8, -17, 4],
  ]) {
    raster
      .line(x + fromX * size, y + fromY * size, x + midX * size, y + midY * size, VESSEL[1], 2)
      .line(x + midX * size, y + midY * size, x + toX * size, y + toY * size, VESSEL[1]);
  }
  // vết nứt giữa tim, căng máu thì sáng rực
  const heat = Math.max(wind, act > 0 ? 1 - act : 0, howl * 0.4);
  const width = 2.4 + heat * 3.4;
  raster
    .beginPart()
    .ellipse(x + 5 * size, y - 1 * size, width, 8 * size, heat > 0.2 ? GLOW : [INK, FLESH[0], FLESH[0]], 0.24);
  raster.ellipse(x - 11 * size, y - 8 * size, 5 * size, 3 * size, [FLESH[2], FLESH[2], rgb('#ffd0c8')], -0.5);
}

/** Túi dịch vị bám quanh chân tim, phồng lên và rỉ ra trước khi trào. */
function drawGlands(raster: Raster, x: number, y: number, size: number, { howl, time }: MobPose) {
  for (const [k, side] of [-1, 1].entries()) {
    const bulge = 5 + howl * 5 + sinTurn(time + k * 0.5) * 0.5;
    const glandX = x + side * 23 * size;
    raster.beginPart().ellipse(glandX, y + 8, bulge, bulge * 1.2, GLAND);
    raster.dot(glandX - 1, y + 5, GLAND[2]);
    if (howl > 0.3) {
      for (let drop = 0; drop < 3; drop++) {
        const fall = (time * 3 + drop / 3) % 1;
        raster.box(glandX - 2 + drop * 2, y + 12 + fall * 16, 2, 3, GLAND[drop % 2 ? 1 : 2]);
      }
    }
  }
}
