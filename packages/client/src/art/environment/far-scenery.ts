/** Cảnh xa dựng trên dãy núi: tháp tiên môn, rừng phong, thành đổ, vách pha lê. Cảnh biển nằm ở sea-horizon.ts. */
import { hexWithAlpha, mixHex } from '../drawing/colors';
import type { RandomFn } from '../drawing/math';
import type { PixelCanvas } from '../drawing/pixel-canvas';
import type { LandTheme } from './palettes';
import { drawHarborHorizon, drawIsleHorizon, drawSeaHorizon } from './sea-horizon';

export interface FarScene {
  pixels: PixelCanvas;
  random: RandomFn;
  /** 0 là lớp xa nhất, 2 là gần nhất. */
  layer: number;
  /** Màu của dãy núi lớp này, cảnh vẽ pha theo nó cho chìm vào nền. */
  color: string;
  /** Đường sống núi ở cột x. */
  ridgeAt: (x: number) => number;
}

/** Bóng tháp nhiều tầng mái cong. */
function drawTower(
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

// ---------- Tiên môn ----------
function drawSect(scene: FarScene) {
  drawSectTowers(scene);
  if (scene.layer === 0) {
    drawFloatingIslands(scene);
  }
  if (scene.layer === 1) {
    drawWaterfalls(scene);
  }
}
const sectStone = (color: string) => mixHex(color, '#26465c', 0.16);

function drawSectTowers({ pixels, random, layer, color, ridgeAt }: FarScene) {
  const stone = hexWithAlpha(sectStone(color), 0.95);
  const count = [3, 4, 3][layer];
  const windowColor = layer === 2 ? 'rgba(255,226,150,.8)' : undefined;
  for (let k = 0; k < count; k++) {
    const x = 70 + (k * (pixels.w - 120)) / count + random() * 60;
    const floors = 2 + Math.floor(random() * 3);
    drawTower(pixels, x, ridgeAt(x) + 3, floors, 16 + layer * 9 + random() * 8, stone, windowColor);
    if (random() < 0.6) {
      pixels.rect(x - 30, ridgeAt(x - 30) - 4, 16, 6, stone);
      drawTower(pixels, x + 34, ridgeAt(x + 34) + 3, 1, 13 + layer * 6, stone);
    }
  }
}
/** Đảo bay có tháp nhỏ và dòng nước đổ từ mép đảo. */
function drawFloatingIslands({ pixels, random, color }: FarScene) {
  const stone = sectStone(color);
  const rock = hexWithAlpha(mixHex(color, '#ffffff', 0.2), 0.95);
  for (let k = 0; k < 3; k++) {
    const x = 120 + k * 230 + random() * 60;
    const y = 34 + random() * 30;
    const halfWidth = 26 + random() * 16;
    for (let i = -halfWidth; i < halfWidth; i++) {
      const thickness = 1 - Math.abs(i) / halfWidth;
      const top = Math.sqrt(thickness) * 4;
      const depth = Math.pow(thickness, 0.7) * halfWidth * 0.55 + Math.abs(Math.sin(i * 0.5 + k)) * 5 * thickness;
      pixels.rect(x + i, y - top, 1, depth + top, rock);
      if (i % 3 === 0) {
        pixels.rect(x + i, y + depth * 0.3, 1, depth * 0.6, hexWithAlpha(stone, 0.25));
      }
    }
    drawTower(pixels, x - 4, y - 3, 2, 15, hexWithAlpha(stone, 0.9));
    pixels.ellipse(x + halfWidth * 0.55, y - 5, 6, 4, hexWithAlpha(stone, 0.8));
    for (let j = 0; j < 52; j++) {
      pixels.rect(x + halfWidth * 0.72, y + j, 2, 1, `rgba(255,255,255,${0.6 * (1 - j / 52)})`);
    }
  }
}
function drawWaterfalls({ pixels, random, ridgeAt }: FarScene) {
  for (let k = 0; k < 4; k++) {
    const x = 60 + k * 190 + random() * 50;
    for (let j = 0; j < 70; j++) {
      const foam = `rgba(255,255,255,${0.55 * (1 - j / 70)})`;
      pixels.rect(x + Math.sin(j * 0.2) * 0.7, ridgeAt(x) + 8 + j, 3 + j * 0.03, 1, foam);
    }
  }
}

// ---------- Rừng phong ----------
function drawMapleForest({ pixels, random, layer, color, ridgeAt }: FarScene) {
  const trunk = hexWithAlpha(mixHex(color, '#1a0814', 0.3), 0.9);
  for (let k = 0; k < 60 + layer * 24; k++) {
    const x = random() * pixels.w;
    const y = ridgeAt(x) + 3 - random() * 7;
    const size = 5 + random() * (5 + layer * 5);
    const leaf = mixHex(color, k % 3 ? '#e8603a' : '#2a0c1c', 0.12 + random() * 0.12);
    pixels.rect(x - 1, y, 2, size, trunk);
    pixels.ellipse(x, y - size * 0.3, size, size * 0.62, hexWithAlpha(leaf, 0.96));
    if (random() < 0.5) {
      const highlight = hexWithAlpha(mixHex(leaf, '#ffb070', 0.22), 0.9);
      pixels.ellipse(x - size * 0.3, y - size * 0.6, size * 0.5, size * 0.26, highlight);
    }
  }
}

// ---------- Chiến trường cổ ----------
function drawBattlefield(scene: FarScene) {
  const { pixels, random, layer, color, ridgeAt } = scene;
  const ink = hexWithAlpha(mixHex(color, '#0a0610', 0.25), 0.96);
  for (let k = 0; k < 9 + layer * 3; k++) {
    const x = random() * pixels.w;
    const y = ridgeAt(x) + 4;
    const kind = random();
    if (kind < 0.34) {
      drawBrokenWall(scene, x, y, k, ink);
    } else if (kind < 0.7) {
      drawBrokenSpear(scene, x, y, ink);
    } else {
      const height = 24 + random() * 20;
      pixels
        .rect(x, y - height, 5, height, ink)
        .rect(x - 3, y - height + 5, 11, 2, ink)
        .triangle(x, y - height, x + 5, y - height, x + 2, y - height - 5, ink);
    }
  }
}
function drawBrokenWall({ pixels, random }: FarScene, x: number, y: number, seed: number, ink: string) {
  const width = 16 + random() * 22;
  const height = 16 + random() * 22;
  const collapseFrom = width * 0.6;
  for (let i = 0; i < width; i++) {
    const top = y - height * (0.55 + 0.45 * Math.abs(Math.sin(i * 0.4 + seed)));
    pixels.rect(x + i, top + (i > collapseFrom ? (i - collapseFrom) * 1.4 : 0), 1, height * 1.4, ink);
  }
  pixels.rect(x + width * 0.24, y - height * 0.4, 4, 7, hexWithAlpha('#c8404a', 0.22));
}
/** Giáo gãy cắm nghiêng, có cái còn cờ rách. */
function drawBrokenSpear({ pixels, random, layer }: FarScene, x: number, y: number, ink: string) {
  const height = 22 + random() * 26;
  const lean = (random() - 0.5) * 12;
  const tipX = x + lean;
  const tipY = y - height;
  pixels.line(x, y, tipX, tipY, ink, layer > 1 ? 2 : 1);
  if (random() < 0.6) {
    pixels.triangle(tipX, tipY, tipX + 12, tipY + 4 + random() * 4, x + lean * 0.8, tipY + 10, ink);
  } else {
    pixels.triangle(tipX - 2, tipY, tipX + 2, tipY, x + lean * 1.1, tipY - 7, ink);
  }
}

// ---------- Hang pha lê ----------
function drawCrystals({ pixels, random, layer, color, ridgeAt }: FarScene) {
  const crystal = mixHex(color, '#7af0f0', 0.18 + layer * 0.07);
  for (let k = 0; k < 16; k++) {
    const x = random() * pixels.w;
    const growsUp = random() < 0.55;
    const y = growsUp ? ridgeAt(x) + 4 : 0;
    const height = (12 + random() * 30) * (growsUp ? -1 : 1);
    const halfWidth = 3 + random() * 4;
    const tipX = x + (random() - 0.5) * 10;
    pixels
      .triangle(x - halfWidth, y, x + halfWidth, y, tipX, y + height, hexWithAlpha(crystal, 0.85))
      .triangle(x, y, x + halfWidth, y, tipX, y + height, hexWithAlpha(mixHex(crystal, '#d8ffff', 0.3), 0.5));
  }
}

export const FAR_SCENES: Record<LandTheme, (scene: FarScene) => void> = {
  sect: drawSect,
  maple: drawMapleForest,
  ruin: drawBattlefield,
  crystal: drawCrystals,
  harbor: drawHarborHorizon,
  sea: drawSeaHorizon,
  isle: drawIsleHorizon,
};
