/** Đồ bày trên Dạ Minh Đảo và trong bụng Ngư Tinh: hải đăng, nấm sáng, chiếu người ngủ, mui thuyền, sườn cá. */
import { hexWithAlpha, mixHex } from '../drawing/colors';
import { seededRandom } from '../drawing/math';
import { PixelCanvas } from '../drawing/pixel-canvas';

const WOOD = { dark: '#33262a', body: '#6e5244', light: '#a07c60' };
const WALL = { dark: '#5a6484', body: '#9aa4bc', light: '#dfe6ee' };
const FLAME = { dark: '#e8903c', body: '#ffd070', light: '#fff8d8' };

/** Tháp hải đăng: thân thon dần, dải gạch sẫm quấn chéo, trên cùng là lồng đèn. height là chiều cao cả tháp. */
export function drawLighthouse(height: number): PixelCanvas {
  const pixels = new PixelCanvas(116, height + 4);
  const centerX = 58;
  const bottom = height + 3;
  const lantern = 46;
  for (let y = lantern; y < bottom; y++) {
    const share = (y - lantern) / (bottom - lantern);
    const half = 15 + share * 15;
    const isStripe = Math.floor((y + share * 20) / 34) % 2 === 1;
    const body = isStripe ? '#7a5a78' : WALL.body;
    pixels
      .rect(centerX - half, y, half * 2, 1, body)
      .rect(centerX - half, y, half * 0.5, 1, mixHex(body, '#ffffff', 0.34))
      .rect(centerX + half * 0.4, y, half * 0.6, 1, mixHex(body, '#1c2244', 0.36));
    if (y % 8 === 0) {
      pixels.rect(centerX - half, y, half * 2, 1, hexWithAlpha('#2a3050', 0.28));
    }
  }
  for (let y = lantern + 26, k = 0; y < bottom - 40; y += 44, k++) {
    const x = centerX - 4 + (k % 2) * 7;
    pixels
      .rect(x - 1, y - 1, 8, 12, WALL.dark)
      .rect(x, y, 6, 10, '#2c2438')
      .rect(x + 1, y + 1, 4, 8, FLAME.dark)
      .rect(x + 2, y + 2, 2, 5, FLAME.body);
  }
  paintLantern(pixels, centerX, lantern);
  pixels
    .rect(centerX - 9, bottom - 27, 18, 27, WALL.dark)
    .ellipse(centerX, bottom - 27, 8, 6, WALL.dark)
    .rect(centerX - 7, bottom - 26, 14, 26, WOOD.dark)
    .rect(centerX - 6, bottom - 25, 5, 25, WOOD.body)
    .rect(centerX + 1, bottom - 25, 5, 25, WOOD.body)
    .rect(centerX + 2, bottom - 13, 2, 2, '#e8bc54');
  return pixels.outline('#151226');
}
/** Lồng đèn trên đỉnh tháp: ban công, bốn khung kính sáng rực, mái cong. */
function paintLantern(pixels: PixelCanvas, centerX: number, y: number) {
  pixels
    .rect(centerX - 23, y - 2, 46, 5, WALL.dark)
    .rect(centerX - 23, y - 2, 46, 1, WALL.light)
    .rect(centerX - 14, y - 24, 28, 22, '#4a3a4c')
    .rect(centerX - 12, y - 22, 24, 20, FLAME.dark)
    .rect(centerX - 9, y - 21, 18, 18, FLAME.body)
    .rect(centerX - 4, y - 19, 8, 14, FLAME.light);
  for (const x of [-13, -5, 4, 12]) {
    pixels.rect(centerX + x, y - 24, 1, 22, '#4a3a4c');
  }
  for (let x = -22; x <= 22; x += 6) {
    pixels.rect(centerX + x, y - 10, 1, 8, WALL.dark);
  }
  pixels.rect(centerX - 23, y - 11, 46, 1, WALL.dark);
  for (let row = 0; row < 14; row++) {
    const half = 21 - row * 1.4 + (row < 3 ? 3 - row : 0);
    pixels.rect(centerX - half, y - 25 - row, half * 2, 1, row < 2 ? '#c88a5c' : row % 4 === 3 ? '#4c2c40' : '#7c4458');
  }
  pixels.rect(centerX - 1, y - 45, 2, 8, '#e8bc54').ellipse(centerX, y - 44, 2, 2, '#ffe9a4');
}

const MUSHROOM_COLORS = [
  { cap: '#2f8f96', light: '#7af0dc', dot: '#e8fff4' },
  { cap: '#6a58b8', light: '#b8a0ff', dot: '#f4ecff' },
  { cap: '#b8763c', light: '#ffc878', dot: '#fff6d8' },
];
/** Cụm nấm sáng, cây nào cũng nghiêng một chút. */
export function drawMushrooms(seed: number): PixelCanvas {
  const pixels = new PixelCanvas(48, 38);
  const random = seededRandom(seed * 19 + 5);
  const { cap, light, dot } = MUSHROOM_COLORS[seed % MUSHROOM_COLORS.length];
  const count = 3 + Math.floor(random() * 2);
  for (let k = 0; k < count; k++) {
    const height = 9 + random() * 19;
    const x = 8 + ((k + 0.5) * 32) / count + (random() - 0.5) * 4;
    const tipX = x + (random() - 0.5) * 6;
    const half = 4 + height * 0.2;
    pixels.line(x, 37, tipX, 37 - height, '#c8d4d0', height > 18 ? 3 : 2);
    pixels
      .ellipse(tipX, 37 - height, half, half * 0.62, cap)
      .ellipse(tipX - 1, 36 - height - half * 0.16, half * 0.66, half * 0.34, light)
      .rect(tipX - half + 1, 38 - height, half * 2 - 1, 1, light)
      .pixel(tipX - half * 0.4, 36 - height - half * 0.2, dot)
      .pixel(tipX + half * 0.3, 37 - height - half * 0.3, dot);
  }
  return pixels.outline('#101428');
}

