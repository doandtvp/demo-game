/** Nhà trong làng và cổng sơn môn. Đại điện nằm ở sect-hall.ts. */
import { TILE } from '@ctl/shared';
import { mixHex } from '../drawing/colors';
import { PixelCanvas } from '../drawing/pixel-canvas';

const HOUSE_ROOFS = ['#4f6a86', '#4a7a66', '#8a4a3a'];
const HOUSE_MARGIN = 14;
const HOUSE_HEIGHT = 104;

/** Nhà mái ngói. widthTiles: bề ngang tính bằng ô, kind: màu mái. */
export function drawHouse(widthTiles: number, kind: number): PixelCanvas {
  const pixels = new PixelCanvas(widthTiles * TILE + HOUSE_MARGIN * 2, HOUSE_HEIGHT);
  const doorX = pixels.w / 2 - 11;
  drawHouseWalls(pixels, doorX);
  drawHouseRoof(pixels, HOUSE_ROOFS[kind % HOUSE_ROOFS.length]);
  pixels.outline();
  drawLantern(pixels, doorX - 8);
  drawLantern(pixels, doorX + 28);
  return pixels;
}
function drawHouseWalls(pixels: PixelCanvas, doorX: number) {
  const left = HOUSE_MARGIN;
  const right = pixels.w - HOUSE_MARGIN;
  const wood = '#7a4a34';
  pixels
    .rect(left + 4, 48, right - left - 8, 54, '#e8dcc0')
    .rect(left + 4, 48, right - left - 8, 6, '#c4b08c')
    .rect(left + 4, 90, right - left - 8, 12, '#a89878');
  for (let x = left + 4; x <= right - 8; x += (right - left - 12) / 3) {
    pixels.rect(x, 46, 4, 56, wood).rect(x, 46, 1, 56, '#a06a4a');
  }
  pixels
    .rect(doorX, 62, 22, 40, '#5f3a2a')
    .rect(doorX + 2, 64, 8, 38, '#8a5a3c')
    .rect(doorX + 12, 64, 8, 38, '#8a5a3c')
    .pixel(doorX + 8, 84, '#e0b24a')
    .pixel(doorX + 13, 84, '#e0b24a');
  for (const windowX of [left + 14, right - 32]) {
    pixels
      .rect(windowX, 62, 18, 16, wood)
      .rect(windowX + 2, 64, 14, 12, '#ffe6a4')
      .rect(windowX + 8, 64, 1, 12, wood)
      .rect(windowX + 2, 69, 14, 1, wood);
  }
}
function drawHouseRoof(pixels: PixelCanvas, color: string) {
  const left = HOUSE_MARGIN;
  const right = pixels.w - HOUSE_MARGIN;
  const light = mixHex(color, '#ffffff', 0.25);
  const shadow = mixHex(color, '#000000', 0.35);
  for (let y = 0; y < 34; y++) {
    const inset = (1 - Math.pow(y / 34, 0.75)) * 26;
    const rowColor = y % 5 === 0 ? shadow : y % 5 === 1 ? light : color;
    pixels.rect(left - 10 + inset, 16 + y, right - left + 20 - inset * 2, 1, rowColor);
  }
  // diềm ngói
  for (let x = left; x < right; x += 6) {
    pixels.rect(x, 44, 3, 5, shadow);
  }
  pixels
    .triangle(0, 40, 14, 50, 14, 42, color)
    .triangle(pixels.w, 40, right, 50, right, 42, color)
    .rect(left + 12, 12, right - left - 24, 5, shadow)
    .rect(left + 12, 12, right - left - 24, 1, light)
    .ellipse(left + 12, 12, 3, 4, shadow)
    .ellipse(right - 12, 12, 3, 4, shadow);
}
function drawLantern(pixels: PixelCanvas, x: number) {
  pixels
    .rect(x + 1, 50, 1, 6, '#3a2a20')
    .ellipse(x + 1, 60, 4, 5, '#e0503c')
    .rect(x - 1, 55, 5, 1, '#ffd070')
    .rect(x - 1, 65, 5, 1, '#ffd070')
    .ellipse(x + 1, 60, 1, 3, '#ffb060');
}

const GATE_ROOF = { color: '#3f7f8c', light: '#8ad0cc', shadow: '#1f4a58' };
const GOLD = '#e8bc54';

/** Cổng sơn môn hai tầng mái, biển vàng. */
export function drawMountainGate(): PixelCanvas {
  const pixels = new PixelCanvas(150, 132);
  for (const x of [22, 50, 92, 120]) {
    pixels
      .rect(x, 40, 9, 90, '#a83e36')
      .rect(x, 40, 2, 90, '#d8685a')
      .rect(x + 7, 40, 2, 90, '#6c2228')
      .rect(x - 3, 118, 15, 12, '#98a0a4')
      .rect(x - 3, 118, 15, 2, '#d8dcd8');
  }
  pixels.rect(16, 50, 118, 6, '#7a2c2c').rect(16, 50, 118, 1, '#e08a5a').rect(46, 62, 58, 5, '#7a2c2c');
  for (let i = 0; i < 14; i++) {
    pixels.rect(18 + i * 8.4, 44, 4, 6, i % 2 ? GOLD : GATE_ROOF.color);
  }
  drawGateRoof(pixels, 34, 28, 28, 14);
  drawGateRoof(pixels, 116, 28, 28, 14);
  drawGateRoof(pixels, 75, 6, 40, 20);
  drawGateSign(pixels);
  return pixels.outline();
}
function drawGateRoof(pixels: PixelCanvas, centerX: number, y: number, halfWidth: number, height: number) {
  const { color, light, shadow } = GATE_ROOF;
  const left = centerX - halfWidth;
  const right = centerX + halfWidth;
  const bottom = y + height;
  for (let j = 0; j < height; j++) {
    const rowHalfWidth = halfWidth * (0.52 + 0.48 * Math.pow(j / height, 1.6));
    const rowColor = j % 4 === 0 ? shadow : j % 4 === 1 ? light : color;
    pixels.rect(centerX - rowHalfWidth, y + j, rowHalfWidth * 2, 1, rowColor);
  }
  pixels
    .rect(left, bottom, halfWidth * 2, 2, GOLD)
    .triangle(left - 6, bottom - 7, left, bottom + 2, left + 7, bottom, color)
    .triangle(right + 6, bottom - 7, right, bottom + 2, right - 7, bottom, color)
    .rect(centerX - halfWidth * 0.52, y - 3, halfWidth * 1.04, 4, shadow)
    .rect(centerX - halfWidth * 0.52, y - 3, halfWidth * 1.04, 1, light);
  for (const side of [-1, 1]) {
    const x = centerX + side * halfWidth * 0.52;
    pixels.ellipse(x, y - 4, 3, 4, shadow).pixel(x, y - 7, GOLD);
  }
}
function drawGateSign(pixels: PixelCanvas) {
  const ink = '#ffe08a';
  pixels
    .rect(53, 30, 44, 17, '#6a4a20')
    .rect(55, 32, 40, 13, '#1f3a4a')
    .rect(55, 32, 40, 1, GOLD)
    .rect(55, 44, 40, 1, GOLD);
  for (const x of [61, 72, 83]) {
    pixels
      .rect(x, 35, 7, 1, ink)
      .rect(x + 3, 35, 1, 8, ink)
      .rect(x + 1, 38, 5, 1, ink)
      .rect(x, 42, 7, 1, ink);
  }
}
