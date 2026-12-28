/** Nhà ở Vọng Hải Trấn: quán trọ hai tầng, lò rèn mỏ neo, chòi chài lưới. */
import { TILE } from '@ctl/shared';
import { mixHex } from '../drawing/colors';
import { PixelCanvas } from '../drawing/pixel-canvas';

const MARGIN = 16;
const PLANK = '#7c5a40';
const POST = '#4e3428';
const PAPER = '#ffe2a0';

/** Số kiểu nhà ghi trong bản đồ; ba số đầu là nhà làng, 3 tới 5 là điện của tiên môn. */
const HARBOR_HOUSES: Record<number, (width: number) => PixelCanvas> = {
  6: drawInn,
  7: drawAnchorForge,
  8: drawFisherHut,
};
export const drawHarborHouse = (kind: number, widthTiles: number) => HARBOR_HOUSES[kind]?.(widthTiles * TILE) ?? null;

/** Vách ván ghép ngang, mỗi tấm một sắc. */
function paintPlankWall(pixels: PixelCanvas, x: number, y: number, w: number, h: number, color = PLANK) {
  const light = mixHex(color, '#ffffff', 0.16);
  const dark = mixHex(color, '#1c1018', 0.34);
  for (let row = 0; row < h; row += 6) {
    const height = Math.min(6, h - row);
    pixels
      .rect(x, y + row, w, height, row % 12 ? color : mixHex(color, '#000000', 0.07))
      .rect(x, y + row, w, 1, light)
      .rect(x, y + row + height - 1, w, 1, dark);
    for (let seam = (row * 7) % 34; seam < w; seam += 34) {
      pixels.rect(x + seam, y + row, 1, height, dark);
    }
  }
}

/** Mái ngói xòe dần xuống diềm. topInset là phần thụt vào của nóc so với diềm. */
function paintTiledRoof(
  pixels: PixelCanvas,
  left: number,
  right: number,
  y: number,
  h: number,
  topInset: number,
  color: string,
) {
  const light = mixHex(color, '#ffffff', 0.28);
  const dark = mixHex(color, '#0c1420', 0.4);
  for (let row = 0; row < h; row++) {
    const inset = topInset * (1 - Math.pow(row / h, 1.5));
    const tone = row % 5 === 0 ? dark : row % 5 === 1 ? light : color;
    pixels.rect(left + inset, y + row, right - left - inset * 2, 1, tone);
    if (row % 5 > 1) {
      for (let x = left + inset + ((row / 5) & 1 ? 0 : 4); x < right - inset; x += 8) {
        pixels.pixel(x, y + row, dark);
      }
    }
  }
  pixels
    .rect(left, y + h, right - left, 2, dark)
    .triangle(left - 7, y + h - 7, left, y + h + 2, left + 9, y + h, color)
    .triangle(right + 7, y + h - 7, right, y + h + 2, right - 9, y + h, color);
}

function paintWindow(pixels: PixelCanvas, x: number, y: number, isLit: boolean) {
  pixels
    .rect(x, y, 20, 18, POST)
    .rect(x + 2, y + 2, 16, 14, isLit ? PAPER : '#5a4c5c')
    .rect(x + 7, y + 2, 1, 14, POST)
    .rect(x + 12, y + 2, 1, 14, POST)
    .rect(x + 2, y + 8, 16, 1, POST);
  if (!isLit) {
    // rèm dày: khách sợ nằm mơ nên che kín
    pixels
      .rect(x + 2, y + 2, 7, 14, '#7a4a5c')
      .rect(x + 11, y + 2, 7, 14, '#7a4a5c')
      .rect(x + 4, y + 2, 1, 14, '#a06a78');
  }
}

function paintLantern(pixels: PixelCanvas, x: number, y: number) {
  pixels
    .rect(x, y, 1, 5, '#2c1f22')
    .ellipse(x, y + 10, 5, 6, '#c8482c')
    .ellipse(x, y + 10, 3, 5, '#ff9a48')
    .rect(x, y + 6, 1, 8, '#ffe49a')
    .rect(x - 2, y + 4, 5, 1, '#ffd070')
    .rect(x - 2, y + 16, 5, 1, '#ffd070');
}