const BLANKETS = ['#5a6a96', '#7a5670', '#5c7a70', '#8a6c4c'];
/** Một chiếu người ngủ: đầu quay về một phía, chăn phập phồng, bát thuốc để cạnh gối. */
export function drawSleeper(seed: number): PixelCanvas {
  const pixels = new PixelCanvas(50, 20);
  const random = seededRandom(seed * 7 + 3);
  const cloth = BLANKETS[seed % BLANKETS.length];
  pixels.rect(3, 16, 43, 3, '#a08c5c').rect(3, 16, 43, 1, '#d0bc84');
  for (let x = 6; x < 46; x += 5) {
    pixels.rect(x, 16, 1, 3, '#7a683c');
  }
  pixels
    .rect(5, 12, 9, 4, '#d8dce4')
    .ellipse(11, 11, 4, 4, '#e0b490')
    .rect(6, 8, 6, 3, '#2c2430')
    .pixel(13, 11, '#5a3c34');
  for (let i = 0; i < 28; i++) {
    const height = 5 + Math.sin((i / 28) * Math.PI) * 3 + Math.sin(i * 0.9 + seed) * 0.8;
    pixels.rect(15 + i, 16 - height, 1, height, i % 7 < 2 ? mixHex(cloth, '#ffffff', 0.22) : cloth);
    pixels.rect(15 + i, 16 - height, 1, 1, mixHex(cloth, '#ffffff', 0.42));
  }
  if (random() < 0.5) {
    pixels.rect(44, 13, 5, 3, '#c8d0d8').rect(44, 13, 5, 1, '#6a8a60');
  }
  return pixels.outline('#141226');
}

/** Rèm cỏ treo ở cửa hang của Thẩm Sương. */
export function drawGrassCurtain(width: number): PixelCanvas {
  const pixels = new PixelCanvas(width + 8, 76);
  const random = seededRandom(width);
  pixels.rect(1, 2, width + 6, 3, WOOD.body).rect(1, 2, width + 6, 1, WOOD.light);
  for (let x = 4; x < width + 3; x += 2) {
    const isParted = Math.abs(x - width * 0.56) < 9;
    const length = isParted ? 20 + random() * 8 : 54 + random() * 16;
    pixels.rect(x, 5, 2, length, x % 6 ? '#8a9a58' : '#b4be78').rect(x, 5 + length - 4, 2, 4, '#5c6c40');
  }
  return pixels.outline('#141226');
}

/** Bàn thuốc: chồng bát, cối giã, bó lá phơi trên sào. */
export function drawMedicineTable(): PixelCanvas {
  const pixels = new PixelCanvas(66, 48);
  pixels.rect(4, 6, 58, 2, WOOD.light);
  for (let x = 8; x < 60; x += 8) {
    const length = 9 + (x % 5);
    pixels.triangle(x - 2, 8, x + 4, 8, x + 1, 8 + length, x % 3 ? '#6a9458' : '#b8a058');
  }
  pixels
    .rect(5, 6, 2, 41, WOOD.dark)
    .rect(59, 6, 2, 41, WOOD.dark)
    .rect(8, 33, 50, 4, WOOD.body)
    .rect(8, 33, 50, 1, WOOD.light)
    .rect(12, 37, 3, 11, WOOD.dark)
    .rect(51, 37, 3, 11, WOOD.dark)
    .rect(14, 28, 9, 5, '#c8d0dc')
    .rect(15, 25, 7, 3, '#dfe6ee')
    .rect(28, 26, 10, 7, '#8a7a70')
    .line(35, 26, 40, 19, '#c0b0a0', 2)
    .rect(45, 27, 5, 6, '#a84a3c')
    .rect(46, 25, 3, 2, '#e8c890');
  return pixels.outline('#141226');
}

/** Sườn cá khổng lồ cong từ trần xuống, để biết mình đang đứng ở đâu. */
export function drawRib(height: number, lean: number): PixelCanvas {
  const pixels = new PixelCanvas(54, height);
  for (let y = 0; y < height; y++) {
    const share = y / height;
    const x = 27 + lean * Math.sin(share * Math.PI) * 17;
    const half = 3 + Math.sin(share * Math.PI) * 2;
    pixels
      .rect(x - half, y, half * 2, 1, '#b89a94')
      .rect(x - half, y, 2, 1, '#ecd8c8')
      .rect(x + half - 2, y, 2, 1, '#7c5060');
  }
  return pixels;
}

/** Mũi con thuyền cũ nhìn từ trên boong: be thuyền chạy cao dần, đầu mũi có mắt vẽ và dây neo. */
export function drawBow(): PixelCanvas {
  const pixels = new PixelCanvas(150, 74);
  for (let i = 0; i < 138; i++) {
    const share = i / 138;
    const top = 62 - share * share * 46;
    pixels
      .rect(4 + i, top, 1, 73 - top, i % 20 === 0 ? WOOD.dark : WOOD.body)
      .rect(4 + i, top, 1, 3, WOOD.light)
      .rect(4 + i, top + 9, 1, 2, WOOD.dark);
  }
  pixels.rect(138, 8, 7, 66, WOOD.dark).rect(138, 8, 2, 66, WOOD.light);
  pixels.line(20, 40, 139, 14, '#d0b880').ellipse(122, 38, 6, 4, '#f4ead2').ellipse(124, 38, 2, 3, '#1c1a26');
  return pixels.outline('#151226');
}
