import { describe, expect, it } from 'vitest';
import { ART_DENSITY } from '../src/art/drawing/painter';
import { pixelRatioFor, zoomFor } from '../src/scene/view-scale';

/** Bề ngang, bề cao tính bằng điểm CSS, và số điểm màn hình cho mỗi điểm CSS. */
const SCREENS = [
  [360, 800, 3],
  [390, 844, 3],
  [844, 390, 3],
  [393, 873, 2.75],
  [1366, 768, 1],
  [1536, 864, 1.25],
  [1920, 1080, 1],
];
const viewOf = ([cssWidth, cssHeight, deviceRatio]: number[]) => {
  const ratio = pixelRatioFor(cssWidth, cssHeight, deviceRatio);
  const [width, height] = [Math.round(cssWidth * ratio), Math.round(cssHeight * ratio)];
  const zoom = zoomFor(width, height);
  return { ratio, zoom, width: width / zoom, height: height / zoom };
};

describe('mức phóng', () => {
  it('chia hết cho độ nét của hình trên mọi màn hình', () => {
    for (const screen of SCREENS) {
      expect(viewOf(screen).zoom % ART_DENSITY).toBe(0);
    }
  });
  it('màn hình nào cũng nhìn được xa gần như nhau', () => {
    for (const screen of SCREENS) {
      const { width, height } = viewOf(screen);
      expect(Math.min(width / 300, height / 290)).toBeGreaterThan(0.85);
      expect(Math.min(width / 300, height / 290)).toBeLessThan(1.25);
    }
  });
  it('màn hình 1366 × 768 vẽ nét hơn rồi thu lại, màn hình vừa vặn thì không', () => {
    expect(viewOf([1366, 768, 1]).ratio).toBe(1.5);
    expect(viewOf([1920, 1080, 1]).ratio).toBe(1);
  });
  it('màn hình quá lớn thì không vẽ nét hơn, kẻo máy yếu không kham nổi', () => {
    expect(pixelRatioFor(2560, 1440, 1)).toBe(1);
  });
});
