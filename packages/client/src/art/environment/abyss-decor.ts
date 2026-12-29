/** Đồ bày trong Trầm Thiên Cung: cột ngọc, song cửa còn giữ trời, lụa rách, mây kẹt dưới trần, rong và đèn lồng. */
import { hexWithAlpha, mixHex } from '../drawing/colors';
import { seededRandom } from '../drawing/math';
import { PixelCanvas } from '../drawing/pixel-canvas';

const JADE = { dark: '#3f6c84', body: '#86b4bc', light: '#d8f2e8' };
const GILT = { dark: '#7a5a2c', body: '#d0a24c', light: '#ffe6a0' };
const INK = '#0e1a30';

/** Cột ngọc chống từ sàn lên trần: đai vàng hai đầu, mây khắc quấn quanh thân, chân bám san hô. */
export function drawPalacePillar(height: number, seed: number): PixelCanvas {
  const pixels = new PixelCanvas(44, height);
  const random = seededRandom(seed * 31 + 7);
  const centerX = 22;
  for (let y = 0; y < height; y++) {
    const half = 9 + Math.max(0, 1 - (height - y) / 10) * 3 + Math.max(0, 1 - y / 8) * 3;
    pixels
      .rect(centerX - half, y, half * 2, 1, JADE.body)
      .rect(centerX - half + 1, y, half * 0.5, 1, JADE.light)
      .rect(centerX + half * 0.35, y, half * 0.65, 1, JADE.dark);
  }
  // mây khắc nổi quấn chéo lên thân cột
  for (let y = 26; y < height - 24; y += 3) {
    const turn = Math.sin(y * 0.11 + seed);
    const depth = Math.cos(y * 0.11 + seed);
    if (depth < -0.2) continue;
    pixels.rect(centerX + turn * 8 - 1, y, 3, 2, depth > 0.5 ? '#f4fff6' : JADE.dark);
  }
  for (const y of [8, height - 16]) {
    pixels
      .rect(centerX - 12, y, 24, 6, GILT.dark)
      .rect(centerX - 12, y, 24, 4, GILT.body)
      .rect(centerX - 12, y, 24, 1, GILT.light);
    for (let x = -9; x <= 9; x += 6) {
      pixels.rect(centerX + x, y + 1, 2, 2, GILT.dark);
    }
  }
  // đấu củng đỡ trần
  pixels
    .rect(centerX - 20, 0, 40, 4, GILT.dark)
    .rect(centerX - 20, 0, 40, 2, GILT.body)
    .rect(centerX - 16, 4, 32, 3, JADE.dark);
  for (let k = 0; k < 3; k++) {
    if (random() < 0.4) continue;
    const y = 30 + random() * Math.max(1, height - 70);
    const side = random() < 0.5 ? -1 : 1;
    pixels
      .line(centerX + side * 8, y, centerX + side * 2, y + 9, INK)
      .line(centerX + side * 2, y + 9, centerX, y + 16, INK);
  }
  return pixels.outline(INK);
}

/** Khung song cửa: trong mỗi ô vẫn là trời ban ngày của ba trăm năm trước, có mây trắng. */
export function drawSkyWindow(width: number, height: number, seed: number): PixelCanvas {
  const pixels = new PixelCanvas(width, height);
  const random = seededRandom(seed * 17 + 5);
  for (let y = 4; y < height - 4; y++) {
    pixels.rect(4, y, width - 8, 1, mixHex('#4a9ad8', '#c8ecf4', y / height));
  }
  for (let k = 0; k < 3; k++) {
    const x = 10 + random() * (width - 20);
    const y = 12 + random() * (height - 26);
    pixels.ellipse(x, y, 9, 3, '#eefaff').ellipse(x + 4, y - 2, 5, 3, '#ffffff');
  }
  for (let x = 4; x < width - 4; x += 10) {
    pixels.rect(x, 4, 2, height - 8, GILT.dark);
  }
  for (let y = 4; y < height - 4; y += 12) {
    pixels.rect(4, y, width - 8, 2, GILT.dark);
  }
  pixels
    .rect(0, 0, width, 4, GILT.body)
    .rect(0, 0, width, 1, GILT.light)
    .rect(0, height - 4, width, 4, GILT.dark)
    .rect(0, 0, 4, height, GILT.body)
    .rect(width - 4, 0, 4, height, GILT.dark);
  return pixels.outline(INK);
}

/** Dải lụa trong cung, đuôi rách và trôi lật lờ theo nước. */
export function drawSilk(height: number, seed: number): PixelCanvas {
  const pixels = new PixelCanvas(34, height);
  const [dark, body, light] = seed % 2 ? ['#8a3c58', '#d0687c', '#ffb8b4'] : ['#2f5c9a', '#5a94cc', '#b4dcf4'];
  for (let y = 0; y < height; y++) {
    const share = y / height;
    const drift = Math.sin(y * 0.09 + seed) * 6 * share;
    const half = 6 - share * 2 + Math.sin(y * 0.2 + seed * 2) * 1.2;
    const isTorn = share > 0.8 && (y + seed) % 5 < 2;
    pixels
      .rect(17 + drift - half, y, isTorn ? half * 0.8 : half * 2, 1, body)
      .rect(17 + drift - half, y, 2, 1, light)
      .rect(17 + drift + half - 3, y, isTorn ? 0 : 3, 1, dark);
  }
  return pixels;
}

