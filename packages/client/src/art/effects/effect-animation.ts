import { createBakeJob, createPixelJob } from '../drawing/atlas';
import type { Atlas, BakeJob, PixelFrame } from '../drawing/atlas';
import { Painter } from '../drawing/painter';
import type { Raster } from '../drawing/raster';

interface AnimationOptions {
  w: number;
  h: number;
  frameCount: number;
  /** Tính bằng giây. */
  duration: number;
  loop?: boolean;
  /** Điểm đặt vào vị trí phát, tính theo phần bề ngang và bề cao. Mặc định là chính giữa. */
  originX?: number;
  originY?: number;
}

/** Hiệu ứng nhiều khung, nướng một lần rồi dùng lại. */
export interface EffectAnimation extends Required<AnimationOptions> {
  readonly atlas: Atlas;
  /** Nướng tiếp trong chừng này mili giây. Trả về true khi đã xong. */
  step(ms: number): boolean;
}

/** Hoạt ảnh nướng dần được: gọi step để làm từng ít một, còn đọc atlas là nướng nốt ngay. */
export const createAnimation = (
  options: AnimationOptions,
  paintFrame: (raster: Raster, frame: number) => void,
): EffectAnimation => animate(options, createBakeJob(options.w, options.h, options.frameCount, paintFrame, false));

/** Hoạt ảnh nét gấp đôi, tô thẳng từng điểm ảnh. */
export const createPixelAnimation = (
  options: AnimationOptions,
  drawFrame: (frame: PixelFrame, index: number) => void,
): EffectAnimation => animate(options, createPixelJob(options.w, options.h, options.frameCount, drawFrame));

/**
 * Như trên, thêm một lớp vật đặc vẽ bằng bút mới đè lên ánh sáng: kiếm, đá, mảnh vỡ.
 * drawFrame trả về độ đậm của lớp ấy, bỏ trống là đậm hết.
 */
export function createSolidAnimation(
  options: AnimationOptions,
  drawFrame: (light: PixelFrame, solid: Painter, index: number) => number | void,
): EffectAnimation {
  const solid = new Painter(options.w, options.h);
  return createPixelAnimation(options, (light, index) => {
    solid.clear();
    const opacity = drawFrame(light, solid, index) ?? 1;
    solid.drawOnto(light.pixels, opacity);
  });
}

function animate(
  { w, h, frameCount, duration, loop = false, originX = 0.5, originY = 0.5 }: AnimationOptions,
  job: BakeJob,
): EffectAnimation {
  return {
    get atlas() {
      job.step(Infinity);
      return job.atlas!;
    },
    step: ms => job.step(ms),
    w,
    h,
    frameCount,
    duration,
    loop,
    originX,
    originY,
  };
}
