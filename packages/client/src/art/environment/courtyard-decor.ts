/** Đồ bày ngoài sân: cờ tông môn, đèn đá, lư hương. */
import { mixHex } from '../drawing/colors';
import { PixelCanvas } from '../drawing/pixel-canvas';

const GOLD = '#e8bc54';
const CLOTH_WIDTH = 14;

/** Lá cờ tông môn. Cờ rách dùng cho chiến trường. */
export function drawFlag(
  pixels: PixelCanvas,
  x: number,
  groundY: number,
  height: number,
  cloth: string,
  trim: string,
  isTorn = false,
) {
  const top = groundY - height;
  pixels
    .rect(x, top, 3, height, '#4a3428')
    .rect(x, top, 1, height, '#8a6444')
    .ellipse(x + 1, top - 2, 2, 2, GOLD)
    .rect(x - 3, top + 3, 22, 2, '#6b4a34');
  const clothLength = height * 0.55;
  const fold = mixHex(cloth, '#000000', 0.18);
  for (let i = 0; i < CLOTH_WIDTH; i++) {
    const cut = isTorn ? Math.abs(Math.sin(i * 1.9 + x)) * clothLength * 0.5 : Math.abs(i - CLOTH_WIDTH / 2) * -0.8 + 5;
    const isTrim = i < 2 || i > CLOTH_WIDTH - 3;
    pixels.rect(x + 4 + i, top + 5, 1, clothLength - cut, i % 5 === 2 ? fold : isTrim ? trim : cloth);
  }
  return pixels;
}

/** Đèn đá trước tiên môn. */
export function drawLampPost(): PixelCanvas {
  const pixels = new PixelCanvas(22, 46);
  pixels
    .rect(8, 22, 6, 18, '#98a0a4')
    .rect(8, 22, 2, 18, '#c8ced0')
    .rect(3, 40, 16, 5, '#7c868c')
    .rect(3, 40, 16, 1, '#c8ced0')
    .rect(5, 12, 12, 11, '#868f94')
    .rect(7, 14, 8, 7, '#ffdf90')
    .rect(9, 15, 4, 5, '#fffbe0')
    .triangle(1, 12, 20, 12, 11, 3, '#6c767c')
    .rect(1, 11, 20, 2, '#a4acb0')
    .ellipse(11, 3, 2, 2, '#c8ced0');
  return pixels.outline();
}

/** Lư hương ba chân giữa sân. */
export function drawCenser(): PixelCanvas {
  const pixels = new PixelCanvas(56, 54);
  const dark = '#7a5a30';
  const bronze = '#a67c3c';
  const shine = '#ffe6a0';
  pixels
    .triangle(12, 38, 18, 38, 13, 52, dark)
    .triangle(38, 38, 44, 38, 43, 52, dark)
    .rect(26, 38, 5, 14, '#6a4c28')
    .ellipse(28, 30, 21, 13, bronze)
    .ellipse(25, 27, 15, 7, '#caa054')
    .rect(7, 18, 42, 5, '#c89c4c')
    .rect(7, 18, 42, 1, shine)
    .rect(7, 22, 42, 1, dark);
  for (const handleX of [6, 46]) {
    pixels.rect(handleX, 8, 4, 12, bronze).rect(handleX, 8, 4, 1, shine);
  }
  for (let stick = 0; stick < 5; stick++) {
    const x = 16 + stick * 5;
    const y = 6 + (stick % 2) * 4;
    pixels.rect(x, y, 1, 12, '#a83c34').pixel(x, y - 1, '#ffd070');
  }
  for (let pattern = 0; pattern < 4; pattern++) {
    const x = 14 + pattern * 8;
    pixels.rect(x, 28, 5, 1, dark).rect(x, 32, 5, 1, dark).rect(x, 28, 1, 5, dark);
  }
  return pixels.outline();
}
