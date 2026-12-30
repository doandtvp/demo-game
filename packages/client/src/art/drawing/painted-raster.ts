/**
 * Lớp chuyển: nhận lệnh vẽ của Raster cũ rồi vẽ bằng bút mới. Quái và nhân vật chưa vẽ lại nhờ nó mà nét gấp đôi,
 * đủ bảy sắc độ. Con nào vẽ lại bằng Painter thì thôi không qua đây nữa; hết con cuối cùng thì xóa file này.
 */
import type { Ramp } from './colors';
import type { Painter } from './painter';
import { Raster } from './raster';
import { tonesOf } from './tones';

/** Nét một điểm của bút cũ thành ngần này điểm, chia cho độ nét: mảnh hơn đúng gấp đôi một chút cho thanh. */
const LINE_THINNESS = 0.8;

export class PaintedRaster extends Raster {
  constructor(readonly painter: Painter) {
    super(1, 1);
    this.w = painter.w;
    this.h = painter.h;
  }
  clear() {
    this.painter.clear();
    return this;
  }
  beginPart() {
    this.painter.endPart();
    return this;
  }
  outline() {
    this.painter.endPart();
    this.painter.outline();
    return this;
  }
  capsule(x0: number, y0: number, r0: number, x1: number, y1: number, r1: number, ramp: Ramp) {
    this.painter.capsule(x0, y0, Math.max(0.3, r0), x1, y1, Math.max(0.3, r1), tonesOf(ramp));
    return this;
  }
  ellipse(cx: number, cy: number, rx: number, ry: number, ramp: Ramp, rotation = 0) {
    this.painter.ellipse(cx, cy, Math.max(0.3, rx), Math.max(0.3, ry), tonesOf(ramp), rotation);
    return this;
  }
  polygon(points: number[], ramp: Ramp, edge = 1.6) {
    this.painter.plate(points, tonesOf(ramp), Math.max(0.8, edge * 1.5));
    return this;
  }
  line(x0: number, y0: number, x1: number, y1: number, color: number, thickness = 1) {
    const { density } = this.painter;
    const size = Math.max(1, Math.round(thickness * density * LINE_THINNESS));
    const steps = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) * density));
    const shift = (size - density) / 2;
    for (let i = 0; i <= steps; i++) {
      const px = Math.round((x0 + ((x1 - x0) * i) / steps) * density - shift);
      const py = Math.round((y0 + ((y1 - y0) * i) / steps) * density - shift);
      this.fill(px, py, size, size, color);
    }
    return this;
  }
  box(x: number, y: number, w: number, h: number, color: number) {
    const { density } = this.painter;
    const size = (length: number) => Math.max(1, Math.round(length * density));
    this.fill(Math.round(x * density), Math.round(y * density), size(w), size(h), color);
    return this;
  }
  dot(x: number, y: number, color: number) {
    return this.box(x, y, 1, 1, color);
  }
  private fill(px: number, py: number, w: number, h: number, color: number) {
    for (let row = 0; row < h; row++) {
      for (let column = 0; column < w; column++) {
        this.painter.blendPixel(px + column, py + row, color);
      }
    }
  }
}
