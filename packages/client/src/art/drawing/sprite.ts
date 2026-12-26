import { PixelCanvas } from './pixel-canvas';

/** Khai báo một hình nhỏ: cỡ, cách vẽ, có viền nét mực quanh hình hay không. */
export const sprite =
  (width: number, height: number, paint: (pixels: PixelCanvas) => void, hasOutline = true) =>
  () => {
    const pixels = new PixelCanvas(width, height);
    paint(pixels);
    if (hasOutline) {
      pixels.outline();
    }
    return pixels.canvas;
  };

/** Vẽ hết một bảng hình, giữ nguyên tên. */
export const paintAll = <Name extends string>(sprites: Record<Name, () => HTMLCanvasElement>) =>
  Object.fromEntries(
    Object.entries<() => HTMLCanvasElement>(sprites).map(([name, paint]) => [name, paint()]),
  ) as Record<Name, HTMLCanvasElement>;
