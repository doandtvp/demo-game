/** Bày cảnh cho Vọng Hải Trấn và Toái Tinh Hải: bến gỗ, thuyền trên bãi, xác tàu, mảnh sao. */
import { ONE_WAY, SOLID } from '@ctl/shared';
import { PixelCanvas } from '../drawing/pixel-canvas';
import { drawFlag } from './courtyard-decor';
import { drawHarborHouse } from './harbor-houses';
import { placeSprite, TILE_PIXELS } from './map-canvas';
import type { MapCanvas } from './map-canvas';
import {
  drawBoat,
  drawBrokenMast,
  drawCargo,
  drawCoralBush,
  drawFishRack,
  drawNetRack,
  drawStarShard,
  drawWreck,
} from './sea-decor';

const POST = { body: '#5c4232', light: '#8a6448', dark: '#33241f' };
/** Bậc nhảy cao hơn mặt đất quá chừng này ô thì coi như lơ lửng, không dựng cọc. */
const TALLEST_POST = 14;
const POST_SPACING = 4;

const groundAt = (canvas: MapCanvas, x: number) => canvas.groundRow(Math.floor(x)) * TILE_PIXELS;

/** Cọc gỗ đỡ dưới mọi bậc nhảy, cọc nào cũng cắm xuống tận nền. */
function paintPosts(canvas: MapCanvas) {
  const { back, map } = canvas;
  for (let y = 1; y < map.tiles.h; y++) {
    for (let x = 0; x < map.tiles.w; x++) {
      if (canvas.tile(x, y) !== ONE_WAY || canvas.tile(x - 1, y) === ONE_WAY) continue;
      let end = x;
      while (canvas.tile(end + 1, y) === ONE_WAY) {
        end++;
      }
      const count = Math.max(1, Math.round((end - x) / POST_SPACING));
      for (let k = 0; k <= count; k++) {
        paintPost(canvas, x + ((end - x) * k) / count, y);
      }
      back.rect(x * TILE_PIXELS + 4, y * TILE_PIXELS + 12, (end - x) * TILE_PIXELS + 8, 3, POST.dark);
    }
  }
}
function paintPost(canvas: MapCanvas, column: number, y: number) {
  const { back, map } = canvas;
  const nearest = Math.round(column);
  let bottom = y + 1;
  while (bottom < map.tiles.h && canvas.tile(nearest, bottom) !== SOLID) {
    bottom++;
  }
  if (bottom - y > TALLEST_POST) return;
  const x = column * TILE_PIXELS + 5;
  const top = y * TILE_PIXELS + 6;
  const height = bottom * TILE_PIXELS - top + 4;
  back
    .rect(x, top, 6, height, POST.body)
    .rect(x, top, 1, height, POST.light)
    .rect(x + 5, top, 1, height, POST.dark);
  for (let ring = 22; ring < height; ring += 30) {
    back.rect(x - 1, top + ring, 8, 3, '#b49a68').rect(x - 1, top + ring + 2, 8, 1, '#7a6440');
  }
}

// ---------- Vọng Hải Trấn ----------
// Vị trí theo ô, đặt tay cho khớp nhà cửa, bến và những bậc đất đi xuống bãi
const BOATS = [
  { x: 95.5, y: 32, length: 118, seed: 0 },
  { x: 113, y: 32, length: 104, seed: 1 },
  { x: 26, y: 24, length: 74, seed: 2 },
];
const NET_RACKS = [
  { x: 15, width: 70 },
  { x: 57.5, width: 58 },
];
const FISH_RACKS = [
  { x: 70, width: 54 },
  { x: 10.5, width: 44 },
];
const CARGO = [38.6, 65, 88, 92, 101, 107.5, 122];
const PALMS = [1, 12.6, 20.6, 30, 52.8, 72, 87];
/** Dây đèn chăng giữa quán trọ và lò rèn. */
const LANTERN_ROPE = { from: 52.5, to: 74, y: 23.4, sag: 20 };

