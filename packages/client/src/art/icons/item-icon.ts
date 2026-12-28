import type { ClassId, Item, SlotId } from '@ctl/shared';
import { PixelCanvas } from '../drawing/pixel-canvas';
import { cachedImage } from './image-cache';

const TIER_COLORS = [
  ['#a88058', '#d8b080', '#6b4a30'],
  ['#6fa858', '#b0dc88', '#406a34'],
  ['#5f5aa0', '#a8a0e8', '#342f60'],
  ['#a8c8e8', '#ffffff', '#6080b0'],
  ['#e0603c', '#ffc070', '#8c2430'],
  ['#4cc0b0', '#e0fff0', '#1f5a78'],
];

const WEAPON_ICONS: Record<ClassId, (pixels: PixelCanvas, middle: string, light: string) => unknown> = {
  kiem: (pixels, middle, light) =>
    pixels
      .line(9, 15, 19, 4, middle, 3)
      .line(9, 14, 18, 4, light, 1)
      .line(6, 12, 12, 18, '#e0b24a', 2)
      .line(4, 20, 8, 16, '#6b4a2f', 2),
  phap: (pixels, middle, light) =>
    pixels.line(4, 21, 15, 9, '#7a5638', 3).ellipse(17, 6, 4, 4, middle).ellipse(16, 5, 2, 2, light),
  the: (pixels, middle, light) =>
    pixels
      .line(4, 21, 17, 5, '#7a5638', 3)
      .triangle(14, 9, 9, 2, 5, 9, middle)
      .triangle(15, 8, 9, 2, 17, 2, middle)
      .line(5, 9, 9, 2, light, 1)
      .triangle(15, 9, 22, 8, 18, 15, middle)
      .line(22, 8, 18, 15, light, 1)
      .rect(14, 6, 4, 4, '#e0b24a'),
  cung: (pixels, middle, light) =>
    pixels
      .line(5, 3, 21, 19, '#f0e8d4', 1)
      .line(5, 3, 14, 4, middle, 3)
      .line(14, 4, 19, 9, middle, 3)
      .line(19, 9, 21, 19, middle, 3)
      .line(7, 3, 14, 4, light, 1)
      .line(20, 11, 21, 17, light, 1)
      .rect(15, 5, 4, 4, '#e0b24a')
      .line(4, 20, 14, 10, '#c89a60', 1)
      .rect(3, 19, 3, 3, '#c8493f'),
  cam: (pixels, middle, light) =>
    pixels
      .line(4, 16, 19, 7, middle, 6)
      .line(4, 17, 20, 8, '#3c2430', 1)
      .line(5, 14, 19, 6, light, 1)
      .line(5, 16, 19, 8, light, 1)
      .line(18, 5, 20, 9, '#e0b24a', 1)
      .line(4, 18, 4, 22, '#c8493f', 2),
  // cả cặp quay lưng vào nhau như lúc cầm trên tay
  anh: (pixels, middle, light) => {
    for (const side of [-1, 1]) {
      const at = (x: number) => 11.5 + side * x;
      pixels
        .line(at(4), 5, at(7), 8, middle, 3)
        .line(at(7), 8, at(7), 15, middle, 3)
        .line(at(7), 15, at(4), 18, middle, 3)
        .line(at(2), 2, at(6), 5, light, 1)
        .line(at(6), 5, at(9), 9, light, 1)
        .line(at(8), 11, at(11), 11, light, 2)
        .line(at(9), 14, at(6), 18, light, 1)
        .line(at(6), 18, at(2), 21, light, 1)
        .line(at(3), 9, at(3), 14, '#e0b24a', 2);
    }
  },
};

export function itemIcon(item: Pick<Item, 'slot' | 'tier' | 'classId'>): string {
  return cachedImage(`item-${item.slot}-${item.tier}-${item.classId}`, () => {
    const pixels = new PixelCanvas(24, 24);
    const [middle, light, dark] = TIER_COLORS[item.tier];
    const painters: Record<SlotId, () => unknown> = {
      vu_khi: () => WEAPON_ICONS[item.classId ?? 'kiem'](pixels, middle, light),
      mu: () =>
        pixels
          .ellipse(12, 10, 7, 6, middle)
          .rect(4, 12, 17, 4, dark)
          .rect(4, 12, 17, 1, light)
          .ellipse(12, 4, 2, 2, light)
          .rect(11, 13, 3, 3, '#ffd070'),
      ao: () =>
        pixels
          .rect(7, 4, 11, 16, middle)
          .triangle(7, 4, 2, 12, 8, 12, middle)
          .triangle(17, 4, 22, 12, 16, 12, middle)
          .line(13, 4, 11, 12, light, 2)
          .rect(7, 13, 11, 2, '#c8493f')
          .rect(7, 4, 2, 16, dark),
      quan: () =>
        pixels
          .rect(6, 4, 13, 5, middle)
          .rect(6, 8, 5, 13, middle)
          .rect(14, 8, 5, 13, middle)
          .rect(6, 4, 13, 2, '#c8493f')
          .rect(6, 6, 2, 15, dark)
          .rect(17, 6, 1, 15, light),
      giay: () =>
        pixels
          .rect(4, 5, 5, 11, middle)
          .rect(4, 14, 9, 5, middle)
          .rect(13, 8, 4, 9, dark)
          .rect(13, 14, 8, 5, middle)
          .rect(4, 18, 9, 2, dark)
          .rect(13, 18, 8, 2, dark)
          .rect(4, 5, 5, 2, light),
      nhan: () => {
        for (let a = 0; a < 60; a++) {
          const k = (a / 60) * 6.283;
          pixels.rect(12 + Math.cos(k) * 6, 14 + Math.sin(k) * 6, 2, 2, a < 30 ? dark : middle);
        }
        pixels.triangle(8, 7, 16, 7, 12, 1, light).triangle(8, 7, 16, 7, 12, 11, middle);
      },
      ngoc: () => {
        pixels
          .line(12, 1, 12, 6, '#c8493f', 1)
          .ellipse(12, 12, 6, 6, middle)
          .ellipse(12, 12, 2, 2, '#1c1826')
          .pixel(9, 9, light)
          .pixel(10, 8, light)
          .line(12, 18, 12, 22, '#c8493f', 3);
      },
      phap_bao: () =>
        pixels
          .ellipse(12, 16, 6, 5, middle)
          .ellipse(12, 8, 4, 4, middle)
          .rect(11, 2, 3, 3, '#6b4a2f')
          .rect(8, 11, 9, 2, '#c8493f')
          .pixel(9, 14, light)
          .pixel(9, 15, light)
          .pixel(10, 7, light),
    };
    painters[item.slot]();
    return pixels.outline().canvas;
  });
}
