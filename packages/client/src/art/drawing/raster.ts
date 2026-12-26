import { mixColor, rgb, shadeColor } from './colors';
import type { Ramp } from './colors';

const LIGHT_X = 0.42;

const LIGHT_Y = -0.9;

const OUTLINE_INK = rgb('#17131f');

export class Raster {
  pixels: Uint32Array;
  private partIds: Uint8Array;
  private currentPart = 1;
  private touched: Int32Array;
  private touchedCount = 0;
  constructor(
    public w: number,
    public h: number,
  ) {
    this.pixels = new Uint32Array(w * h);
    this.partIds = new Uint8Array(w * h);
    this.touched = new Int32Array(w * h);
  }
  clear() {
    this.pixels.fill(0);
    this.partIds.fill(0);
    this.currentPart = 1;
    return this;
  }
  /** Bắt đầu một bộ phận mới: viền của nó sẽ tối đi ở chỗ đè lên bộ phận trước. */
  beginPart() {
    this.currentPart++;
    return this;
  }
  private put(x: number, y: number, color: number) {
    const index = y * this.w + x;
    this.pixels[index] = color;
    this.partIds[index] = this.currentPart;
    this.touched[this.touchedCount++] = index;
  }
  private darkenSeam() {
    const { pixels, partIds, currentPart, w, touched } = this;
    for (let k = 0; k < this.touchedCount; k++) {
      const index = touched[k];
      const x = index % w;
      for (const neighbor of [x ? index - 1 : -1, x < w - 1 ? index + 1 : -1, index - w, index + w]) {
        if (
          neighbor >= 0 &&
          neighbor < pixels.length &&
          pixels[neighbor] >>> 24 > 200 &&
          partIds[neighbor] !== currentPart
        ) {
          pixels[neighbor] = shadeColor(pixels[neighbor], 0.58);
          partIds[neighbor] = currentPart;
        }
      }
    }
    this.touchedCount = 0;
  }
  /** Ống thuôn hai đầu tròn: tay, chân, thân, tóc. */
  capsule(x0: number, y0: number, r0: number, x1: number, y1: number, r1: number, ramp: Ramp) {
    const { w, h } = this;
    const margin = Math.max(r0, r1) + 1;
    const dx = x1 - x0;
    const dy = y1 - y0;
    const lengthSquared = dx * dx + dy * dy || 1e-6;
    this.touchedCount = 0;
    const left = Math.max(0, Math.floor(Math.min(x0, x1) - margin));
    const right = Math.min(w - 1, Math.ceil(Math.max(x0, x1) + margin));
    const top = Math.max(0, Math.floor(Math.min(y0, y1) - margin));
    const bottom = Math.min(h - 1, Math.ceil(Math.max(y0, y1) + margin));
    for (let y = top; y <= bottom; y++) {
      for (let x = left; x <= right; x++) {
        const t = Math.max(0, Math.min(1, ((x - x0) * dx + (y - y0) * dy) / lengthSquared));
        const offsetX = x - x0 - dx * t;
        const offsetY = y - y0 - dy * t;
        const radius = r0 + (r1 - r0) * t;
        const distanceSquared = offsetX * offsetX + offsetY * offsetY;
        if (distanceSquared > radius * radius) continue;
        const shade = radius > 1.4 ? (offsetX * LIGHT_X + offsetY * LIGHT_Y) / radius : 0;
        this.put(x, y, shade > 0.42 ? ramp[2] : shade < -0.3 ? ramp[0] : ramp[1]);
      }
    }
    this.darkenSeam();
    return this;
  }
  /** Bầu dục có thể xoay. */
  ellipse(cx: number, cy: number, rx: number, ry: number, ramp: Ramp, rotation = 0) {
    const { w, h } = this;
    const margin = Math.max(rx, ry) + 1;
    const cos = Math.cos(rotation);
    const sin = Math.sin(rotation);
    this.touchedCount = 0;
    for (let y = Math.max(0, Math.floor(cy - margin)); y <= Math.min(h - 1, Math.ceil(cy + margin)); y++) {
      for (let x = Math.max(0, Math.floor(cx - margin)); x <= Math.min(w - 1, Math.ceil(cx + margin)); x++) {
        const px = x - cx;
        const py = y - cy;
        const u = (px * cos + py * sin) / rx;
        const v = (py * cos - px * sin) / ry;
        if (u * u + v * v > 1) continue;
        const shade = (px / margin) * LIGHT_X + (py / margin) * LIGHT_Y;
        this.put(x, y, shade > 0.4 ? ramp[2] : shade < -0.34 ? ramp[0] : ramp[1]);
      }
    }
    this.darkenSeam();
    return this;
  }
  /** Đa giác; mép sau tối, mép trước sáng theo từng hàng. */
  polygon(points: number[], ramp: Ramp, edge = 1.6) {
    const { w, h } = this;
    let top = 1e9;
    let bottom = -1e9;
    this.touchedCount = 0;
    for (let i = 1; i < points.length; i += 2) {
      top = Math.min(top, points[i]);
      bottom = Math.max(bottom, points[i]);
    }
    for (let y = Math.max(0, Math.floor(top)); y <= Math.min(h - 1, Math.ceil(bottom)); y++) {
      const crossings: number[] = [];
      const scanY = Math.max(top + 0.01, Math.min(bottom - 0.01, y));
      for (let i = 0; i < points.length; i += 2) {
        const j = (i + 2) % points.length;
        const y0 = points[i + 1];
        const y1 = points[j + 1];
        if (y0 <= scanY !== y1 <= scanY) {
          crossings.push(points[i] + ((points[j] - points[i]) * (scanY - y0)) / (y1 - y0));
        }
      }
      crossings.sort((a, b) => a - b);
      for (let k = 0; k + 1 < crossings.length; k += 2) {
        const a = Math.max(0, Math.round(crossings[k]));
        const b = Math.min(w - 1, Math.round(crossings[k + 1]));
        for (let x = a; x <= b; x++) {
          this.put(x, y, x < a + edge ? ramp[0] : x > b - edge * 0.7 ? ramp[2] : ramp[1]);
        }
      }
    }
    this.darkenSeam();
    return this;
  }
  /** Nét mảnh, không tạo bóng tách nét. */
  line(x0: number, y0: number, x1: number, y1: number, color: number, thickness = 1) {
    const steps = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
    for (let i = 0; i <= steps; i++) {
      this.box(
        x0 + ((x1 - x0) * i) / steps - (thickness - 1) / 2,
        y0 + ((y1 - y0) * i) / steps - (thickness - 1) / 2,
        thickness,
        thickness,
        color,
      );
    }
    return this;
  }
  box(x: number, y: number, w: number, h: number, color: number) {
    x = Math.round(x);
    y = Math.round(y);
    for (let j = 0; j < Math.round(h); j++) {
      for (let i = 0; i < Math.round(w); i++) {
        this.dot(x + i, y + j, color);
      }
    }
    return this;
  }
  dot(x: number, y: number, color: number) {
    x = Math.round(x);
    y = Math.round(y);
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return this;
    const index = y * this.w + x;
    this.pixels[index] =
      color >>> 24 < 255 && this.pixels[index] >>> 24
        ? (mixColor(this.pixels[index], color | 0xff000000, (color >>> 24) / 255) | 0xff000000) >>> 0
        : color;
    this.partIds[index] = this.currentPart;
    return this;
  }
  /** Viền ngoài: nét mực pha chút màu của chỗ nó bao quanh. */
  outline() {
    const { pixels, w, h } = this;
    const source = pixels.slice();
    const isFilled = (index: number) => source[index] >>> 24 > 200;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const index = y * w + x;
        if (isFilled(index)) continue;
        const neighbor =
          x && isFilled(index - 1)
            ? index - 1
            : x < w - 1 && isFilled(index + 1)
              ? index + 1
              : y && isFilled(index - w)
                ? index - w
                : y < h - 1 && isFilled(index + w)
                  ? index + w
                  : -1;
        if (neighbor >= 0) {
          pixels[index] = mixColor(OUTLINE_INK, shadeColor(source[neighbor], 0.4), 0.45) | 0xff000000;
        }
      }
    }
    return this;
  }
  /** Chép khung hiện tại vào ô (cột, hàng) của tấm lớn. */
  blit(sheet: Uint32Array, sheetWidth: number, left: number, top: number) {
    for (let y = 0; y < this.h; y++) {
      sheet.set(this.pixels.subarray(y * this.w, (y + 1) * this.w), (top + y) * sheetWidth + left);
    }
  }
}

