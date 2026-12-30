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
  constructor(
    private painter: Painter,
    /** Tinh anh, thủ lĩnh to hơn con thường bao nhiêu lần. */
    private scale = 1,
  ) {
    super(1, 1);
    this.w = painter.w / scale;
    this.h = painter.h / scale;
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
    const { scale: k, painter } = this;
    painter.capsule(x0 * k, y0 * k, Math.max(0.3, r0 * k), x1 * k, y1 * k, Math.max(0.3, r1 * k), tonesOf(ramp));
    return this;
  }
  ellipse(cx: number, cy: number, rx: number, ry: number, ramp: Ramp, rotation = 0) {
    const { scale: k, painter } = this;
    painter.ellipse(cx * k, cy * k, Math.max(0.3, rx * k), Math.max(0.3, ry * k), tonesOf(ramp), rotation);
    return this;
  }
  polygon(points: number[], ramp: Ramp, edge = 1.6) {
    const { scale: k, painter } = this;
    const scaled = k === 1 ? points : points.map(value => value * k);
    painter.plate(scaled, tonesOf(ramp), Math.max(0.8, edge * k * 1.5));
    return this;
  }
  line(x0: number, y0: number, x1: number, y1: number, color: number, thickness = 1) {
    const { density } = this.painter;
    const k = this.scale * density;
    const size = Math.max(1, Math.round(thickness * k * LINE_THINNESS));
    const steps = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) * k));
    const shift = (size - density) / 2;
    for (let i = 0; i <= steps; i++) {
      const px = Math.round((x0 + ((x1 - x0) * i) / steps) * k - shift);
      const py = Math.round((y0 + ((y1 - y0) * i) / steps) * k - shift);
      this.fill(px, py, size, size, color);
    }
    return this;
  }
  box(x: number, y: number, w: number, h: number, color: number) {
    const k = this.scale * this.painter.density;
    const size = (length: number) => Math.max(1, Math.round(length * k));
    this.fill(Math.round(x * k), Math.round(y * k), size(w), size(h), color);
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
