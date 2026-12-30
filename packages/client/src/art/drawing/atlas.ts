/** Nướng nhiều khung hình thành một tấm ảnh lớn. */
import { Raster } from './raster';

export interface Atlas {
  canvas: HTMLCanvasElement;
  w: number;
  h: number;
  columns: number;
  frameCount: number;
}

/** Nướng n khung cùng cỡ thành một tấm nhiều hàng. */
export function bakeAtlas(
  w: number,
  h: number,
  frameCount: number,
  draw: (r: Raster, i: number) => void,
  outline = true,
): Atlas {
  const job = createBakeJob(w, h, frameCount, draw, outline);
  job.step(1e9);
  return job.atlas!;
}

/** Lò nướng chạy dần: mỗi lần step chỉ làm trong chừng ms mili giây, trả về true khi xong. */
export interface BakeJob {
  atlas: Atlas | null;
  step(ms: number): boolean;
}

export function createBakeJob(
  w: number,
  h: number,
  frameCount: number,
  draw: (r: Raster, i: number) => void,
  outline = true,
): BakeJob {
  const columns = Math.min(frameCount, Math.max(1, Math.floor(2048 / w)));
  const rows = Math.ceil(frameCount / columns);
  const sheetWidth = columns * w;
  const sheetHeight = rows * h;
  const sheet = new Uint32Array(sheetWidth * sheetHeight);
  const raster = new Raster(w, h);
  let nextFrame = 0;
  const job: BakeJob = {
    atlas: null,
    step(ms) {
      if (job.atlas) return true;
      const deadline = performance.now() + ms;
      while (nextFrame < frameCount) {
        raster.clear();
        draw(raster, nextFrame);
        if (outline) {
          raster.outline();
        }
        raster.blit(sheet, sheetWidth, (nextFrame % columns) * w, Math.floor(nextFrame / columns) * h);
        nextFrame++;
        if (performance.now() > deadline) return false;
      }
      const canvas = document.createElement('canvas');
      canvas.width = sheetWidth;
      canvas.height = sheetHeight;
      canvas
        .getContext('2d')!
        .putImageData(new ImageData(new Uint8ClampedArray(sheet.buffer), sheetWidth, sheetHeight), 0, 0);
      job.atlas = { canvas: canvas, w, h, columns: columns, frameCount: frameCount };
      return true;
    },
  };
  return job;
}

export const frameOrigin = (atlas: Atlas, frame: number) => ({
  x: (frame % atlas.columns) * atlas.w,
  y: Math.floor(frame / atlas.columns) * atlas.h,
});

/** Chép một khung trọn vẹn ra tấm vẽ khác, góc trên trái đặt tại (x, y). */
export function drawAtlasFrame(context: CanvasRenderingContext2D, atlas: Atlas, frame: number, x: number, y: number) {
  const origin = frameOrigin(atlas, frame);
  context.drawImage(atlas.canvas, origin.x, origin.y, atlas.w, atlas.h, x, y, atlas.w, atlas.h);
}
