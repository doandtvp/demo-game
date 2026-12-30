import { tones } from '../../drawing/tones';
import type { Tones } from '../../drawing/tones';
import {
  BLOOD_GEM,
  CORAL,
  DARK_IRON,
  DEEP_SEA,
  drawAura,
  drawGrip,
  drawTassel,
  etch,
  FLAME,
  GOLD,
  LEAF,
  LEATHER,
  MOONLIGHT,
  orb,
  PEARL,
  rod,
  slab,
  STAR_GOLD,
  WOOD,
  spotsOf,
} from './weapon-kit';
import type { Mark, WeaponArt, WeaponStroke } from './weapon-kit';

/** Từ tay cầm tới giữa đầu rìu. */
const HEAD_AT = 15;
const ROPE = tones('#7c6444', '#c8a878', '#f4e4c0');

/** Một mảnh của đầu rìu: dọc theo cán tính từ giữa đầu rìu, và lệch sang bên; lưỡi lớn ở phía dương. */
type Outline = [along: number, across: number][];

interface AxeShape {
  /** Lưỡi lớn ở phía chém tới. */
  front: Outline;
  /** Lưỡi nhỏ phía sau. */
  back: Outline;
  /** Mép sắc của lưỡi lớn, vẽ sáng lên. */
  edge: Outline;
  /** Mảnh lưỡi rời lơ lửng quanh đầu rìu. */
  shards?: Outline[];
  handle: Tones;
  /** Lưỡi rỗng giữa hay lưỡi vỡ thì không có lòng sẫm. */
  isHollow?: true;
  /** Hoa văn, vẽ sau khi đã có hai lưỡi; `on` tính từ giữa đầu rìu. */
  detail: (stroke: WeaponStroke, on: (along: number, across?: number) => Mark) => void;
}

/** Phần sẫm trong lòng lưỡi rìu nhỏ bằng bao nhiêu cả lưỡi. */
const INLAY = 0.68;