/** Đám mây kẹt dưới trần: trời rơi xuống biển mà mây thì chưa kịp tan. */
export function drawTrappedCloud(width: number, seed: number): PixelCanvas {
  const pixels = new PixelCanvas(width, 26);
  const random = seededRandom(seed * 13 + 1);
  const puffs = Array.from({ length: Math.round(width / 7) }, () => ({ at: random(), size: random() }));
  for (const [color, drop] of [
    ['#7fb0cc', 3],
    ['#c4e2ec', 1],
    ['#f6fdff', -2],
  ] as const) {
    for (const { at, size } of puffs) {
      const swell = Math.sin(at * Math.PI);
      const x = 8 + at * (width - 16);
      pixels.ellipse(x, drop + swell * 5, 5 + size * 6, 2 + swell * (4 + size * 7), color);
    }
  }
  return pixels;
}

/** Cụm rong dài uốn theo dòng nước. */
export function drawKelp(height: number, seed: number): PixelCanvas {
  const pixels = new PixelCanvas(40, height);
  const random = seededRandom(seed * 7 + 11);
  for (let stem = 0; stem < 3; stem++) {
    const base = 12 + stem * 8;
    const length = height * (0.55 + random() * 0.42);
    const phase = random() * 6;
    for (let step = 0; step < length; step++) {
      const x = base + Math.sin(step * 0.07 + phase) * 5 * (step / length + 0.2);
      const y = height - 1 - step;
      pixels.rect(x, y, 2, 1, stem % 2 ? '#2f7a70' : '#3f9a7c');
      if (step % 6 === 2) {
        const side = step % 12 === 2 ? -1 : 1;
        pixels.rect(x + (side < 0 ? -5 : 2), y - 1, 5, 2, '#5cc08c').pixel(x + side * 5, y - 2, '#a4ecb0');
      }
    }
  }
  return pixels;
}

/** Đèn lồng của cung điện: dây treo, tua rua, ruột vẫn còn sáng. */
export function drawPalaceLantern(cord: number): PixelCanvas {
  const pixels = new PixelCanvas(34, cord + 40);
  const top = cord + 6;
  pixels
    .ellipse(17, top + 9, 16, 14, 'rgba(150,240,255,.12)')
    .rect(17, 0, 1, cord + 4, GILT.dark)
    .rect(11, top - 3, 13, 3, GILT.body)
    .rect(11, top - 3, 13, 1, GILT.light)
    .ellipse(17, top + 8, 9, 8, '#2c7c94')
    .ellipse(17, top + 8, 8, 7, '#6cd4dc')
    .ellipse(16, top + 7, 5, 5, '#d4fff8')
    .rect(11, top + 16, 13, 3, GILT.dark);
  for (const x of [13, 17, 21]) {
    pixels.rect(x, top + 19, 1, 9, '#d0687c');
  }
  for (const x of [11, 17, 23]) {
    pixels.rect(x, top + 1, 1, 14, 'rgba(20,70,90,.5)');
  }
  return pixels;
}

/** Vách trong của Sò Thần: từng lớp xà cừ xòe ra như nan quạt, viền ngũ sắc. */
export function paintShellWall(back: PixelCanvas, width: number, floor: number) {
  const centerX = width / 2;
  const reach = Math.hypot(centerX, floor) * 1.05;
  const bands = ['#2c3560', '#3b4274', '#4c4a84', '#5b5590', '#4a6494', '#3f5a86'];
  for (let radius = reach, k = 0; radius > 40; radius -= 30, k++) {
    back.ellipse(centerX, floor, radius, radius * 0.92, bands[k % bands.length]);
    back.ellipse(centerX, floor + 3, radius - 3, (radius - 3) * 0.92, mixHex(bands[k % bands.length], '#141a38', 0.28));
  }
  for (let ray = 1; ray < 14; ray++) {
    const angle = Math.PI + (Math.PI * ray) / 14;
    for (let radius = 50; radius < reach; radius += 2) {
      const x = centerX + Math.cos(angle) * radius;
      const y = floor + Math.sin(angle) * radius * 0.92;
      const shimmer = ['#8ae0e4', '#f0b4dc', '#c4b8ff'][(ray + Math.floor(radius / 60)) % 3];
      back.rect(x, y, 2, 2, hexWithAlpha(shimmer, 0.28)).rect(x + 3, y, 2, 2, hexWithAlpha('#0c1230', 0.3));
    }
  }
  fadeTop(back, width);
}

/** Màn hình dọc nhìn thấy cả phần trên nóc bản đồ: vách mờ dần vào nước, không cắt ngang một đường. */
function fadeTop({ context }: PixelCanvas, width: number) {
  const steps = 15;
  const stepHeight = 7;
  context.save();
  context.globalCompositeOperation = 'destination-out';
  for (let step = 0; step < steps; step++) {
    context.fillStyle = hexWithAlpha('#000000', 1 - step / steps);
    context.fillRect(0, step * stepHeight, width, stepHeight);
  }
  context.restore();
}
