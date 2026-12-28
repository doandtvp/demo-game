/** Đồ biển bày trên bản đồ: thuyền kéo lên bãi, xác tàu, lưới phơi, thùng gỗ, mảnh sao, san hô. */
import { mixHex } from '../drawing/colors';
import { seededRandom } from '../drawing/math';
import { PixelCanvas } from '../drawing/pixel-canvas';

const WOOD = { dark: '#3e2a24', body: '#7a5840', light: '#ac8260' };
const HULL_STRIPES = ['#a83c30', '#2f6e88', '#3f7a58'];
const ROPE = '#d0b880';

/** Mép mạn và đáy của thân thuyền ở phần share (0 là đuôi, 1 là mũi). */
const hullTop = (share: number, rise: number) => rise * (1 - Math.pow(Math.abs(share * 2 - 1), 2.4));
const hullBottom = (share: number, height: number) => height * (1 - Math.pow(Math.abs(share * 2 - 1), 3.6) * 0.86);

/** Thuyền chài kéo lên bãi, chống hai khúc gỗ, mũi vẽ mắt để biết đường về. */
export function drawBoat(length: number, seed: number): PixelCanvas {
  const pixels = new PixelCanvas(length + 12, 92);
  const bottom = 86;
  const height = 34;
  const left = 6;
  const stripe = HULL_STRIPES[seed % HULL_STRIPES.length];
  paintFurledMast(pixels, left + length * 0.46, bottom - 22, 58, seed);
  for (let i = 0; i < length; i++) {
    const share = i / length;
    const top = bottom - height + hullTop(share, 13);
    const base = bottom - height + hullBottom(share, height);
    for (let y = top; y < base; y++) {
      const row = Math.floor(y - top);
      const plank = row % 6 === 5 ? WOOD.dark : row % 6 === 0 ? WOOD.light : WOOD.body;
      pixels.pixel(left + i, y, row < 2 ? '#c89c6c' : row < 7 ? stripe : plank);
    }
  }
  const bowX = left + length * 0.88;
  pixels
    .ellipse(bowX, bottom - height + 14, 5, 3, '#fff4e0')
    .ellipse(bowX + 1, bottom - height + 14, 2, 2, '#1c1a26')
    .rect(left + 8, bottom - 4, 5, 9, WOOD.dark)
    .rect(left + length - 18, bottom - 4, 5, 9, WOOD.dark);
  return pixels.outline();
}
function paintFurledMast(pixels: PixelCanvas, x: number, y: number, height: number, seed: number) {
  const top = y - height;
  pixels
    .rect(x, top, 4, height, WOOD.body)
    .rect(x, top, 1, height, WOOD.light)
    .line(x + 2, top + 3, x + 40, y - 6, ROPE)
    .line(x + 2, top + 3, x - 36, y - 6, ROPE);
  for (let k = 0; k < 6; k++) {
    const tone = k % 2 ? '#d8c49a' : '#c0a878';
    pixels.rect(x - 24 + k * 2, y - 26 + k * 3, 50 - k * 3, 3, seed % 2 ? tone : mixHex(tone, '#b05038', 0.5));
  }
}

/** Mảng thân tàu vỡ: mạn ván hở sườn, thủng mấy chỗ, rong bám dưới chân. */
export function drawWreck(length: number, height: number, seed: number): PixelCanvas {
  const pixels = new PixelCanvas(length + 24, height + 18);
  const random = seededRandom(seed * 31 + 7);
  const deck = 14;
  const wood = mixHex(WOOD.body, '#3a4a60', 0.3);
  const holes = Array.from({ length: 3 }, (_, k) => ({
    x: length * (0.2 + k * 0.27) + random() * 14,
    y: deck + height * (0.36 + random() * 0.3),
    radius: 7 + random() * 8,
  }));
  for (let i = 0; i < length; i++) {
    const share = i / length;
    const bow = Math.max(0, share - 0.8) / 0.2;
    const top = deck - bow * bow * 12;
    const base = deck + height * (1 - Math.pow(Math.max(0, share - 0.6) / 0.4, 2.6) * 0.7);
    const isRib = i % 18 < 3;
    for (let y = Math.floor(top); y < base; y++) {
      const isHole = holes.some(
        hole => Math.hypot((i - hole.x) * 0.8, y - hole.y) < hole.radius + Math.sin(i * 1.3 + y) * 1.6,
      );
      if (isHole) {
        pixels.pixel(12 + i, y, isRib ? mixHex(wood, '#000000', 0.42) : '#141a2c');
        continue;
      }
      const row = (y - deck + 60) % 7;
      const tone = row === 6 ? '#2c2430' : row === 0 ? mixHex(wood, '#ffffff', 0.2) : wood;
      pixels.pixel(12 + i, y, y > base - 9 ? mixHex(tone, '#2f7a5c', 0.4) : tone);
    }
  }
  // lan can gãy trên boong
  for (let i = 6; i < length - 8; i += 14) {
    if (random() < 0.7) {
      pixels.rect(12 + i, deck - 3 - random() * 8, 2, 11, mixHex(wood, '#ffffff', 0.1));
    }
  }
  return pixels.outline('#171320');
}

