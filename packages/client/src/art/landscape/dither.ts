/** Rải hạt đều 4 × 4: hai màu gối vào nhau mà vẫn là điểm ảnh rõ ràng, không mờ nhòe. */
import { canvasFromPixels } from '../drawing/canvas';

const RANKS = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

/** Ngưỡng từ 0 tới 1 của một điểm ảnh; phần nào lớn hơn ngưỡng thì lấy màu sau. */
export const ditherAt = (px: number, py: number) => (RANKS[(py & 3) * 4 + (px & 3)] + 0.5) / 16;

/** Vẽ một tấm bằng cách hỏi màu từng điểm ảnh; 0 là trong suốt. */
export function paintPixels(width: number, height: number, colorAt: (px: number, py: number) => number) {
  const pixels = new Uint32Array(width * height);
  for (let py = 0; py < height; py++) {
    for (let px = 0; px < width; px++) {
      pixels[py * width + px] = colorAt(px, py);
    }
  }
  return canvasFromPixels(pixels, width, height);
}
