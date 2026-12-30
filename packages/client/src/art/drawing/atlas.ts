/** Nướng nhiều khung hình thành một tấm ảnh lớn. Mỗi khung chỉ giữ phần có hình, phần trống xung quanh bị cắt đi. */
import { canvasFromPixels, createCanvas } from './canvas';
import { ART_DENSITY, Painter } from './painter';
import { Raster } from './raster';

/** Phần có hình của một khung: nằm ở đâu trong tấm ảnh, và cách góc trên trái của khung trọn vẹn bao nhiêu. */
export interface AtlasFrame {
  x: number;
  y: number;
  w: number;
  h: number;
  offsetX: number;
  offsetY: number;
}
export interface Atlas {
  canvas: HTMLCanvasElement;
  /** Cỡ của khung trọn vẹn, tính bằng điểm ảnh. */
  w: number;
  h: number;
  /** Bao nhiêu điểm ảnh cho một đơn vị game. */
  density: number;
  frameCount: number;
  frames: AtlasFrame[];
}

/** Lò nướng chạy dần: mỗi lần step chỉ làm trong chừng ms mili giây, trả về true khi xong. */
export interface BakeJob {
  atlas: Atlas | null;
  step(ms: number): boolean;
}

/** Làm một hơi cho xong. */
export function bakeNow(job: BakeJob): Atlas {
  job.step(Infinity);
  return job.atlas!;
}

export function createBakeJob(
  w: number,
  h: number,
  frameCount: number,
  draw: (r: Raster, i: number) => void,
  outline = true,
): BakeJob {
  const raster = new Raster(w, h);
  return createJob({ w, h, density: 1 }, frameCount, index => {
    raster.clear();
    draw(raster, index);
    if (outline) {
      raster.outline();
    }
    return raster;
  });
}

/**
 * Như createBakeJob nhưng vẽ bằng bút mới; w, h tính bằng đơn vị game. `finish` sửa thêm trên màu đã ra.
 * `scale` phóng to nét vẽ chứ không phóng to khung: tinh anh, thủ lĩnh vẫn vẽ theo tọa độ của con thường.
 */
export function createPaintJob(
  w: number,
  h: number,
  frameCount: number,
  paint: (painter: Painter, frame: number) => void,
  finish?: (pixels: Raster, frame: number) => void,
  scale = 1,
): BakeJob {
  const painter = new Painter(w / scale, h / scale, ART_DENSITY * scale);
  const { pixelWidth, pixelHeight } = painter;
  const result = new Raster(pixelWidth, pixelHeight);
  return createJob({ w: pixelWidth, h: pixelHeight, density: ART_DENSITY }, frameCount, index => {
    painter.clear();
    paint(painter, index);
    painter.outline();
    painter.resolve(result.pixels);
    finish?.(result, index);
    return result;
  });
}

/** Vẽ thẳng từng điểm ảnh, dùng cho ánh sáng và vệt chém. w, h tính bằng đơn vị game. */
export function createPixelJob(
  w: number,
  h: number,
  frameCount: number,
  draw: (frame: PixelFrame, index: number) => void,
): BakeJob {
  const frame = { w: w * ART_DENSITY, h: h * ART_DENSITY, pixels: new Uint32Array(w * h * ART_DENSITY * ART_DENSITY) };
  return createJob({ w: frame.w, h: frame.h, density: ART_DENSITY }, frameCount, index => {
    frame.pixels.fill(0);
    draw(frame, index);
    return frame;
  });
}
/** Một khung hình trống, cỡ tính bằng điểm ảnh. */
export type PixelFrame = Pick<Raster, 'pixels' | 'w' | 'h'>;

function createJob(
  whole: Pick<Atlas, 'w' | 'h' | 'density'>,
  frameCount: number,
  drawFrame: (index: number) => Pick<Raster, 'pixels' | 'w' | 'h'>,
): BakeJob {
  const cuts: Cut[] = [];
  const job: BakeJob = {
    atlas: null,
    step(ms) {
      if (job.atlas) return true;
      const deadline = performance.now() + ms;
      while (cuts.length < frameCount) {
        cuts.push(cutOut(drawFrame(cuts.length)));
        if (performance.now() > deadline) return false;
      }
      job.atlas = { ...packCuts(cuts), ...whole, frameCount };
      return true;
    },
  };
  return job;
}

/** Chép một khung trọn vẹn ra tấm vẽ khác, góc trên trái đặt tại (x, y). */
export function drawAtlasFrame(context: CanvasRenderingContext2D, atlas: Atlas, frame: number, x: number, y: number) {
  const cut = atlas.frames[frame];
  context.drawImage(atlas.canvas, cut.x, cut.y, cut.w, cut.h, x + cut.offsetX, y + cut.offsetY, cut.w, cut.h);
}

