import type { Atlas } from '../../packages/client/src/art/drawing/atlas';

const HASH_START = 2166136261;
const HASH_FACTOR = 16777619;

export function hashPixels(bytes: ArrayBufferLike): string {
  let hash = HASH_START;
  for (const pixel of new Uint32Array(bytes)) {
    hash = Math.imul(hash ^ pixel, HASH_FACTOR);
  }
  return (hash >>> 0).toString(16);
}
export function hashText(text: string): string {
  let hash = HASH_START;
  for (let i = 0; i < text.length; i++) {
    hash = Math.imul(hash ^ text.charCodeAt(i), HASH_FACTOR);
  }
  return (hash >>> 0).toString(16);
}
export function hashCanvas(canvas: HTMLCanvasElement): string {
  const { width, height } = canvas;
  const { data } = canvas.getContext('2d')!.getImageData(0, 0, width, height);
  return `${width}x${height}:${hashPixels(data.buffer)}`;
}
/** Băm từng khung trọn vẹn một, nên xếp lại khung trong tấm hình không làm đổi dấu. */
export function hashAtlas({ canvas, w, h, frames }: Atlas): string {
  const { data } = canvas.getContext('2d')!.getImageData(0, 0, canvas.width, canvas.height);
  const sheet = new Uint32Array(data.buffer);
  const whole = new Uint32Array(w * h);
  const prints = frames.map(frame => {
    whole.fill(0);
    for (let row = 0; row < frame.h; row++) {
      const start = (frame.y + row) * canvas.width + frame.x;
      whole.set(sheet.subarray(start, start + frame.w), (frame.offsetY + row) * w + frame.offsetX);
    }
    return hashPixels(whole.buffer);
  });
  return `${w}x${h}x${frames.length}:${hashText(prints.join())}`;
}
/** Đọc hình đang có trên canvas WebGL của game. */
export function hashGameCanvas(canvas: HTMLCanvasElement): string {
  const gl = (canvas.getContext('webgl2') ?? canvas.getContext('webgl')) as WebGLRenderingContext;
  const pixels = new Uint8Array(canvas.width * canvas.height * 4);
  gl.readPixels(0, 0, canvas.width, canvas.height, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
  return hashPixels(pixels.buffer);
}
