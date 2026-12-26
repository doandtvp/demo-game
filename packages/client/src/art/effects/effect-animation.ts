import { createBakeJob } from '../drawing/atlas';
import type { Atlas } from '../drawing/atlas';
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
export function createAnimation(
  { w, h, frameCount, duration, loop = false, originX = 0.5, originY = 0.5 }: AnimationOptions,
  paintFrame: (raster: Raster, frame: number) => void,
): EffectAnimation {
  const job = createBakeJob(w, h, frameCount, paintFrame, false);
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
