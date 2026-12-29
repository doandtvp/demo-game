/** Phần chung của giao nhân: nửa trên mượn bộ xương nhân vật, nửa dưới là đuôi cá uốn sát đất rồi vắt lên. */
import type { Joints } from '../characters/skeleton';
import type { Ramp } from '../drawing/colors';
import { lerp, sinTurn } from '../drawing/math';
import type { Raster } from '../drawing/raster';
import { spline } from './mob-parts';

export interface FishTail {
  skin: Ramp;
  fin: Ramp;
  /** Đốm vảy lấp lánh. */
  scales: number;
  /** Đuôi vắt ra sau xa bao nhiêu. */
  length: number;
  /** Vây đuôi xòe rộng bao nhiêu. */
  spread: number;
}

const TAIL_STEPS = 22;
/** Bề dày của đuôi từ hông tới cuống vây. */
const TAIL_WIDTHS = [4.4, 5.4, 4.8, 3, 1.7];

function widthAlong(share: number) {
  const position = share * (TAIL_WIDTHS.length - 1);
  const index = Math.min(TAIL_WIDTHS.length - 2, Math.floor(position));
  return lerp(TAIL_WIDTHS[index], TAIL_WIDTHS[index + 1], position - index);
}

export function drawFishTail(raster: Raster, { hip }: Joints, groundY: number, progress: number, tail: FishTail) {
  const { skin, fin, scales, length, spread } = tail;
  const sway = sinTurn(progress);
  const flick = sinTurn(progress - 0.2);
  const path = spline(
    [
      [hip.x - 0.4, hip.y - 1.6],
      [hip.x + 3.6, lerp(hip.y, groundY, 0.5)],
      [hip.x - 1, groundY - 4.6],
      [hip.x - length * 0.56, groundY - 3.6 + sway * 0.8],
      [hip.x - length, groundY - 10 + flick * 2.6],
    ],
    TAIL_STEPS,
  );
  const [endX, endY, directionX, directionY] = path[TAIL_STEPS];
  drawTailFin(raster, { x: endX, y: endY, angle: Math.atan2(directionY, directionX) + flick * 0.16 }, spread, fin);
  raster.beginPart();
  for (let i = 0; i < TAIL_STEPS; i++) {
    const [x0, y0] = path[i];
    const [x1, y1] = path[i + 1];
    raster.capsule(x0, y0, widthAlong(i / TAIL_STEPS), x1, y1, widthAlong((i + 1) / TAIL_STEPS), skin);
  }
  // vảy xếp so le, bụng nhạt hơn lưng
  for (let i = 2; i < TAIL_STEPS - 1; i++) {
    const [x, y, forwardX, forwardY] = path[i];
    const side = (i % 2 ? 0.5 : -0.25) * widthAlong(i / TAIL_STEPS);
    raster.dot(x - forwardY * side, y + forwardX * side, i % 3 ? scales : skin[2]);
  }
  drawHipFin(raster, hip.x - 2, hip.y + 2, flick, fin);
}

interface FinRoot {
  x: number;
  y: number;
  angle: number;
}
/** Vây đuôi hai thùy, gân vây tỏa từ cuống. */
function drawTailFin(raster: Raster, { x, y, angle }: FinRoot, spread: number, fin: Ramp) {
  const at = (along: number, across: number): [number, number] => [
    x + Math.cos(angle) * along - Math.sin(angle) * across,
    y + Math.sin(angle) * along + Math.cos(angle) * across,
  ];
  for (const side of [1, -1]) {
    const lobe = side > 0 ? 0.82 : 1;
    raster
      .beginPart()
      .polygon(
        [
          ...at(-1.6, 0),
          ...at(spread * 0.44, side * spread * 0.3 * lobe),
          ...at(spread * 1.04 * lobe, side * spread * 0.78 * lobe),
          ...at(spread * 0.8 * lobe, side * spread * 0.34 * lobe),
          ...at(spread * 0.62, side * 0.6),
        ],
        fin,
        1.2,
      )
      .line(...at(0, 0), ...at(spread * 0.86 * lobe, side * spread * 0.6 * lobe), fin[0])
      .line(...at(0, 0), ...at(spread * 0.62 * lobe, side * spread * 0.24 * lobe), fin[2]);
  }
}
function drawHipFin(raster: Raster, x: number, y: number, flick: number, fin: Ramp) {
  raster
    .beginPart()
    .polygon([x + 1, y - 2, x - 6, y + 1 + flick, x - 8.4, y + 6 + flick * 1.4, x - 4, y + 5, x + 1, y + 4], fin, 1)
    .line(x, y, x - 7, y + 4.6 + flick, fin[0]);
}

/** Tai là vây xòe về sau. */
export function drawFinEar(raster: Raster, { head }: Joints, size: number, fin: Ramp) {
  const { x, y } = head;
  raster
    .beginPart()
    .polygon(
      [
        ...[x - 3, y - 1.4],
        ...[x - 4 - size, y - 3.4 - size * 0.4],
        ...[x - 3.4 - size * 0.7, y - 0.4],
        ...[x - 3.6 - size * 0.8, y + 2],
        ...[x - 2.6, y + 2.4],
      ],
      fin,
      1,
    )
    .line(x - 3, y, x - 3.4 - size * 0.8, y - 2.6 - size * 0.3, fin[0]);
}

export const NACRE: Ramp = [0xffc8a4b0, 0xfff4e8f4, 0xffffffff];
