/** Bút vẽ pixel: không khử răng cưa, có thể tự viền nét tối quanh hình. */
export class Px {
  c: HTMLCanvasElement; g: CanvasRenderingContext2D;
  constructor(public w: number, public h: number) {
    this.c = document.createElement('canvas'); this.c.width = w; this.c.height = h;
    this.g = this.c.getContext('2d', { willReadFrequently: true })!;
  }
  r(x: number, y: number, w: number, h: number, col: string) { this.g.fillStyle = col; this.g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); return this; }
  p(x: number, y: number, col: string) { return this.r(x, y, 1, 1, col); }
  /** Hình elip đặc. */
  e(cx: number, cy: number, rx: number, ry: number, col: string) {
    this.g.fillStyle = col;
    for (let y = -Math.ceil(ry); y <= ry; y++) { const k = 1 - (y * y) / (ry * ry + 0.01); if (k <= 0) continue; const w = Math.round(rx * Math.sqrt(k)); this.g.fillRect(Math.round(cx - w), Math.round(cy + y), w * 2 + 1, 1); }
    return this;
  }
  l(x0: number, y0: number, x1: number, y1: number, col: string, t = 1) {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (let i = 0; i <= n; i++) this.r(x0 + (x1 - x0) * i / n - (t - 1) / 2, y0 + (y1 - y0) * i / n - (t - 1) / 2, t, t, col);
    return this;
  }
  tri(x0: number, y0: number, x1: number, y1: number, x2: number, y2: number, col: string) {
    const ya = Math.floor(Math.min(y0, y1, y2)), yb = Math.ceil(Math.max(y0, y1, y2)), E = [[x0, y0, x1, y1], [x1, y1, x2, y2], [x2, y2, x0, y0]];
    for (let y = ya; y <= yb; y++) {
      const xs: number[] = [];
      for (const [a, b, c, d] of E) if (b !== d && y >= Math.min(b, d) && y <= Math.max(b, d)) xs.push(a + (c - a) * (y - b) / (d - b));
      if (xs.length > 1) { const a = Math.min(...xs), b = Math.max(...xs); this.r(a, y, Math.max(1, b - a + 1), 1, col); }
    }
    return this;
  }
  outline(col = '#17131f') {
    const im = this.g.getImageData(0, 0, this.w, this.h), d = im.data, on = (x: number, y: number) => x >= 0 && y >= 0 && x < this.w && y < this.h && d[(y * this.w + x) * 4 + 3] > 120;
    const pts: [number, number][] = [];
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) if (!on(x, y) && (on(x - 1, y) || on(x + 1, y) || on(x, y - 1) || on(x, y + 1))) pts.push([x, y]);
    for (const [x, y] of pts) this.p(x, y, col);
    return this;
  }
}
/** Ghép nhiều khung hình cùng cỡ thành một dải. */
export function strip(w: number, h: number, n: number, draw: (p: Px, i: number) => void, outline = true): HTMLCanvasElement {
  const out = new Px(w * n, h);
  for (let i = 0; i < n; i++) { const p = new Px(w, h); draw(p, i); if (outline) p.outline(); out.g.drawImage(p.c, i * w, 0); }
  return out.c;
}
export function rand(seed: number) { let s = seed | 0; return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export function mix(a: string, b: string, t: number): string {
  const f = (s: string) => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16)), A = f(a), B = f(b);
  return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join('');
}