/** Mỗi bậc một cây rìu, bậc sau lớn hơn bậc trước: rìu buộc dây, rìu râu, rìu răng cưa, rìu mây, rìu lửa, rìu trăng, rìu vỡ quanh lõi sao, rìu sóng thần. */
const SHAPES: AxeShape[] = [
  {
    front: [
      [-1.4, 0.6],
      [-4.8, 5.4],
      [-4, 6.8],
      [0, 7.2],
      [4, 6.8],
      [4.8, 5.4],
      [1.4, 0.6],
    ],
    back: [
      [-1.4, -1],
      [-1.2, -2],
      [1.2, -2],
      [1.4, -1],
    ],
    edge: [
      [-4, 6.4],
      [0, 7],
      [4, 6.4],
    ],
    handle: WOOD,
    detail(stroke, on) {
      // dây thừng buộc lưỡi vào cán
      for (const [from, to] of [
        [on(-1.6, -2), on(1.6, 2)],
        [on(1.6, -2), on(-1.6, 2)],
        [on(-3, -1.3), on(-3, 1.3)],
        [on(-4, -1.3), on(-4, 1.3)],
      ] as const) {
        etch(stroke, [from, to], ROPE, 0.62, 0.4);
      }
      stroke.painter.endPart(1, 0);
      // vết sứt trên đá
      etch(stroke, [on(-2.6, 4.6), on(-1, 5.8)], stroke.steel, 0.16, 0.2);
      etch(stroke, [on(2, 3.6), on(2.8, 5.4)], stroke.steel, 0.16, 0.2);
    },
  },
  {
    front: [
      [-2, 0.6],
      [-3, 3.6],
      [-8, 6.4],
      [-6, 8.2],
      [0, 8],
      [5, 6.4],
      [2.4, 0.6],
    ],
    back: [
      [-1.4, -1],
      [2.4, -5.4],
      [1.6, -1],
    ],
    edge: [
      [-7, 7.4],
      [0, 7.8],
      [4.6, 6.6],
    ],
    handle: tones('#365c2c', '#74a458', '#c4e8a0'),
    detail(stroke, on) {
      for (const d of [-19, -13, -7]) {
        slab(stroke, [on(d - 0.4, -1.4), on(d + 0.5, -1.4), on(d + 0.5, 1.4), on(d - 0.4, 1.4)], LEAF, 0.5, -0.1);
      }
      slab(stroke, [on(-3, -1), on(-6.4, -5.2), on(-8.6, -4), on(-5.4, -1.4)], LEAF, 0.7);
      rod(stroke, on(-1.4), on(1.4), GOLD, 1.5);
      etch(stroke, [on(-2, 3.4), on(-0.4, 5.4), on(1.8, 4.6)], LEAF, 0.7, 0.3);
    },
  },
  {
    front: [
      [-1.8, 0.6],
      [-3.4, 4],
      [-8.4, 5],
      [-6, 8],
      [-2.4, 9],
      [0, 8],
      [2.4, 9],
      [6, 8],
      [8.4, 5],
      [3.4, 4],
      [1.8, 0.6],
    ],
    back: [
      [-1.8, -1],
      [-5.4, -4],
      [-3, -6.6],
      [0, -5.6],
      [3, -6.6],
      [5.4, -4],
      [1.8, -1],
    ],
    edge: [
      [-7.4, 6.4],
      [-2.4, 8.6],
      [0, 7.8],
      [2.4, 8.6],
      [7.4, 6.4],
    ],
    handle: DARK_IRON,
    detail(stroke, on) {
      rod(stroke, on(-2.8), on(2.8), DARK_IRON, 1.7);
      slab(stroke, [on(3, -1.8), on(9.4), on(3, 1.8)], DARK_IRON, 0.8);
      orb(stroke, on(0), 1.2, BLOOD_GEM);
      for (const side of [-1, 1]) {
        orb(stroke, on(side * 3.2, 5.4), 0.6, BLOOD_GEM);
      }
    },
  },
  {
    front: [
      [-2, 0.6],
      [-4, 3.4],
      [-8.6, 5.6],
      [-6.4, 8.6],
      [0, 10],
      [6.4, 8.6],
      [8.6, 5.6],
      [4, 3.4],
      [2, 0.6],
    ],
    back: [
      [-1.6, -1],
      [-4.4, -3.4],
      [-3, -6],
      [0, -4.6],
      [3, -6],
      [4.4, -3.4],
      [1.6, -1],
    ],
    edge: [
      [-7.6, 7],
      [-4, 9],
      [0, 9.8],
      [4, 9],
      [7.6, 7],
    ],
    handle: tones('#7088ac', '#c8d8ec', '#ffffff'),
    detail(stroke, on) {
      // hai cuộn mây vàng chạm trên lưỡi
      for (const side of [-1, 1]) {
        const curl = [
          on(side * 0.8, 2.6),
          on(side * 3.8, 4.6),
          on(side * 3.6, 6.8),
          on(side * 1.8, 6.6),
          on(side * 2.2, 5.4),
        ];
        stroke.painter.stroke(spotsOf(stroke, curl), 0.45, 0.3, GOLD, () => 0.68);
      }
      stroke.painter.endPart(1, 0);
      rod(stroke, on(-2.6), on(2.6), GOLD, 1.7);
      orb(stroke, on(0), 1, MOONLIGHT);
      slab(stroke, [on(3, -1.2), on(6.4), on(3, 1.2)], GOLD, 0.6);
    },
  },
  {
    front: [
      [-2, 0.6],
      [-3.4, 3.6],
      [-6, 4.6],
      [-11, 3],
      [-8.4, 7.4],
      [-4.6, 10],
      [0, 11],
      [4.6, 10],
      [8.4, 7.4],
      [11, 3],
      [6, 4.6],
      [3.4, 3.6],
      [2, 0.6],
    ],
    back: [
      [-1.8, -1],
      [-6.4, -3],
      [-2.6, -4],
      [0, -8.8],
      [2.4, -4.2],
      [6, -3.4],
      [1.8, -1],
    ],
    edge: [
      [-10, 4.4],
      [-8, 7.4],
      [-4.4, 9.8],
      [0, 10.8],
      [4.4, 9.8],
      [8, 7.4],
      [10, 4.4],
    ],
    handle: tones('#481420', '#8c2c30', '#d86450'),
    detail(stroke, on) {
      // ba lưỡi lửa liếm từ cổ rìu ra mép
      for (const [side, reach] of [
        [-1, 7],
        [0, 8],
        [1, 7],
      ]) {
        slab(stroke, [on(side * 1.4 - 0.8, 3), on(side * 4.6, reach), on(side * 1.4 + 0.8, 3)], FLAME, 0.6, 0.1);
      }
      rod(stroke, on(-2.6), on(2.6), GOLD, 1.8);
      slab(stroke, [on(3, -1.8), on(9.6), on(3, 1.8)], stroke.steel, 0.8);
      orb(stroke, on(0), 1.2, BLOOD_GEM);
    },
  },
  {
    front: [
      [-10.6, 2],
      [-10, 6.6],
      [-6, 10.6],
      [0, 12.2],
      [6, 10.6],
      [10, 6.6],
      [10.6, 2],
      [7.6, 5.4],
      [4.4, 6.8],
      [1.8, 6.8],
      [1.8, 0.6],
      [-1.8, 0.6],
      [-1.8, 6.8],
      [-4.4, 6.8],
      [-7.6, 5.4],
    ],
    back: [
      [-4.4, -3],
      [-2.6, -5.6],
      [0, -6.4],
      [2.6, -5.6],
      [4.4, -3],
      [1.4, -3.4],
      [1.4, -1],
      [-1.4, -1],
      [-1.4, -3.4],
    ],
    edge: [
      [-10, 5],
      [-6, 10.2],
      [0, 11.8],
      [6, 10.2],
      [10, 5],
    ],
    handle: tones('#48607c', '#a8bccc', '#f8fcff'),
    isHollow: true,
    detail(stroke, on) {
      etch(stroke, [on(-7, 8), on(-3, 9.6), on(0, 10), on(3, 9.6), on(7, 8)], DEEP_SEA, 0.5, 0.3);
      stroke.painter.endPart(0, 0);
      slab(stroke, [on(2.6, -1.5), on(8.4), on(2.6, 1.5)], MOONLIGHT, 0.7);
      // viên nguyệt châu giữa đầu rìu
      orb(stroke, on(0), 2.9, MOONLIGHT);
    },
  },
  {
    front: [
      [-2, 3.4],
      [-4.6, 7],
      [-4, 11.6],
      [0, 13],
      [4, 11.6],
      [4.6, 7],
      [2, 3.4],
    ],
    back: [
      [-1.8, -3.4],
      [-3, -5.6],
      [0, -10],
      [3, -5.6],
      [1.8, -3.4],
    ],
    edge: [
      [-4, 11.2],
      [0, 12.6],
      [4, 11.2],
    ],
    shards: [
      [
        [-6, 7.4],
        [-10.4, 5.4],
        [-13, 0.6],
        [-8.6, 3],
        [-5.4, 4.6],
      ],
      [
        [-5.4, 8.6],
        [-9.4, 7.4],
        [-8, 9.8],
        [-5.4, 11.2],
      ],
      [
        [6, 7.4],
        [10.4, 5.4],
        [13, 0.6],
        [8.6, 3],
        [5.4, 4.6],
      ],
      [
        [5.4, 8.6],
        [9.4, 7.4],
        [8, 9.8],
        [5.4, 11.2],
      ],
    ],
    handle: tones('#1c1c40', '#4848a0', '#a8a8f4'),
    isHollow: true,
    detail(stroke, on) {
      // lõi sao tám cánh hút các mảnh vỡ lại
      etch(stroke, [on(0, 3), on(0, 10)], STAR_GOLD, 0.8, 0.3);
      for (const side of [-1, 1]) {
        etch(stroke, [on(side * 2, 1), on(side * 8, 4.4)], STAR_GOLD, 0.8, 0.3);
        etch(stroke, [on(side * 1.4, 3.4), on(side * 7, 8.8)], STAR_GOLD, 0.8, 0.3);
      }
      stroke.painter.endPart(0, 0);
      slab(stroke, [on(-6), on(0, -1.8), on(8), on(0, 1.8)], STAR_GOLD, 0.7);
      slab(stroke, [on(0, -5.4), on(-1.8), on(0, 5.4), on(1.8)], STAR_GOLD, 0.7, 0.06);
      orb(stroke, on(0), 1.2, PEARL);
    },
  },
  {
    front: [
      [-2, 0.6],
      [-4, 3.6],
      [-8, 3],
      [-10, -1],
      [-13.4, 0],
      [-15, 5.4],
      [-12, 10.4],
      [-6.4, 12],
      [-2.8, 15],
      [0, 12],
      [2.8, 15],
      [6.4, 12],
      [12, 10.4],
      [15, 5.4],
      [13.4, 0],
      [10, -1],
      [8, 3],
      [4, 3.6],
      [2, 0.6],
    ],
    back: [
      [-1.8, -1],
      [-6.6, -2.6],
      [-10.4, -7],
      [-5, -6],
      [0, -9.6],
      [5, -6],
      [10.4, -7],
      [6.6, -2.6],
      [1.8, -1],
    ],
    edge: [
      [-13.2, 1],
      [-14.4, 5.2],
      [-11.6, 9.8],
      [-6.2, 11.6],
      [-2.8, 14.2],
      [0, 11.6],
      [2.8, 14.2],
      [6.2, 11.6],
      [11.6, 9.8],
      [14.4, 5.2],
      [13.2, 1],
    ],
    handle: DEEP_SEA,
    detail(stroke, on) {
      // hai con sóng cuộn khắc trên lưỡi, ngọn sóng bạc
      for (const side of [-1, 1]) {
        const wave = [
          on(side * 0.6, 8.6),
          on(side * 5, 9.6),
          on(side * 10, 7.6),
          on(side * 11, 4.4),
          on(side * 8.6, 3.6),
          on(side * 7.8, 5.6),
        ];
        stroke.painter.stroke(spotsOf(stroke, wave), 0.9, 0.4, DEEP_SEA, (_, side2) => 0.5 + side2 * 0.2);
        etch(stroke, [on(side * 1.6, 6), on(side * 5.4, 6.6)], PEARL, 0.7, 0.25);
        slab(stroke, [on(side * 2, -1.4), on(side * 5.6, -5.4), on(side * 3.8, -1)], CORAL, 0.6);
      }
      slab(stroke, [on(3, -2), on(11.6), on(3, 2)], CORAL, 0.8);
      orb(stroke, on(0), 3, PEARL);
    },
  },
];

