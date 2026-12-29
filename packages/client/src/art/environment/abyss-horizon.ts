/** Cảnh xa dưới đáy biển: vạt nắng xuyên nước, mái cung điện đổ nghiêng, đàn cá. */
import { hexWithAlpha, mixHex } from '../drawing/colors';
import type { FarScene } from './far-scenery';
import { drawTower } from './far-tower';

export function drawSunkenCity(scene: FarScene) {
  const { layer } = scene;
  if (layer === 0) {
    drawLightShafts(scene);
  }
  drawPalaces(scene);
  if (layer > 0) {
    drawFishSchools(scene);
  }
}

function drawLightShafts({ pixels, random }: FarScene) {
  for (let k = 0; k < 9; k++) {
    const x = random() * pixels.w;
    const width = 10 + random() * 26;
    for (let y = 0; y < 150; y += 2) {
      const alpha = 0.13 * (1 - y / 150);
      pixels.rect(x - y * 0.42, y, width + y * 0.14, 2, `rgba(170,236,255,${alpha})`);
    }
  }
}

function drawPalaces({ pixels, random, layer, color, ridgeAt }: FarScene) {
  const stone = hexWithAlpha(mixHex(color, '#7ab8cc', 0.16 + layer * 0.03), 0.95);
  const windowColor = layer === 2 ? 'rgba(140,240,255,.7)' : undefined;
  const count = 4 + layer;
  for (let k = 0; k < count; k++) {
    const x = 50 + (k * (pixels.w - 90)) / count + random() * 50;
    const floors = 2 + Math.floor(random() * 3);
    drawTower(pixels, x, ridgeAt(x) + 6, floors, 18 + layer * 10 + random() * 8, stone, windowColor);
    const reef = mixHex(color, '#0a1c34', 0.25);
    for (let j = 0; j < 5; j++) {
      const reefX = x + (random() - 0.5) * 70;
      const height = 6 + random() * 16;
      pixels.triangle(
        reefX - 5,
        ridgeAt(reefX) + 6,
        reefX + 5,
        ridgeAt(reefX) + 6,
        reefX,
        ridgeAt(reefX) - height,
        reef,
      );
    }
  }
}

function drawFishSchools({ pixels, random, color }: FarScene) {
  const scale = hexWithAlpha(mixHex(color, '#c8f4ff', 0.4), 0.8);
  for (let school = 0; school < 3; school++) {
    const centerX = 80 + random() * (pixels.w - 160);
    const centerY = 24 + random() * 60;
    for (let k = 0; k < 12; k++) {
      const x = centerX + (random() - 0.5) * 60;
      const y = centerY + (random() - 0.5) * 22;
      pixels
        .rect(x, y, 4, 2, scale)
        .pixel(x - 1, y - 1, scale)
        .pixel(x - 1, y + 2, scale);
    }
  }
}
