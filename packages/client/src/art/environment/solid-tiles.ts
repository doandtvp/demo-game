import { SOLID } from '@ctl/shared';
import { mixHex } from '../drawing/colors';
import { paintLandTexture } from './ground-texture';
import { isleGround } from './isle';
import { TILE_PIXELS } from './map-canvas';
import type { MapCanvas } from './map-canvas';

/** Sâu quá chừng này ô thì đất tối hẳn. */
const MAX_DEPTH = 5;
const FLOWER_COLORS = ['#fff', '#ffd24a', '#ff9cb4', '#b8a4ff'];

/** Vẽ một ô đất đặc: càng sâu càng tối, có cỏ ở mặt trên và nhũ đá ở mặt dưới. */
export function paintSolidTile(canvas: MapCanvas, x: number, y: number) {
  const { front, palette, map, land } = canvas;
  const left = x * TILE_PIXELS;
  const top = y * TILE_PIXELS;
  const isSurface = canvas.tile(x, y - 1) !== SOLID;
  const isCeiling = y + 1 < map.tiles.h && canvas.tile(x, y + 1) !== SOLID;
  const depth = depthOf(canvas, x, y);
  paintSoil(canvas, left, top, depth);
  if (x > 0 && canvas.tile(x - 1, y) !== SOLID) {
    front.rect(left, top, 2, 16, palette.dirtDark).rect(left + 2, top, 1, 16, palette.dirtLight);
  }
  if (x < map.tiles.w - 1 && canvas.tile(x + 1, y) !== SOLID) {
    front.rect(left + 14, top, 2, 16, palette.dirtDark);
  }
  if (isCeiling) {
    front.rect(left, top + 13, 16, 3, palette.dirtDark);
  }
  if (land) {
    paintLandTexture(canvas, land, { x, y, left, top, depth, isSurface });
  }
  if (isSurface && land !== 'sect' && !isPaved(canvas, x, y)) {
    paintSurface(canvas, left, top);
  }
  if (isCeiling) {
    paintCeiling(canvas, left, top);
  }
}

/** Ván thuyền, vách thịt, sân đá và nền cung điện đã tự tô mặt trên, không có cỏ mọc. */
const isPaved = ({ map, land }: MapCanvas, x: number, y: number) =>
  land === 'abyss' || (land === 'isle' && isleGround(map, x, y) !== 'moss');

function depthOf(canvas: MapCanvas, x: number, y: number) {
  let depth = 0;
  while (depth < MAX_DEPTH && canvas.tile(x, y - 1 - depth) === SOLID) {
    depth++;
  }
  return depth;
}

function paintSoil({ front, palette, random }: MapCanvas, left: number, top: number, depth: number) {
  const darkness = depth / MAX_DEPTH;
  front.rect(left, top, 16, 16, mixHex(palette.dirt, palette.dirtDark, Math.min(1, darkness)));
  for (let k = 0; k < 3; k++) {
    const color = random() < 0.5 ? palette.dirtLight : palette.dirtDark;
    front.rect(
      left + random() * 12,
      top + random() * 13,
      2 + random() * 3,
      1 + random() * 2,
      mixHex(color, palette.dirtDark, Math.min(0.8, darkness)),
    );
  }
}

function paintSurface(canvas: MapCanvas, left: number, top: number) {
  const { front, palette, random } = canvas;
  front.rect(left, top, 16, 5, palette.top).rect(left, top, 16, 2, palette.topLight);
  for (let i = 0; i < 16; i += 3) {
    front.rect(left + i, top + 5, 2, random() * 4, palette.top);
  }
  if (canvas.isGrassy) {
    paintGrass(canvas, left, top);
  } else if (canvas.land !== 'harbor' && random() < 0.16) {
    paintRockSpike(canvas, left, top);
  }
}

function paintGrass({ front, palette, random }: MapCanvas, left: number, top: number) {
  for (let i = 0; i < 4; i++) {
    if (random() < 0.6) {
      const x = left + random() * 15;
      const height = 2 + random() * 4;
      front.rect(x, top - height, 1, height, random() < 0.5 ? palette.top : palette.topLight);
    }
  }
  if (random() < 0.12) {
    const x = left + random() * 14;
    const color = FLOWER_COLORS[Math.floor(random() * 4)];
    front
      .rect(x, top - 5, 1, 5, palette.top)
      .rect(x - 1, top - 6, 3, 1, color)
      .rect(x, top - 7, 1, 3, color);
  }
}

const hasCrystals = ({ map, land }: MapCanvas) => map.theme === 'cave' || land === 'crystal';

function paintRockSpike(canvas: MapCanvas, left: number, top: number) {
  const { front, palette, random } = canvas;
  const height = 4 + random() * 8;
  front.triangle(left + 3, top, left + 11, top, left + 6, top - height, palette.dirtLight);
  if (hasCrystals(canvas) && random() < 0.5) {
    front
      .triangle(left + 8, top, left + 13, top, left + 11, top - height * 1.2, '#6a8ae0')
      .rect(left + 11, top - height * 0.8, 1, height * 0.5, '#c8dcff');
  }
}

/** Nhũ đá rủ xuống trong hang, rễ đất rủ xuống dưới đảo mây. */
function paintCeiling(canvas: MapCanvas, left: number, top: number) {
  const { front, palette, random, map } = canvas;
  const bottom = top + 15;
  if (hasCrystals(canvas) && random() < 0.35) {
    const length = 6 + random() * 14;
    front.triangle(left + 3, bottom, left + 12, bottom, left + 7, bottom + length, palette.dirtDark);
  }
  if (map.theme === 'clouds') {
    for (let i = 0; i < 2; i++) {
      const length = 8 + random() * 24;
      const x = left + i * 6;
      front.triangle(x, bottom, left + 8 + i * 5, bottom, x + 4, bottom + length, palette.dirtDark);
    }
  }
}