/** Đại rìu: lưỡi lớn ở phía chém tới, lưỡi nhỏ phía sau, cán dài để cầm hai tay. */
export const AXE: WeaponArt = {
  reach: () => HEAD_AT + 4,
  trailLength: 25,
  floating: { height: 22, angle: Math.PI / 2 },
  paint(stroke) {
    const { painter, weapon, steel, lift, at } = stroke;
    const { isHollow, handle, front, back, edge, shards = [], detail } = SHAPES[weapon.tier];
    const on = (along: number, across = 0): Mark => [HEAD_AT + along, across];
    const shifted = (points: Outline, scale = 1) => points.map(([along, across]) => on(along * scale, across * scale));
    rod(stroke, [-8, 0], [HEAD_AT + 3, 0], handle, 1.1);
    etch(
      stroke,
      [
        [2.6, -0.45],
        [HEAD_AT - 5, -0.35],
      ],
      handle,
      0.82,
      0.2,
    );
    painter.endPart(0, 0);
    drawGrip(stroke, -5.4, 2, 1.25, LEATHER, weapon.tier >= 3 ? GOLD : ROPE);
    orb(stroke, [-8.6, 0], 1.5, weapon.tier === 0 ? WOOD : GOLD);
    slab(stroke, shifted(back), steel, 1.2, -0.12);
    slab(stroke, shifted(front), steel, 1.5);
    for (const shard of shards) {
      slab(stroke, shifted(shard), steel, 0.9);
    }
    if (!isHollow) {
      painter.plate(
        shifted(front, INLAY).flatMap(([d, n]) => at(d, n)),
        steel,
        0.7,
        -0.36,
      );
      painter.endPart(0, 0);
    }
    // mép mài: nét sáng rồi một nét trắng mảnh hơn
    etch(stroke, shifted(edge), steel, lift > 0.5 ? 1 : 0.96, 0.42);
    painter.endPart(0, 0);
    detail(stroke, on);
    drawTassel(stroke, HEAD_AT - 5, 1);
    drawAura(stroke, HEAD_AT - 6, HEAD_AT + 9, 9, 9);
  },
};
