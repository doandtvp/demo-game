/**
 * Tạo tấm vẽ. Xưởng vẽ chạy ở luồng phụ, nơi không có `document`, nên phải dùng OffscreenCanvas.
 * Hai loại dùng y như nhau ở mọi việc mà mã vẽ cần, nên coi chung là một kiểu.
 */
export function createCanvas(width: number, height: number): HTMLCanvasElement {
  if (typeof document === 'undefined') return new OffscreenCanvas(width, height) as unknown as HTMLCanvasElement;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

/** Tấm vẽ từ mảng điểm ảnh. */
export function canvasFromPixels(pixels: Uint32Array, width: number, height: number): HTMLCanvasElement {
  const canvas = createCanvas(width, height);
  const bytes = new Uint8ClampedArray(pixels.buffer as ArrayBuffer, pixels.byteOffset, pixels.byteLength);
  canvas.getContext('2d')!.putImageData(new ImageData(bytes, width, height), 0, 0);
  return canvas;
}