const INN_HEIGHT = 190;
/** Hai bậc nhảy của bản đồ nằm đúng ban công và nóc quán. */
const INN_BALCONY = INN_HEIGHT - 80;
const INN_ROOF = INN_HEIGHT - 144;
function drawInn(width: number): PixelCanvas {
  const pixels = new PixelCanvas(width + MARGIN * 2, INN_HEIGHT);
  const left = MARGIN;
  const right = MARGIN + width;
  const roof = '#2f6478';
  // tầng trên
  paintPlankWall(pixels, left + 14, INN_ROOF + 24, width - 28, INN_BALCONY - INN_ROOF - 24, '#8a6446');
  for (const [k, x] of [left + 24, left + 56, right - 76, right - 44].entries()) {
    paintWindow(pixels, x, INN_ROOF + 34, k === 1);
  }
  paintTiledRoof(pixels, left, right, INN_ROOF, 26, 44, roof);
  // tầng dưới
  paintPlankWall(pixels, left + 6, INN_BALCONY + 8, width - 12, 72);
  for (let x = left + 6; x <= right - 11; x += (width - 17) / 4) {
    pixels.rect(x, INN_BALCONY, 5, 80, POST).rect(x, INN_BALCONY, 1, 80, '#7a5644');
  }
  paintTiledRoof(pixels, left - 6, right + 6, INN_BALCONY - 2, 13, 8, mixHex(roof, '#000000', 0.12));
  paintInnDoor(pixels, left + width * 0.44, INN_BALCONY + 26);
  paintWindow(pixels, left + 20, INN_BALCONY + 34, true);
  paintWindow(pixels, right - 42, INN_BALCONY + 34, true);
  paintInnSign(pixels, right - 20, INN_BALCONY + 18);
  pixels.outline();
  for (const x of [left + 12, left + width * 0.4, left + width * 0.68]) {
    paintLantern(pixels, x, INN_BALCONY + 14);
  }
  return pixels;
}
/** Cửa để ngỏ, rèm vải chàm vén một nửa. */
function paintInnDoor(pixels: PixelCanvas, x: number, y: number) {
  const height = INN_HEIGHT - y;
  pixels
    .rect(x - 3, y - 3, 38, height + 3, POST)
    .rect(x, y, 32, height, '#2c1d22')
    .rect(x + 4, y + height - 16, 24, 16, '#5c3a2a')
    .rect(x + 10, y + 12, 12, 9, '#ffca6a')
    .rect(x + 13, y + 14, 6, 5, '#fff0c0');
  for (let i = 0; i < 4; i++) {
    const length = i < 2 ? 26 : 13;
    pixels.rect(x + i * 8, y, 7, length, '#2f5a88').rect(x + i * 8, y, 1, length, '#5a8cc0');
    pixels.rect(x + i * 8 + 3, y + 5, 2, 3, '#e8ecd8');
  }
}
/** Biển hiệu gỗ khắc hình con cá. */
function paintInnSign(pixels: PixelCanvas, x: number, y: number) {
  pixels
    .rect(x, y - 6, 22, 2, POST)
    .rect(x + 4, y - 4, 1, 4, '#c8c0a8')
    .rect(x + 18, y - 4, 1, 4, '#c8c0a8')
    .rect(x, y, 23, 15, '#4a2f22')
    .rect(x + 1, y + 1, 21, 13, '#c89a5c')
    .ellipse(x + 10, y + 7, 5, 3, '#4a2f22')
    .triangle(x + 14, y + 7, x + 19, y + 3, x + 19, y + 11, '#4a2f22')
    .pixel(x + 7, y + 6, '#ffe8b0');
}

