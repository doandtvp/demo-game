/** Bày cảnh cho Dạ Minh Đảo, sân hải đăng, và ba cảnh của trận Ngư Tinh: mũi thuyền, bụng cá, đỉnh hải đăng. */
import { SOLID } from '@ctl/shared';
import type { MapDef } from '@ctl/shared';
import { hexWithAlpha, mixHex } from '../drawing/colors';
import type { GroundTile } from './ground-texture';
import {
  drawBow,
  drawGrassCurtain,
  drawLighthouse,
  drawMedicineTable,
  drawMushrooms,
  drawRib,
  drawSleeper,
} from './isle-decor';
import { placeSprite, TILE_PIXELS } from './map-canvas';
import type { MapCanvas } from './map-canvas';
import { drawBoat, drawBrokenMast, drawCargo, drawNetRack, drawWreck } from './sea-decor';

/** moss: đất rừng. deck: ván thuyền. flesh: vách thịt trong bụng cá. yard: sân đá quanh hải đăng. */
export type IsleGround = 'moss' | 'deck' | 'flesh' | 'yard';

// Vị trí theo ô, khớp với content/maps/ngu-tinh.ts và da-minh.ts
const DECK_END = 43;
/** Khoang bụng cá, chưa kể vách. */
const BELLY = { x0: 72, x1: 118, top: 12, floor: 26 };
const YARD_START = 140;
const LIGHTHOUSE_ROW = 16;

export function isleGround({ id }: MapDef, x: number, y: number): IsleGround {
  if (id === 'giu_den_bien') return 'yard';
  if (id === 'ngu_tinh') return x <= DECK_END ? 'deck' : x < YARD_START ? 'flesh' : 'yard';
  return y < LIGHTHOUSE_ROW + 4 ? 'yard' : 'moss';
}

// ---------- Vân đất ----------
export function paintIsleGround(canvas: MapCanvas, tile: GroundTile) {
  GROUNDS[isleGround(canvas.map, tile.x, tile.y)](canvas, tile);
}
const GROUNDS: Record<IsleGround, (canvas: MapCanvas, tile: GroundTile) => void> = {
  moss: paintGlowingRoots,
  deck: paintDeck,
  flesh: paintFlesh,
  yard: paintYardStone,
};

/** Rễ cây còn sáng chạy trong đất, gần mặt đất thì nhiều. */
function paintGlowingRoots({ front, random }: MapCanvas, { left, top, depth }: GroundTile) {
  const fade = Math.max(0, 1 - depth / 5);
  if (random() < 0.12) {
    const bend = top + 3 + random() * 9;
    const glow = hexWithAlpha('#7af0c8', 0.5 * fade + 0.08);
    front
      .line(left, top + random() * 14, left + 7, bend, glow)
      .line(left + 7, bend, left + 15, top + random() * 14, glow);
  } else if (random() < 0.14) {
    front.ellipse(left + 5 + random() * 6, top + 6 + random() * 5, 3, 2, hexWithAlpha('#8a86a4', 0.5));
  }
}

function paintDeck({ front, random }: MapCanvas, { x, y, left, top, depth, isSurface }: GroundTile) {
  const wood = mixHex('#7a5c4a', '#2c2230', Math.min(0.72, depth * 0.17));
  front
    .rect(left, top, 16, 16, wood)
    .rect(left, top + 7, 16, 1, mixHex(wood, '#17111c', 0.5))
    .rect(left, top + 15, 16, 1, mixHex(wood, '#17111c', 0.6))
    .rect(left, top + 8, 16, 1, mixHex(wood, '#ffffff', 0.12))
    .rect(left + ((x * 7 + y * 5) % 15), top + 1, 1, 6, mixHex(wood, '#17111c', 0.5));
  if (random() < 0.16) {
    front.rect(left + random() * 9, top + 10 + random() * 3, 5, 1, mixHex(wood, '#2f7a5c', 0.5));
  }
  if (isSurface) {
    front
      .rect(left, top, 16, 4, '#a27e62')
      .rect(left, top, 16, 1, '#d6b088')
      .rect(left, top + 4, 16, 1, '#4a343a');
  }
}

