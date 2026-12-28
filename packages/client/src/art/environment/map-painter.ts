import { EMPTY, ONE_WAY, SOLID, TRIBULATIONS } from '@ctl/shared';
import type { MapDef } from '@ctl/shared';
import { drawHouse } from './buildings';
import { decorateLand } from './land-decorations';
import { MapCanvas, placeSprite, TILE_PIXELS } from './map-canvas';
import type { TreePlacement } from './map-canvas';
import { paintPlatformTile } from './platform-tiles';
import { paintSolidTile } from './solid-tiles';
import { drawBambooStalk } from './trees';
import { paintWallCrack, paintWallTile } from './wall-texture';

/** Nướng toàn bộ địa hình và trang trí tĩnh của bản đồ vào hai tấm ảnh: sau và trước nhân vật. */
export function bakeMap(map: MapDef): { back: HTMLCanvasElement; front: HTMLCanvasElement; trees: TreePlacement[] } {
  const canvas = new MapCanvas(map);
  if (map.theme === 'cave') {
    paintCaveWall(canvas);
  }
  if (map.theme === 'village') {
    plantVillage(canvas);
  }
  if (canvas.land) {
    decorateLand(canvas, canvas.land);
  }
  for (const house of map.houses ?? []) {
    if (house.kind < 3) {
      const sprite = drawHouse(house.w, house.kind);
      placeSprite(canvas.front, sprite, (house.x + house.w / 2) * TILE_PIXELS, house.y * TILE_PIXELS);
    }
  }
  if (map.theme === 'field') {
    plantField(canvas);
  }
  if (map.theme === 'bamboo') {
    plantBamboo(canvas);
  }
  if (map.theme === 'clouds') {
    plantCloudIslands(canvas);
  }
  if (TRIBULATIONS.some(tribulation => tribulation.map === map.id)) {
    paintTribulationPillars(canvas);
  }
  paintTerrain(canvas);
  return { back: canvas.back.canvas, front: canvas.front.canvas, trees: canvas.trees };
}

function paintTerrain(canvas: MapCanvas) {
  const { w, h } = canvas.map.tiles;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const tile = canvas.tile(x, y);
      if (tile === EMPTY) continue;
      if (tile === ONE_WAY) {
        paintPlatformTile(canvas, x, y);
      } else {
        paintSolidTile(canvas, x, y);
      }
    }
  }
}

/** Hang động: vách đá phía sau mọi chỗ trống. */
function paintCaveWall(canvas: MapCanvas) {
  const { random, back } = canvas;
  const { w, h } = canvas.map.tiles;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (canvas.tile(x, y) === SOLID) continue;
      const hasCrack = random() < 0.16;
      paintWallTile(back, x, y, 'rgba(40,34,72,.42)');
      if (hasCrack) {
        paintWallCrack(back, random, x, y, 'rgba(112,98,168,.35)', 'rgba(24,20,48,.5)');
      }
    }
  }
}

/** Vị trí theo ô và loại cây trong thôn, đặt tay cho hợp với nhà cửa. */
const VILLAGE_TREES = [
  [4, 'pine'],
  [11.5, 'peach'],
  [58, 'peach'],
  [70, 'willow'],
  [83, 'pine'],
  [88, 'peach'],
] as const;
const VILLAGE_GROUND_ROW = 22;

function plantVillage(canvas: MapCanvas) {
  const ground = VILLAGE_GROUND_ROW * TILE_PIXELS;
  canvas.plantTree('old', 9, 33 * TILE_PIXELS, ground);
  for (const [x, kind] of VILLAGE_TREES) {
    canvas.plantTree(kind, x * 7, x * TILE_PIXELS, ground);
  }
}

/** Khoảng đất trống giữa linh điền, không trồng cây ở đây. */
const FIELD_CLEARING = { from: 95, to: 102 };

function plantField(canvas: MapCanvas) {
  const { random, map } = canvas;
  for (let x = 6; x < map.tiles.w - 4; x += 7 + Math.floor(random() * 6)) {
    if (canvas.isBusy(x, 2) || (x > FIELD_CLEARING.from && x < FIELD_CLEARING.to)) continue;
    const kind = random() < 0.5 ? 'willow' : random() < 0.5 ? 'peach' : 'pine';
    canvas.plantTree(kind, x, x * TILE_PIXELS, canvas.groundRow(x) * TILE_PIXELS);
  }
}

function plantBamboo(canvas: MapCanvas) {
  const { random, map, back } = canvas;
  for (let x = 0; x < map.tiles.w; x += 1) {
    if (random() >= 0.42) continue;
    const ground = canvas.groundRow(x) * TILE_PIXELS;
    if (ground <= 0) continue;
    const stalkX = x * TILE_PIXELS + random() * 10;
    const top = Math.max(0, random() * 260);
    // tham số cuối (thân sẫm hay sáng) cũng lấy từ dãy ngẫu nhiên nên phải giữ thứ tự này
    drawBambooStalk(back, stalkX, top, ground, random, random() < 0.62);
  }
}

function plantCloudIslands(canvas: MapCanvas) {
  const { random, map } = canvas;
  for (let x = 4; x < map.tiles.w; x += 9) {
    const ground = canvas.groundRow(x) * TILE_PIXELS;
    if (ground > 0 && !canvas.isBusy(x, 3) && random() < 0.6) {
      canvas.plantTree(random() < 0.6 ? 'pine' : 'peach', x, x * TILE_PIXELS, ground);
    }
  }
}

/** Bốn trụ đá khắc chữ quanh đài độ kiếp. */
function paintTribulationPillars({ back }: MapCanvas) {
  const top = 8 * TILE_PIXELS;
  const height = 13 * TILE_PIXELS;
  for (const column of [6, 13, 32, 39]) {
    const x = column * TILE_PIXELS;
    back
      .rect(x, top, 14, height, '#4a4666')
      .rect(x + 2, top, 3, height, '#6e688e')
      .rect(x - 3, top, 20, 5, '#6e688e')
      .rect(x - 3, top + height - 6, 20, 6, '#6e688e');
    for (let k = 0; k < 5; k++) {
      back.rect(x + 6, 9 * TILE_PIXELS + 14 + k * 34, 4, 12, '#b89ae8');
    }
  }
}
