/**
 * Bút vẽ của hình mới. Tọa độ tính bằng đơn vị game, mỗi đơn vị là `density` điểm ảnh.
 * Mỗi điểm ảnh ghi chất liệu và sắc độ chứ chưa ghi màu, nên còn chỉnh sáng tối được khi bộ phận khác đè lên.
 */
import { canvasFromPixels } from './canvas';
import { mixColor, rgb, shadeColor } from './colors';
import { curveAt, curveLength } from './curves';
import type { Spot } from './curves';
import { TONE_COUNT, toneColor } from './tones';
import type { Tones } from './tones';

/** Mọi hình mới vẽ 2 điểm ảnh cho một đơn vị game. */
export const ART_DENSITY = 2;

/** Sáng tối từ 0 tới 1 tại một chỗ; NaN là chỗ ấy nằm ngoài hình. */
type Shade = (x: number, y: number) => number;

const INK = rgb('#120d1c');
const OPAQUE = 0xff000000;
const BRIGHTEST = TONE_COUNT - 1;
/** Ngưỡng rải hạt 4 × 4, để hai sắc độ gối vào nhau thay vì đứt thành bậc. */
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(rank => (rank + 0.5) / 16 - 0.5);
/** Rải hạt nhiều là nhiễu mắt, chỉ dùng rất nhẹ. */
const SOFT_DITHER = 0.16;

/** Vải chấm dày hơn điểm ảnh ngần này lần, để kéo căng ra vẫn không thủng lỗ. */
const CLOTH_SAMPLING = 1.4;

/** Nắng từ trên xuống, chếch về phía trước mặt. */
const LIGHT = { x: 0.42, y: -0.72, z: 0.55 };
/** Sắc độ của một mặt quay về hướng (x, y, z); bỏ trống z là mặt tròn. */
export const litFrom = (x: number, y: number, z = Math.sqrt(Math.max(0, 1 - x * x - y * y))) =>
  0.3 + 0.66 * (x * LIGHT.x + y * LIGHT.y + z * LIGHT.z);

/** Cạnh của đa giác, kèm hướng quay ra ngoài. */
interface Edge {
  ax: number;
  ay: number;
  dx: number;
  dy: number;
  lengthSquared: number;
  outX: number;
  outY: number;
}
function edgesOf(points: readonly number[]): Edge[] {
  const count = points.length / 2;
  const edges = Array.from({ length: count }, (_, i): Edge => {
    const next = ((i + 1) % count) * 2;
    const [ax, ay] = [points[i * 2], points[i * 2 + 1]];
    const [dx, dy] = [points[next] - ax, points[next + 1] - ay];
    const lengthSquared = dx * dx + dy * dy || 1e-6;
    const length = Math.sqrt(lengthSquared);
    return { ax, ay, dx, dy, lengthSquared, outX: dy / length, outY: -dx / length };
  });
  const turning = edges.reduce((sum, { ax, ay, dx, dy }) => sum + ax * (ay + dy) - (ax + dx) * ay, 0);
  if (turning < 0) {
    for (const edge of edges) {
      edge.outX = -edge.outX;
      edge.outY = -edge.outY;
    }
  }
  return edges;
}
/** Những đoạn nằm trong đa giác trên một hàng ngang. */
function spansAt(edges: Edge[], y: number): Spot[] {
  const crossings: number[] = [];
  for (const { ax, ay, dx, dy } of edges) {
    if (ay > y !== ay + dy > y) {
      crossings.push(ax + (dx * (y - ay)) / dy);
    }
  }
  crossings.sort((left, right) => left - right);
  return Array.from({ length: crossings.length >> 1 }, (_, i) => [crossings[i * 2], crossings[i * 2 + 1]]);
}
/** Gần mép nào thì nghiêng theo mép ấy, vào sâu hơn `bevel` là phẳng. */
function bevelShade(edges: Edge[], x: number, y: number, bevel: number) {
  let nearest = Infinity;
  let facing = edges[0];
  for (const edge of edges) {
    const fromX = x - edge.ax;
    const fromY = y - edge.ay;
    const t = Math.max(0, Math.min(1, (fromX * edge.dx + fromY * edge.dy) / edge.lengthSquared));
    const [offX, offY] = [fromX - edge.dx * t, fromY - edge.dy * t];
    const distance = offX * offX + offY * offY;
    if (distance < nearest) {
      nearest = distance;
      facing = edge;
    }
  }
  const slope = Math.max(0, 1 - Math.sqrt(nearest) / bevel) * 0.85;
  return litFrom(facing.outX * slope, facing.outY * slope);
}

