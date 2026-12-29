import type { PixelCanvas } from '../drawing/pixel-canvas';

/** Bóng tháp nhiều tầng mái cong. */
export function drawTower(
  pixels: PixelCanvas,
  x: number,
  baseY: number,
  floors: number,
  width: number,
  color: string,
  windowColor?: string,
) {
  let y = baseY;
  for (let floor = 0; floor < floors; floor++) {
    const floorWidth = width * (1 - floor * 0.14);
    const floorHeight = Math.max(5, floorWidth * 0.42);
    pixels.rect(x - floorWidth * 0.36, y - floorHeight, floorWidth * 0.72, floorHeight + 1, color);
    if (windowColor) {
      pixels.rect(x - 1, y - floorHeight * 0.6, 2, floorHeight * 0.4, windowColor);
    }
    y -= floorHeight;
    for (let j = 0; j < 4; j++) {
      pixels.rect(x - floorWidth * (0.62 - j * 0.12), y - j, floorWidth * (1.24 - j * 0.24), 1, color);
    }
    const eave = floorWidth * 0.66;
    pixels.rect(x - eave, y - 2, 2, 2, color).rect(x + eave - 2, y - 2, 2, 2, color);
    y -= 4;
  }
  pixels.rect(x - 1, y - width * 0.3, 2, width * 0.3 + 1, color);
}