/** Cột buồm gãy còn mảnh buồm rách. */
export function drawBrokenMast(height: number, seed: number): PixelCanvas {
  const pixels = new PixelCanvas(96, height);
  const random = seededRandom(seed * 17 + 3);
  const x = 44;
  const wood = mixHex(WOOD.body, '#3a4a60', 0.24);
  pixels.rect(x, 10, 5, height - 10, wood).rect(x, 10, 1, height - 10, mixHex(wood, '#ffffff', 0.3));
  pixels.triangle(x - 1, 11, x + 5, 11, x + 4, 1, wood);
  const yardY = 24;
  pixels.rect(x - 34, yardY, 74, 3, mixHex(wood, '#000000', 0.15)).rect(x - 34, yardY, 74, 1, wood);
  for (let i = -32; i < 36; i++) {
    const tear = Math.abs(Math.sin(i * 0.37 + seed)) * 26 + random() * 5;
    const length = Math.max(3, height * 0.42 - tear - Math.abs(i) * 0.24);
    const fold = (i + 40) % 9 < 2;
    pixels.rect(x + 2 + i, yardY + 3, 1, length, fold ? '#a89a88' : '#cfc2ac');
    if (Math.floor(length) % 13 === 0) {
      pixels.rect(x + 2 + i, yardY + 8, 1, 5, '#8a7c70');
    }
  }
  pixels.line(x + 2, 12, x - 34, yardY, ROPE).line(x + 2, 12, x + 40, yardY, ROPE);
  return pixels.outline('#171320');
}

/** Giàn phơi lưới, lưới võng xuống, phao gỗ buộc ở chân lưới. */
export function drawNetRack(width: number, seed: number): PixelCanvas {
  const pixels = new PixelCanvas(width + 12, 58);
  const random = seededRandom(seed + 11);
  const sag = (i: number) => 6 + Math.sin((i / width) * Math.PI) * 9;
  for (let i = 0; i < width; i++) {
    const top = sag(i) + 2;
    const bottom = top + 24 + Math.sin(i * 0.2 + seed) * 4;
    for (let y = top; y < bottom; y++) {
      if ((i + Math.floor(y)) % 6 === 0 || (i - Math.floor(y) + 60) % 6 === 0) {
        pixels.pixel(6 + i, y, y - top < 8 ? '#e0d4b0' : '#b8a884');
      }
    }
    if (i % 12 === 5) {
      pixels.ellipse(6 + i, bottom + 1, 2, 2, random() < 0.5 ? '#d8683c' : '#e8b060');
    }
    pixels.pixel(6 + i, sag(i) + 1, ROPE);
  }
  for (const x of [4, width + 4]) {
    pixels.rect(x, 2, 3, 56, WOOD.body).rect(x, 2, 1, 56, WOOD.light);
  }
  return pixels.outline();
}

/** Sào phơi cá: hai hàng cá khô vàng ruộm. */
export function drawFishRack(width: number): PixelCanvas {
  const pixels = new PixelCanvas(width + 10, 50);
  for (const y of [6, 24]) {
    pixels.rect(2, y, width + 6, 2, WOOD.light);
    for (let x = 8; x < width; x += 9) {
      const length = 9 + ((x * 5 + y) % 4);
      pixels
        .ellipse(x + 2, y + 3 + length / 2, 2, length / 2, '#d09c5c')
        .rect(x + 1, y + 4, 1, length - 3, '#f0cc90')
        .triangle(x - 1, y + length + 5, x + 5, y + length + 5, x + 2, y + length, '#a8743c');
    }
  }
  for (const x of [3, width + 4]) {
    pixels.rect(x, 1, 3, 49, WOOD.body).rect(x, 1, 1, 49, WOOD.light);
  }
  return pixels.outline();
}