export class Painter {
  /** Cỡ tấm vẽ tính bằng điểm ảnh. */
  readonly pixelWidth: number;
  readonly pixelHeight: number;
  private readonly tones: Uint16Array;
  private readonly levels: Int8Array;
  /** Màu ghi thẳng, không theo sắc độ: mắt, chữ, tia lửa. 0 là không có. */
  private readonly colors: Uint32Array;
  private readonly parts: Uint16Array;
  /** Bộ phận nào đã xét tới điểm ảnh này lúc kết thúc, để mỗi điểm chỉ tối đi một lần. */
  private readonly marks: Uint16Array;
  private currentPart = 1;
  private touched: Int32Array;
  private touchedCount = 0;

  constructor(
    readonly w: number,
    readonly h: number,
    readonly density = ART_DENSITY,
  ) {
    // bớt một chút để số lẻ khi phóng to không làm thừa ra một hàng
    this.pixelWidth = Math.ceil(w * density - 1e-6);
    this.pixelHeight = Math.ceil(h * density - 1e-6);
    const size = this.pixelWidth * this.pixelHeight;
    this.tones = new Uint16Array(size);
    this.levels = new Int8Array(size);
    this.colors = new Uint32Array(size);
    this.parts = new Uint16Array(size);
    this.marks = new Uint16Array(size);
    this.touched = new Int32Array(1024);
  }
  clear() {
    this.tones.fill(0);
    this.colors.fill(0);
    this.parts.fill(0);
    this.marks.fill(0);
    this.currentPart = 1;
    this.touchedCount = 0;
    return this;
  }

  // ---------- Từng điểm ảnh ----------
  private isInside(px: number, py: number) {
    return px >= 0 && py >= 0 && px < this.pixelWidth && py < this.pixelHeight;
  }
  /** Tô một điểm ảnh, `value` từ 0 (tối nhất) tới 1 (sáng nhất). */
  putPixel(px: number, py: number, tones: Tones, value: number, dither = SOFT_DITHER) {
    if (!this.isInside(px, py)) return;
    const index = py * this.pixelWidth + px;
    const level = Math.round(value * BRIGHTEST + BAYER[(py & 3) * 4 + (px & 3)] * dither);
    this.tones[index] = tones;
    this.levels[index] = level < 0 ? 0 : level > BRIGHTEST ? BRIGHTEST : level;
    this.colors[index] = 0;
    if (this.parts[index] === this.currentPart) return;
    this.parts[index] = this.currentPart;
    if (this.touchedCount === this.touched.length) {
      const longer = new Int32Array(this.touched.length * 2);
      longer.set(this.touched);
      this.touched = longer;
    }
    this.touched[this.touchedCount++] = index;
  }
  /** Chấm một điểm ảnh bằng màu có sẵn. */
  dotPixel(px: number, py: number, color: number) {
    if (!this.isInside(px, py)) return;
    const index = py * this.pixelWidth + px;
    this.colors[index] = color;
    this.tones[index] ||= 1;
    this.parts[index] = this.currentPart;
  }
  /** Phủ một màu trong suốt lên điểm ảnh; chỗ trống thì ghi nguyên màu ấy. */
  blendPixel(px: number, py: number, color: number) {
    if (!this.isInside(px, py)) return;
    const index = py * this.pixelWidth + px;
    const below = this.tones[index] ? this.colorAt(index) : 0;
    const isOver = below >>> 24 && color >>> 24 < 255;
    this.dotPixel(px, py, isOver ? (mixColor(below, color | OPAQUE, (color >>> 24) / 255) | OPAQUE) >>> 0 : color);
  }
  private colorAt(index: number) {
    return this.colors[index] || toneColor(this.tones[index], this.levels[index]);
  }
  /** Chỗ có hình đặc; quầng sáng trong suốt thì không tính, để không bị viền mực. */
  private isSolid(index: number) {
    return this.tones[index] > 0 && (this.colors[index] === 0 || this.colors[index] >>> 24 > 200);
  }
  /** Chấm một điểm ảnh tại tọa độ game. */
  dot(x: number, y: number, color: number) {
    this.dotPixel(Math.round(x * this.density), Math.round(y * this.density), color);
    return this;
  }
  /** Một đốm sáng hơi trong: đè lên hình thì pha màu, ra chỗ trống thì lơ lửng, không bị viền mực. */
  mote(x: number, y: number, color: number) {
    this.blendPixel(Math.round(x * this.density), Math.round(y * this.density), color);
    return this;
  }
  /** Chỗ đã vẽ thì sáng lên hay tối đi vài sắc độ. */
  shiftPixel(px: number, py: number, by: number) {
    if (!this.isInside(px, py)) return;
    const index = py * this.pixelWidth + px;
    this.levels[index] = Math.max(0, Math.min(BRIGHTEST, this.levels[index] + by));
  }
  isPainted(px: number, py: number) {
    return this.isInside(px, py) && this.tones[py * this.pixelWidth + px] > 0;
  }

