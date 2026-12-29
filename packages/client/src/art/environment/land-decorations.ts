import { EMPTY, SOLID } from '@ctl/shared';
import { hexWithAlpha, mixHex } from '../drawing/colors';
import { PixelCanvas } from '../drawing/pixel-canvas';
import { decorateAbyss } from './abyss';
import { drawMountainGate } from './buildings';
import { drawCenser, drawFlag, drawLampPost } from './courtyard-decor';
import { decorateIsle } from './isle';
import { placeSprite, TILE_PIXELS } from './map-canvas';
import type { MapCanvas } from './map-canvas';
import type { LandTheme } from './palettes';
import { decorateMemory } from './memory-field';
import { drawHall } from './sect-hall';
import { drawCrystals, drawGreatSword, drawRubble, drawSkeleton, drawWeb } from './ruins';
import { decorateHarbor, decorateSea } from './seaside';
import { paintWallCrack, paintWallTile } from './wall-texture';

/** Bày cảnh cho từng vùng đất: thứ xa nằm trong back, thứ gần nằm trong front, cây thì trả về để đung đưa. */
export function decorateLand(canvas: MapCanvas, land: LandTheme) {
  DECORATE[land](canvas);
}

const DECORATE: Record<LandTheme, (canvas: MapCanvas) => void> = {
  sect: decorateSect,
  maple: decorateMapleForest,
  ruin: decorateBattlefield,
  crystal: decorateSwordCave,
  harbor: decorateHarbor,
  sea: decorateSea,
  isle: decorateIsle,
  abyss: decorateAbyss,
  memory: decorateMemory,
};

/** Mặt đất ở cột x, tính bằng điểm ảnh. */
const groundAt = (canvas: MapCanvas, x: number) => canvas.groundRow(x) * TILE_PIXELS;

// Vị trí theo ô, đặt tay cho khớp các bậc thềm của tông môn
const SECT_LAMP_POSTS = [40.5, 53, 71, 83.5, 124, 154];
const SECT_FLAGS = [
  { x: 15, y: 29, cloth: '#4a86c0', trim: '#e8f4ff' },
  { x: 35, y: 29, cloth: '#4a86c0', trim: '#e8f4ff' },
  { x: 87, y: 29, cloth: '#8a5ac0', trim: '#f4e4ff' },
  { x: 107, y: 29, cloth: '#8a5ac0', trim: '#f4e4ff' },
  { x: 129, y: 28, cloth: '#c0602c', trim: '#ffe8c8' },
  { x: 148, y: 28, cloth: '#c0602c', trim: '#ffe8c8' },
];
const SECT_TREES = [
  [22, 'pine'],
  [42, 'ginkgo'],
  [51, 'peach'],
  [73, 'ginkgo'],
  [82, 'peach'],
  [111, 'ginkgo'],
  [116, 'pine'],
  [120, 'peach'],
  [127, 'pine'],
  [151, 'ginkgo'],
  [158, 'pine'],
] as const;
const GREAT_SWORD = { x: 37.2, y: 29 };

function decorateSect(canvas: MapCanvas) {
  const { front, map } = canvas;
  placeSprite(front, drawMountainGate(), 5.6 * TILE_PIXELS, 34 * TILE_PIXELS);
  for (const { kind, x, y, w } of map.houses ?? []) {
    if (kind > 2) {
      placeSprite(front, drawHall(kind, w), (x + w / 2) * TILE_PIXELS, y * TILE_PIXELS);
    }
  }
  placeSprite(front, drawCenser(), 57.5 * TILE_PIXELS, 32 * TILE_PIXELS);
  for (const x of SECT_LAMP_POSTS) {
    placeSprite(front, drawLampPost(), x * TILE_PIXELS + 8, groundAt(canvas, Math.floor(x)));
  }
  for (const { x, y, cloth, trim } of SECT_FLAGS) {
    const flag = new PixelCanvas(26, 74);
    drawFlag(flag, 3, 73, 66, cloth, trim);
    placeSprite(front, flag.outline(), x * TILE_PIXELS + 8, y * TILE_PIXELS);
  }
  placeSprite(front, drawGreatSword(92, 3, true), GREAT_SWORD.x * TILE_PIXELS, GREAT_SWORD.y * TILE_PIXELS + 10, 4);
  for (const [x, kind] of SECT_TREES) {
    canvas.plantTree(kind, x * 5, x * TILE_PIXELS, groundAt(canvas, x));
  }
}

