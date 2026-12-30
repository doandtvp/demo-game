/** Những mảnh dùng chung khi tô hiệu ứng nét gấp đôi: vòng sáng, tia gãy khúc, cánh hoa lửa. */
import type { PixelFrame } from '../drawing/atlas';
import type { Spot } from '../drawing/curves';
import { clamp01, lerp, seededRandom } from '../drawing/math';
import { ART_DENSITY } from '../drawing/painter';
import { paintField } from './color-field';
import type { ColorStops } from './color-field';

/** Tô theo tọa độ game; chỗ nào đã có màu thì đè lên. */
export const fillField = (frame: PixelFrame, heatAt: (x: number, y: number) => number, stops: ColorStops) =>
  paintField(frame, heatAt, stops, ART_DENSITY);

/** Nóng nhất trên vòng tròn bán kính `radius`, nguội hẳn khi lệch quá `width`. */
export const ringHeat = (distance: number, radius: number, width: number) =>
  1.1 - Math.abs(distance - radius) / Math.max(0.05, width);

/** Khoảng cách từ một điểm tới đoạn thẳng. */
function segmentDistance(x: number, y: number, [ax, ay]: Spot, [bx, by]: Spot) {
  const [dx, dy] = [bx - ax, by - ay];
  const t = clamp01(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1));
  return Math.hypot(x - ax - dx * t, y - ay - dy * t);
}
/** Đường gãy khúc từ `from` tới `to`: tia sét, vết nứt. */
export function jaggedPath(seed: number, from: Spot, to: Spot, jitter: number, steps: number): Spot[] {
  const random = seededRandom(seed);
  const length = Math.hypot(to[0] - from[0], to[1] - from[1]) || 1;
  const across: Spot = [-(to[1] - from[1]) / length, (to[0] - from[0]) / length];
  return Array.from({ length: steps + 1 }, (_, i): Spot => {
    const t = i / steps;
    const aside = i && i < steps ? (random() - 0.5) * 2 * jitter : 0;
    return [lerp(from[0], to[0], t) + across[0] * aside, lerp(from[1], to[1], t) + across[1] * aside];
  });
}
/** Một nét sáng: đường đi, bề dày ở đầu và cuối, sáng tới đâu. */
export interface GlowLine {
  path: readonly Spot[];
  from: number;
  to: number;
  heat?: number;
}
/** Tô nhiều nét sáng một lượt, chỉ hỏi những điểm ảnh ở gần nét. */
export function fillLines(frame: PixelFrame, lines: readonly GlowLine[], stops: ColorStops, halo = 3) {
  const { w, h, pixels } = frame;
  const heats = new Float32Array(w * h);
  for (const { path, from, to, heat = 1.1 } of lines) {
    const last = path.length - 1;
    for (let i = 0; i < last; i++) {
      const [a, b] = [path[i], path[i + 1]];
      const width = lerp(from, to, (i + 0.5) / last);
      const reach = width * halo + 0.5;
      const left = Math.max(0, Math.floor((Math.min(a[0], b[0]) - reach) * ART_DENSITY));
      const right = Math.min(w - 1, Math.ceil((Math.max(a[0], b[0]) + reach) * ART_DENSITY));
      const top = Math.max(0, Math.floor((Math.min(a[1], b[1]) - reach) * ART_DENSITY));
      const bottom = Math.min(h - 1, Math.ceil((Math.max(a[1], b[1]) + reach) * ART_DENSITY));
      for (let py = top; py <= bottom; py++) {
        for (let px = left; px <= right; px++) {
          const distance = segmentDistance(px / ART_DENSITY, py / ART_DENSITY, a, b);
          const value = heat - (distance / (width * halo)) * 1.05;
          const index = py * w + px;
          if (value > heats[index]) heats[index] = value;
        }
      }
    }
  }
  for (let index = 0; index < heats.length; index++) {
    if (!heats[index]) continue;
    for (const [threshold, color] of stops) {
      if (heats[index] >= threshold) {
        pixels[index] = color;
        break;
      }
    }
  }
}
/** Cánh hoa tỏa từ tâm: mép cánh cách tâm bao xa ở góc này, tính theo phần của bán kính. */
export const petalEdge = (angle: number, petals: number, sharpness = 0.6, depth = 0.45) =>
  1 - depth + depth * Math.abs(Math.cos((angle * petals) / 2)) ** sharpness;
