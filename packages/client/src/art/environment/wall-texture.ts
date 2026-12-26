import type { RandomFn } from '../drawing/math';
import type { PixelCanvas } from '../drawing/pixel-canvas';
import { TILE_PIXELS } from './map-canvas';

/** Một ô vách đá phía sau chỗ trống, thỉnh thoảng có vết nứt: một nét sáng và một nét tối. */
export function paintWallTile(layer: PixelCanvas, x: number, y: number, color: string) {
  layer.rect(x * TILE_PIXELS, y * TILE_PIXELS, TILE_PIXELS, TILE_PIXELS, color);
}
export function paintWallCrack(
  layer: PixelCanvas,
  random: RandomFn,
  x: number,
  y: number,
  light: string,
  dark: string,
) {
  const left = x * TILE_PIXELS;
  const top = y * TILE_PIXELS;
  layer
    .rect(left + random() * 8, top + random() * 10, 5 + random() * 6, 2, light)
    .rect(left + random() * 8, top + 3 + random() * 10, 4, 1, dark);
}
