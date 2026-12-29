/** Trầm Thiên Cung và lòng Sò Thần: nền ngọc của cung điện, cát đáy biển, xà cừ, và mọi thứ bày trên đó. */
import { EMPTY, SOLID } from '@ctl/shared';
import type { MapDef } from '@ctl/shared';
import { hexWithAlpha, mixHex } from '../drawing/colors';
import { PixelCanvas } from '../drawing/pixel-canvas';
import {
  drawKelp,
  drawPalaceLantern,
  drawPalacePillar,
  drawSilk,
  drawSkyWindow,
  drawTrappedCloud,
  paintShellWall,
} from './abyss-decor';
import type { GroundTile } from './ground-texture';
import { placeSprite, TILE_PIXELS } from './map-canvas';
import type { MapCanvas } from './map-canvas';
import { drawBoat, drawCargo, drawCoralBush, drawWreck } from './sea-decor';

/** jade: nền cung điện. sand: đáy biển, cả chỗ mới cạn lẫn chỗ sâu nhất. nacre: trong lòng sò. */
export type AbyssGround = 'jade' | 'sand' | 'nacre';

// Vị trí theo ô, khớp với content/maps/tram-thien.ts
const SHORE = { x1: 46, y1: 20 };
const SEABED_ROW = 94;
/** Từng khoảng giữa hai tầng: [trần, sàn, từ cột, tới cột]. */
const HALLS = [
  [20, 30, 50, 126],
  [34, 46, 24, 146],
  [50, 62, 3, 122],
  [66, 78, 24, 146],
] as const;
const PILLAR_SPACING = 15;

function abyssGround({ id }: MapDef, x: number, y: number): AbyssGround {
  if (id === 'than_lau') return 'nacre';
  return y >= SEABED_ROW || (x <= SHORE.x1 && y <= SHORE.y1) ? 'sand' : 'jade';
}

// ---------- Vân đất ----------
export function paintAbyssGround(canvas: MapCanvas, tile: GroundTile) {
  GROUNDS[abyssGround(canvas.map, tile.x, tile.y)](canvas, tile);
}
const GROUNDS: Record<AbyssGround, (canvas: MapCanvas, tile: GroundTile) => void> = {
  jade: paintJadePavement,
  sand: paintSeabed,
  nacre: paintNacre,
};
const fadeByDepth = (depth: number) => Math.max(0, 1 - depth / 5);

/** Phiến ngọc lát sàn viền chỉ vàng; dưới là đá xanh ghép khối, rêu và san hô ăn dần từ khe. */
function paintJadePavement({ front, random }: MapCanvas, { x, y, left, top, depth, isSurface }: GroundTile) {
  const fade = fadeByDepth(depth);
  const seamX = left + (y % 2 ? 0 : 8);
  front
    .rect(left, top, 16, 1, hexWithAlpha('#0e1c34', 0.5 * fade + 0.15))
    .rect(seamX, top, 1, 16, hexWithAlpha('#0e1c34', 0.5 * fade + 0.15))
    .rect(seamX + 1, top + 1, 1, 14, hexWithAlpha('#a4d4dc', 0.2 * fade));
  if (!isSurface) {
    if (random() < 0.07) {
      // mảnh trời lẫn trong đá: một vũng xanh có sao
      front
        .ellipse(left + 8, top + 8, 5, 3, '#2f6cb0')
        .ellipse(left + 8, top + 7, 4, 2, '#6cb4e4')
        .pixel(left + 6, top + 7, '#ffffff')
        .pixel(left + 10, top + 8, '#e8fbff');
    }
    return;
  }
  front
    .rect(left, top, 16, 7, '#8fbcbc')
    .rect(left, top, 16, 2, '#e0f6ea')
    .rect(left, top + 5, 16, 1, '#d0a24c')
    .rect(left, top + 6, 16, 2, '#33546c');
  if (x % 2 === 0) {
    front.rect(left, top + 1, 1, 4, '#5c8c94');
  }
  if (random() < 0.24) {
    const moss = left + random() * 10;
    front.rect(moss, top, 6, 2, '#4fa884').rect(moss + 1, top + 2, 2, 3 + random() * 4, '#3a8a70');
  }
}