/** Vách thịt: thớ hồng sẫm, mạch máu, mặt trên ướt bóng. */
function paintFlesh({ front, random }: MapCanvas, { x, y, left, top, isSurface }: GroundTile) {
  const isRoof = y < BELLY.top;
  // cách mặt trong của khoang bao xa: càng sâu trong vách càng tối
  const fromSide = Math.max(BELLY.x0 - 1 - x, x - BELLY.x1 - 1);
  const inward = Math.max(isRoof ? BELLY.top - 1 - y : y < BELLY.floor ? 0 : y - BELLY.floor, fromSide);
  const flesh = mixHex('#a84a5c', '#3c1428', Math.min(0.9, inward * 0.2));
  front.rect(left, top, 16, 16, flesh);
  for (let k = 0; k < 3; k++) {
    const line = top + random() * 15;
    front.rect(left + random() * 6, line, 6 + random() * 8, 1, mixHex(flesh, k ? '#24081c' : '#f4a0a0', 0.24));
  }
  if (random() < 0.12) {
    front.line(left, top + random() * 14, left + 15, top + random() * 14, hexWithAlpha('#e0485c', 0.6), 2);
  }
  if (isSurface) {
    front
      .rect(left, top, 16, 5, '#c8606c')
      .rect(left, top, 16, 2, '#f4a8a4')
      .rect(left + ((x * 5) % 11), top + 1, 3, 1, '#ffe0d8');
  }
  if (y === BELLY.top - 1 && fromSide < 0 && random() < 0.5) {
    const length = 6 + random() * 16;
    front.triangle(left + 2, top + 15, left + 12, top + 15, left + 7, top + 15 + length, '#8a3448');
  }
}

function paintYardStone({ front, random }: MapCanvas, { x, y, left, top, depth, isSurface }: GroundTile) {
  const seamX = left + (y % 2 ? 0 : 8);
  const seam = hexWithAlpha('#1c1c38', Math.max(0.2, 0.6 - depth * 0.1));
  front.rect(left, top + 15, 16, 1, seam).rect(seamX, top, 1, 16, seam);
  front.rect(seamX + 1, top, 1, 15, hexWithAlpha('#c8cce4', Math.max(0, 0.2 - depth * 0.04)));
  if (!isSurface) return;
  front
    .rect(left, top, 16, 5, '#8a90ac')
    .rect(left, top, 16, 2, '#ccd2e4')
    .rect(left, top + 5, 16, 1, '#3a3a58');
  if (x % 4 === 0) {
    front.rect(left, top + 1, 1, 4, '#5c6080');
  }
  if (random() < 0.16) {
    front.rect(left + random() * 10, top, 5, 1, '#6ab890');
  }
}

// ---------- Cảnh ----------
export function decorateIsle(canvas: MapCanvas) {
  if (canvas.map.id === 'da_minh') return decorateIsland(canvas);
  if (canvas.map.id === 'giu_den_bien') return decorateLampYard(canvas);
  decorateFishBattle(canvas);
}

const put = (layer: MapCanvas['back'], sprite: MapCanvas['back'], x: number, y: number, sink = 2) =>
  placeSprite(layer, sprite, x * TILE_PIXELS + 8, y * TILE_PIXELS, sink);