function decorateMapleForest(canvas: MapCanvas) {
  const { back, random, map } = canvas;
  const width = map.tiles.w;
  for (let x = 2; x < width; x += 4 + random() * 5) {
    paintDistantTrunk(canvas, x * TILE_PIXELS, x, groundAt(canvas, Math.floor(x)));
  }
  for (let k = 0; k < 9; k++) {
    const x = 62 + random() * 96;
    const y = 20 + random() * 18;
    drawWeb(back, x * TILE_PIXELS, y * TILE_PIXELS, 26 + random() * 26, random);
  }
  for (let x = 5; x < width - 3; x += 6 + Math.floor(random() * 5)) {
    if (!canvas.isBusy(x, 2) && groundAt(canvas, x) > 0) {
      const kind = random() < 0.82 ? 'maple' : 'dead';
      canvas.plantTree(kind, x, x * TILE_PIXELS + random() * 8, groundAt(canvas, x));
    }
  }
  for (let x = 9; x < width; x += 11 + Math.floor(random() * 9)) {
    if (!canvas.isBusy(x, 2)) {
      placeMossyRock(canvas, x);
    }
  }
}

/** Thân phong khổng lồ mờ phía sau, gốc loe ra, vài cành gãy. */
function paintDistantTrunk({ back, random }: MapCanvas, centerX: number, phase: number, ground: number) {
  const width = 9 + random() * 12;
  const bark = hexWithAlpha(mixHex('#4c1c30', '#2c1020', random()), 0.72);
  const rim = hexWithAlpha('#c8604c', 0.22);
  for (let y = 0; y < ground; y += 2) {
    const down = y / ground;
    const span = width * (0.7 + 0.3 * down) + Math.max(0, down - 0.94) * 260;
    const left = centerX - span / 2 + Math.sin(y * 0.012 + phase) * 7;
    back.rect(left, y, span, 2, bark).rect(left, y, 2, 2, rim);
  }
  for (let k = 0; k < 3; k++) {
    const y = 60 + random() * ground * 0.6;
    const side = random() < 0.5 ? -1 : 1;
    back.line(centerX, y, centerX + side * (24 + random() * 30), y - 16 - random() * 20, bark, 4);
  }
}

function placeMossyRock(canvas: MapCanvas, x: number) {
  const rock = new PixelCanvas(34, 20);
  const size = 8 + canvas.random() * 7;
  rock
    .ellipse(17, 20, size, size * 0.8, '#6a5458')
    .ellipse(15, 17, size * 0.7, size * 0.5, '#8e7474')
    .rect(9, 20 - size * 0.7, 12, 2, '#d8603a');
  placeSprite(canvas.front, rock.outline(), x * TILE_PIXELS, groundAt(canvas, x) + 1);
}

/** Hai chỗ đất phẳng đủ dài cho bộ xương, kèm độ lún riêng. */
const SKELETONS = [
  { x: 212, sink: 4 },
  { x: 141, sink: 8 },
];

function decorateBattlefield(canvas: MapCanvas) {
  const { front, random, map } = canvas;
  for (const { x, sink } of SKELETONS) {
    placeSprite(front, drawSkeleton(), x * TILE_PIXELS, 44 * TILE_PIXELS, sink);
  }
  for (let x = 12, index = 0; x < map.tiles.w - 4; x += 5 + Math.floor(random() * 5), index++) {
    if (canvas.isBusy(x, 2) || SKELETONS.some(skeleton => Math.abs(skeleton.x - x) < 7)) continue;
    placeWarRelic(canvas, x, index);
  }
  for (let k = 0; k < 46; k++) {
    paintStrayArrow(canvas);
  }
}

