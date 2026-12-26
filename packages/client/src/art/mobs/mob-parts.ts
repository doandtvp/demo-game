/** Các bộ phận nhiều loài dùng chung: chi, đuôi, lửa. */
import type { Ramp } from '../drawing/colors';
import { lerp, sinTurn, smooth } from '../drawing/math';
import { WHITE } from '../drawing/palette';
import type { Raster } from '../drawing/raster';

/** Chi hai đốt: đầu gối lệch theo bend. */
export function drawLimb(
  raster: Raster,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  bend: number,
  startRadius: number,
  endRadius: number,
  ramp: Ramp,
) {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const l = Math.hypot(dx, dy) || 1;
  const mx = (x0 + x1) / 2 - (dy / l) * bend;
  const my = (y0 + y1) / 2 + (dx / l) * bend;
  raster
    .beginPart()
    .capsule(x0, y0, startRadius, mx, my, (startRadius + endRadius) / 2, ramp)
    .capsule(mx, my, (startRadius + endRadius) / 2, x1, y1, endRadius, ramp);
  return [mx, my] as const;
}

/** Bước chân thú: trả về vị trí bàn chân theo pha. */
export const footStep = (x: number, groundY: number, phase: number, stride: number, lift: number) => {
  phase -= Math.floor(phase);
  return phase < 0.5
    ? [x + lerp(stride, -stride, phase * 2), groundY]
    : [x + lerp(-stride, stride, smooth(phase * 2 - 1)), groundY - Math.sin((phase * 2 - 1) * Math.PI) * lift];
};

/** Đuôi hoặc dây lượn sóng. */
export function drawTail(
  raster: Raster,
  x: number,
  y: number,
  angle: number,
  segments: number,
  segmentLength: number,
  startRadius: number,
  endRadius: number,
  ramp: Ramp,
  wave: (i: number) => number,
) {
  raster.beginPart();
  let px = x;
  let py = y;
  for (let i = 0; i < segments; i++) {
    angle += wave(i);
    const nextX = px + Math.cos(angle) * segmentLength;
    const nextY = py + Math.sin(angle) * segmentLength;
    raster.capsule(
      px,
      py,
      lerp(startRadius, endRadius, i / segments),
      nextX,
      nextY,
      lerp(startRadius, endRadius, (i + 1) / segments),
      ramp,
    );
    px = nextX;
    py = nextY;
  }
  return [px, py] as const;
}

/** Đuôi cáo: phình ở giữa, thon hai đầu, chóp khác màu. */
export function drawBrushTail(
  raster: Raster,
  x: number,
  y: number,
  angle: number,
  length: number,
  radius: number,
  ramp: Ramp,
  tip: Ramp,
  wave: (i: number) => number,
) {
  const segments = 9;
  const w = (q: number) => Math.max(0.5, radius * Math.sin(Math.PI * (0.1 + q * 0.86)));
  raster.beginPart();
  let px = x;
  let py = y;
  for (let i = 0; i < segments; i++) {
    angle += wave(i);
    const nextX = px + (Math.cos(angle) * length) / segments;
    const nextY = py + (Math.sin(angle) * length) / segments;
    raster.capsule(px, py, w(i / segments), nextX, nextY, w((i + 1) / segments), i >= segments - 3 ? tip : ramp);
    px = nextX;
    py = nextY;
  }
  return [px, py, angle] as const;
}

/** Đốm lửa nhỏ có lõi sáng. */
export function drawFlame(raster: Raster, x: number, y: number, size: number, ramp: Ramp, t: number) {
  if (size < 0.6) return;
  raster
    .beginPart()
    .ellipse(x, y, size, size * 0.95, ramp)
    .polygon(
      [x - size * 0.9, y - size * 0.2, x + size * 0.9, y - size * 0.2, x + sinTurn(t) * size * 0.6, y - size * 2.6],
      ramp,
      0.6,
    );
  raster.ellipse(x, y + size * 0.15, size * 0.5, size * 0.5, [ramp[2], WHITE, WHITE]);
}

/** Đường cong mềm qua các điểm. */
export function spline(points: [number, number][], steps: number): [number, number, number, number][] {
  const out: [number, number, number, number][] = [];
  const last = points.length - 1;
  for (let i = 0; i <= steps; i++) {
    const u = (i / steps) * last;
    const k = Math.min(last - 1, Math.floor(u));
    const t = u - k;
    const a = points[Math.max(0, k - 1)];
    const b = points[k];
    const c = points[k + 1];
    const d = points[Math.min(last, k + 2)];
    const f = (j: 0 | 1) =>
      0.5 *
      (2 * b[j] +
        (c[j] - a[j]) * t +
        (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t +
        (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t);
    out.push([f(0), f(1), 0, 0]);
  }
  for (let i = 0; i <= steps; i++) {
    const a = out[Math.max(0, i - 1)];
    const b = out[Math.min(steps, i + 1)];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    out[i][2] = (b[0] - a[0]) / l;
    out[i][3] = (b[1] - a[1]) / l;
  }
  return out;
}
