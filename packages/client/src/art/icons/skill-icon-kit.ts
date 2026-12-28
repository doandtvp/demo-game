/** Nền và nét vẽ chung của biểu tượng chiêu. */
import { mixColor, ramp, rgb } from '../drawing/colors';
import type { Ramp } from '../drawing/colors';
import { drawCrescentBlade } from '../drawing/crescent-blade';
import { clamp01, lerp, TAU } from '../drawing/math';
import { WHITE } from '../drawing/palette';
import type { Raster } from '../drawing/raster';

export const ICON_SIZE = 44;

export const CENTER = ICON_SIZE / 2;

export type IconPainter = (r: Raster) => void;

const DITHER_MATRIX = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

export const ICON_STEEL = ramp('#4a6c98', '#a8d4f0', '#ffffff');

export const ICON_GOLD = ramp('#8a5a1c', '#e0a83c', '#fff0a8');

const SWORD_GRIP = ramp('#3a2430', '#6c4450', '#a87480');

/** Nền tỏa sáng từ tâm, chuyển sắc bằng lưới chấm nên không thấy vạch. */
export function paintBackdrop(raster: Raster, colors: string[], cx: number, cy: number, radius: number) {
  const k = colors.map(size => rgb(size));
  const color = k.flatMap((v, i) => (i < k.length - 1 ? [0, 0.25, 0.5, 0.75].map(t => mixColor(v, k[i + 1], t)) : [v]));
  const n = color.length - 1;
  for (let y = 0; y < ICON_SIZE; y++) {
    for (let x = 0; x < ICON_SIZE; x++) {
      const d = clamp01(Math.hypot(x - cx, y - cy) / radius) * n;
      const i = Math.min(n - 1, Math.floor(d));
      raster.pixels[y * ICON_SIZE + x] = color[d - i > (DITHER_MATRIX[(y & 3) * 4 + (x & 3)] + 0.5) / 16 ? i + 1 : i];
    }
  }
}

/** Quầng sáng chồng lên hình, chia nấc. */
export function paintGlow(raster: Raster, cx: number, cy: number, radius: number, hex: string, alpha = 0.8) {
  const glow = rgb(hex);
  for (let y = Math.max(0, Math.floor(cy - radius)); y < Math.min(ICON_SIZE, cy + radius); y++) {
    for (let x = Math.max(0, Math.floor(cx - radius)); x < Math.min(ICON_SIZE, cx + radius); x++) {
      const k = 1 - Math.hypot(x - cx, y - cy) / radius;
      if (k > 0) {
        const i = y * ICON_SIZE + x;
        raster.pixels[i] = mixColor(raster.pixels[i], glow, Math.round(k * k * alpha * 9) / 9);
      }
    }
  }
}

/** Tia sáng hình quạt. */
export function paintRays(
  raster: Raster,
  cx: number,
  cy: number,
  count: number,
  hex: string,
  alpha: number,
  offset = 0,
) {
  const ray = rgb(hex);
  for (let y = 0; y < ICON_SIZE; y++) {
    for (let x = 0; x < ICON_SIZE; x++) {
      const g = (Math.atan2(y - cy, x - cx) / TAU) * count + offset;
      const d = Math.hypot(x - cx, y - cy);
      if (g - Math.floor(g) < 0.42 && d > 4) {
        const i = y * ICON_SIZE + x;
        raster.pixels[i] = mixColor(raster.pixels[i], ray, alpha * clamp01(1.15 - d / 30));
      }
    }
  }
}

/** Kiếm từ chuôi (x0, y0) tới mũi (x1, y1). */
export function drawSword(
  raster: Raster,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  w: number,
  b: Ramp = ICON_STEEL,
  guard: Ramp = ICON_GOLD,
) {
  const l = Math.hypot(x1 - x0, y1 - y0);
  const color = (x1 - x0) / l;
  const size = (y1 - y0) / l;
  const at = (d: number, n: number): [number, number] => [x0 + color * d - size * n, y0 + size * d + color * n];
  const h = l * 0.24;
  raster.beginPart().capsule(x0, y0, Math.max(0.7, w * 0.42), ...at(h, 0), Math.max(0.7, w * 0.42), SWORD_GRIP);
  raster.ellipse(x0, y0, w * 0.62, w * 0.62, guard);
  raster
    .beginPart()
    .polygon(
      [...at(h, -w), ...at(l * 0.82, -w * 0.8), x1, y1, ...at(l * 0.82, w * 0.8), ...at(h, w)],
      [b[1], b[1], b[1]],
      0,
    );
  raster.polygon(
    [...at(h, 0), ...at(l * 0.82, 0), x1, y1, ...at(l * 0.82, w * 0.8), ...at(h, w)],
    [b[0], b[0], b[0]],
    0,
  );
  raster.line(...at(h + 1, -w * 0.5), ...at(l * 0.84, -w * 0.4), b[2], w > 2 ? 2 : 1);
  raster.beginPart().capsule(...at(h, -w * 2), w * 0.55, ...at(h, w * 2), w * 0.55, guard);
}

