/** Bộ vẽ điểm ảnh nhanh trên mảng số: khối có sáng tối, tự tách nét giữa các bộ phận, tự viền. Dùng cho hoạt ảnh nhiều khung. */
export type Ramp = readonly [lo: number, mid: number, hi: number];
export const rgb = (s: string, a = 1): number => { const n = parseInt(s.slice(1), 16); return ((Math.round(a * 255) << 24) | ((n & 255) << 16) | (n & 0xff00) | (n >> 16)) >>> 0; };
export const mul = (c: number, k: number, add = 0): number => { const f = (v: number) => Math.max(0, Math.min(255, Math.round(v * k + add))); return ((c & 0xff000000) | (f((c >> 16) & 255) << 16) | (f((c >> 8) & 255) << 8) | f(c & 255)) >>> 0; };
export const mixc = (a: number, b: number, t: number): number => { const f = (s: number) => { const x = (a >>> s) & 255, y = (b >>> s) & 255; return Math.round(x + (y - x) * t) << s; }; return (f(0) | f(8) | f(16) | f(24)) >>> 0; };
export const ramp = (lo: string, mid: string, hi: string): Ramp => [rgb(lo), rgb(mid), rgb(hi)];
export const auto = (mid: string, k = 0.7): Ramp => [mul(rgb(mid), k), rgb(mid), mixc(rgb(mid), 0xffffffff, 0.32)];
export const dark = (r: Ramp, k = 0.72): Ramp => [mul(r[0], k), mul(r[1], k), mul(r[2], k)];
export const flat = (c: string): Ramp => { const v = rgb(c); return [v, v, v]; };
const LX = 0.42, LY = -0.9, INK = rgb('#17131f');

