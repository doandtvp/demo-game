/** Lưỡi kiếm và mảnh đá dùng trong nhiều hiệu ứng. */
import { ramp, withAlpha } from '../drawing/colors';
import type { Ramp } from '../drawing/colors';
import type { Raster } from '../drawing/raster';

export const EFFECT_GOLD: Ramp = ramp('#a06a24', '#f0be58', '#fff4c0');

export const SPIRIT_BLADE: Ramp = ramp('#5a9ad8', '#c8f0ff', '#ffffff');

export const ROCK: Ramp = ramp('#3a3448', '#6c6480', '#a8a0bc');

/** Thanh kiếm dựng đứng, mũi cắm xuống đất tại (x, G). */
export function drawBlade(
  raster: Raster,
  x: number,
  groundY: number,
  length: number,
  w: number,
  ramp: Ramp,
  alpha = 1,
) {
  const fade = (v: number) => withAlpha(v, alpha);
  const bladeColors = [fade(ramp[0]), fade(ramp[1]), fade(ramp[2])] as const;
  const hiltColors = [fade(EFFECT_GOLD[0]), fade(EFFECT_GOLD[1]), fade(EFFECT_GOLD[2])] as const;
  raster
    .beginPart()
    .polygon(
      [
        x - w,
        groundY - length,
        x + w,
        groundY - length,
        x + w * 0.9,
        groundY - length * 0.16,
        x,
        groundY,
        x - w * 0.9,
        groundY - length * 0.16,
      ],
      bladeColors,
      w * 0.7,
    );
  raster.line(x, groundY - length, x, groundY - 4, bladeColors[2]);
  raster
    .beginPart()
    .capsule(x - w * 2.2, groundY - length, w * 0.5, x + w * 2.2, groundY - length, w * 0.5, hiltColors)
    .capsule(x, groundY - length, w * 0.42, x, groundY - length * 1.3, w * 0.42, hiltColors)
    .ellipse(x, groundY - length * 1.33, w * 0.62, w * 0.62, hiltColors);
}

export const drawShard = (
  raster: Raster,
  x: number,
  groundY: number,
  h: number,
  w: number,
  lean: number,
  ramp: Ramp,
) => {
  raster
    .beginPart()
    .polygon(
      [
        x - w,
        groundY,
        x + lean - w * 0.25,
        groundY - h * 0.8,
        x + lean,
        groundY - h,
        x + w * 0.4,
        groundY - h * 0.3,
        x + w,
        groundY,
      ],
      ramp,
      w * 0.6,
    );
  raster.line(x + lean, groundY - h + 1, x + w * 0.2, groundY - 2, ramp[2]);
};
