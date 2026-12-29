import { hexWithAlpha } from '../drawing/colors';
import { paintAbyssGround } from './abyss';
import { paintIsleGround } from './isle';
import type { MapCanvas } from './map-canvas';
import { paintPaddy } from './memory-field';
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
  harbor: paintBeachSand,
  sea: paintStarRock,
  isle: paintIsleGround,
  abyss: paintAbyssGround,
  memory: paintPaddy,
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

const SHELL_COLORS = ['#fff4e0', '#f4b8a0', '#e8d0ff'];

/** Bãi cát: vệt nước để lại từng lớp, vỏ ốc và sỏi. */
function paintBeachSand({ front, random }: MapCanvas, { left, top, depth, isSurface }: GroundTile) {
  const fade = fadeByDepth(depth);
  for (let k = 0; k < 2; k++) {
    front.rect(left + random() * 8, top + 3 + random() * 12, 5 + random() * 6, 1, hexWithAlpha('#7a6048', 0.45 * fade));
  }
  if (isSurface && random() < 0.2) {
    const x = left + 2 + random() * 10;
    front.rect(x, top - 1, 3, 2, SHELL_COLORS[Math.floor(random() * 3)]).pixel(x + 1, top - 2, '#ffffff');
  } else if (!isSurface && random() < 0.16) {
    const x = left + 4 + random() * 7;
    const y = top + 5 + random() * 6;
    front.ellipse(x, y, 3, 2, hexWithAlpha('#77706c', 0.9)).rect(x - 2, y - 2, 3, 1, hexWithAlpha('#b4aca4', 0.8));
  }
}

/** Đá sao vỡ: tảng góc cạnh, khe nứt còn sáng, mặt trên phủ cát ướt. */
function paintStarRock({ front, random }: MapCanvas, { left, top, depth, isSurface }: GroundTile) {
  const fade = fadeByDepth(depth);
  if (!isSurface && random() < 0.24) {
    const facet = hexWithAlpha(random() < 0.6 ? '#8ea2d8' : '#1c2240', 0.3 * fade + 0.05);
    const tip = random() * 14;
    front.triangle(left - 4 + tip, top + 15, left + 15, top + 6 + random() * 8, left + tip, top + 1, facet);
  }
  if (random() < 0.13) {
    const bend = top + 4 + random() * 8;
    const glow = hexWithAlpha('#7ff2ff', 0.62 * fade + 0.1);
    front
      .line(left + 1, top + random() * 14, left + 8, bend, glow)
      .line(left + 8, bend, left + 15, top + random() * 14, glow);
  }
  if (isSurface && random() < 0.16) {
    const starX = left + 3 + random() * 9;
    front.rect(starX - 1, top + 1, 4, 1, '#f08a5c').rect(starX, top, 2, 3, '#f8a878');
  }
}
