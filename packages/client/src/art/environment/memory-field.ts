/** Thửa ruộng trong ký ức: một đêm trăng mười sáu năm trước, mọi thứ hơi nhòe và ngả xanh. */
import { SOLID } from '@ctl/shared';
import { hexWithAlpha, mixHex } from '../drawing/colors';
import { seededRandom } from '../drawing/math';
import { PixelCanvas } from '../drawing/pixel-canvas';
import type { FarScene } from './far-scenery';
import type { GroundTile } from './ground-texture';
import { placeSprite, TILE_PIXELS } from './map-canvas';
import type { MapCanvas } from './map-canvas';

const RICE = ['#4c7a68', '#6c9c78', '#a8c088', '#d8dc9c'];
const INK = '#141a30';

/** Bùn ruộng: mặt nước mỏng giữa hai bờ đất, soi trăng. */
export function paintPaddy({ front, random }: MapCanvas, { x, left, top, depth, isSurface }: GroundTile) {
  if (random() < 0.3) {
    front.rect(
      left + random() * 9,
      top + 6 + random() * 8,
      6,
      1,
      hexWithAlpha('#8a90b0', Math.max(0, 0.3 - depth * 0.08)),
    );
  }
  if (!isSurface || x % 9 > 5) return;
  front
    .rect(left, top + 1, 16, 4, '#3a5480')
    .rect(left, top + 1, 16, 1, '#7a9cc8')
    .rect(left + random() * 8, top + 2, 6, 1, '#c8dcf0');
}

/** Hàng lúa trĩu bông, đứng trước hoặc sau người. */
function drawRiceRow(width: number, height: number, seed: number): PixelCanvas {
  const pixels = new PixelCanvas(width, height);
  const random = seededRandom(seed * 19 + 3);
  for (let x = 2; x < width - 2; x += 2) {
    const length = height * (0.62 + random() * 0.36);
    const lean = (random() - 0.4) * 7;
    const color = RICE[Math.floor(random() * 3)];
    pixels.line(x, height, x + lean, height - length, color);
    if (random() < 0.6) {
      const tipX = x + lean;
      const tipY = height - length;
      for (let grain = 0; grain < 5; grain++) {
        pixels.rect(tipX + grain * 0.9, tipY + grain * grain * 0.4, 2, 1, grain % 2 ? RICE[3] : RICE[2]);
      }
    }
  }
  return pixels;
}

/** Bù nhìn rơm đội nón, một tay gãy. */
function drawScarecrow(): PixelCanvas {
  const pixels = new PixelCanvas(44, 58);
  return pixels
    .rect(21, 18, 2, 40, '#5a4a50')
    .rect(6, 26, 32, 2, '#5a4a50')
    .triangle(12, 26, 32, 26, 22, 44, '#6a6c8c')
    .rect(8, 25, 28, 6, '#7a7c9c')
    .rect(34, 30, 2, 7, '#c8b888')
    .ellipse(22, 17, 5, 5, '#c8b888')
    .rect(19, 17, 2, 1, INK)
    .rect(23, 17, 2, 1, INK)
    .triangle(9, 14, 35, 14, 22, 5, '#a89868')
    .rect(9, 13, 26, 2, '#7a6c50')
    .outline(INK);
}

/** Chòi canh ruộng lợp rạ, trong có ngọn đèn dầu. */
function drawFieldHut(): PixelCanvas {
  const pixels = new PixelCanvas(92, 72);
  for (const x of [18, 70]) {
    pixels.rect(x, 30, 4, 42, '#4c4450').rect(x, 30, 1, 42, '#7a6c74');
  }
  pixels
    .rect(16, 50, 60, 4, '#5c5058')
    .rect(16, 50, 60, 1, '#8c7c80')
    .rect(26, 34, 40, 16, '#3a3850')
    .rect(40, 38, 10, 10, '#e8a850')
    .rect(42, 40, 6, 7, '#ffe49c')
    .ellipse(45, 43, 18, 13, 'rgba(255,210,120,.16)');
  for (let row = 0; row < 22; row++) {
    const half = 14 + row * 1.35;
    pixels.rect(46 - half, 9 + row, half * 2, 1, row % 4 === 3 ? '#6c6450' : mixHex('#b4a474', '#6c6450', row / 26));
  }
  return pixels.outline(INK);
}

export function decorateMemory(canvas: MapCanvas) {
  const { back, front, random, map } = canvas;
  const floor = canvas.groundRow(1);
  const put = (layer: PixelCanvas, sprite: PixelCanvas, x: number, sink = 2) =>
    placeSprite(layer, sprite, x * TILE_PIXELS, floor * TILE_PIXELS, sink);
  back.context.globalAlpha = 0.62;
  for (let x = 1; x < map.tiles.w; x += 3) {
    put(back, drawRiceRow(56, 30 + random() * 12, x), x, 4);
  }
  back.context.globalAlpha = 1;
  put(back, drawFieldHut(), 10.5);
  put(back, drawScarecrow(), 49);
  for (let x = 2; x < map.tiles.w; x += 3 + Math.floor(random() * 3)) {
    // chỗ đứa trẻ nằm thì lúa đã rạp xuống
    if (Math.abs(x - 30) < 4 || canvas.tile(x, floor) !== SOLID) continue;
    put(front, drawRiceRow(36, 15 + random() * 9, x + 100), x, 3);
  }
}

/** Làng xa dưới trăng: mái nhà thấp, một hai ô cửa còn đèn. */
export function drawSleepingVillage({ pixels, random, layer, color, ridgeAt }: FarScene) {
  if (layer === 0) return;
  const wall = hexWithAlpha(mixHex(color, '#0c1024', 0.35), 0.95);
  for (let k = 0; k < 5; k++) {
    const x = 60 + k * 150 + random() * 60;
    const width = 14 + layer * 8 + random() * 8;
    const y = ridgeAt(x) + 5;
    pixels
      .rect(x - width / 2, y - width * 0.42, width, width * 0.5, wall)
      .triangle(x - width * 0.75, y - width * 0.4, x + width * 0.75, y - width * 0.4, x, y - width * 0.85, wall);
    if (random() < 0.5) {
      pixels.rect(x - 2, y - width * 0.3, 3, 3, '#ffd890');
    }
  }
}