/** Một khung trọn vẹn thành ảnh rời, dùng cho chân dung và biểu tượng. */
export function atlasFrameCanvas(atlas: Atlas, frame = 0): HTMLCanvasElement {
  const canvas = createCanvas(atlas.w, atlas.h);
  drawAtlasFrame(canvas.getContext('2d')!, atlas, frame, 0, 0);
  return canvas;
}

/** Phần có hình đã cắt rời khỏi khung, chờ xếp vào tấm lớn. */
interface Cut {
  w: number;
  h: number;
  offsetX: number;
  offsetY: number;
  pixels: Uint32Array;
}

function cutOut({ pixels, w, h }: Pick<Raster, 'pixels' | 'w' | 'h'>): Cut {
  let left = w;
  let right = -1;
  let top = h;
  let bottom = -1;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (!pixels[y * w + x]) continue;
      left = Math.min(left, x);
      right = Math.max(right, x);
      top = Math.min(top, y);
      bottom = y;
    }
  }
  // khung trống vẫn giữ một điểm ảnh trong suốt, để mọi khung đều có chỗ trong tấm ảnh
  if (right < 0) return { w: 1, h: 1, offsetX: 0, offsetY: 0, pixels: new Uint32Array(1) };
  const cut = { w: right - left + 1, h: bottom - top + 1, offsetX: left, offsetY: top };
  const kept = new Uint32Array(cut.w * cut.h);
  for (let y = 0; y < cut.h; y++) {
    const start = (top + y) * w + left;
    kept.set(pixels.subarray(start, start + cut.w), y * cut.w);
  }
  return { ...cut, pixels: kept };
}

/** Bề ngang tấm ảnh lớn. Nhiều điện thoại không nhận ảnh có cạnh dài quá 4096. */
const SHEET_WIDTH = 2048;
/** Chừa một điểm ảnh trống giữa hai khung, kẻo lúc phóng to dính nét của khung bên cạnh. */
const GAP = 1;

interface Shelves {
  width: number;
  height: number;
  /** Góc trên trái của từng khung. */
  spots: { x: number; y: number }[];
}
/** Xếp thành từng hàng, khung cao xếp trước nên các khung cùng hàng cao gần bằng nhau. */
function shelve(cuts: Cut[], tallestFirst: number[], width: number): Shelves {
  const spots: Shelves['spots'] = [];
  let x = 0;
  let y = 0;
  let rowHeight = 0;
  let usedWidth = 0;
  for (const index of tallestFirst) {
    const { w, h } = cuts[index];
    if (x + w > width) {
      x = 0;
      y += rowHeight + GAP;
      rowHeight = 0;
    }
    spots[index] = { x, y };
    usedWidth = Math.max(usedWidth, x + w);
    x += w + GAP;
    rowHeight = Math.max(rowHeight, h);
  }
  return { width: usedWidth, height: y + rowHeight, spots };
}
/** Thử nhiều bề ngang, từ hẹp cao tới bè thấp, lấy cách tốn ít chỗ nhất. */
const WIDTH_TRIALS = 24;
function packCuts(cuts: Cut[]): Pick<Atlas, 'canvas' | 'frames'> {
  const area = cuts.reduce((sum, { w, h }) => sum + (w + GAP) * (h + GAP), 0);
  const widest = Math.max(...cuts.map(cut => cut.w));
  const tallestFirst = cuts.map((_, i) => i).sort((a, b) => cuts[b].h - cuts[a].h);
  let best: Shelves | null = null;
  for (let i = 0; i < WIDTH_TRIALS; i++) {
    const width = Math.min(SHEET_WIDTH, Math.max(widest, Math.ceil(Math.sqrt(area) * (0.7 + i * 0.05))));
    const shelves = shelve(cuts, tallestFirst, width);
    if (!best || shelves.width * shelves.height < best.width * best.height) {
      best = shelves;
    }
  }
  const { width, height, spots } = best!;
  const sheet = new Uint32Array(width * height);
  const frames = cuts.map(({ w, h, offsetX, offsetY, pixels }, index): AtlasFrame => {
    const { x, y } = spots[index];
    for (let row = 0; row < h; row++) {
      sheet.set(pixels.subarray(row * w, (row + 1) * w), (y + row) * width + x);
    }
    return { x, y, w, h, offsetX, offsetY };
  });
  return { canvas: canvasFromPixels(sheet, width, height), frames };
}
