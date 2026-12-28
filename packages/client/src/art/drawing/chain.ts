/** Sợi xích lớn thấy rõ từng mắt: mắt nằm ngang có lỗ, xen kẽ mắt dựng đứng nhìn thành một vạch. */
import type { Ramp } from './colors';
import type { Point } from './math';
import type { Raster } from './raster';

/** Rải `count` mắt xích dọc theo đường `pointAt`, t đi từ 0 tới 1; `shift` đẩy cả dây trôi đi. */
export function drawLinks(
  raster: Raster,
  pointAt: (t: number) => Point,
  count: number,
  colors: Ramp,
  size = 1,
  shift = 0,
) {
  for (let i = 0; i < count; i++) {
    const t = (i + (shift % 2)) / count;
    if (t > 1) continue;
    const { x, y } = pointAt(t);
    const next = pointAt(Math.min(1, t + 0.02));
    const before = pointAt(Math.max(0, t - 0.02));
    const length = Math.hypot(next.x - before.x, next.y - before.y) || 1;
    const alongX = (next.x - before.x) / length;
    const alongY = (next.y - before.y) / length;
    if (i % 2) {
      const half = 2.4 * size;
      raster
        .line(x - alongX * half, y - alongY * half, x + alongX * half, y + alongY * half, colors[1], size)
        .dot(x - alongY, y - Math.abs(alongX), colors[2]);
    } else {
      drawOpenLink(raster, { x, y }, Math.atan2(alongY, alongX), size, colors);
    }
  }
}

function drawOpenLink(raster: Raster, { x, y }: Point, angle: number, size: number, colors: Ramp) {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  for (let i = 0; i < 14; i++) {
    const turn = (i / 14) * Math.PI * 2;
    const along = Math.cos(turn) * 3 * size;
    const across = Math.sin(turn) * 1.9 * size;
    const isLit = -cos * across - sin * along > 0;
    raster.box(
      x + cos * along - sin * across,
      y + sin * along + cos * across,
      size,
      size,
      isLit ? colors[2] : colors[across > 0 ? 0 : 1],
    );
  }
}
