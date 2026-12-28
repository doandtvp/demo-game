import { rgb } from '../../drawing/colors';
import { WHITE } from '../../drawing/palette';
import { CORAL, DEEP_SEA, HANDLE_WOOD, HILT_GOLD, PEARL, SEA_FOAM, STAR_GOLD, STARLIGHT } from './weapon-kit';
import type { WeaponArt, WeaponStroke } from './weapon-kit';

/** Mép lưỡi: cách tay cầm bao xa thì nửa bề ngang rộng bao nhiêu. */
type BladeEdge = [along: number, halfWidth: number][];

interface SwordShape {
  /** Từ tay tới mũi. */
  length: number;
  edge: BladeEdge;
  /** Những mảnh lưỡi rời lơ lửng trước phần còn liền. */
  shards?: BladeEdge[];
  /** Hoa văn trên lưỡi và chắn tay, vẽ sau khi đã có lưỡi. */
  detail: (stroke: WeaponStroke) => void;
}

/** Lưỡi bắt đầu ngay sau chắn tay. */
const BLADE_FROM = 3;
const POMMEL_AT = -4.6;
const EMBER = rgb('#ffd060');
const DARK_FLAME = rgb('#a83018');
const DARK_IRON = rgb('#38385c');
const BLOOD_GEM = rgb('#ff6a7a');
const LEAF = rgb('#7fb85c');
const JADE = rgb('#2cb8b0');
const MOON = rgb('#d8fff8');

/** Hai bên lưỡi giống nhau thì vẽ một lần cho cả hai. */
const onBothSides = (paint: (side: 1 | -1) => void) => {
  paint(-1);
  paint(1);
};

/** Mỗi bậc một thanh kiếm: kiếm gỗ, kiếm trúc, trọng kiếm sắt đen, kiếm mây, kiếm lửa, kiếm trăng, kiếm vỡ ghép bằng ánh sao, kiếm san hô. */
const SHAPES: SwordShape[] = [
  {
    length: 20.5,
    edge: [
      [BLADE_FROM, 1.4],
      [19, 1.4],
      [20.5, 0.6],
    ],
    detail({ raster, weapon, at }) {
      raster
        .line(...at(6, 0.4), ...at(11, 0.4), weapon.blade[0])
        .line(...at(14, -0.5), ...at(17, -0.5), weapon.blade[0])
        .line(...at(2.4, -2.6), ...at(2.4, 2.6), HANDLE_WOOD[1], 2);
    },
  },
  {
    length: 22.5,
    edge: [
      [BLADE_FROM, 1.4],
      [18, 1.4],
      [22.5, 0],
    ],
    detail({ raster, weapon, at }) {
      for (const d of [8, 14]) {
        raster.line(...at(d, -1.8), ...at(d, 1.8), weapon.blade[0]).line(...at(d + 1, -1), ...at(d + 1, 1), WHITE);
      }
      raster
        .line(...at(2.4, -2.4), ...at(2.4, 2.4), HILT_GOLD)
        .line(...at(2.6, 2), ...at(6, 4.6), LEAF, 2)
        .line(...at(2.6, -2), ...at(5, -3.8), LEAF);
    },
  },
  {
    length: 23.5,
    edge: [
      [BLADE_FROM, 1.6],
      [5.4, 2.3],
      [19, 2.1],
      [23.5, 0],
    ],
    detail({ raster, at }) {
      raster.line(...at(6), ...at(18), DARK_IRON);
      onBothSides(side =>
        raster.line(...at(2.4, side), ...at(4.2, side * 4.4), DARK_IRON, 2).dot(...at(5.4, side * 4.8), DARK_IRON),
      );
      raster
        .dot(...at(2.6), BLOOD_GEM)
        .dot(...at(8), BLOOD_GEM)
        .dot(...at(12), BLOOD_GEM);
    },
  },
  {
    length: 25,
    edge: [
      [BLADE_FROM, 1.5],
      [20, 1.5],
      [25, 0],
    ],
    detail({ raster, weapon, at }) {
      raster.line(...at(4), ...at(20), weapon.blade[0]);
      // chắn tay là hai cuộn mây
      onBothSides(side =>
        raster
          .line(...at(2.2, 0), ...at(2.2, side * 3), HILT_GOLD, 2)
          .line(...at(2.4, side * 4), ...at(4.6, side * 4.4), HILT_GOLD)
          .line(...at(4.8, side * 3.4), ...at(4.4, side * 2.6), HILT_GOLD),
      );
    },
  },
  {
    length: 25.5,
    edge: [
      [BLADE_FROM, 1.8],
      [6, 2.5],
      [9, 1],
      [12.5, 2.3],
      [15.5, 0.8],
      [19, 1.7],
      [21.5, 0.7],
      [25.5, 0],
    ],
    detail({ raster, weapon, at }) {
      raster.line(...at(4), ...at(19), weapon.glow);
      // chắn tay là đôi cánh lửa
      onBothSides(side =>
        raster
          .line(...at(2.2, side), ...at(3.6, side * 4), DARK_FLAME, 2)
          .line(...at(3.6, side * 4), ...at(7, side * 5.4), EMBER)
          .line(...at(2.4, side * 3.4), ...at(4, side * 5.4), EMBER),
      );
      raster.dot(...at(2.4), WHITE);
    },
  },
  {
    length: 26,
    edge: [
      [BLADE_FROM, 1.4],
      [10, 1.4],
      [18, 2.1],
      [21, 1.7],
      [26, 0],
    ],
    detail({ raster, at }) {
      raster.line(...at(6), ...at(20), JADE).dot(...at(17), WHITE);
      // chắn tay là vầng trăng khuyết ôm lấy gốc lưỡi
      onBothSides(side =>
        raster
          .line(...at(1.8, side), ...at(3, side * 3.4), MOON, 2)
          .line(...at(3, side * 3.6), ...at(5.4, side * 4.8), MOON, 2)
          .line(...at(5.6, side * 4.8), ...at(8, side * 4.6), MOON),
      );
      raster.dot(...at(2.4), JADE);
    },
  },
  {
    length: 28,
    edge: [
      [BLADE_FROM, 1.6],
      [7, 2.8],
      [11, 2.4],
      [12.4, 0.6],
    ],
    shards: [
      [
        [13, 1],
        [14.4, 2.4],
        [18.6, 2.2],
        [19.6, 0.4],
      ],
      [
        [20.6, 0.8],
        [22, 2],
        [28, 0],
      ],
    ],
    detail({ raster, at }) {
      // ánh sao nối các mảnh, chắn tay là ngôi sao bốn cánh
      raster.line(...at(11), ...at(14.6), STARLIGHT).line(...at(18.4), ...at(22), STARLIGHT);
      raster
        .dot(...at(8, 1), STARLIGHT)
        .dot(...at(16.4, -1), STARLIGHT)
        .dot(...at(24), WHITE);
      onBothSides(side =>
        raster.beginPart().polygon([...at(1, side), ...at(2.6, side * 6.4), ...at(4.4, side)], STAR_GOLD, 0.6),
      );
      raster.dot(...at(2.6), WHITE);
    },
  },
  {
    length: 28.5,
    edge: [
      [BLADE_FROM, 2],
      [6.4, 3],
      [8, 1.7],
      [12, 2.9],
      [13.6, 1.8],
      [18, 3],
      [19.6, 2],
      [28.5, 0],
    ],
    detail({ raster, at }) {
      raster.line(...at(6), ...at(24), DEEP_SEA).line(...at(7, 0.6), ...at(12, 0.6), SEA_FOAM);
      // chắn tay là hai nhánh san hô, giữa ngậm viên ngọc trai
      onBothSides(side =>
        raster
          .line(...at(2.2, side), ...at(3.6, side * 5), CORAL[1], 2)
          .line(...at(3.6, side * 5), ...at(8.4, side * 6.6), CORAL[1])
          .line(...at(3.4, side * 3.6), ...at(6.8, side * 4), CORAL[2])
          .line(...at(3.2, side * 5), ...at(1, side * 6.6), CORAL[1]),
      );
      raster.beginPart().ellipse(...at(2.6), 1.9, 1.9, PEARL);
    },
  },
];

