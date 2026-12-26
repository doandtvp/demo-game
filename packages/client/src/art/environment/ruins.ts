/** Cổ kiếm, xương thú, gạch vụn, pha lê, mạng nhện. */
import { mixHex } from '../drawing/colors';
import { seededRandom } from '../drawing/math';
import type { RandomFn } from '../drawing/math';
import { PixelCanvas } from '../drawing/pixel-canvas';

/** Kiếm khổng lồ cắm xuống đất. */
export function drawGreatSword(h: number, seed: number, glow = false): PixelCanvas {
  const random = seededRandom(seed);
  const w = Math.round(h * 0.16) + 4;
  const pixels = new PixelCanvas(w * 3 + 10, h + 8);
  const l = (random() - 0.5) * h * 0.2;
  const cx = pixels.w / 2;
  const st = glow ? ['#3a8aa0', '#8adce8', '#e8ffff'] : ['#4a4c5a', '#7c8090', '#b8bcc8'];
  const gy = 4 + h * 0.24;
  for (let y = 0; y < h; y++) {
    const k = y / h;
    const x = cx + l * (1 - k);
    if (y < h * 0.2) {
      pixels.rect(x - 2, y + 4, 4, 1, y % 5 < 2 ? '#8a5a40' : '#5a382c');
    } else if (y > h * 0.26) {
      pixels
        .rect(x - w / 2, y + 4, w, 1, st[1])
        .rect(x - w / 2, y + 4, w * 0.3, 1, st[0])
        .rect(x + w * 0.2, y + 4, w * 0.3, 1, st[2])
        .rect(x - 0.5, y + 4, 1, 1, st[0]);
      if (!glow && random() < 0.16) {
        pixels.rect(x - w / 2 + random() * w * 0.7, y + 4, 2 + random() * 3, 1, '#7a4a38');
      }
    }
  }
  const gx = cx + l * 0.77;
  pixels
    .rect(gx - w, gy, w * 2, 5, '#9c7434')
    .rect(gx - w, gy, w * 2, 1, '#e8c070')
    .ellipse(gx, gy + 2, 3, 3, glow ? '#8af0ff' : '#a83848')
    .ellipse(cx + l, 5, 3, 3, '#c89a48');
  return pixels.outline();
}

/** Bộ xương thú khổng lồ nằm nửa chìm. */
export function drawSkeleton(): PixelCanvas {
  const pixels = new PixelCanvas(190, 84);
  const a = '#b8a888';
  const b = '#e4d8bc';
  const d = '#8a7a64';
  for (let i = 0; i < 9; i++) {
    const x = 60 + i * 13;
    const h = 44 * Math.sin(((i + 1.6) / 11) * Math.PI) + 12;
    for (let k = 0; k < 20; k++) {
      const q = k / 19;
      const boneX = x + Math.sin(q * 2.7) * 12;
      const boneY = 82 - h * Math.sin(q * 1.62 + 0.0);
      pixels.rect(boneX, boneY, 3, 3, k > 13 ? b : a).rect(boneX, boneY + 2, 3, 1, d);
    }
  }
  for (let i = 0; i < 26; i++) {
    pixels
      .rect(54 + i * 5, 40 - Math.sin((i / 26) * Math.PI) * 18 + 8, 5, 5, b)
      .rect(55 + i * 5, 36 - Math.sin((i / 26) * Math.PI) * 18 + 8, 3, 4, a);
  }
  pixels
    .ellipse(30, 62, 22, 15, b)
    .ellipse(12, 70, 12, 8, b)
    .ellipse(28, 58, 5, 5, '#2a2028')
    .ellipse(9, 66, 2, 2, '#2a2028')
    .rect(2, 76, 26, 5, a);
  for (let k = 0; k < 6; k++) {
    pixels.triangle(4 + k * 5, 74, 8 + k * 5, 74, 6 + k * 5, 80, '#ffffff');
  }
  pixels.triangle(36, 50, 46, 52, 58, 26, a).triangle(28, 48, 34, 48, 40, 28, b);
  return pixels.outline();
}

