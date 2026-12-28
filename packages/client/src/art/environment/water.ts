/** Mặt nước của những bản đồ có biển: khối nước sâu dần và dải sóng lặp vô tận theo chiều ngang. */
import { PixelCanvas } from '../drawing/pixel-canvas';

/** Sâu hơn mức này thì tối đều một màu. */
export const SEA_DEPTH = 420;
export const WAVE_HEIGHT = 12;
const BODY_WIDTH = 128;
const WAVE_WIDTH = 256;
const WATER = { shallow: '#3f94ac', middle: '#1d5478', deep: '#0c2038', light: '#8fe0ea', foam: '#f0fdff' };

export function drawSeaBody(): HTMLCanvasElement {
  const pixels = new PixelCanvas(BODY_WIDTH, SEA_DEPTH);
  const gradient = pixels.context.createLinearGradient(0, 0, 0, SEA_DEPTH);
  gradient.addColorStop(0, WATER.shallow);
  gradient.addColorStop(0.28, WATER.middle);
  gradient.addColorStop(0.8, WATER.deep);
  pixels.context.fillStyle = gradient;
  pixels.context.fillRect(0, 0, BODY_WIDTH, SEA_DEPTH);
  // vệt sáng nằm ngang, thưa dần khi xuống sâu
  for (let k = 0; k < 46; k++) {
    const depth = (k / 46) ** 1.6;
    const x = (k * 47) % BODY_WIDTH;
    const y = 8 + depth * 150;
    const length = 8 + ((k * 13) % 18);
    pixels.context.fillStyle = `rgba(150,226,236,${0.3 * (1 - depth)})`;
    pixels.context.fillRect(x, y, length, 1);
    pixels.context.fillRect(x - BODY_WIDTH, y, length, 1);
  }
  return pixels.canvas;
}

/** Dải sóng: đỉnh có bọt, dưới là màu nước. phase để hai dải chồng nhau không trùng nhịp. */
export function drawWaves(phase: number): HTMLCanvasElement {
  const pixels = new PixelCanvas(WAVE_WIDTH, WAVE_HEIGHT);
  for (let x = 0; x < WAVE_WIDTH; x++) {
    const turn = (x / WAVE_WIDTH) * Math.PI * 2;
    const swell = Math.sin(turn * 4 + phase) * 2 + Math.sin(turn * 7 + phase * 2) * 1.3;
    const top = Math.round(4 - swell);
    pixels.rect(x, top, 1, WAVE_HEIGHT - top, WATER.shallow).rect(x, top + 2, 1, 1, WATER.light);
    pixels.rect(x, top, 1, swell > 1.2 ? 2 : 1, WATER.foam);
  }
  return pixels.canvas;
}