/** Trụ đá tự nhiên chống giữa hai tầng: loe ra ở đầu và chân, đứng mờ phía sau. */
function paintRockArch({ back, random }: MapCanvas, column: number, top: number, bottom: number) {
  const height = (bottom - top) * TILE_PIXELS;
  const centerX = column * TILE_PIXELS;
  const width = 20 + random() * 14;
  for (let y = 0; y < height; y += 2) {
    const share = y / height;
    const flare = Math.max(0, 0.2 - share) * 260 + Math.max(0, share - 0.8) * 200;
    const half = width + flare + Math.sin(y * 0.09 + column) * 3;
    const x = centerX + Math.sin(y * 0.03 + column) * 5;
    back
      .rect(x - half, top * TILE_PIXELS + y, half * 2, 2, '#2f2d4e')
      .rect(x - half, top * TILE_PIXELS + y, half * 0.6, 2, '#413e64')
      .rect(x - half, top * TILE_PIXELS + y, 2, 2, '#6a6890');
  }
}
/** Vách đá kín phía sau một vùng chữ nhật, thỉnh thoảng có vệt nước và rễ sáng. */
function paintRockWall({ back, random }: MapCanvas, x0: number, x1: number, y0: number, y1: number, color: string) {
  back.rect(x0 * TILE_PIXELS, y0 * TILE_PIXELS, (x1 - x0 + 1) * TILE_PIXELS, (y1 - y0 + 1) * TILE_PIXELS, color);
  for (let k = 0; k < (x1 - x0) * (y1 - y0) * 0.5; k++) {
    const x = (x0 + random() * (x1 - x0)) * TILE_PIXELS;
    const y = (y0 + random() * (y1 - y0)) * TILE_PIXELS;
    const tone = random() < 0.5 ? mixHex(color, '#8a86b8', 0.2) : mixHex(color, '#0a0818', 0.4);
    back.rect(x, y, 6 + random() * 14, 2 + random() * 3, tone);
  }
}
/** Thân cây lớn mờ phía sau rừng sâu. */
function paintDeepTrunks({ back, random }: MapCanvas, x0: number, x1: number, top: number, bottom: number) {
  for (let x = x0; x < x1; x += 3 + random() * 3) {
    const width = 8 + random() * 12;
    const tone = mixHex('#1a2a44', '#2c4660', random());
    const left = x * TILE_PIXELS;
    back
      .rect(left, top * TILE_PIXELS, width, (bottom - top) * TILE_PIXELS, tone)
      .rect(left, top * TILE_PIXELS, 2, (bottom - top) * TILE_PIXELS, mixHex(tone, '#8ae0d0', 0.24))
      .triangle(
        left - width * 0.6,
        bottom * TILE_PIXELS,
        left + width * 1.6,
        bottom * TILE_PIXELS,
        left + width / 2,
        (bottom - 1.6) * TILE_PIXELS,
        tone,
      );
  }
}

/** Trụ chống giữa hai tầng: [cột, dưới trần nào, trên sàn nào]. Đầu trụ loe rộng nên phải lùi vào năm ô kể từ mép trần. */
const ARCHES: [column: number, top: number, bottom: number][] = [
  [20, 82, 94],
  [47, 82, 94],
  [84, 82, 94],
  [114, 82, 94],
  [28, 66, 78],
  [54, 66, 78],
  [86, 66, 78],
  [116, 66, 78],
  [40, 34, 46],
  [53, 20, 30],
  [86, 20, 30],
];
/** Cây phát sáng: [cột, sàn]. Rừng sâu thì dày, càng lên cao càng thưa. */
const GLOW_TREES: [column: number, floor: number][] = [
  ...([28, 45, 59, 70, 88, 100, 116] as const).map((x): [number, number] => [x, 78]),
  ...([27, 48, 55, 60, 71, 76, 86, 91, 102, 107, 118] as const).map((x): [number, number] => [x, 62]),
  ...([40, 60, 82, 98] as const).map((x): [number, number] => [x, 30]),
];
const PALMS = [10, 28.5, 62, 98, 122, 136];
/** Chiếu người ngủ xếp hai bên chỗ Thẩm Sương ngồi. */
const SLEEPERS = [28, 31.5, 35, 38.5, 48, 51.5, 63, 66.5, 70, 76, 79.5, 96, 99.5, 103];
const CAVE = { x0: 22, x1: 108, y0: 34, y1: 45 };
const DEEP_FOREST = { x0: 22, x1: 122, y0: 50, y1: 61 };