  // ---------- Hình khối ----------
  /** Hỏi từng điểm ảnh trong khung chữ nhật. Mọi hình khác đều dựng từ đây hoặc từ `cloth`. */
  shape(left: number, top: number, right: number, bottom: number, tones: Tones, shade: Shade, dither?: number) {
    const { density } = this;
    const lastX = Math.min(this.pixelWidth - 1, Math.ceil(right * density));
    const lastY = Math.min(this.pixelHeight - 1, Math.ceil(bottom * density));
    for (let py = Math.max(0, Math.floor(top * density)); py <= lastY; py++) {
      for (let px = Math.max(0, Math.floor(left * density)); px <= lastX; px++) {
        const value = shade(px / density, py / density);
        if (value === value) {
          this.putPixel(px, py, tones, value, dither);
        }
      }
    }
    return this;
  }
  /**
   * Tấm đa giác vát mép: giữa phẳng, mép nghiêng dần ra ngoài trong khoảng `bevel`.
   * points là x, y nối nhau; `tilt` nghiêng cả tấm về phía sáng (dương) hay phía tối (âm).
   */
  plate(points: readonly number[], tones: Tones, bevel = 1.6, tilt = 0) {
    const edges = edgesOf(points);
    const top = Math.min(...edges.map(edge => edge.ay));
    const bottom = Math.max(...edges.map(edge => edge.ay));
    const { density } = this;
    // rìa nửa điểm ảnh, để tấm mỏng hơn một điểm ảnh vẫn hiện ra
    const rim = 0.3 / density;
    const lastRow = Math.min(this.pixelHeight - 1, Math.ceil(bottom * density));
    for (let py = Math.max(0, Math.floor(top * density)); py <= lastRow; py++) {
      const y = py / density;
      const lift = tilt - ((y - top) / (bottom - top || 1) - 0.5) * 0.1;
      for (const [from, to] of spansAt(edges, Math.max(top + 1e-3, Math.min(bottom - 1e-3, y)))) {
        const lastColumn = Math.floor((to + rim) * density);
        for (let px = Math.ceil((from - rim) * density); px <= lastColumn; px++) {
          this.putPixel(px, py, tones, bevelShade(edges, px / density, y, bevel) + lift);
        }
      }
    }
    return this;
  }
  /** Ống thuôn hai đầu tròn: tay, chân, thân. */
  capsule(x0: number, y0: number, r0: number, x1: number, y1: number, r1: number, tones: Tones, lift = 0) {
    const margin = Math.max(r0, r1) + 0.5;
    const dx = x1 - x0;
    const dy = y1 - y0;
    const lengthSquared = dx * dx + dy * dy || 1e-6;
    const shade: Shade = (x, y) => {
      const t = Math.max(0, Math.min(1, ((x - x0) * dx + (y - y0) * dy) / lengthSquared));
      const radius = r0 + (r1 - r0) * t;
      const across = (x - x0 - dx * t) / radius;
      const down = (y - y0 - dy * t) / radius;
      return across * across + down * down > 1 ? NaN : litFrom(across, down) + lift;
    };
    return this.shape(
      Math.min(x0, x1) - margin,
      Math.min(y0, y1) - margin,
      Math.max(x0, x1) + margin,
      Math.max(y0, y1) + margin,
      tones,
      shade,
    );
  }
  ellipse(cx: number, cy: number, rx: number, ry: number, tones: Tones, rotation = 0, lift = 0) {
    const margin = Math.max(rx, ry) + 0.5;
    const cos = Math.cos(rotation);
    const sin = Math.sin(rotation);
    const edge = 1 + 0.12 / this.density;
    const shade: Shade = (x, y) => {
      const u = ((x - cx) * cos + (y - cy) * sin) / rx;
      const v = ((y - cy) * cos - (x - cx) * sin) / ry;
      return u * u + v * v > edge ? NaN : litFrom(u * cos - v * sin, u * sin + v * cos) + lift;
    };
    return this.shape(cx - margin, cy - margin, cx + margin, cy + margin, tones, shade);
  }
  /**
   * Tấm vải: chỗ nào trên vải (u ngang, v dọc, từ 0 tới 1) nằm ở đâu trên hình và sáng bao nhiêu.
   * `tones` có thể đổi theo chỗ để thêu viền. `width`, `length` là cỡ ước chừng, chỉ để biết phải chấm dày tới đâu.
   */
  cloth(
    place: (u: number, v: number) => Spot,
    shade: (u: number, v: number) => number,
    tones: Tones | ((u: number, v: number) => Tones),
    width: number,
    length: number,
  ) {
    const { density } = this;
    const columns = Math.max(2, Math.ceil(width * density * CLOTH_SAMPLING));
    const rows = Math.max(2, Math.ceil(length * density * CLOTH_SAMPLING));
    for (let row = 0; row <= rows; row++) {
      for (let column = 0; column <= columns; column++) {
        const u = column / columns;
        const v = row / rows;
        const [x, y] = place(u, v);
        const thread = typeof tones === 'number' ? tones : tones(u, v);
        this.putPixel(Math.round(x * density), Math.round(y * density), thread, shade(u, v));
      }
    }
    return this;
  }
  /** Nét thuôn theo đường cong: lọn tóc, cành cây, dải lụa. side đi từ -1 tới 1 ngang qua nét; belly là phình ở giữa. */
  stroke(
    spots: readonly Spot[],
    startWidth: number,
    endWidth: number,
    tones: Tones,
    shade: (t: number, side: number) => number,
    belly = 0,
  ) {
    const widthAt = (t: number) => startWidth + (endWidth - startWidth) * t + belly * Math.sin(Math.PI * t);
    let knownT = -1;
    let centerX = 0;
    let centerY = 0;
    let acrossX = 0;
    let acrossY = 0;
    const place = (u: number, t: number): Spot => {
      // một hàng dùng chung tâm và hướng, khỏi tính lại đường cong cho từng điểm
      if (t !== knownT) {
        knownT = t;
        [centerX, centerY] = curveAt(spots, t);
        const [nextX, nextY] = curveAt(spots, Math.min(1, t + 0.02));
        const [lastX, lastY] = curveAt(spots, Math.max(0, t - 0.02));
        const length = Math.hypot(nextX - lastX, nextY - lastY) || 1;
        const width = widthAt(t);
        acrossX = (-(nextY - lastY) / length) * width;
        acrossY = ((nextX - lastX) / length) * width;
      }
      const side = u * 2 - 1;
      return [centerX + acrossX * side, centerY + acrossY * side];
    };
    const width = Math.max(startWidth, endWidth) * 2 + belly * 2;
    return this.cloth(place, (u, t) => shade(t, u * 2 - 1), tones, width, curveLength(spots));
  }

