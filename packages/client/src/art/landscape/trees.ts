/** Cây lớn. Mỗi cây tách thành thân và ba lớp tán để từng lớp đung đưa lệch nhau. Kích thước tính bằng điểm ảnh. */
import type { Spot } from '../drawing/curves';
import { hash2d, noise, seededRandom } from '../drawing/math';
import { Painter } from '../drawing/painter';
import { tones } from '../drawing/tones';
import type { Tones } from '../drawing/tones';
import { paintFoliage } from './foliage';
import type { SceneObject } from './landscape';

/** Tán lá: [x, y, bán kính ngang, bán kính dọc]. */
type Crown = readonly (readonly [x: number, y: number, rx: number, ry: number])[];
interface Limb {
  path: Spot[];
  from: number;
  to: number;
}
interface TreePlan {
  w: number;
  h: number;
  bark: Tones;
  leaf: Tones;
  /** Lớp tán sau thân, giữa, và gần nhất. */
  crowns: [behind: Crown, middle: Crown, near: Crown];
  /** Cành và thân, vẽ theo thứ tự. */
  limbs: Limb[];
  bundleSize?: number;
  /** Hốc cây: x, y, rộng, cao. */
  hollow?: [x: number, y: number, rx: number, ry: number];
  mossUpTo?: number;
}
const BARK = tones('#38241f', '#6e4a36', '#ad8058');
const DARK_BARK = tones('#2c1e20', '#574038', '#8a6a58');
const MOSS = tones('#2f5a34', '#5b8f45', '#a4cc6a');

const limb = (from: number, to: number, ...path: Spot[]): Limb => ({ path, from, to });

const TREES = {
  /** Cổ thụ giữa thôn Thanh Vân. */
  elder: {
    w: 330,
    h: 440,
    bark: BARK,
    leaf: tones('#1c4f4a', '#3f8c48', '#a6cf58'),
    crowns: [
      [
        [88, 118, 50, 34],
        [236, 112, 54, 36],
        [162, 70, 62, 42],
        [52, 158, 38, 24],
        [280, 158, 38, 24],
        [160, 140, 74, 34],
      ],
      [
        [60, 128, 40, 26],
        [268, 124, 42, 27],
        [112, 84, 46, 31],
        [212, 78, 48, 32],
        [160, 46, 48, 30],
        [104, 158, 40, 23],
        [226, 160, 42, 24],
      ],
      [
        [40, 150, 27, 17],
        [292, 146, 28, 18],
        [84, 112, 34, 22],
        [186, 112, 44, 26],
        [246, 100, 34, 22],
        [134, 60, 32, 21],
        [196, 40, 30, 19],
        [138, 142, 36, 20],
        [262, 170, 30, 17],
        [72, 176, 28, 15],
        [190, 164, 30, 17],
      ],
    ],
    limbs: [
      limb(12, 2.4, [148, 388], [137, 422], [114, 438]),
      limb(12, 2.4, [171, 388], [182, 422], [204, 438]),
      limb(12, 2.4, [154, 388], [147, 422], [134, 438]),
      limb(12, 2.4, [166, 388], [172, 422], [184, 438]),
      limb(12, 25, [164, 150], [154, 230], [162, 310], [158, 380], [160, 438]),
      limb(10, 3.4, [156, 250], [116, 202], [74, 166]),
      limb(10, 3, [166, 234], [212, 188], [258, 156]),
      limb(9, 3, [160, 190], [174, 126], [168, 74]),
      limb(7, 2.4, [150, 200], [126, 142], [112, 104]),
    ],
    hollow: [158, 318, 9, 14],
    mossUpTo: 330,
  },
  peach: {
    w: 176,
    h: 190,
    bark: DARK_BARK,
    leaf: tones('#a84468', '#ec92b0', '#ffe4ea'),
    crowns: [
      [
        [58, 66, 34, 22],
        [116, 58, 36, 24],
        [88, 40, 36, 24],
      ],
      [
        [36, 82, 26, 16],
        [138, 76, 28, 17],
        [74, 52, 28, 19],
        [112, 42, 26, 17],
      ],
      [
        [22, 96, 16, 10],
        [154, 92, 16, 10],
        [56, 74, 22, 13],
        [104, 70, 26, 14],
        [90, 28, 20, 12],
      ],
    ],
    limbs: [
      limb(7, 11, [88, 104], [80, 132], [92, 160], [86, 189]),
      limb(6, 1.8, [84, 128], [58, 104], [34, 90]),
      limb(6, 1.8, [88, 118], [118, 98], [144, 84]),
      limb(5, 1.6, [88, 110], [94, 78], [88, 48]),
      limb(5, 1.2, [84, 176], [72, 186], [62, 189]),
      limb(5, 1.2, [90, 176], [102, 186], [112, 189]),
    ],
    bundleSize: 8,
  },
  pine: {
    w: 190,
    h: 236,
    bark: BARK,
    leaf: tones('#123c40', '#2c6e58', '#7cb47c'),
    crowns: [
      [
        [62, 96, 44, 12],
        [120, 66, 46, 12],
      ],
      [
        [48, 128, 40, 12],
        [134, 102, 44, 12],
        [82, 54, 40, 12],
      ],
      [
        [140, 142, 34, 10],
        [70, 82, 30, 9],
        [112, 30, 34, 12],
        [84, 18, 22, 9],
      ],
    ],
    limbs: [
      limb(5, 12, [100, 24], [84, 74], [108, 130], [88, 182], [96, 235]),
      limb(5, 1.6, [94, 154], [66, 140], [38, 132]),
      limb(5, 1.6, [104, 138], [128, 142], [152, 146]),
      limb(4, 1.4, [98, 112], [122, 106], [150, 106]),
      limb(4, 1.4, [88, 90], [68, 96], [46, 100]),
      limb(5, 1.2, [94, 222], [78, 232], [66, 235]),
      limb(5, 1.2, [98, 222], [114, 232], [126, 235]),
    ],
    bundleSize: 7,
  },
} satisfies Record<string, TreePlan>;
export type TreeKind = keyof typeof TREES;

