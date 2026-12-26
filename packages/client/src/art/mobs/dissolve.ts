import { mixColor } from '../drawing/colors';
import { WHITE } from '../drawing/palette';
import type { Raster } from '../drawing/raster';

const dissolveNoise = (x: number, y: number) => {
  let h = Math.imul(x * 374761393 + y * 668265263, 1274126177);
  h ^= h >>> 13;
  return ((h >>> 0) % 1000) / 1000;
};

/** Tan thành linh khí: điểm ảnh rã dần từ dưới lên, mép rã phát sáng. */
export function dissolve(raster: Raster, t: number, glow: number) {
  const { pixels, w, h } = raster;
  const progress = t * 1.7 - 0.12;
  const source = pixels.slice();
  pixels.fill(0);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const color = source[y * w + x];
      if (!(color >>> 24)) continue;
      const decay = progress - (dissolveNoise(x, y) * 0.55 + dissolveNoise(x >> 2, y >> 2) * 0.25 + (1 - y / h) * 0.55);
      const up = decay > 0 ? Math.round(decay * 26) : 0;
      if (decay > 0.32) continue;
      const index = (y - up) * w + x;
      if (index < 0) continue;
      pixels[index] =
        decay > 0
          ? mixColor(glow, WHITE, 0.35)
          : decay > -0.12
            ? mixColor(color, glow, 0.7)
            : t < 0.12
              ? mixColor(color, WHITE, 0.75)
              : color;
    }
  }
}