/** Vẽ y như Ras nhưng phóng tọa độ lên k lần: con to vẫn nét căng, không bị vỡ hạt. */
export class ScaledRaster extends Raster {
  constructor(
    private target: Raster,
    private scale: number,
  ) {
    super(1, 1);
    this.w = target.w / scale;
    this.h = target.h / scale;
  }
  clear() {
    this.target.clear();
    return this;
  }
  beginPart() {
    this.target.beginPart();
    return this;
  }
  outline() {
    this.target.outline();
    return this;
  }
  capsule(x0: number, y0: number, r0: number, x1: number, y1: number, r1: number, ramp: Ramp) {
    const scale = this.scale;
    this.target.capsule(x0 * scale, y0 * scale, r0 * scale, x1 * scale, y1 * scale, r1 * scale, ramp);
    return this;
  }
  ellipse(cx: number, cy: number, rx: number, ry: number, ramp: Ramp, rotation = 0) {
    const scale = this.scale;
    this.target.ellipse(cx * scale, cy * scale, rx * scale, ry * scale, ramp, rotation);
    return this;
  }
  polygon(points: number[], ramp: Ramp, edge = 1.6) {
    const scale = this.scale;
    this.target.polygon(
      points.map(value => value * scale),
      ramp,
      edge * scale,
    );
    return this;
  }
  line(x0: number, y0: number, x1: number, y1: number, color: number, thickness = 1) {
    const scale = this.scale;
    this.target.line(
      x0 * scale,
      y0 * scale,
      x1 * scale,
      y1 * scale,
      color,
      Math.max(1, Math.round(thickness * scale * 0.85)),
    );
    return this;
  }
  box(x: number, y: number, w: number, h: number, color: number) {
    const scale = this.scale;
    this.target.box(
      x * scale,
      y * scale,
      Math.max(1, Math.round(w * scale)),
      Math.max(1, Math.round(h * scale)),
      color,
    );
    return this;
  }
  dot(x: number, y: number, color: number) {
    const scale = this.scale;
    const size = Math.max(1, Math.round(scale - 0.2));
    this.target.box(x * scale, y * scale, size, size, color);
    return this;
  }
}