export function decorateHarbor(canvas: MapCanvas) {
  const { front, back, map } = canvas;
  paintPosts(canvas);
  for (const { x, y, length, seed } of BOATS) {
    placeSprite(back, drawBoat(length, seed), x * TILE_PIXELS, y * TILE_PIXELS, 6);
  }
  hangLanternRope(canvas);
  for (const { kind, x, y, w } of map.houses ?? []) {
    const house = drawHarborHouse(kind, w);
    if (house) {
      placeSprite(front, house, (x + w / 2) * TILE_PIXELS, y * TILE_PIXELS);
    }
  }
  for (const { x, width } of NET_RACKS) {
    placeSprite(front, drawNetRack(width, x), x * TILE_PIXELS, groundAt(canvas, x));
  }
  for (const { x, width } of FISH_RACKS) {
    placeSprite(front, drawFishRack(width), x * TILE_PIXELS, groundAt(canvas, x));
  }
  for (const [index, x] of CARGO.entries()) {
    placeSprite(front, drawCargo(index), x * TILE_PIXELS, standingRow(canvas, Math.floor(x)) * TILE_PIXELS);
  }
  for (const x of [90, 104, 118]) {
    const flag = new PixelCanvas(26, 62);
    drawFlag(flag, 4, 61, 52, '#e4d8bc', '#b8542f', x === 104);
    placeSprite(back, flag.outline(), x * TILE_PIXELS, 28 * TILE_PIXELS);
  }
  for (const x of PALMS) {
    canvas.plantTree('palm', x * 3, x * TILE_PIXELS + 8, groundAt(canvas, x));
  }
}
/** Chỗ đứng được cao nhất ở cột x: mặt bến nếu có bến, không thì mặt đất. */
function standingRow(canvas: MapCanvas, x: number) {
  for (let y = 26; y < canvas.map.tiles.h; y++) {
    if (canvas.tile(x, y) === ONE_WAY || canvas.tile(x, y) === SOLID) return y;
  }
  return -1;
}
function hangLanternRope({ back }: MapCanvas) {
  const { from, to, y, sag } = LANTERN_ROPE;
  const width = (to - from) * TILE_PIXELS;
  for (let i = 0; i < width; i++) {
    const share = i / width;
    const ropeY = y * TILE_PIXELS + Math.sin(share * Math.PI) * sag;
    back.rect(from * TILE_PIXELS + i, ropeY, 1, 1, '#4a3830');
    if (i % 48 === 24) {
      const x = from * TILE_PIXELS + i;
      back
        .ellipse(x, ropeY + 8, 5, 6, '#7a2c20')
        .ellipse(x, ropeY + 8, 4, 5, '#e0603a')
        .ellipse(x, ropeY + 8, 2, 4, '#ffc068')
        .rect(x - 2, ropeY + 2, 5, 1, '#ffd070')
        .rect(x - 2, ropeY + 14, 5, 1, '#ffd070');
    }
  }
}

// ---------- Toái Tinh Hải ----------
/** Ba con tàu vỡ: boong khớp với bậc nhảy, cột buồm dựng sau lưng. */
const WRECKS = [
  { x: 42.5, deck: 40, length: 178, mast: 46.5, mastHeight: 190 },
  { x: 67.6, deck: 40, length: 236, mast: 67.4, mastHeight: 232 },
  { x: 106, deck: 40, length: 158, mast: 107.5, mastHeight: 178 },
];
/** Rạn đá nơi Ngao Đảo nằm: vài mảng mạn tàu nhỏ. */
const REEF_WRECKS = [
  { x: 167, deck: 41, length: 104 },
  { x: 191, deck: 41, length: 104 },
];

export function decorateSea(canvas: MapCanvas) {
  const { back, front, random, map } = canvas;
  paintPosts(canvas);
  for (const [index, { x, deck, length, mast, mastHeight }] of WRECKS.entries()) {
    placeSprite(back, drawBrokenMast(mastHeight, index), mast * TILE_PIXELS, 44 * TILE_PIXELS, 0);
    const height = (44 - deck) * TILE_PIXELS;
    placeSprite(back, drawWreck(length, height, index), x * TILE_PIXELS, 44 * TILE_PIXELS, 6);
  }
  for (const [index, { x, deck, length }] of REEF_WRECKS.entries()) {
    placeSprite(back, drawWreck(length, (44 - deck) * TILE_PIXELS, index + 5), x * TILE_PIXELS, 44 * TILE_PIXELS, 6);
  }
  for (let x = 2; x < map.tiles.w - 2; x += 3 + Math.floor(random() * 5)) {
    const ground = groundAt(canvas, x);
    if (ground <= 0 || canvas.isBusy(x, 2)) continue;
    const roll = random();
    const isWet = ground > (map.seaLevel ?? Infinity) * TILE_PIXELS;
    if (roll < 0.42) {
      const layer = random() < 0.4 ? front : back;
      placeSprite(layer, drawStarShard(16 + random() * 34, x), x * TILE_PIXELS + 8, ground, 4);
    } else if (roll < 0.86 && isWet) {
      placeSprite(front, drawCoralBush(x), x * TILE_PIXELS + 8, ground, 3);
    }
  }
}
