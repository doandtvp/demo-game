import { rgb } from '../../drawing/colors';
import type { Spot } from '../../drawing/curves';
import { lerp } from '../../drawing/math';
import { tones } from '../../drawing/tones';
import type { Tones } from '../../drawing/tones';
import {
  BLOOD_GEM,
  brightOf,
  CORAL,
  DARK_IRON,
  DEEP_SEA,
  drawAura,
  drawTassel,
  etch,
  FLAME,
  GOLD,
  LEAF,
  LEATHER,
  MOONLIGHT,
  orb,
  PEARL,
  slab,
  STAR_GOLD,
  WOOD,
  spotsOf,
} from './weapon-kit';
import type { Mark, WeaponArt, WeaponStroke } from './weapon-kit';

/** Một đốt cánh cung: nằm trước (dương) hay sau tay cầm bao nhiêu, cách tay cầm bao xa, dày bao nhiêu. */
type LimbJoint = [forward: number, outward: number, radius: number];
/** Điểm ở phía cánh đang vẽ, đã tính độ cong lúc kéo dây. */
type OnLimb = (forward: number, outward: number) => Mark;

interface BowShape {
  /** Cánh cung từ tay cầm ra đầu; hai cánh giống nhau. */
  limb: LimbJoint[];
  /** Hoa văn trên một cánh. */
  detail: (stroke: WeaponStroke, on: OnLimb) => void;
}

/** Kéo quá mức này thì đã có tên trên dây. */
const NOCKED_FROM = 0.3;
const ROPE = tones('#8c2c28', '#d8584c', '#ffb0a0');
/** Mũi tên đã dồn linh lực. */
const CHARGED = tones('#8cd0f8', '#e8faff', '#ffffff');
const SHAFT = tones('#8c7448', '#e8d8b0', '#fffbe8');
const STRING = rgb('#f0e8d4');
const WHITE = rgb('#ffffff');

/** Đai quấn ngang cánh cung. */
const band = (stroke: WeaponStroke, on: OnLimb, outward: number, forward: number, material: Tones) =>
  slab(
    stroke,
    [
      on(forward - 2, outward - 0.7),
      on(forward + 1.8, outward - 0.3),
      on(forward + 1.6, outward + 1),
      on(forward - 2.2, outward + 0.6),
    ],
    material,
    0.5,
    0.08,
  );

