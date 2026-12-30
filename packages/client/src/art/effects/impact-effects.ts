/** Chớp trúng đòn: ngôi sao đặc nở rất nhanh, rồi vỡ thành vòng và mảnh văng. Sáng nhất ở hai khung đầu. */
import type { PixelFrame } from '../drawing/atlas';
import { rgb } from '../drawing/colors';
import { hash2d, noise } from '../drawing/math';
import { createPixelAnimation } from './effect-animation';

interface ImpactPlan {
  /** Cạnh khung vuông, tính bằng đơn vị game. */
  size: number;
  frameCount: number;
  duration: number;
  /** Từ lõi ra ngoài, và màu của mảnh lúc sắp tắt. */
  colors: [core: string, inner: string, outer: string, ember: string];
  shardCount: number;
}
/** Ba khung đầu của ngôi sao: bán kính thân và độ dài cánh, theo phần nửa khung; phần lõi trắng. */
const STAR_FRAMES = [
  { body: 0.17, spike: 0.32, core: 0.86 },
  { body: 0.21, spike: 0.74, core: 0.58 },
  { body: 0.09, spike: 0.8, core: 0.3 },
];
/** Vòng vỡ nở ra từ khung thứ ba. */
const RING_FRAMES = [
  { radius: 0.36, width: 0.09 },
  { radius: 0.52, width: 0.055 },
  { radius: 0.64, width: 0.03 },
];
const FIRST_RING = 2;

/** Bốn cánh dài, bốn cánh ngắn xen giữa. */
const spikeAt = (angle: number) => Math.abs(Math.cos(angle * 2)) ** 9 + Math.abs(Math.cos(angle * 4 + 0.6)) ** 14 * 0.5;

const drawImpact =
  ({ frameCount, colors, shardCount }: ImpactPlan) =>
  ({ pixels, w }: PixelFrame, index: number) => {
    const [core, inner, outer, ember] = colors.map(color => rgb(color));
    const half = w / 2;
    const star = STAR_FRAMES[index];
    const ring = RING_FRAMES[index - FIRST_RING];
    for (let py = 0; py < w; py++) {
      for (let px = 0; px < w; px++) {
        const dx = (px + 0.5 - half) / half;
        const dy = (py + 0.5 - half) / half;
        const distance = Math.hypot(dx, dy);
        const angle = Math.atan2(dy, dx) + 0.3;
        if (star) {
          const reach = star.body + spikeAt(angle) * star.spike;
          if (distance < reach) {
            pixels[py * w + px] = distance < reach * star.core ? core : distance < reach * 0.8 ? inner : outer;
          }
        }
        if (ring) {
          const thickness = ring.width * (0.4 + noise(angle * 2.4 + 9, index) * 1.2);
          const isWhole = noise(angle * 3.1 + 14, 3) > 0.24 + (index - FIRST_RING) * 0.17;
          if (isWhole && Math.abs(distance - ring.radius) < thickness) {
            pixels[py * w + px] = distance > ring.radius ? inner : index < FIRST_RING + 2 ? outer : ember;
          }
        }
      }
    }
    drawShards(pixels, w, index / (frameCount - 1), shardCount, [ember, outer, inner]);
  };

/** Mảnh văng: thuôn dài theo hướng bay, ngắn dần, hơi rơi xuống. */
function drawShards(pixels: Uint32Array, w: number, t: number, count: number, colors: number[]) {
  if (t <= 0) return;
  const half = w / 2;
  for (let shard = 0; shard < count; shard++) {
    const angle = (shard / count) * Math.PI * 2 + hash2d(shard, 3);
    const travelled = half * (0.22 + (1 - (1 - t) ** 2) * (0.44 + hash2d(shard, 5) * 0.32));
    const length = w * 0.075 * (1 - t) + 1;
    for (let step = 0; step < length; step++) {
      const color = colors[Math.min(2, Math.floor((step / length) * 3))];
      const size = step > length * 0.35 ? 2 : 1;
      const left = Math.round(half + Math.cos(angle) * (travelled + step));
      const top = Math.round(half + Math.sin(angle) * (travelled + step) + t * t * w * 0.08);
      for (let py = top; py < Math.min(w, top + size); py++) {
        for (let px = left; px < Math.min(w, left + size); px++) {
          if (px >= 0 && py >= 0) {
            pixels[py * w + px] = color;
          }
        }
      }
    }
  }
}

const impact = (plan: ImpactPlan) => () =>
  createPixelAnimation(
    { w: plan.size, h: plan.size, frameCount: plan.frameCount, duration: plan.duration },
    drawImpact(plan),
  );

export const hitEffect = impact({
  size: 58,
  frameCount: 7,
  duration: 0.24,
  colors: ['#ffffff', '#fff4d0', '#f0c890', '#c8a078'],
  shardCount: 8,
});
export const criticalHitEffect = impact({
  size: 84,
  frameCount: 8,
  duration: 0.34,
  colors: ['#ffffff', '#ffe9a0', '#ff9c3c', '#c8383c'],
  shardCount: 15,
});
