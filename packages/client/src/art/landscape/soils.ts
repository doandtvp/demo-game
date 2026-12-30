/** Các loại đất đá. Mỗi loại là một hàm tô theo chỗ đứng, xem terrain.ts. */
import { hash2d, noise } from '../drawing/math';
import type { Tones } from '../drawing/tones';
import type { TerrainLook } from './terrain';

interface EarthTones {
  /** Đất mặt và đất sâu. */
  topsoil: Tones;
  subsoil: Tones;
  grass: Tones;
  stone: Tones;
}
const STONE_CELL = { w: 34, h: 24 };
/** Đất tới sâu chừng này thì đổi sang lớp dưới. */
const SUBSOIL_DEPTH = 38;
const STRATA = [
  { until: 20, value: 0.56 },
  { until: SUBSOIL_DEPTH, value: 0.44 },
  { until: 66, value: 0.5 },
  { until: Infinity, value: 0.36 },
];
/** Đường ranh giữa các vỉa. */
const SEAMS = [{ depth: 20 }, { depth: SUBSOIL_DEPTH }, { depth: 66 }];

/** Đá vùi trong đất: mỗi ô lưới có thể có một viên, nằm gọn trong ô nên chỉ cần xét đúng một ô. */
function stoneValue(x: number, y: number, top: number): number {
  const column = Math.floor(x / STONE_CELL.w);
  const row = Math.floor(y / STONE_CELL.h);
  const chance = hash2d(column * 7 + 3, row * 13 + 5);
  if (chance > 0.34 || top < 9) return NaN;
  const radiusX = 3.4 + hash2d(column, row + 91) * 5;
  const radiusY = radiusX * (0.55 + hash2d(column + 17, row) * 0.2);
  const centerX = (column + 0.3 + hash2d(column + 5, row + 2) * 0.4) * STONE_CELL.w;
  const centerY = (row + 0.35 + hash2d(column + 9, row + 4) * 0.3) * STONE_CELL.h;
  const u = (x - centerX) / radiusX;
  const v = (y - centerY) / radiusY;
  const distance = Math.hypot(u, v) / (0.88 + noise(Math.atan2(v, u) * 2 + 9, column) * 0.18);
  if (distance > 1.12) return NaN;
  // vành ngoài là bóng của viên đá in xuống đất
  if (distance > 1) return v > 0 ? 0.04 : 0.2;
  const facing = u * 0.35 - v * 0.8;
  if (distance < 0.5 && v < 0.2) return 0.74;
  return facing > 0.1 ? 0.6 : facing > -0.4 ? 0.42 : 0.22;
}

/** Sỏi nhỏ: chấm sáng có bóng bên dưới, thưa và đều tay để mặt đất không trơ. */
function pebble(x: number, y: number) {
  const column = Math.floor(x / 9);
  const row = Math.floor(y / 7);
  if (hash2d(column + 40, row + 11) > 0.3) return 0;
  const dx = x - (column + 0.2 + hash2d(column, row + 21) * 0.6) * 9;
  const dy = y - (row + 0.3 + hash2d(column + 31, row) * 0.4) * 7;
  if (Math.abs(dx) > 1.3) return 0;
  return Math.abs(dy) < 0.5 ? 0.17 : dy > 0 && dy < 1.1 ? -0.17 : 0;
}

/** Mép dưới của lớp cỏ rủ xuống bao sâu tại cột x. */
const grassFringe = (x: number) => 3.4 + noise(x * 0.26, 2) * 4 + (hash2d(Math.floor(x), 4) > 0.62 ? 1.6 : 0);

/** Đất làng: cỏ phủ mặt, hai lớp đất, đá vùi, vỉa đất lượn. */
export const earthTerrain = ({ topsoil, subsoil, grass, stone }: EarthTones): TerrainLook => ({
  sideRoughness: 3,
  ceilingRoughness: 4,
  grass,
  paint({ x, y, top, left, right, bottom }, ink) {
    const fringe = top < 10 ? grassFringe(x) : 0;
    if (top < fringe) {
      ink.tones = grass;
      ink.value = top < 1 ? 0.86 : top < 2.6 ? 0.62 : top < fringe - 1 ? 0.44 : 0.22;
      return;
    }
    const stoneShade = stoneValue(x, y, top);
    if (stoneShade === stoneShade) {
      ink.tones = stone;
      ink.value = stoneShade;
      return;
    }
    const layer = Math.min(top, 80) + noise(x * 0.04, 7) * 9;
    const isDeep = layer > SUBSOIL_DEPTH;
    // mỗi vỉa một sắc độ phẳng, chỉ có đường ranh và vài cục đất nhỏ; loang nhiều là rối mắt
    const seam = SEAMS.find(({ depth }) => layer > depth - 0.8 && layer < depth + 0.8);
    const stratum = STRATA.find(({ until }) => layer < until)!;
    const lump = noise(x * 0.16 + 3, y * 0.26);
    const underGrass = top < fringe + 4 ? 0.2 - (top - fringe) * 0.05 : 0;
    ink.tones = isDeep ? subsoil : topsoil;
    ink.value =
      stratum.value +
      (lump > 0.84 ? 0.12 : 0) +
      pebble(x, y) -
      (seam ? 0.17 : 0) -
      underGrass +
      (right < 2.5 ? 0.16 : 0) -
      (left < 3 ? 0.18 : 0) -
      (bottom < 4 ? 0.2 : 0);
  },
});
