/** Tán lá. Kích thước tính bằng điểm ảnh. */
import { hash2d } from '../drawing/math';
import type { RandomFn } from '../drawing/math';
import type { Painter } from '../drawing/painter';
import type { Tones } from '../drawing/tones';

export interface Cluster {
  x: number;
  y: number;
  rx: number;
  ry: number;
  /** Tán gần nắng thì sáng thêm, tán khuất thì âm. */
  light: number;
}
interface Bundle {
  x: number;
  y: number;
  radius: number;
  value: number;
}
const BUNDLE_SIZE = 11;
/** Hình vài chiếc lá bắt nắng. */
const SUNNY_LEAVES = [
  ['.XX', 'XX.'],
  ['XX.', '.XX'],
  ['.X.', 'XXX'],
  ['XXX', '.X.'],
];

/**
 * Một tán lá ghép từ nhiều chùm tròn cùng cỡ. Mỗi chùm ba mảng: khuyết tối phía dưới sau lưng, thân, mảng sáng phía trên
 * trước mặt. Hình lá chỉ hiện ở ranh giới giữa các mảng và ở mép ngoài; giữa mảng để trống cho mắt nghỉ.
 */
export function paintFoliage(painter: Painter, cluster: Cluster, leaf: Tones, random: RandomFn, size = BUNDLE_SIZE) {
  const bundles = arrangeBundles(cluster, random, size);
  for (const bundle of bundles) {
    paintBundle(painter, bundle, leaf);
  }
  for (const { x, y, radius, value } of bundles) {
    if (value < 0.56 || random() < 0.45) continue;
    const left = Math.round(x + radius * 0.2 + (random() - 0.5) * 5);
    const top = Math.round(y - radius * 0.5 + (random() - 0.5) * 3);
    SUNNY_LEAVES[Math.floor(random() * SUNNY_LEAVES.length)].forEach((row, down) => {
      for (let across = 0; across < row.length; across++) {
        if (row[across] === 'X') {
          painter.putPixel(left + across, top + down, leaf, value + 0.36, 0);
        }
      }
    });
  }
  painter.endPart(0, 0);
}

/** Xếp chùm thành từng hàng so le, hàng dưới vẽ trước cho hàng trên đè lên. */
function arrangeBundles({ x, y, rx, ry, light }: Cluster, random: RandomFn, size: number): Bundle[] {
  const bundles: Bundle[] = [];
  for (let row = -ry + size * 0.5; row <= ry - size * 0.3; row += size * 0.72) {
    const half = rx * Math.sqrt(Math.max(0, 1 - (row / ry) ** 2));
    const offset = (random() - 0.5) * size;
    for (let across = -half + size * 0.4; across <= half; across += size * 1.15) {
      const facing = ((across + offset * 0.5) / rx) * 0.42 - (row / ry) * 0.8;
      bundles.push({
        x: x + across + offset * 0.5,
        y: y + row + (random() - 0.5) * size * 0.36,
        radius: size * (0.82 + random() * 0.34),
        value: 0.4 + 0.33 * facing + light,
      });
    }
  }
  return bundles.sort((a, b) => b.y - a.y);
}

function paintBundle(painter: Painter, { x: cx, y: cy, radius, value }: Bundle, leaf: Tones) {
  const seed = Math.round(cx * 3 + cy * 7);
  const reach = radius + 3;
  const shade = (x: number, y: number) => {
    const dx = x - cx;
    const dy = y - cy;
    // răng lá: từng ô nhỏ nhô ra hay thụt vào, chỉ ăn vào ranh giới
    const tooth = (hash2d(Math.floor((x + y * 0.5) / 3) + seed, Math.floor(y / 2.5)) - 0.5) * radius * 0.4;
    if (Math.hypot(dx, dy * 1.12) > radius - 1 + tooth) return NaN;
    const fromShade = Math.hypot(dx - radius * 0.3, dy + radius * 0.34);
    if (fromShade + tooth * 0.8 > radius * 1.12) return value - 0.27;
    const fromLight = Math.hypot(dx - radius * 0.24, dy + radius * 0.42);
    return fromLight + tooth * 0.7 < radius * 0.52 ? value + 0.2 : value;
  };
  painter.shape(cx - reach, cy - reach, cx + reach, cy + reach, leaf, shade, 0).endPart(1, 0);
}
