/** Trời, mặt trời, trăng, mây và sương. */
import { hexWithAlpha } from '../drawing/colors';
import { seededRandom } from '../drawing/math';
import { PixelCanvas } from '../drawing/pixel-canvas';
import { PALETTES } from './palettes';
import type { Theme } from './palettes';

export function drawSky(t: Theme): HTMLCanvasElement {
  const pixels = new PixelCanvas(64, 256);
  const palette = PALETTES[t];
  const gradient = pixels.context.createLinearGradient(0, 0, 0, 256);
  gradient.addColorStop(0, palette.sky[0]);
  gradient.addColorStop(0.55, palette.sky[1]);
  gradient.addColorStop(1, palette.sky[2]);
  pixels.context.fillStyle = gradient;
  pixels.context.fillRect(0, 0, 64, 256);
  return pixels.canvas;
}

export function drawSun(color: string): HTMLCanvasElement {
  const pixels = new PixelCanvas(160, 160);
  const gradient = pixels.context.createRadialGradient(80, 80, 10, 80, 80, 80);
  gradient.addColorStop(0, hexWithAlpha(color, 0.95));
  gradient.addColorStop(0.24, hexWithAlpha(color, 0.8));
  gradient.addColorStop(0.27, hexWithAlpha(color, 0.28));
  gradient.addColorStop(1, hexWithAlpha(color, 0));
  pixels.context.fillStyle = gradient;
  pixels.context.fillRect(0, 0, 160, 160);
  return pixels.canvas;
}

/** Trăng máu treo trên cổ chiến trường. */
export function drawBloodMoon(): HTMLCanvasElement {
  const pixels = new PixelCanvas(200, 200);
  const gradient = pixels.context.createRadialGradient(100, 100, 30, 100, 100, 100);
  gradient.addColorStop(0, 'rgba(255,70,70,.55)');
  gradient.addColorStop(0.5, 'rgba(255,60,70,.16)');
  gradient.addColorStop(1, 'rgba(255,60,70,0)');
  pixels.context.fillStyle = gradient;
  pixels.context.fillRect(0, 0, 200, 200);
  pixels
    .ellipse(100, 100, 42, 42, '#c8324a')
    .ellipse(98, 97, 39, 39, '#e8505a')
    .ellipse(93, 91, 31, 31, '#f87a70')
    .ellipse(88, 85, 20, 20, '#ffa08a');
  for (const [x, y, a, b] of [
    [112, 90, 8, 6],
    [92, 112, 10, 7],
    [120, 112, 5, 4],
    [84, 90, 5, 4],
    [104, 74, 6, 3],
    [108, 126, 6, 3],
    [76, 104, 4, 5],
  ]) {
    pixels.ellipse(x, y, a, b, 'rgba(150,28,56,.42)').ellipse(x + 1, y + 1, a - 1, b - 1, 'rgba(120,20,48,.3)');
  }
  return pixels.canvas;
}

/** Mây trôi. */
export function drawCloud(seed: number): HTMLCanvasElement {
  const pixels = new PixelCanvas(150, 46);
  const radius = seededRandom(seed * 17 + 3);
  for (const [c, o] of [
    ['rgba(255,255,255,.42)', 3],
    ['rgba(255,255,255,.8)', 0],
  ] as const) {
    const random = seededRandom(seed);
    for (let k = 0; k < 12; k++) {
      const t = (k + random()) / 12;
      const x = 24 + t * 100;
      const s = 3 + (6 + random() * 9) * Math.sin(t * 2.8 + 0.17);
      pixels.ellipse(x, 32 - s * 0.6 + o, Math.abs(s) * 1.5, Math.abs(s), c);
    }
  }
  pixels.context.clearRect(0, 33 + Math.floor(radius() * 2), 150, 20);
  return pixels.canvas;
}

export function drawMist(t: Theme): HTMLCanvasElement {
  const pixels = new PixelCanvas(512, 90);
  const random = seededRandom(5);
  const c =
    t === 'cave'
      ? '#4a3f78'
      : t === 'crystal'
        ? '#2a8090'
        : t === 'ruin'
          ? '#8a3a48'
          : t === 'maple'
            ? '#ffb088'
            : t === 'storm'
              ? '#7a6090'
              : t === 'bamboo'
                ? '#cfe8c8'
                : t === 'sea'
                  ? '#e8c4b8'
                  : t === 'isle'
                    ? '#8a9ad0'
                    : '#ffffff';
  for (let k = 0; k < 34; k++) {
    const x = random() * 512;
    const y = 25 + random() * 45;
    const w = 50 + random() * 110;
    for (const o of [-512, 0, 512]) {
      const gradient = pixels.context.createRadialGradient(x + o, y, 0, x + o, y, w);
      gradient.addColorStop(0, hexWithAlpha(c, 0.13));
      gradient.addColorStop(1, hexWithAlpha(c, 0));
      pixels.context.save();
      pixels.context.setTransform(1, 0, 0, 0.32, 0, y * 0.68);
      pixels.context.fillStyle = gradient;
      pixels.context.fillRect(x + o - w, y - w, w * 2, w * 2);
      pixels.context.restore();
    }
  }
  return pixels.canvas;
}