/** Cát mịn gợn sóng, lẫn vỏ ốc và đá cuội. */
function paintSeabed({ front, random }: MapCanvas, { left, top, depth, isSurface }: GroundTile) {
  const fade = fadeByDepth(depth);
  for (let k = 0; k < 2; k++) {
    front.rect(left + random() * 8, top + 4 + random() * 11, 5 + random() * 7, 1, hexWithAlpha('#0e1c34', 0.3 * fade));
  }
  if (isSurface) {
    front
      .rect(left, top, 16, 6, '#a89c8c')
      .rect(left, top, 16, 2, '#e4d8b8')
      .rect(left, top + 6, 16, 1, '#6a6470');
    for (let k = 0; k < 2; k++) {
      front.rect(left + random() * 10, top + 3 + random() * 2, 4 + random() * 4, 1, '#867c78');
    }
    if (random() < 0.12) {
      const x = left + 3 + random() * 9;
      front.rect(x, top - 1, 3, 2, '#ffd8c4').pixel(x + 1, top - 2, '#ffffff');
    }
  } else if (random() < 0.12) {
    front.ellipse(left + 5 + random() * 6, top + 8, 3, 2, hexWithAlpha('#7a8aa4', 0.6));
  }
}

/** Xà cừ: bóng loáng, ánh hồng ánh lam đổi theo từng ô. */
function paintNacre({ front, random }: MapCanvas, { x, y, left, top, depth, isSurface }: GroundTile) {
  const sheen = ['#f0b8d8', '#a8d8f0', '#c8bcf8', '#b0f0dc'][(x + y * 2) % 4];
  const body = mixHex(mixHex('#6a6a9c', sheen, 0.34), '#1c2044', Math.min(0.85, depth * 0.24));
  front.rect(left, top, 16, 16, body);
  for (let k = 0; k < 3; k++) {
    front.rect(
      left + random() * 6,
      top + random() * 15,
      6 + random() * 9,
      1,
      mixHex(body, k ? '#141838' : '#ffffff', 0.2),
    );
  }
  if (isSurface) {
    front
      .rect(left, top, 16, 6, mixHex('#c8c4e4', sheen, 0.45))
      .rect(left, top, 16, 2, '#fdf6ff')
      .rect(left, top + 6, 16, 1, '#4a4a78')
      .rect(left + ((x * 7) % 12), top + 3, 4, 1, '#ffffff');
  }
}

// ---------- Cảnh ----------
export function decorateAbyss(canvas: MapCanvas) {
  if (canvas.map.id === 'than_lau') return decorateShell(canvas);
  for (const [ceiling, floor, from, to] of HALLS) {
    furnishHall(canvas, ceiling, floor, from, to);
  }
  anchorFleet(canvas);
  growReef(canvas);
  hangClouds(canvas);
}

const put = (layer: PixelCanvas, sprite: PixelCanvas, x: number, y: number, sink = 2) =>
  placeSprite(layer, sprite, x * TILE_PIXELS + 8, y * TILE_PIXELS, sink);
const isOpen = (canvas: MapCanvas, x: number, y: number) => canvas.tile(x, y) !== SOLID;

/** Một tầng cung điện: hàng cột đều nhau, giữa hai cột là song cửa hay lụa, đèn lồng treo dưới trần. */
function furnishHall(canvas: MapCanvas, ceiling: number, floor: number, from: number, to: number) {
  const { back, random } = canvas;
  const height = (floor - ceiling) * TILE_PIXELS;
  for (let x = from; x <= to; x += PILLAR_SPACING) {
    const hasFloor = canvas.tile(x, floor) === SOLID && canvas.tile(x, ceiling - 1) === SOLID;
    const middle = x + PILLAR_SPACING / 2;
    const index = Math.floor(x / PILLAR_SPACING) + floor;
    if (hasFloor && isOpen(canvas, x, floor - 2)) {
      put(back, drawPalacePillar(height + 4, index), x, floor, 2);
    }
    if (canvas.tile(Math.round(middle), ceiling - 1) !== SOLID) continue;
    if (index % 3 === 0) {
      put(back, drawSkyWindow(84, 62, index), middle, floor - 4, 0);
    } else if (index % 3 === 1) {
      hang(back, drawSilk(60 + random() * 40, index), middle - 3, ceiling);
      hang(back, drawSilk(50 + random() * 40, index + 1), middle + 3, ceiling);
    }
    hang(back, drawPalaceLantern(10 + random() * 26), x + 4, ceiling);
  }
}
const hang = ({ context }: PixelCanvas, sprite: PixelCanvas, x: number, ceiling: number) =>
  context.drawImage(sprite.canvas, Math.round(x * TILE_PIXELS + 8 - sprite.w / 2), ceiling * TILE_PIXELS);