/** Thùng gỗ và hòm hàng chất đống, chờ chuyến tàu không tới. */
export function drawCargo(seed: number): PixelCanvas {
  const pixels = new PixelCanvas(54, 44);
  const crate = (x: number, y: number, size: number) => {
    pixels
      .rect(x, y, size, size, WOOD.body)
      .rect(x, y, size, 2, WOOD.light)
      .rect(x, y + size - 2, size, 2, WOOD.dark)
      .rect(x, y, 2, size, WOOD.light)
      .rect(x + size - 2, y, 2, size, WOOD.dark)
      .line(x + 2, y + 2, x + size - 3, y + size - 3, WOOD.dark, 2);
  };
  const barrel = (x: number, y: number) => {
    pixels
      .ellipse(x + 7, y + 9, 7, 10, '#8e6444')
      .rect(x + 3, y, 2, 18, '#b88a60')
      .rect(x + 9, y, 1, 18, WOOD.dark)
      .rect(x, y + 4, 15, 2, '#5c6674')
      .rect(x, y + 13, 15, 2, '#5c6674');
  };
  if (seed % 2) {
    crate(4, 24, 19);
    crate(24, 27, 16);
    crate(11, 8, 16);
  } else {
    barrel(4, 24);
    barrel(20, 24);
    crate(36, 27, 16);
    barrel(12, 5);
  }
  return pixels.outline();
}

/** Mảnh sao rơi: đá sẫm góc cạnh, sống đá sáng xanh. */
export function drawStarShard(height: number, seed: number): PixelCanvas {
  const random = seededRandom(seed * 13 + 5);
  const width = Math.round(height * 0.72) + 14;
  const pixels = new PixelCanvas(width, height + 4);
  const base = height + 3;
  const count = 2 + Math.floor(random() * 2);
  for (let k = 0; k < count; k++) {
    const isMain = k === count - 1;
    const x = width * (isMain ? 0.5 : 0.24 + random() * 0.52);
    const tall = height * (isMain ? 1 : 0.42 + random() * 0.26);
    const half = tall * (0.15 + random() * 0.07) + 2;
    const tipX = Math.max(2, Math.min(width - 3, x + (random() - 0.5) * tall * 0.6));
    const tipY = base - tall;
    pixels
      .triangle(x - half, base, x + half, base, tipX, tipY, '#2c3562')
      .triangle(x - half, base, x - half * 0.1, base, tipX, tipY, '#5a6cae')
      .triangle(x - half, base, x - half * 0.6, base, tipX, tipY, '#92a8e4')
      .line(tipX, tipY + 2, x + half * 0.1, base - tall * 0.34, '#7ff2ff')
      .line(x + half * 0.1, base - tall * 0.34, x + half * 0.5, base - 2, '#4cc4e4');
  }
  return pixels.outline('#141a34');
}

const CORAL_COLORS = [
  ['#a8384c', '#e8607a', '#ffb0b8'],
  ['#b8602c', '#f09a4c', '#ffdca0'],
  ['#5a3c98', '#8a68d0', '#ccb4ff'],
];
/** Bụi san hô phân nhánh, chen vài dải rong. */
export function drawCoralBush(seed: number): PixelCanvas {
  const pixels = new PixelCanvas(40, 32);
  const random = seededRandom(seed * 7 + 1);
  const [dark, body, light] = CORAL_COLORS[seed % CORAL_COLORS.length];
  for (let k = 0; k < 3; k++) {
    let x = 6 + random() * 28;
    for (let y = 31; y > 8 + random() * 10; y -= 2) {
      x += Math.sin(y * 0.6 + k * 2) * 1.2;
      pixels.rect(x, y, 2, 2, k % 2 ? '#2f7a5c' : '#4a9c6c');
    }
  }
  const branch = (x: number, y: number, angle: number, length: number, thickness: number) => {
    const tipX = x + Math.cos(angle) * length;
    const tipY = y + Math.sin(angle) * length;
    pixels.line(x, y, tipX, tipY, thickness > 2 ? dark : body, thickness).line(x - 1, y, tipX - 1, tipY, body);
    if (length < 5) {
      pixels.rect(tipX - 1, tipY - 1, 2, 2, light);
      return;
    }
    branch(tipX, tipY, angle - 0.5 - random() * 0.3, length * 0.68, Math.max(1, thickness - 1));
    branch(tipX, tipY, angle + 0.4 + random() * 0.4, length * 0.68, Math.max(1, thickness - 1));
  };
  branch(20, 31, -1.57, 10, 4);
  return pixels.outline('#1c1830');
}