/** Mảng tường hoặc cột đổ. */
export function drawRubble(seed: number): PixelCanvas {
  const random = seededRandom(seed * 31 + 5);
  const wall = seed % 2 === 0;
  const pixels = new PixelCanvas(wall ? 74 : 26, wall ? 66 : 84);
  if (wall) {
    for (let y = 0; y < 8; y++) {
      for (let x = 0; x < 6; x++) {
        const top = 5 - Math.abs(Math.sin(x * 1.2 + seed)) * 5;
        if (y < top) continue;
        const brickX = 2 + x * 11 + (y % 2 ? 4 : 0);
        const brickY = 2 + y * 8;
        const c = mixHex('#5c5254', '#7c7068', random());
        pixels
          .rect(brickX, brickY, 11, 8, c)
          .rect(brickX, brickY, 11, 1, mixHex(c, '#ffffff', 0.2))
          .rect(brickX, brickY + 7, 11, 1, '#342c30')
          .rect(brickX, brickY, 1, 8, '#3c3236');
        if (random() < 0.14) {
          pixels.rect(brickX + 3, brickY + 2, 4, 2, '#5a6a4a');
        }
      }
    }
  } else {
    for (let y = 10 + random() * 8; y < 82; y++) {
      pixels.rect(5, y, 16, 1, '#6e645e').rect(5, y, 3, 1, '#4c4346').rect(16, y, 3, 1, '#9a8c80');
      if (y % 6 < 1) {
        pixels.rect(5, y, 16, 1, '#5a5052');
      }
    }
    pixels.rect(2, 76, 22, 7, '#7c7068').rect(2, 76, 22, 1, '#b0a28c').line(8, 30, 15, 52, '#8a2434', 2);
  }
  return pixels.outline();
}

/** Cụm pha lê sáng. */
export function drawCrystals(seed: number, h: number): PixelCanvas {
  const random = seededRandom(seed * 71 + 9);
  const pixels = new PixelCanvas(h * 1.3 + 12, h + 6);
  const cx = pixels.w / 2;
  const n = 5;
  for (let i = 0; i < n; i++) {
    const a = (i - (n - 1) / 2) * 0.34 + (random() - 0.5) * 0.12;
    const l = h * (0.55 + 0.45 * Math.cos(a * 1.4)) * (0.75 + random() * 0.25);
    const w = 3 + h * 0.05 + random() * 2;
    const tipX = cx + Math.sin(a) * l;
    const tipY = h + 4 - Math.cos(a) * l;
    const bx = cx + (i - (n - 1) / 2) * 3.4;
    const c = seed % 3 === 1 ? ['#5a3a9c', '#9a7ae8', '#e8dcff'] : ['#1c6a88', '#4cc8dc', '#e0ffff'];
    pixels
      .triangle(bx - w, h + 4, bx + w, h + 4, tipX, tipY, c[1])
      .triangle(bx - w, h + 4, bx, h + 4, tipX, tipY, c[0])
      .line(bx + w * 0.4, h, tipX + 0.4, tipY + 3, c[2]);
  }
  return pixels.outline();
}

export function drawWeb(pixels: PixelCanvas, x: number, y: number, size: number, random: RandomFn) {
  const spokes = 7;
  const a0 = random() * 3;
  for (let i = 0; i < spokes; i++) {
    const a = a0 + (i / spokes) * 6.283;
    pixels.line(x, y, x + Math.cos(a) * size * 1.5, y + Math.sin(a) * size * 1.5, 'rgba(255,232,232,.3)');
    for (let k = 1; k < 5; k++) {
      const b = a + 6.283 / spokes;
      const d = (size * k) / 4.4;
      pixels.line(
        x + Math.cos(a) * d,
        y + Math.sin(a) * d,
        x + Math.cos(b) * d,
        y + Math.sin(b) * d,
        'rgba(255,232,232,.26)',
      );
    }
  }
}