/** Đoàn thuyền ba trăm năm trước, đậu thành hàng dưới đáy: hàng xa mờ, hàng gần rõ. */
function anchorFleet({ back, random }: MapCanvas) {
  const floor = SEABED_ROW;
  for (const { alpha, sink, spacing } of [
    { alpha: 0.35, sink: -22, spacing: 9 },
    { alpha: 0.62, sink: -8, spacing: 13 },
  ]) {
    back.context.globalAlpha = alpha;
    for (let x = 6; x < 146; x += spacing) {
      put(back, drawBoat(74 + random() * 34, x), x + random() * 3, floor, sink);
    }
  }
  back.context.globalAlpha = 1;
  for (const x of [24, 64, 118]) {
    put(back, drawWreck(130, 62, x), x, floor, 6);
  }
}

/** San hô, rong và hòm hàng mọc trên mọi mặt sàn. */
function growReef(canvas: MapCanvas) {
  const { front, back, random, map } = canvas;
  for (let x = 4; x < map.tiles.w - 3; x += 3 + Math.floor(random() * 5)) {
    if (canvas.isBusy(x, 2)) continue;
    for (let y = 14; y < map.tiles.h; y++) {
      if (isOpen(canvas, x, y) || canvas.tile(x, y - 1) !== EMPTY || random() < 0.45) continue;
      const roll = random();
      if (roll < 0.42) {
        put(random() < 0.5 ? front : back, drawKelp(34 + random() * 46, x + y), x, y);
      } else if (roll < 0.92) {
        put(front, drawCoralBush(x + y), x, y, 3);
      } else if (y >= SEABED_ROW) {
        put(front, drawCargo(x), x, y, 3);
      }
    }
  }
}

function hangClouds(canvas: MapCanvas) {
  const { back, random, map } = canvas;
  for (let y = 18; y < SEABED_ROW - 1; y++) {
    for (let x = 6; x < map.tiles.w - 6; x += 5 + Math.floor(random() * 9)) {
      const isUnderCeiling = [-2, 0, 2].every(
        offset => canvas.tile(x + offset, y) === SOLID && canvas.tile(x + offset, y + 1) === EMPTY,
      );
      if (isUnderCeiling) {
        hang(back, drawTrappedCloud(60 + random() * 70, x + y), x, y + 1);
      }
    }
  }
}

function decorateShell(canvas: MapCanvas) {
  const { back, front, map, random } = canvas;
  const floor = map.arena!.y;
  paintShellWall(back, map.tiles.w * TILE_PIXELS, floor * TILE_PIXELS);
  for (let x = 5; x < map.tiles.w - 4; x += 6 + Math.floor(random() * 6)) {
    if (!canvas.isBusy(x, 2)) {
      put(front, drawPearlHeap(random() < 0.3), x, floor, 3);
    }
  }
}

/** Vài viên ngọc trai lăn lóc, có viên to bằng cái mâm. */
function drawPearlHeap(isBig: boolean): PixelCanvas {
  const pearls = new PixelCanvas(40, 26);
  const sizes = isBig ? [9, 4, 3] : [4, 3, 2];
  sizes.forEach((size, index) => {
    const x = 14 + index * 10;
    pearls
      .ellipse(x, 25 - size, size, size, '#8a88b8')
      .ellipse(x - 1, 24 - size, size - 1, size - 1, '#d8d0ec')
      .ellipse(x - size * 0.3, 24 - size * 1.4, size * 0.4, size * 0.4, '#ffffff');
  });
  return pearls.outline('#20204a');
}
