import { hexWithAlpha, mixHex } from '../drawing/colors';
import { seededRandom } from '../drawing/math';
import type { RandomFn } from '../drawing/math';
import { PixelCanvas } from '../drawing/pixel-canvas';
import { FAR_SCENES } from './far-scenery';
import { isLandTheme, isSeaside, PALETTES } from './palettes';
import type { Theme } from './palettes';

const WIDTH = 768;
const HEIGHT = 220;
/** Hai mép trái phải pha dần vào nhau trong khoảng này để ghép lặp không lộ. */
const SEAM_WIDTH = 60;
const LOW_HILLS: Theme[] = ['cave', 'crystal'];
const MEDIUM_HILLS: Theme[] = ['ruin', 'maple', 'abyss', 'memory'];
const DIM_THEMES: Theme[] = ['cave', 'storm', 'ruin', 'crystal', 'abyss', 'memory'];
/** Mép trên của ba dải biển, dải xa nhất chính là đường chân trời. */
const SEA_LINES = [108, 134, 166];
/** Những vùng có cây mọc trên sống núi. */
const isWooded = (theme: Theme) => theme !== 'clouds' && theme !== 'cave' && (!isLandTheme(theme) || theme === 'sect');

/** Đường sống núi: cộng vài đợt sóng gập, càng dày càng thấp. Nhìn ra biển thì chỉ gợn nhẹ. */
function createRidge(theme: Theme, layer: number, random: RandomFn): (x: number) => number {
  if (isSeaside(theme)) {
    return x => Math.round(SEA_LINES[layer] + Math.sin((x / WIDTH) * Math.PI * 2 * (5 + layer * 3)) * layer * 0.9);
  }
  const amplitude = LOW_HILLS.includes(theme) ? 16 : MEDIUM_HILLS.includes(theme) ? 24 : 34;
  const waves = Array.from({ length: 6 }, (_, i) => ({
    frequency: i + 1 + (i > 2 ? Math.floor(random() * 4) : 0),
    amplitude: amplitude / (i * 0.8 + 1),
    phase: random() * 6.28,
  }));
  const heightAt = (x: number) =>
    waves.reduce((sum, wave) => {
      const fold = Math.abs(Math.sin((x / WIDTH) * Math.PI * wave.frequency + wave.phase));
      return sum + (fold * wave.amplitude - wave.amplitude * 0.4);
    }, 0);
  const lift = theme === 'clouds' ? 0.5 : 1;
  return x => {
    const blend = Math.min(1, Math.min(x, WIDTH - x) / SEAM_WIDTH);
    const height = heightAt(x) * blend + heightAt(0) * (1 - blend);
    return Math.round(HEIGHT * 0.52 - height * (1.5 - layer * 0.25) * lift);
  };
}

/** Dãy núi thủy mặc lặp vô tận theo chiều ngang, tan dần vào sương ở chân. */
export function drawHills(theme: Theme, layer: number): HTMLCanvasElement {
  const pixels = new PixelCanvas(WIDTH, HEIGHT);
  const { context } = pixels;
  const random = seededRandom(layer * 77 + theme.length * 13);
  const palette = PALETTES[theme];
  const color = palette.hills[layer];
  const peakColor = hexWithAlpha(mixHex(color, '#ffffff', DIM_THEMES.includes(theme) ? 0.03 : 0.12), 1);
  const mistColor = hexWithAlpha(mixHex(color, palette.sky[2], 0.6), layer === 2 ? 0.9 : 0.35);
  const ridgeHeight = createRidge(theme, layer, random);
  const ridge: number[] = [];
  for (let x = 0; x < WIDTH; x++) {
    const y = ridgeHeight(x);
    ridge.push(y);
    const gradient = context.createLinearGradient(0, y, 0, HEIGHT);
    gradient.addColorStop(0, peakColor);
    gradient.addColorStop(0.35, hexWithAlpha(color, 0.95));
    gradient.addColorStop(1, mistColor);
    context.fillStyle = gradient;
    context.fillRect(x, y, 1, HEIGHT - y);
    if (isWooded(theme) && layer > 0 && random() < 0.25) {
      drawRidgeTree(context, x, y, layer, color, random);
    }
    if (LOW_HILLS.includes(theme) && random() < 0.06) {
      drawStalactite(context, x, 8 + random() * 30, color);
    }
  }
  if (isLandTheme(theme)) {
    const ridgeAt = (x: number) => ridge[Math.max(0, Math.min(WIDTH - 1, Math.round(x)))];
    FAR_SCENES[theme]({ pixels, random, layer, color, ridgeAt });
  }
  if (theme === 'bamboo') {
    drawFarBamboo(context, layer, color, random);
  }
  return pixels.canvas;
}

function drawRidgeTree(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  layer: number,
  color: string,
  random: RandomFn,
) {
  const height = 3 + random() * (4 + layer * 3);
  context.fillStyle = hexWithAlpha(mixHex(color, '#0a2020', 0.18), 0.9);
  context.fillRect(x, y - height * 0.5, 1, height);
  if (random() < 0.6) {
    context.fillRect(x - 1, y - height * 0.2, 3, height * 0.6);
  }
}
/** Thạch nhũ rủ từ trần hang. */
function drawStalactite(context: CanvasRenderingContext2D, x: number, length: number, color: string) {
  context.fillStyle = hexWithAlpha(color, 0.9);
  for (let k = 0; k < length; k++) {
    context.fillRect(x - (length - k) * 0.09, k, (length - k) * 0.18 + 1, 1);
  }
}
function drawFarBamboo(context: CanvasRenderingContext2D, layer: number, color: string, random: RandomFn) {
  const width = 1 + layer;
  for (let k = 0; k < 26 + layer * 10; k++) {
    const x = random() * WIDTH;
    context.fillStyle = hexWithAlpha(mixHex(color, '#0a2a20', 0.2), 0.8);
    context.fillRect(x, 0, width, HEIGHT);
    for (let y = random() * 20; y < HEIGHT; y += 18 + random() * 8) {
      context.fillStyle = hexWithAlpha(mixHex(color, '#d8f0a0', 0.25), 0.7);
      context.fillRect(x, y, width, 1);
    }
  }
}
