/** Núi và rặng cây xa, vẽ thành dải lặp được. Kích thước tính bằng điểm ảnh. */
import { mixColor, rgb } from '../drawing/colors';
import { noise, seededRandom, smooth } from '../drawing/math';
import { Painter } from '../drawing/painter';
import type { Tones } from '../drawing/tones';
import { ditherAt, paintPixels } from '../drawing/dither';
import { paintFoliage } from './foliage';

/** Bề ngang một vòng lặp. Tần số nhiễu bên dưới đều là phân số của lũy thừa hai nên hai mép tự khớp. */
export const STRIP_WIDTH = 1024;
const PEAK_COUNT = 14;

export interface MountainColors {
  /** Màu xa nhất và gần nhất; lớp núi lấy màu giữa hai màu này theo `depth`. */
  far: string;
  near: string;
  sunlit: string;
  shaded: string;
  deep: string;
  tree: string;
  treeLight: string;
  mist: string;
}
interface MountainPlan {
  height: number;
  seed: number;
  /** 0 là xa tít, nhạt và ít tương phản; 1 là gần. */
  depth: number;
  /** Chân núi và chỏm cao nhất, tính từ mép trên của dải. */
  baseline: number;
  peak: number;
}
interface Peak {
  x: number;
  radius: number;
  height: number;
  grain: number;
}

/** Khoảng cách ngang ngắn nhất trên dải lặp vòng. */
const wrapDistance = (distance: number) => distance - Math.round(distance / STRIP_WIDTH) * STRIP_WIDTH;

/** Núi đá vôi: nhiều chóp dựng đứng, vách sáng tối theo từng phiến, cây bám sống núi và gờ đá, chân tan vào sương. */
export function drawKarstMountains(colors: MountainColors, { height, seed, depth, baseline, peak }: MountainPlan) {
  const contrast = 0.4 + depth * 0.6;
  const body = mixColor(rgb(colors.far), rgb(colors.near), depth);
  const sunlit = mixColor(body, rgb(colors.sunlit), 0.28 * contrast);
  const shaded = mixColor(body, rgb(colors.shaded), 0.3 * contrast);
  const deep = mixColor(body, rgb(colors.deep), 0.42 * contrast);
  const tree = mixColor(body, rgb(colors.tree), 0.12 + depth * 0.36);
  const treeLight = mixColor(tree, rgb(colors.treeLight), 0.08 + depth * 0.14);
  const mist = mixColor(rgb(colors.mist), body, 0.12);
  const random = seededRandom(seed);
  const spacing = STRIP_WIDTH / PEAK_COUNT;
  const peaks = Array.from({ length: PEAK_COUNT }, (_, i): Peak => ({
    x: i * spacing + (random() - 0.5) * 50,
    radius: 34 + random() * 40,
    height: peak * (0.5 + random() * 0.6),
    grain: Math.floor(random() * 40),
  }));
  /** Chóp nào cao nhất ở cột này, và mình đang ở sườn trái hay phải của nó. */
  const ridgeAt = (px: number) => {
    let ridge = { top: baseline, side: 0, grain: 0 };
    for (const { x, radius, height: rise, grain } of peaks) {
      const side = wrapDistance(px - x) / radius;
      if (Math.abs(side) > 1.6) continue;
      const shape = Math.pow(1 - Math.pow(Math.abs(side) / 1.6, 1.7), 0.8);
      const top = baseline - rise * shape - (noise(px * (3 / 32), seed + grain, 96) - 0.5) * 11;
      if (top < ridge.top) {
        ridge = { top, side, grain };
      }
    }
    return ridge;
  };
  const ridges = Array.from({ length: STRIP_WIDTH }, (_, px) => ridgeAt(px));
  return paintPixels(STRIP_WIDTH, height, (px, py) => {
    const { top, side, grain } = ridges[px];
    const bush = 3 + noise(px * (11 / 32), seed + 5, 352) * 5 * (0.4 + depth);
    if (py < top - bush) return 0;
    if (py < top) return py < top - bush + 2 ? treeLight : tree;
    const down = py - top;
    // khe đá chạy dọc theo sườn, phiến đá lớn chếch ngang
    const crack = noise((px - side * down * 0.16) / 8, down * 0.018 + seed + grain, 128);
    const slab = noise((px + down * 0.3) * (3 / 64), down * 0.05 + seed * 3, 48);
    const light = 0.52 + side * 0.22 + (slab - 0.5) * 0.7 - (crack < 0.34 ? 0.3 : crack > 0.7 ? -0.18 : 0);
    let color = light > 0.7 ? sunlit : light > 0.42 ? body : light > 0.2 ? shaded : deep;
    const ledge = noise(px / 16 + grain, py * 0.13 + seed, 64);
    if (ledge > 0.7) {
      color = ledge < 0.735 || noise(px * (5 / 16), py * 0.3, 320) > 0.62 ? treeLight : tree;
    }
    const fog = smooth((py - baseline + peak * 0.5) / (peak * 0.62));
    return mixColor(color, mist, fog > ditherAt(px, py) ? 0.42 + fog * 0.5 : fog * 0.42);
  });
}

/** Rặng cây xa: những bụi tròn cùng cỡ, ít tương phản. */
export function drawGrove(height: number, seed: number, leaf: Tones, size = 24) {
  const random = seededRandom(seed);
  const painter = new Painter(STRIP_WIDTH, height, 1);
  const count = Math.round(STRIP_WIDTH / (size * 1.75));
  for (let i = 0; i < count; i++) {
    const x = ((i + (random() - 0.5) * 0.5) / count) * STRIP_WIDTH;
    const radius = size * (0.85 + random() * 0.45);
    const y = height - radius * 0.72 - random() * size * 0.5;
    const bushSeed = Math.floor(random() * 1e6);
    // bụi nằm vắt qua mép thì vẽ thêm một lần ở mép bên kia
    for (const shift of [-STRIP_WIDTH, 0, STRIP_WIDTH]) {
      if (x + shift + radius * 1.3 < 0 || x + shift - radius * 1.3 > STRIP_WIDTH) continue;
      const cluster = { x: x + shift, y, rx: radius, ry: radius * 0.78, light: -0.04 };
      paintFoliage(painter, cluster, leaf, seededRandom(bushSeed));
    }
  }
  return painter.toCanvas();
}

/** Dải sương: đặc ở giữa, tan về hai phía trên dưới. */
export function drawMistBand(height: number, color: string, density: number) {
  const mist = rgb(color) & 0xffffff;
  return paintPixels(64, height, (px, py) => {
    const thick = 1 - Math.abs(py / height - 0.5) * 2;
    const level = Math.floor(thick * density * 6 + ditherAt(px, py) * 0.9);
    return level > 0 ? (((Math.min(6, level) * 26) << 24) | mist) >>> 0 : 0;
  });
}
