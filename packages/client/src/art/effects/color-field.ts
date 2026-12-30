/** Tô hiệu ứng theo cường độ: mỗi điểm một số, đối chiếu bảng màu từ nóng tới nguội. */
import { rgb } from '../drawing/colors';
import { WHITE } from '../drawing/palette';
import type { PixelFrame } from '../drawing/atlas';

/** Các ngưỡng cường độ và màu của chúng, nóng nhất đứng đầu. */
export type ColorStops = readonly (readonly [threshold: number, color: number])[];

/** Tô theo hàm cường độ: 0 là trong suốt. density là số điểm ảnh cho một đơn vị game của tấm đang tô. */
export function paintField(
  { pixels, w, h }: PixelFrame,
  heatAt: (x: number, y: number) => number,
  stops: ColorStops,
  density = 1,
) {
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const heat = heatAt(x / density, y / density);
      for (const [threshold, color] of stops) {
        if (heat >= threshold) {
          pixels[y * w + x] = color;
          break;
        }
      }
    }
  }
}

/** Không màu, để nhuốm được bằng tint: càng vào trong càng xám nên màu nhuốm càng đậm. */
export const NEUTRAL_STOPS: ColorStops = [
  [0.8, WHITE],
  [0.55, rgb('#ececec', 0.92)],
  [0.34, rgb('#c4c4c4', 0.78)],
  [0.16, rgb('#8c8c8c', 0.55)],
  [0.05, rgb('#606060', 0.26)],
];

export const FIRE_STOPS = [
  [0.86, rgb('#fffbe0')],
  [0.68, rgb('#ffe27a')],
  [0.5, rgb('#ffa638')],
  [0.33, rgb('#f2601e')],
  [0.2, rgb('#a82a18', 0.85)],
] as const;

export const SMOKE_STOPS = [
  [0.5, rgb('#7a5a58', 0.6)],
  [0.3, rgb('#4a3a48', 0.42)],
] as const;

export const VIOLET_STOPS = [
  [0.84, WHITE],
  [0.62, rgb('#ead4ff')],
  [0.42, rgb('#b27cff')],
  [0.24, rgb('#7038d8', 0.8)],
  [0.14, rgb('#4a1fa8', 0.45)],
] as const;

export const RED_STOPS = [
  [0.84, WHITE],
  [0.62, rgb('#ffb0ba')],
  [0.42, rgb('#ff4060')],
  [0.24, rgb('#a01838', 0.85)],
  [0.14, rgb('#5a0c24', 0.5)],
] as const;

export const GREEN_STOPS = [
  [0.84, WHITE],
  [0.62, rgb('#e8ffa8')],
  [0.42, rgb('#a4e848')],
  [0.24, rgb('#5a9c28', 0.9)],
  [0.14, rgb('#336018', 0.5)],
] as const;

export const CYAN_STOPS = [
  [0.84, WHITE],
  [0.6, rgb('#d2f4ff')],
  [0.4, rgb('#7fd4ff')],
  [0.22, rgb('#3a8fe0', 0.8)],
  [0.1, rgb('#2458b8', 0.45)],
] as const;

export const ICE_STOPS = [
  [0.82, WHITE],
  [0.6, rgb('#d8faff')],
  [0.42, rgb('#8ae4ff', 0.95)],
  [0.27, rgb('#4a9ce8', 0.75)],
  [0.14, rgb('#2c5cb8', 0.42)],
] as const;

export const PINK_STOPS = [
  [0.86, WHITE],
  [0.64, rgb('#ffe0f0')],
  [0.46, rgb('#ff8ac0')],
  [0.3, rgb('#e84a94', 0.9)],
  [0.17, rgb('#8c2a78', 0.6)],
] as const;

export const WIND_STOPS = [
  [0.84, WHITE],
  [0.62, rgb('#e4fff4', 0.95)],
  [0.44, rgb('#a8f0d4', 0.85)],
  [0.28, rgb('#5cc4a4', 0.65)],
  [0.14, rgb('#2c8878', 0.34)],
] as const;

export const BLOOD_STOPS = [
  [0.84, rgb('#fff0f0')],
  [0.62, rgb('#ff8a94')],
  [0.42, rgb('#f03048')],
  [0.26, rgb('#a01028', 0.92)],
  [0.14, rgb('#5a0818', 0.6)],
] as const;

export const AMBER_STOPS = [
  [0.84, rgb('#fffbe8')],
  [0.62, rgb('#ffe2a8')],
  [0.42, rgb('#ff9e50', 0.95)],
  [0.24, rgb('#cc5626', 0.8)],
  [0.12, rgb('#7a2c18', 0.45)],
] as const;

export const LEAF_STOPS = [
  [0.84, WHITE],
  [0.6, rgb('#ecffd8')],
  [0.4, rgb('#9cec7c', 0.95)],
  [0.22, rgb('#3ca45c', 0.8)],
  [0.1, rgb('#1f6c4c', 0.45)],
] as const;
