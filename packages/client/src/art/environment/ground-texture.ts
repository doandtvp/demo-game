import { hexWithAlpha } from '../drawing/colors';
import type { MapCanvas } from './map-canvas';
import type { LandTheme } from './palettes';

/** Một ô đất đang tô: x, y theo ô, left và top theo điểm ảnh, depth là số ô đất phía trên. */
export interface GroundTile {
  x: number;
  y: number;
  left: number;
  top: number;
  depth: number;
  isSurface: boolean;
}

/** Vân đất riêng từng vùng, phủ lên ô đất đã tô nền. */
export function paintLandTexture(canvas: MapCanvas, land: LandTheme, tile: GroundTile) {
  TEXTURES[land](canvas, tile);
}

const TEXTURES: Record<LandTheme, (canvas: MapCanvas, tile: GroundTile) => void> = {
  sect: paintStoneBlocks,
  maple: paintFallenLeaves,
  ruin: paintGraveSoil,
  crystal: paintCrystalVeins,
};

/** Càng xuống sâu vân càng mờ. */
const fadeByDepth = (depth: number) => Math.max(0, 1 - depth / 5);

function paintStoneBlocks({ front, random }: MapCanvas, { x, y, left, top, depth, isSurface }: GroundTile) {
  const fade = fadeByDepth(depth);
  const seamX = left + (y % 2 ? 0 : 8);
  const seam = hexWithAlpha('#4a5460', 0.5 * fade + 0.12);
  front
    .rect(left, top, 16, 1, seam)
    .rect(seamX, top, 1, 16, seam)
    .rect(left, top + 1, 16, 1, hexWithAlpha('#dfe6e6', 0.32 * fade))
    .rect(seamX + 1, top + 1, 1, 14, hexWithAlpha('#dfe6e6', 0.2 * fade));
  if (!isSurface) return;
  front
    .rect(left, top, 16, 6, '#c6ccc2')
    .rect(left, top, 16, 2, '#f4f6ea')
    .rect(left, top + 5, 16, 1, '#7c868c');
  if (x % 3 === 0) {
    front.rect(left, top + 1, 1, 4, '#98a0a0');
  }
  if (random() < 0.22) {
    front.rect(left + random() * 10, top, 5, 1, '#8ab86a').rect(left + random() * 12, top - 2, 1, 2, '#8ab86a');
  }
}

const LEAF_COLORS = ['#ffb45a', '#ff7a3c', '#d8402c', '#8c2028'];

function paintFallenLeaves({ front, random }: MapCanvas, { left, top, isSurface }: GroundTile) {
  if (isSurface) {
    for (let i = 0; i < 5; i++) {
      front.rect(left + random() * 14, top + random() * 3, 2, 1, LEAF_COLORS[Math.floor(random() * 4)]);
    }
  } else if (random() < 0.2) {
    front.line(left, top + random() * 14, left + 15, top + random() * 14, hexWithAlpha('#2a1618', 0.6), 2);
  }
}

/** Đất chôn xương: sọ, xương ống và vệt máu cũ. */
function paintGraveSoil({ front, palette, random }: MapCanvas, { left, top, depth, isSurface }: GroundTile) {
  if (isSurface) {
    front.rect(left, top, 16, 1, palette.topLight);
    if (random() < 0.3) {
      front.rect(left + random() * 10, top + 3, 5, 1, '#3a3230');
    }
  } else if (random() < 0.07) {
    front
      .ellipse(left + 7, top + 7, 4, 3, '#a89a84')
      .pixel(left + 5, top + 7, '#2a2228')
      .pixel(left + 9, top + 7, '#2a2228')
      .rect(left + 5, top + 10, 5, 2, '#8a7c6a');
  } else if (random() < 0.08) {
    front.line(left + 2, top + 5, left + 13, top + 10, '#9c8e78', 2);
  }
  if (depth < 2 && random() < 0.05) {
    front.rect(left + 4, top + (isSurface ? 0 : 2), 7, 2, '#7a1c2c');
  }
}

function paintCrystalVeins({ front, random }: MapCanvas, { left, top, depth }: GroundTile) {
  if (random() < 0.12) {
    const color = hexWithAlpha('#5ae0e8', 0.35 * fadeByDepth(depth) + 0.1);
    front.line(left + 1, top + random() * 14, left + 14, top + random() * 14, color);
  }
  if (depth > 0 && random() < 0.06) {
    front
      .rect(left + 3, top + 8, 5, 2, '#2f7f92')
      .rect(left + 6, top + 6, 4, 2, '#4cc8dc')
      .pixel(left + 8, top + 6, '#d0ffff')
      .rect(left + 9, top + 4, 3, 2, '#2f7f92');
  }
}