  // ---------- Tách lớp và viền ----------
  /**
   * Kết thúc một bộ phận: lớp dưới tối đi `contact` sắc ở chỗ bị đè, mép khuất sáng của chính nó tối đi `edge` sắc.
   * Những gì vẽ sau đó thuộc bộ phận mới.
   */
  endPart(contact = 2, edge = 1) {
    const { pixelWidth: w, parts, levels, tones, marks, touched, currentPart } = this;
    const size = tones.length;
    for (let k = 0; k < this.touchedCount; k++) {
      const index = touched[k];
      if (parts[index] !== currentPart) continue;
      const column = index % w;
      let isShadedEdge = false;
      for (let side = 0; side < 4; side++) {
        // trái, phải, trên, dưới; nắng ở trên bên phải nên mép trái và mép dưới khuất sáng
        const neighbor =
          side === 0
            ? column
              ? index - 1
              : -1
            : side === 1
              ? column < w - 1
                ? index + 1
                : -1
              : side === 2
                ? index - w
                : index + w;
        if (neighbor < 0 || neighbor >= size || parts[neighbor] === currentPart) continue;
        if (tones[neighbor] && marks[neighbor] !== currentPart) {
          marks[neighbor] = currentPart;
          levels[neighbor] = Math.max(0, levels[neighbor] - contact);
        }
        isShadedEdge ||= side === 0 || side === 3;
      }
      if (isShadedEdge && edge) {
        levels[index] = Math.max(0, levels[index] - edge);
      }
    }
    this.touchedCount = 0;
    this.currentPart++;
    return this;
  }
  /** Viền ngoài bằng mực pha chút màu của chỗ nó bao quanh. */
  outline(strength = 1) {
    const { pixelWidth: w, tones, colors } = this;
    const border: [index: number, color: number][] = [];
    for (let index = 0; index < tones.length; index++) {
      if (this.isSolid(index)) continue;
      const column = index % w;
      const neighbor =
        index + w < tones.length && this.isSolid(index + w)
          ? index + w
          : column && this.isSolid(index - 1)
            ? index - 1
            : column < w - 1 && this.isSolid(index + 1)
              ? index + 1
              : index >= w && this.isSolid(index - w)
                ? index - w
                : -1;
      if (neighbor >= 0) {
        const inner = colors[neighbor] || toneColor(tones[neighbor], 0);
        border.push([index, (mixColor(INK, shadeColor(inner, 0.75), 0.4 * strength) | OPAQUE) >>> 0]);
      }
    }
    for (const [index, color] of border) {
      tones[index] = 1;
      colors[index] = color;
    }
    return this;
  }