/** Vỏ cây sần: gân dọc sáng tối xen nhau, lác đác mắt gỗ. */
const barkShade = (seed: number) => (t: number, side: number) => {
  const ridge = noise(side * 5 + seed * 9 + Math.sin(t * 9) * 0.5, t * 6 + seed);
  const knot = hash2d(Math.floor(t * 60), Math.floor(side * 6 + 9)) > 0.93 ? 0.16 : 0;
  return 0.46 + side * 0.26 + (ridge > 0.62 ? 0.16 : ridge < 0.36 ? -0.26 : 0) - knot;
};

function drawTrunk({ w, h, bark, limbs, hollow, mossUpTo }: TreePlan) {
  const painter = new Painter(w, h, 1);
  limbs.forEach(({ path, from, to }, index) => {
    painter.stroke(path, from, to, bark, barkShade(index + 1)).endPart(2, 1);
  });
  if (hollow) {
    const [cx, cy, rx, ry] = hollow;
    const shade = (x: number, y: number) => {
      const distance = Math.hypot((x - cx) / rx, (y - cy) / ry);
      return distance > 1 ? NaN : distance > 0.76 ? 0.72 - (y - cy) * 0.02 : 0.02;
    };
    painter.shape(cx - rx - 1, cy - ry - 1, cx + rx + 1, cy + ry + 1, bark, shade).endPart(1, 0);
  }
  if (mossUpTo) {
    for (let py = mossUpTo; py < h; py++) {
      for (let px = 0; px < w; px++) {
        const isMossy = noise(px * 0.11, py * 0.06) > 0.63 + (h - py) * 0.0016;
        if (isMossy && painter.isPainted(px, py)) {
          painter.putPixel(px, py, MOSS, 0.34 + noise(px * 0.4, py * 0.4) * 0.34, 0);
        }
      }
    }
    painter.endPart(0, 0);
  }
  painter.outline();
  return painter.toCanvas();
}
function drawCrown({ w, h, leaf, bundleSize }: TreePlan, crown: Crown, light: number, seed: number) {
  const painter = new Painter(w, h, 1);
  const random = seededRandom(seed);
  for (const [x, y, rx, ry] of crown) {
    paintFoliage(painter, { x, y, rx, ry, light }, leaf, random, bundleSize);
  }
  painter.outline();
  return painter.toCanvas();
}

const CROWN_LIGHTS = [0, 0.08, 0.16];
/** Lớp tán càng gần càng lay nhiều, tính bằng đơn vị game. */
const CROWN_SWAYS = [0.5, 0.9, 1.4];

/** Cả cây thành bốn đồ vật chồng nhau, gốc đặt tại (x, y). */
export function treeObjects(kind: TreeKind, x: number, y: number, isFlipped = false): SceneObject[] {
  const plan: TreePlan = TREES[kind];
  // gốc lún xuống cỏ một chút
  const foot = { x, y: y + 1.5, originX: 0.5, originY: 1, isFlipped };
  const crown = (layer: 0 | 1 | 2): SceneObject => ({
    ...foot,
    key: `tree_${kind}_${layer}`,
    draw: () => drawCrown(plan, plan.crowns[layer], CROWN_LIGHTS[layer], layer * 31 + plan.w),
    sway: { shift: CROWN_SWAYS[layer], turn: CROWN_SWAYS[layer] * 0.004, seconds: 4.6 - layer * 0.5 },
  });
  return [crown(0), { ...foot, key: `tree_${kind}_trunk`, draw: () => drawTrunk(plan) }, crown(1), crown(2)];
}
