/** Bút vẽ pixel: không khử răng cưa, có thể tự viền nét tối quanh hình. */
export class PixelCanvas {
  canvas: HTMLCanvasElement;
  context: CanvasRenderingContext2D;
  constructor(
    public w: number,
    public h: number,
  ) {
    this.canvas = document.createElement('canvas');
    this.canvas.width = w;
    this.canvas.height = h;
    this.context = this.canvas.getContext('2d', { willReadFrequently: true })!;
  }
  rect(x: number, y: number, w: number, h: number, color: string) {
    this.context.fillStyle = color;
    this.context.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
    return this;
  }
  pixel(x: number, y: number, color: string) {
    return this.rect(x, y, 1, 1, color);
  }
  /** Hình elip đặc. */
  ellipse(cx: number, cy: number, rx: number, ry: number, color: string) {
    this.context.fillStyle = color;
    for (let y = -Math.ceil(ry); y <= ry; y++) {
      const k = 1 - (y * y) / (ry * ry + 0.01);
      if (k <= 0) continue;
      const w = Math.round(rx * Math.sqrt(k));
      this.context.fillRect(Math.round(cx - w), Math.round(cy + y), w * 2 + 1, 1);
    }
    return this;
  }
  line(x0: number, y0: number, x1: number, y1: number, color: string, thickness = 1) {
    const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (let i = 0; i <= steps; i++) {
      this.rect(
        x0 + ((x1 - x0) * i) / steps - (thickness - 1) / 2,
        y0 + ((y1 - y0) * i) / steps - (thickness - 1) / 2,
        thickness,
        thickness,
        color,
      );
    }
    return this;
  }
  triangle(x0: number, y0: number, x1: number, y1: number, x2: number, y2: number, color: string) {
    const top = Math.floor(Math.min(y0, y1, y2));
    const bottom = Math.ceil(Math.max(y0, y1, y2));
    const edges = [
      [x0, y0, x1, y1],
      [x1, y1, x2, y2],
      [x2, y2, x0, y0],
    ];
    for (let y = top; y <= bottom; y++) {
      const xs: number[] = [];
      for (const [a, b, c, d] of edges) {
        if (b !== d && y >= Math.min(b, d) && y <= Math.max(b, d)) {
          xs.push(a + ((c - a) * (y - b)) / (d - b));
        }
      }
      if (xs.length > 1) {
        const a = Math.min(...xs);
        const b = Math.max(...xs);
        this.rect(a, y, Math.max(1, b - a + 1), 1, color);
      }
    }
    return this;
  }
  outline(color = '#17131f') {
    const image = this.context.getImageData(0, 0, this.w, this.h);
    const data = image.data;
    const isFilled = (x: number, y: number) =>
      x >= 0 && y >= 0 && x < this.w && y < this.h && data[(y * this.w + x) * 4 + 3] > 120;
    const border: [number, number][] = [];
    for (let y = 0; y < this.h; y++) {
      for (let x = 0; x < this.w; x++) {
        if (!isFilled(x, y) && (isFilled(x - 1, y) || isFilled(x + 1, y) || isFilled(x, y - 1) || isFilled(x, y + 1))) {
          border.push([x, y]);
        }
      }
    }
    for (const [x, y] of border) {
      this.pixel(x, y, color);
    }
    return this;
  }
}
