/** Màu dạng số cho Raster và dạng chữ cho PixelCanvas. */
import { clamp01 } from './math';

/** Bộ vẽ điểm ảnh nhanh trên mảng số: khối có sáng tối, tự tách nét giữa các bộ phận, tự viền. Dùng cho hoạt ảnh nhiều khung. */
export type Ramp = readonly [lo: number, mid: number, hi: number];

export const rgb = (hex: string, alpha = 1): number => {
  const value = parseInt(hex.slice(1), 16);
  return ((Math.round(alpha * 255) << 24) | ((value & 255) << 16) | (value & 0xff00) | (value >> 16)) >>> 0;
};

export const shadeColor = (color: number, factor: number, lift = 0): number => {
  const shade = (channel: number) => Math.max(0, Math.min(255, Math.round(channel * factor + lift)));
  return (
    ((color & 0xff000000) |
      (shade((color >> 16) & 255) << 16) |
      (shade((color >> 8) & 255) << 8) |
      shade(color & 255)) >>>
    0
  );
};

export const mixColor = (a: number, b: number, t: number): number => {
  const channel = (shift: number) => {
    const x = (a >>> shift) & 255;
    const y = (b >>> shift) & 255;
    return Math.round(x + (y - x) * t) << shift;
  };
  return (channel(0) | channel(8) | channel(16) | channel(24)) >>> 0;
};

export const ramp = (dark: string, middle: string, light: string): Ramp => [rgb(dark), rgb(middle), rgb(light)];

export const darkenRamp = (ramp: Ramp, factor = 0.72): Ramp => [
  shadeColor(ramp[0], factor),
  shadeColor(ramp[1], factor),
  shadeColor(ramp[2], factor),
];

export const flatRamp = (hex: string): Ramp => {
  const color = rgb(hex);
  return [color, color, color];
};

export const withAlpha = (color: number, alpha: number) =>
  ((Math.round(clamp01(alpha) * 255) << 24) | (color & 0xffffff)) >>> 0;

export function mixHex(a: string, b: string, t: number): string {
  const channels = (s: string) => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16));
  const from = channels(a);
  const to = channels(b);
  return (
    '#' +
    from
      .map((channel, i) =>
        Math.round(channel + (to[i] - channel) * t)
          .toString(16)
          .padStart(2, '0'),
      )
      .join('')
  );
}

export const hexWithAlpha = (hex: string, alpha: number) => {
  const value = parseInt(hex.slice(1), 16);
  return `rgba(${value >> 16},${(value >> 8) & 255},${value & 255},${alpha})`;
};