function decorateIsland(canvas: MapCanvas) {
  const { back, front, random, map } = canvas;
  paintRockWall(canvas, CAVE.x0, CAVE.x1, CAVE.y0, CAVE.y1, '#231f3e');
  paintRockWall(canvas, DEEP_FOREST.x0, DEEP_FOREST.x1, DEEP_FOREST.y0, DEEP_FOREST.y1, '#131c34');
  paintDeepTrunks(canvas, DEEP_FOREST.x0 + 1, DEEP_FOREST.x1 - 1, DEEP_FOREST.y0, DEEP_FOREST.y1 + 1);
  for (const [column, top, bottom] of ARCHES) {
    paintRockArch(canvas, column, top, bottom);
  }
  // bến: thuyền kéo lên bãi, lưới phơi, cọc của Cả Lộc
  put(back, drawBoat(112, 1), 11, 94, 4);
  put(back, drawBoat(96, 0), 29, 94, 4);
  put(front, drawNetRack(60, 3), 21, 94);
  put(front, drawCargo(2), 26.5, 94);
  put(back, drawWreck(150, 58, 3), 126, 94, 8);
  put(back, drawBrokenMast(150, 1), 121, 94, 0);
  put(front, drawCargo(5), 119, 94);
  // hang của Thẩm Sương
  put(back, drawGrassCurtain(74), 54, 38.5, 0);
  put(back, drawMedicineTable(), 60.5, 46);
  for (const [index, x] of SLEEPERS.entries()) {
    put(back, drawSleeper(index), x, 46);
  }
  put(back, drawLighthouse(226), 74, LIGHTHOUSE_ROW, 3);
  for (const x of PALMS) {
    canvas.plantTree('palm', x * 3, x * TILE_PIXELS + 8, groundRowBelow(canvas, x, 82) * TILE_PIXELS);
  }
  for (const [x, floor] of GLOW_TREES) {
    canvas.plantTree('glow', x * 7, x * TILE_PIXELS + 8, groundRowBelow(canvas, x, floor - 6) * TILE_PIXELS);
  }
  for (const floor of [78, 62, 46, 30]) {
    for (let x = 24; x < map.tiles.w - 20; x += 5 + Math.floor(random() * 6)) {
      const ground = groundRowBelow(canvas, x, floor - 6);
      if (ground < 0 || ground > floor || isTaken(map, x, ground)) continue;
      put(random() < 0.35 ? front : back, drawMushrooms(x), x, ground);
    }
  }
}
/** Hàng đất đầu tiên từ hàng `from` trở xuống ở cột x: đảo nhiều tầng nên không dùng được mặt đất cao nhất. */
function groundRowBelow(canvas: MapCanvas, x: number, from: number) {
  for (let y = from; y < canvas.map.tiles.h; y++) {
    if (canvas.tile(Math.floor(x), y) === SOLID) return y;
  }
  return -1;
}
const isTaken = ({ npcs, portals, props }: MapDef, x: number, y: number) =>
  [...npcs, ...portals, ...props].some(thing => Math.abs(thing.x - x) < 3 && Math.abs(thing.y - y) < 3);

function decorateLampYard(canvas: MapCanvas) {
  const { back, front } = canvas;
  put(back, drawLighthouse(300), 46, 28, 3);
  for (const x of [8, 20, 72, 84]) {
    canvas.plantTree('glow', x, x * TILE_PIXELS, 28 * TILE_PIXELS);
  }
  for (const [index, x] of [13, 30, 62, 79].entries()) {
    put(index % 2 ? front : back, drawMushrooms(index), x, 28);
  }
  put(front, drawCargo(1), 35, 28);
}

/** Những con thuyền mất tích nằm trong bụng cá: [cột, dài, có buồm]. */
const SWALLOWED_SHIPS: [column: number, length: number, mast: boolean][] = [
  [81, 150, true],
  [95, 130, true],
  [106, 104, false],
];
function decorateFishBattle(canvas: MapCanvas) {
  const { back, front } = canvas;
  put(back, drawBow(), 38.5, 26, 0);
  put(back, drawBrokenMast(210, 2), 30, 26, 0);
  put(front, drawCargo(4), 8.5, 26);
  paintRockWall(canvas, BELLY.x0, BELLY.x1, BELLY.top, BELLY.floor - 1, '#4a1a30');
  for (let x = BELLY.x0 + 3; x < BELLY.x1; x += 6) {
    put(back, drawRib((BELLY.floor - BELLY.top) * TILE_PIXELS + 8, x < 96 ? -1 : 1), x, BELLY.floor, 4);
  }
  for (const [index, [x, length, hasMast]] of SWALLOWED_SHIPS.entries()) {
    if (hasMast) {
      put(back, drawBrokenMast(176, index + 3), x - 1, BELLY.floor, 0);
    }
    put(back, drawWreck(length, 52, index + 8), x, BELLY.floor, 6);
  }
  put(back, drawLighthouse(300), 171, 26, 3);
  for (const x of [144, 184]) {
    canvas.plantTree('glow', x, x * TILE_PIXELS, 26 * TILE_PIXELS);
  }
}
