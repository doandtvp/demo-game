/** Mặt đất vẽ theo từng mảnh. Màu chỉ phụ thuộc chỗ đứng trên bản đồ, nên vẽ mảnh nào trước cũng ra cùng một cảnh. */
import { SOLID, TILE, tileAt } from '@ctl/shared';
import type { MapDef } from '@ctl/shared';
import { canvasFromPixels } from '../drawing/canvas';
import { noise } from '../drawing/math';
import { ART_DENSITY } from '../drawing/painter';
import { TONE_COUNT, toneColor } from '../drawing/tones';
import type { Tones } from '../drawing/tones';

/** Cạnh một mảnh tính bằng ô. Nhỏ thì nhiều hình, to thì vẽ lâu và tốn chỗ trống. */
const CHUNK_TILES = 16;
export const CHUNK_SIZE = CHUNK_TILES * TILE;
/** Sâu hơn chừng này ô thì coi như trong lòng đất. */
const MAX_REACH = 5;
const SIDE_REACH = 2;

/** Một điểm trong đất: ở đâu trên bản đồ và cách bốn phía khoảng trống bao xa. Vô cực là không có gần đó. */
export interface SoilSpot {
  x: number;
  y: number;
  top: number;
  left: number;
  right: number;
  bottom: number;
}
/** Chất liệu và độ sáng của điểm ấy. */
export interface Ink {
  tones: Tones;
  value: number;
}
export interface TerrainLook {
  /** Ghi màu của một điểm vào `ink`. */
  paint: (spot: SoilSpot, ink: Ink) => void;
  /** Vách bên lõm vào tối đa bấy nhiêu, cho khỏi thẳng băng. Va chạm vẫn theo ô. */
  sideRoughness: number;
  /** Mặt dưới lồi lõm bao nhiêu. */
  ceilingRoughness: number;
  /** Màu của cỏ mọc trên mặt đất; bỏ trống là đất trọc. */
  grass?: Tones;
}

export interface ChunkJob {
  /** null khi mảnh này không có đất. */
  canvas: HTMLCanvasElement | null;
  /** Vẽ tiếp trong chừng ms mili giây, trả về true khi xong. */
  step(ms: number): boolean;
}

/** Khoảng cách tới ô trống gần nhất theo một hướng, tính từ mép ô; vô cực nếu quá xa. */
function gapFrom(map: MapDef, column: number, row: number, dx: number, dy: number, reach: number) {
  for (let step = 1; step <= reach; step++) {
    const [nextColumn, nextRow] = [column + dx * step, row + dy * step];
    // ngoài mép trái, mép phải bản đồ coi như còn đất, không phải vách
    if (nextColumn < 0 || nextColumn >= map.tiles.w) return Infinity;
    if (!isSolid(map, nextColumn, nextRow)) return (step - 1) * TILE;
  }
  return Infinity;
}

const hasSoil = (map: MapDef, firstColumn: number, firstRow: number) => {
  for (let row = firstRow; row < firstRow + CHUNK_TILES; row++) {
    for (let column = firstColumn; column < firstColumn + CHUNK_TILES; column++) {
      if (isSolid(map, column, row)) return true;
    }
  }
  return false;
};
/** Ô này có đất không. Dưới đáy bản đồ thì đất kéo dài xuống mãi: màn hình dọc của điện thoại nhìn thấy tới đó. */
const isSolid = ({ tiles }: MapDef, column: number, row: number) =>
  column >= 0 && row >= 0 && column < tiles.w && tileAt(tiles, column, Math.min(row, tiles.h - 1)) === SOLID;

/** chunkX, chunkY đếm theo mảnh. density nhỏ hơn bình thường là bản nháp thô, vẽ xong tức thì. */
export function createChunkJob(
  map: MapDef,
  look: TerrainLook,
  chunkX: number,
  chunkY: number,
  density = ART_DENSITY,
): ChunkJob {
  const firstColumn = chunkX * CHUNK_TILES;
  const firstRow = chunkY * CHUNK_TILES;
  if (!hasSoil(map, firstColumn, firstRow)) return { canvas: null, step: () => true };
  const size = CHUNK_SIZE * density;
  const pixels = new Uint32Array(size * size);
  let nextTile = 0;
  const job: ChunkJob = {
    canvas: null,
    step(ms) {
      if (job.canvas) return true;
      const deadline = performance.now() + ms;
      while (nextTile < CHUNK_TILES * CHUNK_TILES) {
        const column = nextTile % CHUNK_TILES;
        const row = Math.floor(nextTile / CHUNK_TILES);
        paintTile({ pixels, size, density, column, row }, map, look, firstColumn + column, firstRow + row);
        nextTile++;
        if (performance.now() > deadline) return false;
      }
      job.canvas = canvasFromPixels(pixels, size, size);
      return true;
    },
  };
  return job;
}

const CORNER_RADIUS = 3;
const spot: SoilSpot = { x: 0, y: 0, top: 0, left: 0, right: 0, bottom: 0 };
const ink: Ink = { tones: 0, value: 0 };

/** Chỗ đang tô: tấm điểm ảnh của mảnh, và ô thứ mấy trong mảnh. */
interface TilePlace {
  pixels: Uint32Array;
  size: number;
  density: number;
  column: number;
  row: number;
}
function paintTile(place: TilePlace, map: MapDef, look: TerrainLook, column: number, row: number) {
  if (!isSolid(map, column, row)) return;
  const above = gapFrom(map, column, row, 0, -1, MAX_REACH);
  const below = gapFrom(map, column, row, 0, 1, MAX_REACH);
  const before = gapFrom(map, column, row, -1, 0, SIDE_REACH);
  const after = gapFrom(map, column, row, 1, 0, SIDE_REACH);
  const { pixels, density } = place;
  const tileSize = TILE * density;
  for (let py = 0; py < tileSize; py++) {
    const inY = (py + 0.5) / density;
    for (let px = 0; px < tileSize; px++) {
      const inX = (px + 0.5) / density;
      spot.x = column * TILE + inX;
      spot.y = row * TILE + inY;
      spot.top = above + inY;
      spot.bottom = below + TILE - inY;
      spot.left = before + inX;
      spot.right = after + TILE - inX;
      if (isCarvedAway(look)) continue;
      look.paint(spot, ink);
      const level = Math.max(0, Math.min(TONE_COUNT - 1, Math.round(ink.value * (TONE_COUNT - 1))));
      const index = (place.row * tileSize + py) * place.size + place.column * tileSize + px;
      pixels[index] = toneColor(ink.tones, level);
    }
  }
}

/** Gọt góc cho tròn, vách cho gồ ghề. Mặt trên giữ phẳng để chân đứng đúng chỗ. */
function isCarvedAway({ sideRoughness, ceilingRoughness }: TerrainLook) {
  const { x, y, top, left, right, bottom } = spot;
  const side = Math.min(left, right);
  if (side === Infinity && bottom === Infinity) return false;
  if (top < CORNER_RADIUS && side < CORNER_RADIUS) {
    return (CORNER_RADIUS - top) ** 2 + (CORNER_RADIUS - side) ** 2 > CORNER_RADIUS ** 2;
  }
  const nearTop = Math.min(1, top / 10);
  if (side < sideRoughness && side < noise(y * 0.16 + (left < right ? 7 : 31), x * 0.02) * sideRoughness * nearTop) {
    return true;
  }
  return bottom < ceilingRoughness && bottom < noise(x * 0.14, y * 0.02 + 5) * ceilingRoughness;
}
