import {
  CORAL,
  DARK_IRON,
  DEEP_SEA,
  BLOOD_GEM,
  drawAura,
  drawBlade,
  drawGrip,
  drawTassel,
  etch,
  FLAME,
  GOLD,
  LEAF,
  LEATHER,
  MOONLIGHT,
  onBothSides,
  orb,
  PEARL,
  rod,
  slab,
  STAR_GOLD,
  WOOD,
  spotsOf,
} from './weapon-kit';
import type { Mark, BladeStyle, Profile, WeaponArt, WeaponStroke } from './weapon-kit';

interface SwordShape {
  /** Từ tay tới mũi. */
  length: number;
  edge: Profile;
  /** Những mảnh lưỡi rời lơ lửng trước phần còn liền. */
  shards?: Profile[];
  style?: BladeStyle;
  /** Hoa văn trên lưỡi và chắn tay, vẽ sau khi đã có lưỡi. */
  detail: (stroke: WeaponStroke) => void;
}

/** Lưỡi bắt đầu ngay sau chắn tay. */
const BLADE_FROM = 3;
const POMMEL_AT = -4.6;

/** Mỗi bậc một thanh kiếm: kiếm gỗ, kiếm trúc, trọng kiếm sắt đen, kiếm mây, kiếm lửa, kiếm trăng, kiếm vỡ ghép bằng ánh sao, kiếm san hô. */
const SHAPES: SwordShape[] = [
  {
    length: 20.5,
    edge: [
      [BLADE_FROM, 1.5],
      [19, 1.4],
      [20.5, 0.6],
    ],
    detail(stroke) {
      // thớ gỗ
      etch(
        stroke,
        [
          [5, 0.5],
          [9, 0.3],
          [12, 0.6],
        ],
        WOOD,
        0.24,
        0.22,
      );
      etch(
        stroke,
        [
          [13, -0.5],
          [16, -0.3],
          [18, -0.6],
        ],
        WOOD,
        0.24,
        0.22,
      );
      stroke.painter.endPart(0, 0);
      rod(stroke, [2.4, -2.8], [2.4, 2.8], WOOD, 0.8);
      etch(
        stroke,
        [
          [3.4, -1.2],
          [4.6, 1.2],
        ],
        LEATHER,
        0.5,
        0.3,
      );
      stroke.painter.endPart(1, 0);
    },
  },
  {
    length: 22.5,
    edge: [
      [BLADE_FROM, 1.5],
      [18, 1.4],
      [22.5, 0],
    ],
    detail(stroke) {
      for (const d of [8, 14]) {
        slab(
          stroke,
          [
            [d - 0.4, -1.9],
            [d + 0.6, -1.9],
            [d + 0.6, 1.9],
            [d - 0.4, 1.9],
          ],
          stroke.steel,
          0.6,
          0.12,
        );
      }
      slab(
        stroke,
        [
          [2.8, 1.4],
          [5.4, 5.6],
          [6.6, 3.4],
          [4, 1],
        ],
        LEAF,
        0.6,
      );
      slab(
        stroke,
        [
          [2.8, -1.4],
          [5, -4.8],
          [5.8, -2.8],
          [4, -1],
        ],
        LEAF,
        0.6,
        -0.08,
      );
      rod(stroke, [2.4, -2.4], [2.4, 2.4], GOLD, 0.7);
    },
  },
  {
    length: 23.5,
    edge: [
      [BLADE_FROM, 1.8],
      [5.4, 2.5],
      [19, 2.2],
      [23.5, 0],
    ],
    style: { fuller: { from: 5.6, to: 18.4, width: 0.6 } },
    detail(stroke) {
      onBothSides(side =>
        slab(
          stroke,
          [
            [1.6, side * 0.6],
            [2.6, side * 4],
            [5.8, side * 5.6],
            [4.4, side * 2.4],
            [3.4, side * 0.6],
          ],
          DARK_IRON,
          0.8,
        ),
      );
      for (const d of [7.6, 11.6, 15.6]) {
        orb(stroke, [d, 0], 0.7, BLOOD_GEM);
      }
      orb(stroke, [2.6, 0], 1.2, BLOOD_GEM);
    },
  },
  {
    length: 25,
    edge: [
      [BLADE_FROM, 1.6],
      [20, 1.6],
      [25, 0],
    ],
    style: { fuller: { from: 4, to: 17, width: 0.34 } },
    detail(stroke) {
      // chắn tay là hai cuộn mây vàng
      onBothSides(side => {
        const curl = [
          [2.2, side * 0.4],
          [2, side * 3],
          [3.6, side * 4.8],
          [5.4, side * 4],
          [5, side * 2.8],
          [4, side * 3.2],
        ] as Mark[];
        stroke.painter.stroke(spotsOf(stroke, curl), 0.9, 0.5, GOLD, (t, q) => 0.6 + q * 0.2 - t * 0.08).endPart(1, 1);
      });
      orb(stroke, [2.6, 0], 1, MOONLIGHT);
    },
  },
  {
    length: 25.5,
    edge: [
      [BLADE_FROM, 1.9],
      [6, 2.7],
      [9, 1.2],
      [12.5, 2.5],
      [15.5, 1],
      [19, 1.9],
      [21.5, 0.8],
      [25.5, 0],
    ],
    style: { fuller: { from: 4.4, to: 19, width: 0.4, tones: FLAME } },
    detail(stroke) {
      // chắn tay là đôi cánh lửa
      onBothSides(side => {
        slab(
          stroke,
          [
            [1.8, side * 0.6],
            [2.4, side * 4],
            [6.8, side * 6.4],
            [4.8, side * 3.4],
            [7.4, side * 3.8],
            [4, side * 1],
          ],
          FLAME,
          0.8,
          side * stroke.up * 0.06,
        );
      });
      orb(stroke, [2.6, 0], 1.2, BLOOD_GEM);
    },
  },
  {
    length: 26,
    edge: [
      [BLADE_FROM, 1.5],
      [10, 1.5],
      [18, 2.3],
      [21, 1.8],
      [26, 0],
    ],
    style: { fuller: { from: 6, to: 20, width: 0.36, tones: MOONLIGHT } },
    detail(stroke) {
      // chắn tay là vầng trăng khuyết ôm lấy gốc lưỡi
      onBothSides(side => {
        const horn = [
          [1.8, side * 0.6],
          [2.4, side * 3.4],
          [4.6, side * 5],
          [8.6, side * 5],
        ] as Mark[];
        stroke.painter
          .stroke(spotsOf(stroke, horn), 1.3, 0.2, MOONLIGHT, (t, q) => 0.6 + q * 0.2 + t * 0.06)
          .endPart(1, 1);
      });
      orb(stroke, [2.4, 0], 1.3, DEEP_SEA);
      orb(stroke, [17.6, 0], 0.8, PEARL);
    },
  },
  {
    length: 28,
    edge: [
      [BLADE_FROM, 1.7],
      [7, 3],
      [11, 2.5],
      [12.4, 0.6],
    ],
    shards: [
      [
        [13, 1],
        [14.4, 2.6],
        [18.6, 2.3],
        [19.6, 0.4],
      ],
      [
        [20.6, 0.8],
        [22, 2.2],
        [28, 0],
      ],
    ],
    detail(stroke) {
      // ánh sao nối các mảnh, chắn tay là ngôi sao bốn cánh
      etch(
        stroke,
        [
          [5, 0],
          [14.6, 0.2],
          [22.6, 0],
        ],
        STAR_GOLD,
        0.8,
        0.3,
      );
      stroke.painter.endPart(0, 0);
      onBothSides(side =>
        slab(
          stroke,
          [
            [1, side * 0.8],
            [2.6, side * 7],
            [4.4, side * 0.8],
          ],
          STAR_GOLD,
          0.6,
        ),
      );
      slab(
        stroke,
        [
          [0.4, 0],
          [2.6, -1.4],
          [7, 0],
          [2.6, 1.4],
        ],
        STAR_GOLD,
        0.6,
        0.1,
      );
      orb(stroke, [2.6, 0], 0.9, PEARL);
    },
  },
  {
    length: 28.5,
    edge: [
      [BLADE_FROM, 2.1],
      [6.4, 3.2],
      [8, 1.9],
      [12, 3.1],
      [13.6, 1.9],
      [18, 3.2],
      [19.6, 2.1],
      [28.5, 0],
    ],
    style: { fuller: { from: 6, to: 24, width: 0.5, tones: DEEP_SEA } },
    detail(stroke) {
      // chắn tay là hai nhánh san hô, giữa ngậm viên ngọc trai
      const { painter, at } = stroke;
      onBothSides(side => {
        const branch = [
          [2.2, side],
          [3.4, side * 4.6],
          [8.8, side * 7],
        ] as Mark[];
        painter.stroke(spotsOf(stroke, branch), 1.1, 0.4, CORAL, (t, q) => 0.54 + q * 0.22 + t * 0.12);
        painter.stroke([at(3.2, side * 3.6), at(7, side * 4)], 0.7, 0.3, CORAL, (_, q) => 0.62 + q * 0.2);
        painter.stroke([at(3.4, side * 5), at(0.6, side * 7)], 0.7, 0.3, CORAL, (_, q) => 0.5 + q * 0.2).endPart(1, 1);
      });
      orb(stroke, [2.6, 0], 2, PEARL);
    },
  },
];

export const SWORD: WeaponArt = {
  reach: tier => SHAPES[tier].length,
  trailLength: 27,
  floating: { height: 30, angle: Math.PI / 2 },
  paint(stroke) {
    const { weapon } = stroke;
    const { edge, shards = [], style, length, detail } = SHAPES[weapon.tier];
    drawTassel(stroke, POMMEL_AT);
    drawGrip(stroke, -3.8, 2, 1, LEATHER, weapon.tier >= 3 ? GOLD : WOOD);
    for (const piece of [edge, ...shards]) {
      drawBlade(stroke, piece, style);
    }
    detail(stroke);
    orb(stroke, [POMMEL_AT, 0], 1.1, weapon.tier === 0 ? WOOD : GOLD);
    drawAura(stroke, 5, length, 3.4);
  },
};