  /** Xóa những chỗ đã vẽ mà `isGone` nhận: phần chìm dưới đất, phần đang tan. Tọa độ theo đơn vị game. */
  erase(isGone: (x: number, y: number) => boolean) {
    const { pixelWidth: w, tones, density } = this;
    for (let index = 0; index < tones.length; index++) {
      if (tones[index] && isGone((index % w) / density, Math.floor(index / w) / density)) {
        tones[index] = 0;
        this.colors[index] = 0;
      }
    }
    return this;
  }

  // ---------- Lấy hình ra ----------
  /** Màu thật của từng điểm ảnh, ghi vào `target`. */
  resolve(target: Uint32Array) {
    const { tones } = this;
    for (let index = 0; index < tones.length; index++) {
      target[index] = tones[index] ? this.colorAt(index) : 0;
    }
    return target;
  }
  /** Đặt hình đè lên một tấm đã có màu, chỗ chưa vẽ thì giữ nguyên tấm dưới. opacity từ 0 tới 1. */
  drawOnto(target: Uint32Array, opacity = 1) {
    const { tones } = this;
    for (let index = 0; index < tones.length; index++) {
      if (!tones[index]) continue;
      const color = this.colorAt(index);
      const alpha = (color >>> 24) * opacity;
      const below = target[index] >>> 24;
      const shown = alpha + below * (1 - alpha / 255);
      if (shown < 1) continue;
      const mixed = below ? mixColor(target[index], color, alpha / shown) : color;
      target[index] = ((mixed & 0xffffff) | (Math.round(shown) << 24)) >>> 0;
    }
  }
  toCanvas(): HTMLCanvasElement {
    const { pixelWidth, pixelHeight } = this;
    return canvasFromPixels(this.resolve(new Uint32Array(pixelWidth * pixelHeight)), pixelWidth, pixelHeight);
  }
}