/** Vệt cong dày ở giữa, nhọn hai đầu. */
export function drawArc(
  raster: Raster,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  from: number,
  to: number,
  thickness: number,
  ramp: Ramp,
  rotation = 0,
) {
  raster.beginPart();
  const n = 46;
  const co = Math.cos(rotation);
  const si = Math.sin(rotation);
  for (const [q, k] of [
    [0, 1],
    [1, 0.62],
    [2, 0.26],
  ] as const) {
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const a = lerp(from, to, t);
      const w = Math.sin(t * Math.PI) ** 0.75 * thickness * k;
      const edgeX = Math.cos(a) * (rx - (1 - k) * thickness * 0.55);
      const edgeY = Math.sin(a) * (ry - (1 - k) * thickness * 0.55);
      if (w > 0.35) {
        raster.ellipse(cx + edgeX * co - edgeY * si, cy + edgeX * si + edgeY * co, w, w, [ramp[q], ramp[q], ramp[q]]);
      }
    }
  }
}

/** Vòng trận nằm nghiêng dưới đất. */
export function drawRing(
  raster: Raster,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  hex: string,
  alpha = 1,
  dash = 0,
) {
  const stroke = rgb(hex, alpha);
  for (let i = 0; i < 90; i++) {
    if (!dash || i % dash < dash * 0.6) {
      raster.dot(cx + Math.cos((i / 90) * TAU) * rx, cy + Math.sin((i / 90) * TAU) * ry, stroke);
    }
  }
}

export function drawBolt(raster: Raster, points: number[], w: number, ramp: Ramp) {
  raster.beginPart();
  for (const [k, q] of [
    [w, 0],
    [w * 0.62, 1],
    [w * 0.24, 2],
  ] as const) {
    for (let i = 0; i + 3 < points.length; i += 2) {
      raster.capsule(
        points[i],
        points[i + 1],
        Math.max(0.5, k * (1 - (i / points.length) * 0.6)),
        points[i + 2],
        points[i + 3],
        Math.max(0.5, k * (1 - ((i + 2) / points.length) * 0.6)),
        [ramp[q], ramp[q], ramp[q]],
      );
    }
  }
}

export const drawSpark = (raster: Raster, x: number, y: number, size: number, color: number) => {
  raster
    .line(x - size, y, x + size, y, color)
    .line(x, y - size, x, y + size, color)
    .dot(x, y, WHITE);
};

/** Kiếm khách lao người đâm tới, dùng cho chiêu di chuyển. */
export function drawLunge(raster: Raster, x: number, y: number, robe: Ramp, blade: boolean) {
  raster
    .beginPart()
    .capsule(x - 4, y + 10, 2.6, x - 13, y + 16, 2, robe)
    .capsule(x - 13, y + 16, 2, x - 22, y + 21, 1.2, robe);
  raster
    .beginPart()
    .capsule(x - 4, y + 10, 3, x + 6, y + 13, 2.4, robe)
    .capsule(x + 6, y + 13, 2.2, x + 5, y + 22, 1.5, robe)
    .capsule(x + 5, y + 22, 1.4, x + 9, y + 22, 1.1, robe);
  raster.beginPart().capsule(x + 3, y + 1, 3.6, x - 4, y + 9, 3.2, robe);
  raster
    .beginPart()
    .capsule(x + 1, y + 2, 1.8, x - 7, y + 3, 1.5, robe)
    .capsule(x - 7, y + 3, 1.5, x - 12, y - 1, 1.1, robe);
  raster
    .beginPart()
    .ellipse(x + 7, y - 5, 4, 4.2, robe)
    .ellipse(x + 3, y - 9, 2, 1.7, robe);
  if (blade) {
    raster.beginPart().capsule(x + 4, y + 1, 1.9, x + 12, y + 1, 1.5, robe);
  }
}

const AXE_WOOD = ramp('#4a2c1c', '#8a5a38', '#c89058');

