import type { ElementId } from '@ctl/shared';
import { mixHex } from '../art/drawing/colors';
import { PixelCanvas } from '../art/drawing/pixel-canvas';
import { cachedImage } from '../art/icons/image-cache';

const INK = '#1c0f0a';
const SIZE = 26;

/** Biểu tượng có viền mực quanh hình. */
const inkedIcon = (key: string, draw: (pixels: PixelCanvas) => void) =>
  cachedImage(key, () => {
    const pixels = new PixelCanvas(SIZE, SIZE);
    draw(pixels);
    return pixels.outline(INK).canvas;
  });

export type MenuIcon =
  'bag' | 'stats' | 'skills' | 'quests' | 'map' | 'friends' | 'chat' | 'settings' | 'farm' | 'guide' | 'close';
const MENU_ICONS: Record<MenuIcon, (pixels: PixelCanvas) => void> = {
  bag: pixels => {
    // tay nải vải, dây buộc và miếng vá
    pixels
      .ellipse(13, 16, 9, 7, '#8f5a30')
      .ellipse(12, 15, 8, 6, '#b87a42')
      .ellipse(10, 13, 5, 3, '#d9a062')
      .rect(6, 21, 14, 1, '#6b4022')
      .triangle(8, 9, 18, 9, 13, 14, '#8f5a30')
      .rect(9, 7, 8, 2, '#c8402f')
      .rect(9, 7, 8, 1, '#f0806c')
      .triangle(4, 2, 11, 6, 9, 9, '#b87a42')
      .triangle(21, 2, 14, 6, 17, 9, '#a56a38')
      .line(5, 3, 9, 7, '#d9a062')
      .rect(16, 16, 4, 4, '#5f8a6a')
      .pixel(15, 17, '#f0e0b0')
      .pixel(20, 18, '#f0e0b0')
      .pixel(17, 15, '#f0e0b0');
  },
  stats: pixels => {
    // lệnh bài ngọc
    pixels
      .line(13, 1, 13, 5, '#c8402f', 2)
      .rect(8, 4, 11, 16, '#3f9a78')
      .rect(7, 6, 13, 12, '#3f9a78')
      .rect(8, 4, 11, 2, '#a8f0cc')
      .rect(7, 6, 2, 12, '#7fd8b0')
      .rect(18, 6, 2, 12, '#25694e')
      .rect(8, 18, 11, 2, '#25694e')
      .ellipse(13, 9, 2, 2, '#e8fff2')
      .triangle(9, 16, 17, 16, 13, 11, '#e8fff2')
      .rect(11, 20, 1, 5, '#c8402f')
      .rect(13, 20, 1, 6, '#e85a44')
      .rect(15, 20, 1, 5, '#c8402f');
  },
  skills: pixels => {
    // bí kíp có ánh lửa
    pixels
      .rect(4, 5, 15, 18, '#233f7a')
      .rect(4, 5, 15, 2, '#5f88d0')
      .rect(4, 5, 3, 18, '#17295a')
      .rect(7, 21, 12, 2, '#f0e4c0')
      .rect(9, 9, 6, 9, '#f0e4c0')
      .rect(11, 11, 2, 5, '#b8291e')
      .rect(4, 9, 3, 1, '#e8c060')
      .rect(4, 14, 3, 1, '#e8c060')
      .rect(4, 19, 3, 1, '#e8c060')
      .triangle(14, 9, 24, 9, 19, 0, '#ff8a2a')
      .ellipse(19, 9, 4, 3, '#ff8a2a')
      .triangle(16, 9, 22, 9, 19, 4, '#ffd24a')
      .ellipse(19, 9, 2, 1, '#fff6c8');
  },
  quests: pixels => {
    pixels
      .rect(6, 5, 14, 16, '#ecd9a8')
      .rect(6, 5, 14, 2, '#cdb27a')
      .rect(4, 2, 18, 4, '#a5522e')
      .rect(4, 2, 18, 1, '#dc8a58')
      .rect(2, 3, 3, 2, '#e0b24a')
      .rect(21, 3, 3, 2, '#e0b24a')
      .rect(4, 20, 18, 4, '#8a4226')
      .rect(4, 20, 18, 1, '#dc8a58')
      .rect(2, 21, 3, 2, '#e0b24a')
      .rect(21, 21, 3, 2, '#e0b24a')
      .rect(9, 9, 8, 1, '#5a3c22')
      .rect(9, 12, 8, 1, '#5a3c22')
      .rect(9, 15, 4, 1, '#5a3c22')
      .rect(14, 14, 4, 4, '#c8302a')
      .pixel(15, 15, '#ffd8c0')
      .pixel(16, 16, '#ffd8c0');
  },
  map: pixels => {
    for (let i = 0; i < 3; i++) {
      const x = 2 + i * 7;
      const y = i % 2 ? 5 : 3;
      pixels
        .rect(x, y, 7, 18, ['#e4cf98', '#cfb678', '#ecdaa8'][i])
        .rect(x, y, 7, 1, '#fff2cc')
        .rect(x, y + 17, 7, 1, '#a88a50');
    }
    pixels
      .triangle(3, 16, 9, 17, 6, 9, '#6f9a5c')
      .triangle(6, 17, 14, 19, 11, 11, '#4f7a48')
      .ellipse(18, 8, 2, 1, '#6aa8d0')
      .rect(16, 11, 5, 1, '#6aa8d0')
      .line(9, 20, 15, 16, '#b8382a')
      .line(15, 16, 19, 18, '#b8382a')
      .ellipse(20, 14, 3, 3, '#e04030')
      .triangle(17, 15, 23, 15, 20, 20, '#e04030')
      .pixel(20, 14, '#ffffff')
      .pixel(19, 13, '#ffd0c0');
  },
  friends: pixels => {
    pixels
      .triangle(1, 24, 17, 24, 9, 11, '#3f6aa8')
      .rect(8, 14, 3, 10, '#dce8f8')
      .ellipse(9, 9, 4, 4, '#f8d8b8')
      .rect(5, 3, 9, 4, '#241c2c')
      .rect(5, 6, 2, 4, '#241c2c')
      .rect(8, 1, 3, 3, '#c8402f')
      .triangle(11, 25, 25, 25, 18, 14, '#b0508a')
      .rect(17, 17, 3, 8, '#f8dcec')
      .ellipse(18, 12, 3, 3, '#ffe4cc')
      .rect(15, 7, 7, 3, '#4a2a20')
      .rect(14, 9, 2, 5, '#4a2a20')
      .rect(21, 9, 1, 5, '#4a2a20')
      .pixel(21, 8, '#ffd24a');
  },
  chat: pixels => {
    pixels
      .ellipse(13, 11, 10, 7, '#f0e4c0')
      .triangle(6, 15, 13, 17, 5, 24, '#f0e4c0')
      .rect(5, 6, 15, 1, '#fffbe8')
      .rect(7, 9, 11, 1, '#6b4a2a')
      .rect(7, 12, 8, 1, '#6b4a2a')
      .rect(5, 16, 16, 1, '#cdb27a');
  },
  settings: pixels => {
    for (let a = 0; a < 8; a++) {
      pixels.ellipse(12.5 + Math.cos(a * 0.785 + 0.39) * 9, 12.5 + Math.sin(a * 0.785 + 0.39) * 9, 2, 2, '#b07c36');
    }
    pixels
      .ellipse(12.5, 12.5, 8, 8, '#8a5c24')
      .ellipse(12, 12, 7, 7, '#cf9a48')
      .ellipse(11, 10, 4, 3, '#f0cc80')
      .ellipse(12.5, 12.5, 4, 4, '#6e4720');
    pixels.context.globalCompositeOperation = 'destination-out';
    pixels.ellipse(12.5, 12.5, 2, 2, '#000');
    pixels.context.globalCompositeOperation = 'source-over';
  },
  farm: pixels => {
    // hồ lô có vòng xoay: để đó tự cày
    for (let i = 0; i < 90; i++) {
      const angle = (i / 90) * 5 - 0.35;
      pixels.rect(12 + Math.cos(angle) * 10, 13 + Math.sin(angle) * 10, 2, 2, i > 45 ? '#ffd24a' : '#e09a2a');
    }
    pixels
      .triangle(17, 2, 25, 6, 19, 11, '#ffd24a')
      .line(8, 19, 17, 8, '#e8f4ff', 3)
      .line(8, 18, 16, 8, '#ffffff', 1)
      .line(7, 15, 12, 20, '#c8402f', 2)
      .line(6, 21, 8, 19, '#6b4022', 2);
  },
  guide: pixels => {
    pixels
      .ellipse(12.5, 12.5, 10, 10, '#8a5c24')
      .ellipse(12.5, 12.5, 9, 9, '#cf9a48')
      .ellipse(12.5, 12.5, 7, 7, '#f0e4c0')
      .triangle(9, 14, 16, 12, 17, 5, '#c8302a')
      .triangle(9, 14, 16, 12, 8, 21, '#3a4a66')
      .ellipse(12.5, 12.5, 1, 1, '#ffe9a6');
  },
  close: pixels => {
    pixels.line(6, 6, 18, 18, '#ffe9c8', 4).line(18, 6, 6, 18, '#ffe9c8', 4);
  },
};
export const menuIcon = (icon: MenuIcon) => inkedIcon(`menu-${icon}`, MENU_ICONS[icon]);