const FORGE_HEIGHT = 128;
function drawAnchorForge(width: number): PixelCanvas {
  const pixels = new PixelCanvas(width + MARGIN * 2, FORGE_HEIGHT);
  const left = MARGIN;
  const right = MARGIN + width;
  const wallTop = 58;
  // ống khói đá
  for (let y = 4; y < 60; y += 6) {
    const shift = (y / 6) & 1 ? 0 : 5;
    pixels.rect(right - 52, y, 24, 6, '#6c6a74').rect(right - 52, y, 24, 1, '#9a98a2');
    pixels.rect(right - 48 + shift, y, 1, 6, '#45434e').rect(right - 36 + shift, y, 1, 6, '#45434e');
  }
  pixels.rect(right - 55, 2, 30, 4, '#88868f');
  // gian lò tối, lửa hắt sáng một góc
  pixels.rect(left + 6, wallTop, width - 12, FORGE_HEIGHT - wallTop, '#241a22');
  pixels
    .ellipse(right - 42, FORGE_HEIGHT - 16, 34, 30, 'rgba(255,130,50,.16)')
    .ellipse(right - 42, FORGE_HEIGHT - 14, 24, 20, 'rgba(255,160,70,.22)');
  paintPlankWall(pixels, left + 6, wallTop, 40, FORGE_HEIGHT - wallTop, '#6a4a38');
  paintFurnace(pixels, right - 66);
  for (const [k, x] of [left + 62, left + 88].entries()) {
    paintHangingAnchor(pixels, x, wallTop + 2, 24 + k * 8);
  }
  for (const x of [left + 4, left + 46, right - 12]) {
    pixels
      .rect(x, wallTop - 4, 7, FORGE_HEIGHT - wallTop + 4, POST)
      .rect(x, wallTop - 4, 2, FORGE_HEIGHT - wallTop + 4, '#7a5644');
  }
  paintTools(pixels, left + 14, wallTop + 14);
  paintTiledRoof(pixels, left - 4, right + 4, 28, 30, 30, '#8a4a34');
  return pixels.outline();
}
function paintFurnace(pixels: PixelCanvas, x: number) {
  const base = FORGE_HEIGHT;
  for (let row = 0; row < 7; row++) {
    const inset = row > 4 ? (row - 4) * 4 : 0;
    const y = base - (row + 1) * 6;
    pixels
      .rect(x + inset, y, 48 - inset * 2, 6, row % 2 ? '#77707a' : '#6a636e')
      .rect(x + inset, y, 48 - inset * 2, 1, '#a29ba6');
    for (let seam = 6 + (row % 2) * 6; seam < 48 - inset * 2; seam += 12) {
      pixels.rect(x + inset + seam, y, 1, 6, '#443e4a');
    }
  }
  pixels
    .ellipse(x + 24, base - 9, 13, 11, '#2a1418')
    .ellipse(x + 24, base - 7, 11, 8, '#d8481c')
    .ellipse(x + 24, base - 5, 8, 6, '#ff9a30')
    .ellipse(x + 24, base - 4, 4, 4, '#fff0a0')
    .rect(x + 10, base - 2, 28, 2, '#3a2028');
}
function paintHangingAnchor(pixels: PixelCanvas, x: number, top: number, drop: number) {
  const iron = '#5e6a7c';
  const shine = '#9caabc';
  const y = top + drop;
  pixels
    .line(x, top, x, y - 24, '#8a7450', 1)
    .rect(x - 1, y - 24, 3, 22, iron)
    .rect(x - 1, y - 24, 1, 22, shine)
    .rect(x - 6, y - 19, 13, 2, iron)
    .ellipse(x, y - 26, 3, 3, iron)
    .pixel(x, y - 26, '#241a22')
    .line(x - 9, y - 8, x - 4, y - 1, iron, 2)
    .line(x + 9, y - 8, x + 4, y - 1, iron, 2)
    .rect(x - 4, y - 2, 9, 3, iron)
    .triangle(x - 13, y - 6, x - 6, y - 7, x - 10, y - 13, shine)
    .triangle(x + 13, y - 6, x + 6, y - 7, x + 10, y - 13, iron);
}
/** Kìm, búa treo trên vách. */
function paintTools(pixels: PixelCanvas, x: number, y: number) {
  pixels
    .rect(x - 2, y - 2, 30, 2, POST)
    .rect(x + 2, y, 2, 18, '#a87e54')
    .rect(x - 1, y + 16, 8, 6, '#6a7688')
    .rect(x - 1, y + 16, 8, 1, '#aab6c6')
    .line(x + 13, y, x + 11, y + 20, '#6a7688', 1)
    .line(x + 13, y, x + 16, y + 20, '#8a96a8', 1)
    .rect(x + 22, y, 2, 14, '#a87e54')
    .triangle(x + 19, y + 14, x + 28, y + 14, x + 23, y + 24, '#8a96a8');
}

const HUT_HEIGHT = 92;
function drawFisherHut(width: number): PixelCanvas {
  const pixels = new PixelCanvas(width + MARGIN * 2, HUT_HEIGHT);
  const left = MARGIN;
  const right = MARGIN + width;
  const straw = '#b8904c';
  // vách nan đan
  for (let y = 40; y < HUT_HEIGHT; y += 4) {
    for (let x = left + 8; x < right - 8; x += 8) {
      const isRaised = ((x - left) / 8 + y / 4) & 1;
      pixels.rect(x, y, 8, 4, isRaised ? '#a88454' : '#8a683e').rect(x, y, 8, 1, isRaised ? '#c8a470' : '#a07c4c');
    }
  }
  for (const x of [left + 6, left + width * 0.36, left + width * 0.68, right - 10]) {
    pixels.rect(x, 38, 4, HUT_HEIGHT - 38, POST);
  }
  pixels
    .rect(left + width * 0.36 + 4, 52, width * 0.32 - 4, 40, '#2a1c20')
    .rect(left + width * 0.36 + 4, 52, 13, 24, '#a8543c');
  // mái rạ rủ, từng lớp so le
  for (let layer = 4; layer >= 0; layer--) {
    const y = 6 + layer * 8;
    const inset = (4 - layer) * 9;
    const tone = mixHex(straw, layer % 2 ? '#6a4a24' : '#ffe8a8', 0.16);
    pixels.rect(left - 6 + inset, y, width + 12 - inset * 2, 9, tone);
    for (let x = left - 6 + inset; x < right + 6 - inset; x += 3) {
      const length = 2 + ((x * 7 + layer * 5) % 5);
      pixels.rect(x, y + 8, 2, length, (x / 3) & 1 ? tone : '#8a6834').rect(x, y + 1, 1, 6, '#d8b468');
    }
  }
  pixels.rect(left + 32, 3, width - 64, 4, '#7a5a30');
  return pixels.outline();
}