/** Cổ kiếm, gạch vụn, cờ rách hoặc cây chết. Trong sân trùm thì cổ kiếm to hơn. */
function placeWarRelic(canvas: MapCanvas, column: number, index: number) {
  const { front, random, map } = canvas;
  const roll = random();
  const x = column * TILE_PIXELS;
  const ground = groundAt(canvas, column);
  const isInArena = column > (map.arena?.x0 ?? 999);
  if (roll < 0.3) {
    placeSprite(front, drawGreatSword(42 + random() * (isInArena ? 60 : 38), index), x, ground, 6);
  } else if (roll < 0.52) {
    placeSprite(front, drawRubble(index), x, ground, 3);
  } else if (roll < 0.72) {
    const flag = new PixelCanvas(26, 62);
    drawFlag(flag, 4, 61, 50 + random() * 6, '#8a2434', '#3a141e', true);
    placeSprite(front, flag.outline(), x, ground);
  } else {
    canvas.plantTree('dead', index, x, ground);
  }
}

function paintStrayArrow(canvas: MapCanvas) {
  const { front, random, map } = canvas;
  const column = Math.floor(random() * map.tiles.w);
  const ground = groundAt(canvas, column);
  if (ground <= 0) return;
  const x = column * TILE_PIXELS + random() * 10;
  const length = 9 + random() * 12;
  const angle = -1.57 + (random() - 0.5) * 1.1;
  const tipX = x + Math.cos(angle) * length;
  const tipY = ground + Math.sin(angle) * length;
  front
    .line(x, ground, tipX, tipY, '#2a2028', 3)
    .line(x, ground, tipX, tipY, random() < 0.5 ? '#8c8e9c' : '#7a5a44', 1);
}

function decorateSwordCave(canvas: MapCanvas) {
  const { random, map } = canvas;
  paintCaveBackdrop(canvas);
  hangSwordsOnWalls(canvas);
  for (let x = 5; x < map.tiles.w - 3; x += 4 + Math.floor(random() * 5)) {
    if (canvas.isBusy(x, 2)) continue;
    growCrystals(canvas, x);
    hangChain(canvas, x);
  }
}

function paintCaveBackdrop(canvas: MapCanvas) {
  const { back, random, map } = canvas;
  for (let y = 0; y < map.tiles.h; y++) {
    for (let x = 0; x < map.tiles.w; x++) {
      if (canvas.tile(x, y) === SOLID) continue;
      paintWallTile(back, x, y, 'rgba(8,34,50,.5)');
      if (random() < 0.14) {
        paintWallCrack(back, random, x, y, 'rgba(90,190,206,.22)', 'rgba(4,16,26,.5)');
      }
    }
  }
}

/** Vạn kiếm cắm trên vách từng phòng. */
function hangSwordsOnWalls({ back, random, map }: MapCanvas) {
  for (const room of map.rooms ?? []) {
    const width = room.x1 - room.x0;
    for (let k = 0; k < width / 3; k++) {
      const x = (room.x0 + (k + 0.15 + random() * 0.7) * 3) * TILE_PIXELS;
      const sword = drawGreatSword(40 + random() * 54, k + room.x0, random() < 0.3);
      back.context.globalAlpha = 0.62;
      placeSprite(back, sword, x, room.y * TILE_PIXELS, 8);
      back.context.globalAlpha = 1;
    }
  }
}

function growCrystals(canvas: MapCanvas, x: number) {
  const { front, back, random, map } = canvas;
  for (let y = 2; y < map.tiles.h; y++) {
    if (canvas.tile(x, y) === SOLID && canvas.tile(x, y - 1) === EMPTY) {
      const layer = random() < 0.5 ? front : back;
      placeSprite(layer, drawCrystals(x, 14 + random() * 26), x * TILE_PIXELS, y * TILE_PIXELS, 3);
      return;
    }
  }
}

/** Xích sắt rủ từ trần xuống ở một nửa số cột. */
function hangChain(canvas: MapCanvas, x: number) {
  const { front, random, map } = canvas;
  for (let y = 1; y < map.tiles.h - 1; y++) {
    if (canvas.tile(x, y) !== SOLID || canvas.tile(x, y + 1) !== EMPTY) continue;
    if (random() < 0.5) {
      // số mắt xích được gieo lại ở mỗi vòng, nên chiều dài không đều
      for (let k = 0; k < 6 + random() * 16; k++) {
        const isEdgeOn = k % 2;
        front.rect(x * TILE_PIXELS + isEdgeOn, (y + 1) * TILE_PIXELS + k * 4, 2, 3, isEdgeOn ? '#3a5260' : '#5e8290');
      }
    }
    return;
  }
}