interface ElementColors {
  base: string;
  light: string;
  dark: string;
}
const ELEMENT_COLORS: Record<ElementId, ElementColors> = {
  kim: { base: '#d8c070', light: '#fff4c0', dark: '#8a7030' },
  moc: { base: '#5fae50', light: '#c0f0a0', dark: '#2f6a30' },
  thuy: { base: '#4a9ae0', light: '#c8ecff', dark: '#1f5aa0' },
  hoa: { base: '#e8562e', light: '#ffd070', dark: '#a02a18' },
  tho: { base: '#b07c48', light: '#ecc890', dark: '#6e4720' },
};
const ELEMENT_SIGNS: Record<ElementId, (pixels: PixelCanvas, colors: ElementColors) => void> = {
  kim: (pixels, { base, light }) => {
    pixels.line(8, 18, 17, 8, base, 3).line(8, 17, 16, 8, light, 1).line(7, 14, 12, 19, '#c8402f', 2);
  },
  moc: (pixels, { base, light, dark }) => {
    pixels
      .ellipse(13, 11, 4, 6, base)
      .triangle(9, 11, 17, 11, 13, 4, base)
      .line(13, 7, 13, 20, dark)
      .line(13, 13, 16, 10, dark)
      .line(13, 15, 10, 12, dark)
      .line(11, 7, 10, 11, light);
  },
  thuy: (pixels, { base, light }) => {
    pixels.ellipse(12.5, 15, 5, 4, base).triangle(8, 14, 17, 14, 12.5, 4, base).ellipse(11, 15, 1, 2, light);
  },
  hoa: (pixels, { base, light }) => {
    pixels
      .ellipse(12.5, 15, 5, 4, base)
      .triangle(8, 15, 15, 15, 14, 3, base)
      .triangle(12, 15, 18, 15, 17, 8, base)
      .ellipse(12.5, 16, 3, 2, light)
      .triangle(10, 16, 15, 16, 13, 9, light);
  },
  tho: (pixels, { base, light }) => {
    pixels
      .triangle(4, 19, 16, 19, 10, 7, base)
      .triangle(11, 19, 21, 19, 16, 11, mixHex(base, '#000000', 0.25))
      .triangle(8, 11, 12, 11, 10, 7, light);
  },
};
/** Huy hiệu tròn của năm linh căn. */
export const elementIcon = (element: ElementId) =>
  inkedIcon(`element-${element}`, pixels => {
    const colors = ELEMENT_COLORS[element];
    pixels
      .ellipse(12.5, 12.5, 11, 11, colors.dark)
      .ellipse(12.5, 12.5, 10, 10, '#2a1a14')
      .ellipse(12.5, 12.5, 9, 9, mixHex(colors.dark, '#140a08', 0.35));
    ELEMENT_SIGNS[element](pixels, colors);
  });
