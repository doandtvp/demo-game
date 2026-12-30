import { PLAIN_CRESCENT } from '../../drawing/crescent-blade';
import type { CrescentShape } from '../../drawing/crescent-blade';
import { lerp } from '../../drawing/math';
import { dimTones, tones } from '../../drawing/tones';
import {
  BLOOD_GEM,
  CORAL,
  DEEP_SEA,
  drawAura,
  etch,
  FLAME,
  flat,
  GOLD,
  LEAF,
  MOONLIGHT,
  onBothSides,
  orb,
  PEARL,
  slab,
  STAR_GOLD,
} from './weapon-kit';
import type { Mark, WeaponArt, WeaponStroke } from './weapon-kit';

const IRON = tones('#2c2438', '#5c546c', '#a49cb8');
/** Phóng hết xích thì lưỡi rời tay bao xa. */
const CHAIN_REACH = 14;

interface TierArt extends CrescentShape {
  /** Hoa văn trên lưỡi, vẽ cho từng nửa. */
  detail: (stroke: WeaponStroke, on: (along: number, across: number) => Mark) => void;
}

/** Mỗi bậc một dáng lưỡi: nha gỗ cùn, nha lá trúc, nha răng dơi, nha mây, nha lửa, nha song nguyệt, nha vỡ sao, nha vây rồng. */
const SHAPES: TierArt[] = [
  {
    edge: [
      [-1.4, -7.4],
      [2.4, -6.2],
      [5, -3.4],
      [6.4, 0],
    ],
    body: [
      [0, -6],
      [2.8, -4.4],
      [4.4, -2],
      [5, 0],
    ],
    hollow: [
      [0.6, 5],
      [1.8, 3.4],
      [2.8, 2.8],
    ],
    detail(stroke, on) {
      etch(stroke, [on(2, 4.6), on(4.2, 5)], IRON, 0.5, 0.3);
    },
  },
  {
    edge: [
      [-2.6, -9],
      [-0.4, -7.6],
      [3.4, -6.6],
      [4.6, -3.4],
      [6, -1.8],
      [9.6, 0],
    ],
    body: [
      [0, -6.8],
      [2.6, -5.2],
      [3.6, -2.4],
      [6.4, 0],
    ],
    hollow: PLAIN_CRESCENT.hollow,
    detail(stroke, on) {
      slab(stroke, [on(1.2, 7), on(3.4, 10.2), on(5.6, 10), on(3, 6.6)], LEAF, 0.6);
      orb(stroke, on(3, 4.6), 0.6, LEAF);
    },
  },
  {
    edge: [
      [-4, -9.8],
      [0.4, -8.4],
      [4.6, -10],
      [4.8, -5.6],
      [6.2, -2.6],
      [11.4, 0],
    ],
    body: [
      [-0.6, -7.4],
      [2.6, -6.6],
      [3.4, -4.4],
      [4.4, -1.8],
      [7.6, 0],
    ],
    hollow: PLAIN_CRESCENT.hollow,
    detail(stroke, on) {
      orb(stroke, on(3.4, 3.4), 0.7, BLOOD_GEM);
      orb(stroke, on(1.2, 6.4), 0.6, BLOOD_GEM);
    },
  },
  {
    edge: [
      [-1, -10.6],
      [-4.4, -10.4],
      [-3.6, -8.4],
      [1.4, -8.8],
      [5, -5.6],
      [6.2, -2.4],
      [11, 0],
    ],
    body: PLAIN_CRESCENT.body,
    hollow: PLAIN_CRESCENT.hollow,
    detail(stroke, on) {
      etch(stroke, [on(1.8, 6), on(4.2, 4), on(4, 2), on(2.8, 2.2)], GOLD, 0.7, 0.35);
      orb(stroke, on(-2.8, 9.2), 0.7, GOLD);
    },
  },
  {
    edge: [
      [-8, -8.6],
      [-3.4, -9.4],
      [-5, -12],
      [1.4, -10],
      [5, -6.4],
      [6.8, -2.8],
      [13.4, 0],
    ],
    body: [
      [-3.4, -8],
      [0.6, -8.2],
      [3.6, -5.4],
      [5, -2],
      [9, 0],
    ],
    hollow: PLAIN_CRESCENT.hollow,
    detail(stroke, on) {
      etch(stroke, [on(1, 7), on(4.4, 4.4), on(4.8, 1.2)], FLAME, 0.8, 0.4);
      etch(stroke, [on(-0.4, 2.6), on(3.4, 4)], GOLD, 0.6, 0.35);
    },
  },
  {
    edge: [
      [-9, -7.6],
      [-6, -10.6],
      [-0.6, -11.4],
      [4.4, -8.6],
      [7, -4.4],
      [7.4, -2],
      [14, 0],
    ],
    body: [
      [-4.6, -9],
      [-0.4, -9.4],
      [3.4, -7],
      [5.4, -3.6],
      [5.6, -1.6],
      [9.6, 0],
    ],
    hollow: [
      [-1.4, 7.6],
      [1.4, 5.6],
      [3, 3.2],
    ],
    detail(stroke, on) {
      // vầng trăng thứ hai nằm trong lòng vầng thứ nhất
      etch(stroke, [on(-3.6, 6.4), on(-0.6, 5.4), on(1, 3)], MOONLIGHT, 0.9, 0.5);
      etch(stroke, [on(0.6, 7.8), on(4, 5), on(5.2, 1.8)], DEEP_SEA, 0.6, 0.3);
    },
  },
  {
    edge: [
      [-1, -8.4],
      [2, -10.4],
      [4.6, -7.4],
      [7.6, -5.6],
      [6.8, -2.4],
      [15, 0],
    ],
    body: [
      [0.6, -7.4],
      [3, -7.6],
      [5.6, -4.4],
      [5.4, -1.8],
      [10, 0],
    ],
    hollow: PLAIN_CRESCENT.hollow,
    detail(stroke, on) {
      // sừng vỡ rời thành hai mảnh, ánh sao kéo lại
      slab(stroke, [on(-2.6, 9.4), on(-0.6, 12.2), on(-6.6, 12.6)], stroke.steel, 0.7);
      slab(stroke, [on(-7.4, 11.4), on(-9.2, 13.2), on(-11.6, 9.4)], stroke.steel, 0.7);
      etch(stroke, [on(1.4, 9), on(-3, 11), on(-7, 11.8)], STAR_GOLD, 0.8, 0.25);
      etch(stroke, [on(4, 0.6), on(4, 4)], STAR_GOLD, 0.8, 0.3);
      etch(stroke, [on(2, 1.8), on(8.4, 1)], STAR_GOLD, 0.8, 0.3);
    },
  },
  {
    edge: [
      [-10.4, -7],
      [-6.6, -10.4],
      [-7.4, -13],
      [-1.4, -11.4],
      [0, -13.4],
      [4.6, -9.4],
      [7.4, -9],
      [7.8, -4.4],
      [9.4, -2.4],
      [16, 0],
    ],
    body: [
      [-5, -9],
      [-0.6, -9.8],
      [3.6, -7.4],
      [5.8, -5],
      [6.2, -2],
      [11, 0],
    ],
    hollow: [
      [-1.4, 7.6],
      [1.4, 5.6],
      [3, 3.2],
    ],
    detail(stroke, on) {
      etch(stroke, [on(-4, 8.8), on(1, 8), on(4.6, 4.2)], CORAL, 0.6, 0.45);
      etch(stroke, [on(-1, 8.6), on(-1.6, 11.2)], CORAL, 0.76, 0.3);
      etch(stroke, [on(3, 6.8), on(4.8, 8.6)], CORAL, 0.76, 0.3);
      etch(stroke, [on(5, 3), on(8.4, 0.8)], DEEP_SEA, 0.6, 0.3);
    },
  },
];