/** Đại rìu: cán từ (x0, y0) tới (x1, y1), lưỡi lớn ở phía `side`, lưỡi nhỏ phía kia. */
export function drawAxe(
  raster: Raster,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  size: number,
  blade: Ramp = ICON_STEEL,
  side = 1,
) {
  const length = Math.hypot(x1 - x0, y1 - y0);
  const c = (x1 - x0) / length;
  const s = (y1 - y0) / length;
  const at = (d: number, n: number): [number, number] => [x0 + c * d - s * n * side, y0 + s * d + c * n * side];
  const middle = length - size * 0.9;
  raster.beginPart().capsule(x0, y0, Math.max(0.9, size * 0.15), x1, y1, Math.max(0.9, size * 0.15), AXE_WOOD);
  raster
    .beginPart()
    .polygon(
      [
        ...at(middle - size * 0.24, -size * 0.1),
        ...at(middle - size * 0.5, -size * 0.8),
        ...at(middle + size * 0.5, -size * 0.8),
        ...at(middle + size * 0.24, -size * 0.1),
      ],
      blade,
      1.2,
    );
  raster
    .beginPart()
    .polygon(
      [
        ...at(middle - size * 0.34, size * 0.08),
        ...at(middle - size * 0.92, size * 0.98),
        ...at(middle - size * 0.5, size * 1.2),
        ...at(middle, size * 1.3),
        ...at(middle + size * 0.5, size * 1.2),
        ...at(middle + size * 0.92, size * 0.98),
        ...at(middle + size * 0.34, size * 0.08),
      ],
      blade,
      2,
    );
  raster
    .line(...at(middle - size * 0.84, size), ...at(middle, size * 1.24), WHITE)
    .line(...at(middle, size * 1.24), ...at(middle + size * 0.84, size), WHITE);
  raster
    .beginPart()
    .capsule(...at(middle - size * 0.28, 0), size * 0.22, ...at(middle + size * 0.28, 0), size * 0.22, ICON_GOLD);
}

/** Linh cung hướng về phía `angle`; pull là dây kéo về sau bao nhiêu điểm. */
export function drawBow(raster: Raster, cx: number, cy: number, angle: number, size: number, pull: number, limb: Ramp) {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  const at = (d: number, n: number): [number, number] => [cx + c * d - s * n, cy + s * d + c * n];
  const depth = (u: number) => -size * 0.5 * Math.sin(u * 1.9) * u + (u > 0.8 ? (u - 0.8) * size * 0.7 : 0);
  const stringColor = rgb('#fff8e0');
  for (const side of [-1, 1]) {
    raster.line(...at(depth(1), side * size), ...at(-pull, 0), stringColor);
  }
  for (const side of [-1, 1]) {
    raster.beginPart();
    for (let i = 0; i < 8; i++) {
      const [from, to] = [i / 8, (i + 1) / 8];
      const thickness = size * 0.13;
      raster.capsule(
        ...at(depth(from), side * from * size),
        thickness * (1.2 - from * 0.6),
        ...at(depth(to), side * to * size),
        thickness * (1.2 - to * 0.6),
        limb,
      );
    }
  }
  raster.beginPart().capsule(...at(0, -size * 0.14), size * 0.14, ...at(0, size * 0.14), size * 0.14, ICON_GOLD);
}

/** Mũi tên từ đuôi (x0, y0) tới đầu (x1, y1). */
export function drawArrow(raster: Raster, x0: number, y0: number, x1: number, y1: number, size: number, head: Ramp) {
  const length = Math.hypot(x1 - x0, y1 - y0);
  const c = (x1 - x0) / length;
  const s = (y1 - y0) / length;
  const at = (d: number, n: number): [number, number] => [x0 + c * d - s * n, y0 + s * d + c * n];
  raster.line(x0, y0, ...at(length - size, 0), rgb('#fff0d0'), 2);
  for (const side of [-1, 1]) {
    for (const d of [0, size * 0.5]) {
      raster.line(...at(d + size * 0.4, 0), ...at(d - size * 0.3, side * size * 0.6), head[1]);
    }
  }
  raster
    .beginPart()
    .polygon(
      [
        ...at(length - size * 1.5, -size * 0.62),
        ...at(length, 0),
        ...at(length - size * 1.5, size * 0.62),
        ...at(length - size * 1.05, 0),
      ],
      head,
      0.8,
    );
}

/** Lưỡi nguyệt nha: nắm tay ở (x, y), mũi giữa chĩa về phía `angle`. */
export function drawCrescentIcon(raster: Raster, x: number, y: number, angle: number, size: number, blade: Ramp) {
  const cos = Math.cos(angle) * size;
  const sin = Math.sin(angle) * size;
  drawCrescentBlade(
    raster,
    (along, across = 0) => [x + cos * along - sin * across, y + sin * along + cos * across],
    { edge: blade[2], steel: blade[0], ridge: blade[1], frame: rgb('#d8a848') },
    2,
  );
}
