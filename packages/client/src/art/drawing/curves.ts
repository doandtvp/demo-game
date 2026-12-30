/** Đường cong mềm đi qua các điểm cho trước. */
import { lerp } from './math';

export type Spot = readonly [x: number, y: number];

export const mixSpots = (a: Spot, b: Spot, t: number): Spot => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];

/** Điểm ở vị trí t trên đường cong, t từ 0 tới 1. */
export function curveAt(spots: readonly Spot[], t: number): Spot {
  const last = spots.length - 1;
  const along = Math.min(last - 1e-6, Math.max(0, t * last));
  const index = Math.floor(along);
  const q = along - index;
  const before = spots[Math.max(0, index - 1)];
  const from = spots[index];
  const to = spots[index + 1];
  const after = spots[Math.min(last, index + 2)];
  const blend = (axis: 0 | 1) =>
    0.5 *
    (2 * from[axis] +
      (to[axis] - before[axis]) * q +
      (2 * before[axis] - 5 * from[axis] + 4 * to[axis] - after[axis]) * q * q +
      (3 * from[axis] - before[axis] - 3 * to[axis] + after[axis]) * q * q * q);
  return [blend(0), blend(1)];
}
export const curveLength = (spots: readonly Spot[]) =>
  spots.slice(1).reduce((sum, [x, y], i) => sum + Math.hypot(x - spots[i][0], y - spots[i][1]), 0);