/** Từ nắm tay tới mũi giữa. */
const lengthOf = ({ edge }: CrescentShape) => edge[edge.length - 1][0];
/** Nửa kia lật qua trục cánh tay. */
const mirrored = (half: readonly Mark[]): Mark[] => [
  ...half,
  ...half
    .filter(([, across]) => across !== 0)
    .reverse()
    .map(([along, across]): Mark => [along, -across]),
];

/** Mắt xích bầu dục, cái nằm cái đứng xen nhau. */
function drawChain({ painter, at }: WeaponStroke, from: number, to: number) {
  const count = Math.max(2, Math.round((to - from) / 1.9));
  const [x0, y0] = at(from);
  const [x1, y1] = at(to);
  const turn = Math.atan2(y1 - y0, x1 - x0);
  for (let i = 0; i <= count; i++) {
    const t = i / count;
    const isEdgeOn = i % 2 === 1;
    painter.ellipse(lerp(x0, x1, t), lerp(y0, y1, t), 1.25, isEdgeOn ? 0.45 : 0.95, IRON, turn, 0.14).endPart(1, 0);
  }
}

/** Song nguyệt nha: mỗi nắm tay một lưỡi, phóng ra bằng xích. Thân thép sẫm, viền sáng. */
export const TWIN_CRESCENTS: WeaponArt = {
  reach: tier => lengthOf(SHAPES[tier]),
  trailLength: 16,
  chainReach: CHAIN_REACH,
  isPaired: true,
  floating: { height: 20, angle: Math.PI },
  paint(held) {
    const { painter, weapon, steel, lift, pull } = held;
    const { tier } = weapon;
    const away = pull * CHAIN_REACH;
    const stroke: WeaponStroke = {
      ...held,
      at: (along, across = 0) => held.at(along + away, across),
      local: (x, y) => {
        const [d, n] = held.local(x, y);
        return [d - away, n];
      },
    };
    if (away > 3) {
      drawChain(held, 0, away - 0.4);
    }
    const shape = SHAPES[tier];
    const frame = tier >= 4 ? GOLD : IRON;
    // khung ôm nắm tay
    for (const bar of [
      [
        [-0.4, -2.6],
        [-0.4, 2.6],
      ],
      [
        [-0.4, -2.4],
        [3.4, -3.8],
      ],
      [
        [-0.4, 2.4],
        [3.4, 3.8],
      ],
    ] as const) {
      etch(stroke, bar, frame, 0.6, 0.55);
    }
    painter.endPart(1, 1);
    const hollow = mirrored(shape.hollow);
    const isCharged = lift > 0.5;
    painter.plate(flat(stroke, [...mirrored(shape.edge), ...hollow]), steel, 0.8, 0.34).endPart(1, 0);
    painter.plate(
      flat(stroke, [...mirrored(shape.body), ...hollow]),
      isCharged ? steel : dimTones(steel, 0.58),
      1.6,
      isCharged ? 0.1 : -0.42,
    );
    painter.endPart(0, 1);
    const [ridgeEnd] = shape.body[shape.body.length - 1];
    etch(
      stroke,
      [
        [3.6, 0],
        [ridgeEnd - 0.4, 0],
      ],
      steel,
      0.66,
      0.4,
    );
    painter.endPart(0, 0);
    onBothSides(side => {
      shape.detail(stroke, (along, across) => [along, across * side]);
      painter.endPart(0, 0);
    });
    if (tier === 2) {
      orb(stroke, [5, 0], 0.8, BLOOD_GEM);
    } else if (tier >= 5) {
      orb(stroke, [3.6, 0], tier === 7 ? 1.7 : 1.1, PEARL);
    }
    drawAura(stroke, -4, lengthOf(shape), 9, 6);
  },
};