/** Mỗi bậc một cây cung: cung gỗ, cung trúc, cung sừng sắt đen, cung mây, cung lửa, cung trăng, cung chòm sao, cung vây rồng. */
const SHAPES: BowShape[] = [
  {
    limb: [
      [2.7, 0, 1.6],
      [2.2, 5, 1.5],
      [0.2, 10, 1.3],
      [-3.2, 15, 0.9],
    ],
    detail(stroke, on) {
      band(stroke, on, 7, 1.4, ROPE);
      slab(stroke, [on(-2.4, 14), on(-4.4, 14.8), on(-3.6, 16.2), on(-2.2, 15.4)], WOOD, 0.5);
    },
  },
  {
    limb: [
      [2.7, 0, 1.4],
      [2.7, 5, 1.4],
      [0.5, 10.5, 1.2],
      [-3.2, 14, 1],
      [-2.7, 16.5, 0.7],
    ],
    detail(stroke, on) {
      band(stroke, on, 5.2, 2.7, stroke.steel);
      band(stroke, on, 10.2, 0.7, stroke.steel);
      slab(stroke, [on(-2.6, 16), on(-0.4, 18.6), on(1.8, 17.6), on(-1, 15.8)], LEAF, 0.6);
      slab(stroke, [on(1, 10), on(3.6, 13.2), on(4.8, 11.6), on(2, 9.4)], LEAF, 0.6, 0.06);
    },
  },
  {
    limb: [
      [2.7, 0, 1.7],
      [4.6, 4.6, 1.8],
      [1.5, 9.4, 1.5],
      [-3.6, 13.4, 1.2],
      [-1.9, 17, 0.7],
    ],
    detail(stroke, on) {
      slab(stroke, [on(4.7, 2.4), on(9, 6.8), on(3.8, 7)], DARK_IRON, 0.7);
      slab(stroke, [on(1.6, 7.8), on(4.6, 12.8), on(-0.4, 11.2)], DARK_IRON, 0.7);
      orb(stroke, on(4.2, 4.6), 0.8, BLOOD_GEM);
      orb(stroke, on(-0.9, 11.6), 0.7, BLOOD_GEM);
    },
  },
  {
    limb: [
      [2.7, 0, 1.4],
      [3.6, 4.4, 1.4],
      [1, 9.6, 1.3],
      [-3.6, 13.4, 1.1],
      [-2.7, 17, 1],
      [0.3, 18, 0.9],
      [1.7, 15.6, 0.7],
    ],
    detail(stroke, on) {
      const curl = [on(4.8, 2.6), on(6.6, 5), on(5.4, 7.4), on(4, 6.6)];
      stroke.painter.stroke(spotsOf(stroke, curl), 0.7, 0.4, GOLD, () => 0.62).endPart(1, 1);
      band(stroke, on, 9.6, 1, GOLD);
      orb(stroke, on(1.6, 15.8), 0.8, GOLD);
    },
  },
  {
    limb: [
      [2.7, 0, 1.6],
      [3.7, 5, 1.6],
      [1, 10, 1.4],
      [-3.4, 14, 1.1],
      [-1, 18, 0.6],
    ],
    detail(stroke, on) {
      slab(stroke, [on(3.8, 2.6), on(9, 8.8), on(5.4, 7.8), on(2.6, 8)], FLAME, 0.7);
      slab(stroke, [on(1.8, 8.2), on(5.8, 14.6), on(1.8, 13), on(-1.2, 12.4)], FLAME, 0.7);
      orb(stroke, on(3.4, 5), 0.8, BLOOD_GEM);
    },
  },
  {
    limb: [
      [3.9, 0, 2.5],
      [3.2, 5.4, 2.4],
      [0.7, 10.6, 1.9],
      [-3.6, 15.4, 0.8],
      [-4.9, 17.4, 0.5],
    ],
    detail(stroke, on) {
      // viền trăng sáng chạy ngoài lưng cung
      etch(stroke, [on(5.8, 1), on(5.2, 6), on(2.2, 11.4), on(-2.2, 16)], PEARL, 0.86, 0.35);
      stroke.painter.endPart(0, 0);
      orb(stroke, on(2.4, 7.2), 0.9, DEEP_SEA);
      orb(stroke, on(0.2, 11.2), 0.7, DEEP_SEA);
    },
  },
  {
    limb: [
      [2.7, 0, 1.7],
      [6.4, 4.4, 1.6],
      [2.4, 8, 1.4],
      [2.8, 12.4, 1.2],
      [-3.8, 16.4, 0.8],
    ],
    detail(stroke, on) {
      // mảnh vỡ lơ lửng ngoài lưng cung, mỗi khúc gãy là một ngôi sao
      slab(stroke, [on(7.4, 7), on(9.8, 9.6), on(6, 11.6), on(5.2, 9)], stroke.steel, 0.7);
      slab(stroke, [on(4.6, 14), on(5.8, 17.8), on(1.4, 17.2)], stroke.steel, 0.7);
      etch(stroke, [on(6.4, 4.4), on(7.6, 8.6)], STAR_GOLD, 0.8, 0.25);
      etch(stroke, [on(2.8, 12.4), on(4, 15.6)], STAR_GOLD, 0.8, 0.25);
      stroke.painter.endPart(0, 0);
      slab(stroke, [on(6.6, 1.2), on(9.8, 4.4), on(6.6, 7.4), on(4, 4.4)], STAR_GOLD, 0.7);
      orb(stroke, on(2.8, 12.4), 0.9, STAR_GOLD);
      orb(stroke, on(-3.8, 16.4), 0.8, STAR_GOLD);
    },
  },
  {
    limb: [
      [3.4, 0, 2.2],
      [5.6, 4.6, 2.2],
      [3.4, 10, 1.9],
      [-3.2, 14.4, 1.5],
      [-3, 18, 1.2],
      [1, 19, 0.9],
    ],
    detail(stroke, on) {
      // vây rồng san hô dựng dọc sống cung, đầu cánh ngậm ngọc
      for (const [forward, outward] of [
        [6.6, 2],
        [6.4, 6.4],
        [3.4, 11],
      ]) {
        slab(
          stroke,
          [on(forward - 0.6, outward - 1.8), on(forward + 4.8, outward + 3.2), on(forward - 1.6, outward + 2.6)],
          CORAL,
          0.8,
        );
      }
      etch(stroke, [on(4.4, 2), on(5, 5.4), on(3, 10), on(-2.6, 14)], DEEP_SEA, 0.56, 0.35);
      stroke.painter.endPart(0, 0);
      orb(stroke, on(1.6, 18), 1.8, PEARL);
    },
  },
];

/** Dây buộc vào đốt lùi xa nhất về phía tay kéo. */
const nockOf = (limb: LimbJoint[]) => limb.reduce((back, joint) => (joint[0] < back[0] ? joint : back));