/** Lưỡi hai màu: nửa hướng lên trời sáng, nửa dưới tối. */
function paintBlade({ raster, weapon, at }: WeaponStroke, edge: BladeEdge) {
  const { blade, glow } = weapon;
  const upper = at(0, 1)[1] < at(0, -1)[1] ? 1 : -1;
  const half = (side: number) => edge.flatMap(([along, width]) => at(along, width * side));
  const spine = [...edge].reverse().flatMap(([along]) => at(along));
  raster.beginPart().polygon([...half(-upper), ...spine], [blade[0], blade[0], blade[1]], 0);
  raster.polygon([...half(upper), ...spine], [blade[1], blade[1], blade[2]], 0);
  const last = edge.length - 1;
  for (let i = 0; i < last; i++) {
    const [[from, fromWidth], [to, toWidth]] = [edge[i], edge[i + 1]];
    raster.line(...at(from, fromWidth * upper), ...at(to, toWidth * upper), glow);
  }
}

export const SWORD: WeaponArt = {
  reach: tier => SHAPES[tier].length,
  trailLength: 27,
  floating: { height: 30, angle: Math.PI / 2 },
  paint(stroke) {
    const { raster, look, weapon, at, lift } = stroke;
    const { edge, shards = [], length, detail } = SHAPES[weapon.tier];
    const [pommelX, pommelY] = at(POMMEL_AT);
    raster.line(pommelX, pommelY, pommelX - 1, pommelY + 4, look.sash[1]).dot(pommelX - 1, pommelY + 5, look.sash[2]);
    raster.beginPart().capsule(...at(-3.8), 1, ...at(2), 1, HANDLE_WOOD);
    for (const piece of [edge, ...shards]) {
      paintBlade(stroke, piece);
    }
    detail(stroke);
    raster.dot(pommelX, pommelY, HILT_GOLD);
    if (lift > 0.5) {
      raster.line(...at(BLADE_FROM + 1), ...at(length), WHITE);
    }
  },
};