export class Ras {
  d: Uint32Array; private pid: Uint8Array; private cur = 1; private list: Int32Array; private n = 0;
  constructor(public w: number, public h: number) { this.d = new Uint32Array(w * h); this.pid = new Uint8Array(w * h); this.list = new Int32Array(w * h); }
  clear() { this.d.fill(0); this.pid.fill(0); this.cur = 1; return this; }
  /** Bắt đầu một bộ phận mới: viền của nó sẽ tối đi ở chỗ đè lên bộ phận trước. */
  part() { this.cur++; return this; }
  private put(x: number, y: number, c: number) { const i = y * this.w + x; this.d[i] = c; this.pid[i] = this.cur; this.list[this.n++] = i; }
  private rim() {
    const { d, pid, cur, w, list } = this;
    for (let k = 0; k < this.n; k++) { const i = list[k], x = i % w; for (const j of [x ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) if (j >= 0 && j < d.length && d[j] >>> 24 > 200 && pid[j] !== cur) { d[j] = mul(d[j], 0.58); pid[j] = cur; } }
    this.n = 0;
  }
  /** Ống thuôn hai đầu tròn: tay, chân, thân, tóc. */
  cap(x0: number, y0: number, r0: number, x1: number, y1: number, r1: number, c: Ramp) {
    const { w, h } = this, m = Math.max(r0, r1) + 1, dx = x1 - x0, dy = y1 - y0, L = dx * dx + dy * dy || 1e-6; this.n = 0;
    const xa = Math.max(0, Math.floor(Math.min(x0, x1) - m)), xb = Math.min(w - 1, Math.ceil(Math.max(x0, x1) + m)), ya = Math.max(0, Math.floor(Math.min(y0, y1) - m)), yb = Math.min(h - 1, Math.ceil(Math.max(y0, y1) + m));
    for (let y = ya; y <= yb; y++) for (let x = xa; x <= xb; x++) {
      const t = Math.max(0, Math.min(1, ((x - x0) * dx + (y - y0) * dy) / L)), qx = x - x0 - dx * t, qy = y - y0 - dy * t, r = r0 + (r1 - r0) * t, dd = qx * qx + qy * qy;
      if (dd > r * r) continue; const s = r > 1.4 ? (qx * LX + qy * LY) / r : 0; this.put(x, y, s > 0.42 ? c[2] : s < -0.3 ? c[0] : c[1]);
    }
    this.rim(); return this;
  }
  /** Bầu dục có thể xoay. */
  ell(cx: number, cy: number, rx: number, ry: number, c: Ramp, rot = 0) {
    const { w, h } = this, m = Math.max(rx, ry) + 1, co = Math.cos(rot), si = Math.sin(rot); this.n = 0;
    for (let y = Math.max(0, Math.floor(cy - m)); y <= Math.min(h - 1, Math.ceil(cy + m)); y++) for (let x = Math.max(0, Math.floor(cx - m)); x <= Math.min(w - 1, Math.ceil(cx + m)); x++) {
      const px = x - cx, py = y - cy, u = (px * co + py * si) / rx, v = (py * co - px * si) / ry; if (u * u + v * v > 1) continue;
      const s = px / m * LX + py / m * LY; this.put(x, y, s > 0.4 ? c[2] : s < -0.34 ? c[0] : c[1]);
    }
    this.rim(); return this;
  }
  /** Đa giác; mép sau tối, mép trước sáng theo từng hàng. */
  poly(p: number[], c: Ramp, edge = 1.6) {
    const { w, h } = this; let ya = 1e9, yb = -1e9; this.n = 0; for (let i = 1; i < p.length; i += 2) { ya = Math.min(ya, p[i]); yb = Math.max(yb, p[i]); }
    for (let y = Math.max(0, Math.floor(ya)); y <= Math.min(h - 1, Math.ceil(yb)); y++) {
      const xs: number[] = [], yy = Math.max(ya + 0.01, Math.min(yb - 0.01, y));
      for (let i = 0; i < p.length; i += 2) { const j = (i + 2) % p.length, y0 = p[i + 1], y1 = p[j + 1]; if ((y0 <= yy) !== (y1 <= yy)) xs.push(p[i] + (p[j] - p[i]) * (yy - y0) / (y1 - y0)); }
      xs.sort((a, b) => a - b);
      for (let k = 0; k + 1 < xs.length; k += 2) { const a = Math.max(0, Math.round(xs[k])), b = Math.min(w - 1, Math.round(xs[k + 1])); for (let x = a; x <= b; x++) this.put(x, y, x < a + edge ? c[0] : x > b - edge * 0.7 ? c[2] : c[1]); }
    }
    this.rim(); return this;
  }
  /** Nét mảnh, không tạo bóng tách nét. */
  line(x0: number, y0: number, x1: number, y1: number, c: number, t = 1) {
    const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)))); for (let i = 0; i <= n; i++) this.box(x0 + (x1 - x0) * i / n - (t - 1) / 2, y0 + (y1 - y0) * i / n - (t - 1) / 2, t, t, c); return this;
  }
  box(x: number, y: number, w: number, h: number, c: number) { x = Math.round(x); y = Math.round(y); for (let j = 0; j < Math.round(h); j++) for (let i = 0; i < Math.round(w); i++) this.dot(x + i, y + j, c); return this; }
  dot(x: number, y: number, c: number) { x = Math.round(x); y = Math.round(y); if (x < 0 || y < 0 || x >= this.w || y >= this.h) return this; const i = y * this.w + x; this.d[i] = c >>> 24 < 255 && this.d[i] >>> 24 ? (mixc(this.d[i], c | 0xff000000, (c >>> 24) / 255) | 0xff000000) >>> 0 : c; this.pid[i] = this.cur; return this; }
  /** Viền ngoài: nét mực pha chút màu của chỗ nó bao quanh. */
  outline() {
    const { d, w, h } = this, src = d.slice(), on = (i: number) => src[i] >>> 24 > 200;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (on(i)) continue; const j = x && on(i - 1) ? i - 1 : x < w - 1 && on(i + 1) ? i + 1 : y && on(i - w) ? i - w : y < h - 1 && on(i + w) ? i + w : -1; if (j >= 0) d[i] = mixc(INK, mul(src[j], 0.4), 0.45) | 0xff000000; }
    return this;
  }
  /** Chép khung hiện tại vào ô (cột, hàng) của tấm lớn. */
  blit(to: Uint32Array, tw: number, ox: number, oy: number) { for (let y = 0; y < this.h; y++) to.set(this.d.subarray(y * this.w, (y + 1) * this.w), (oy + y) * tw + ox); }
}
/** Vẽ y như Ras nhưng phóng tọa độ lên k lần: con to vẫn nét căng, không bị vỡ hạt. */
export class Big extends Ras {
  constructor(private q: Ras, private k: number) { super(1, 1); this.w = q.w / k; this.h = q.h / k; }
  clear() { this.q.clear(); return this; } part() { this.q.part(); return this; } outline() { this.q.outline(); return this; }
  cap(x0: number, y0: number, r0: number, x1: number, y1: number, r1: number, c: Ramp) { const k = this.k; this.q.cap(x0 * k, y0 * k, r0 * k, x1 * k, y1 * k, r1 * k, c); return this; }
  ell(cx: number, cy: number, rx: number, ry: number, c: Ramp, rot = 0) { const k = this.k; this.q.ell(cx * k, cy * k, rx * k, ry * k, c, rot); return this; }
  poly(p: number[], c: Ramp, edge = 1.6) { const k = this.k; this.q.poly(p.map(v => v * k), c, edge * k); return this; }
  line(x0: number, y0: number, x1: number, y1: number, c: number, t = 1) { const k = this.k; this.q.line(x0 * k, y0 * k, x1 * k, y1 * k, c, Math.max(1, Math.round(t * k * 0.85))); return this; }
  box(x: number, y: number, w: number, h: number, c: number) { const k = this.k; this.q.box(x * k, y * k, Math.max(1, Math.round(w * k)), Math.max(1, Math.round(h * k)), c); return this; }
  dot(x: number, y: number, c: number) { const k = this.k, s = Math.max(1, Math.round(k - 0.2)); this.q.box(x * k, y * k, s, s, c); return this; }
}
export interface Atlas { c: HTMLCanvasElement; w: number; h: number; cols: number; n: number }
/** Nướng n khung cùng cỡ thành một tấm nhiều hàng. */
export function bake(w: number, h: number, n: number, draw: (r: Ras, i: number) => void, outline = true): Atlas { const o = oven(w, h, n, draw, outline); o.step(1e9); return o.atlas!; }
/** Lò nướng chạy dần: mỗi lần step chỉ làm trong chừng ms mili giây, trả về true khi xong. */
export interface Oven { atlas: Atlas | null; step(ms: number): boolean }
export function oven(w: number, h: number, n: number, draw: (r: Ras, i: number) => void, outline = true): Oven {
  const cols = Math.min(n, Math.max(1, Math.floor(2048 / w))), rows = Math.ceil(n / cols), W = cols * w, H = rows * h, out = new Uint32Array(W * H), r = new Ras(w, h);
  let i = 0; const o: Oven = { atlas: null, step(ms) {
    if (o.atlas) return true; const end = performance.now() + ms;
    while (i < n) { r.clear(); draw(r, i); if (outline) r.outline(); r.blit(out, W, (i % cols) * w, Math.floor(i / cols) * h); i++; if (performance.now() > end) return false; }
    const c = document.createElement('canvas'); c.width = W; c.height = H; c.getContext('2d')!.putImageData(new ImageData(new Uint8ClampedArray(out.buffer), W, H), 0, 0); o.atlas = { c, w, h, cols, n }; return true;
  } }; return o;
}
export const cell = (a: Atlas, i: number) => ({ x: (i % a.cols) * a.w, y: Math.floor(i / a.cols) * a.h });
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
export const smooth = (t: number) => { t = clamp01(t); return t * t * (3 - 2 * t); };