/** Linh cung: weaponAngle là hướng mũi tên bay. */
export const BOW: WeaponArt = {
  reach: () => 5,
  floating: { height: 20, angle: -Math.PI / 5 },
  paint(stroke) {
    const { painter, weapon, steel, at, lift, pull, otherHand } = stroke;
    const { limb, detail } = SHAPES[weapon.tier];
    const nock = nockOf(limb);
    const longest = limb[limb.length - 1][1];
    const onLimb =
      (side: number): OnLimb =>
      (forward, outward) => {
        const bend = pull * (outward / longest) ** 2;
        return [forward - bend * 2.4, side * outward * (1 - pull * 0.09)];
      };
    const [restX, restY] = at(nock[0]);
    const pulled: Spot = [lerp(restX, otherHand.x, pull), lerp(restY, otherHand.y, pull)];
    const stringColor = lift > 0.5 ? brightOf(stroke) : STRING;
    for (const side of [-1, 1]) {
      drawString(stroke, at(...onLimb(side)(nock[0], nock[1])), pulled, stringColor);
    }
    painter.endPart(0, 0);
    for (const side of [-1, 1]) {
      const on = onLimb(side);
      const spots = limb.map(([forward, outward]) => at(...on(forward, outward)));
      const radiusAt = (t: number) => {
        const along = t * (limb.length - 1);
        const i = Math.min(limb.length - 2, Math.floor(along));
        return lerp(limb[i][2], limb[i + 1][2], along - i);
      };
      // cánh cung là một nét liền, bụng sáng lưng tối, thớ chạy dọc
      painter.cloth(
        limbPlace(spots, radiusAt),
        (u, v) => 0.7 - Math.abs(u - 0.42) * 0.62 + Math.sin(v * 26) * 0.04 + lift * 0.14,
        steel,
        4.4,
        longest * 1.3,
      );
      painter.endPart(1, 1);
      detail(stroke, on);
    }
    drawTassel(stroke, ...onLimb(1)(nock[0], nock[1]), 4);
    slab(
      stroke,
      [
        [1, -2.6],
        [4, -2.2],
        [4.4, 0],
        [4, 2.2],
        [1, 2.6],
      ],
      weapon.tier === 0 ? WOOD : LEATHER,
      0.9,
    );
    for (const n of [-1.6, 0, 1.6]) {
      etch(
        stroke,
        [
          [1.2, n],
          [4, n],
        ],
        weapon.tier >= 3 ? GOLD : ROPE,
        0.6,
        0.22,
      );
    }
    painter.endPart(0, 0);
    if (weapon.tier >= 3) {
      orb(stroke, [4.2, 0], 0.9, MOONLIGHT);
    }
    if (pull > NOCKED_FROM) {
      paintArrow(stroke, pulled);
    }
    drawAura(stroke, -2, 6, longest, 8);
  },
};

/** Nét liền đi qua các đốt, bề dày đổi dần theo từng đốt. */
function limbPlace(spots: Spot[], radiusAt: (t: number) => number): (u: number, v: number) => Spot {
  return (u, v) => {
    const along = v * (spots.length - 1);
    const i = Math.min(spots.length - 2, Math.floor(along));
    const q = along - i;
    const [from, to] = [spots[i], spots[i + 1]];
    const before = spots[Math.max(0, i - 1)];
    const after = spots[Math.min(spots.length - 1, i + 2)];
    // hướng pha giữa hai đốt để chỗ nối không gãy
    const dx = lerp(to[0] - before[0], after[0] - from[0], q);
    const dy = lerp(to[1] - before[1], after[1] - from[1], q);
    const length = Math.hypot(dx, dy) || 1;
    const aside = (u * 2 - 1) * radiusAt(v);
    return [lerp(from[0], to[0], q) - (dy / length) * aside, lerp(from[1], to[1], q) + (dx / length) * aside];
  };
}
function drawString({ painter }: WeaponStroke, [x0, y0]: Spot, [x1, y1]: Spot, color: number) {
  const steps = Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) * painter.density);
  for (let i = 0; i <= steps; i++) {
    painter.dot(lerp(x0, x1, i / steps), lerp(y0, y1, i / steps), color);
  }
}
function paintArrow(stroke: WeaponStroke, tail: Spot) {
  const { painter, steel, at, lift } = stroke;
  painter.stroke([tail, at(9)], 0.35, 0.35, lift > 0 ? CHARGED : SHAFT, (_, side) => 0.66 + side * 0.2).endPart(1, 0);
  // đuôi lông
  const [tipX, tipY] = at(9);
  const length = Math.hypot(tipX - tail[0], tipY - tail[1]) || 1;
  const [dx, dy] = [(tipX - tail[0]) / length, (tipY - tail[1]) / length];
  for (const side of [-1, 1]) {
    painter.plate(
      [
        tail[0] + dx,
        tail[1] + dy,
        tail[0] - dy * side * 1.3,
        tail[1] + dx * side * 1.3,
        tail[0] + dx * 2.4 - dy * side * 1.3,
        tail[1] + dy * 2.4 + dx * side * 1.3,
        tail[0] + dx * 3.6,
        tail[1] + dy * 3.6,
      ],
      ROPE,
      0.4,
      side * 0.06,
    );
  }
  painter.endPart(1, 0);
  slab(
    stroke,
    [
      [7.4, -1.8],
      [12.4, 0],
      [7.4, 1.8],
      [8.4, 0],
    ],
    lift > 0 ? CHARGED : steel,
    0.7,
  );
  if (lift > 0) {
    const spark = 1.5 + lift * 1.6;
    for (let d = -spark; d <= spark; d += 0.5) {
      painter.dot(...at(10.6, d), brightOf(stroke)).dot(...at(10.6 + d, 0), WHITE);
    }
  }
}
