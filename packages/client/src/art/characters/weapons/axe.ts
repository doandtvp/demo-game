import { darkenRamp, ramp, rgb } from '../../drawing/colors';
import type { Ramp } from '../../drawing/colors';
import { WHITE } from '../../drawing/palette';
import { CORAL, DEEP_SEA, HANDLE_WOOD, HILT_GOLD, PEARL, SEA_FOAM, STAR_GOLD, STARLIGHT } from './weapon-kit';
import type { WeaponArt, WeaponStroke } from './weapon-kit';

/** Từ tay cầm tới giữa đầu rìu. */
const HEAD_AT = 15;

/** Một mảnh của đầu rìu: dọc theo cán tính từ giữa đầu rìu, và lệch sang bên; lưỡi lớn ở phía dương. */
type Outline = [along: number, across: number][];

interface AxeShape {
  /** Lòng lưỡi lớn sẫm còn bao nhiêu, cho mép sắc nổi lên; lưỡi rỗng giữa thì không có. */
  inlayShade?: number;
  handle: Ramp;
  /** Lưỡi lớn ở phía chém tới. */
  front: Outline;
  /** Lưỡi nhỏ phía sau. */
  back: Outline;
  /** Mép sắc của lưỡi lớn, vẽ sáng lên. */
  edge: Outline;
  /** Mảnh lưỡi rời lơ lửng quanh đầu rìu. */
  shards?: Outline[];
  /** Hoa văn, vẽ sau khi đã có hai lưỡi; `on` tính từ giữa đầu rìu. */
  detail: (stroke: WeaponStroke, on: (along: number, across?: number) => [number, number]) => void;
}

/** Phần sẫm trong lòng lưỡi rìu nhỏ bằng bao nhiêu cả lưỡi. */
const INLAY = 0.66;
const CORD = rgb('#c8a878');
const LEAF = rgb('#7fb85c');
const DARK_IRON = ramp('#26263e', '#44446c', '#7474a8');
const BLOOD_GEM = rgb('#ff6a7a');
const EMBER = rgb('#ffd060');
const JADE = rgb('#2cb8b0');
const MOON = rgb('#d8fff8');

/** Mỗi bậc một cây rìu, bậc sau lớn hơn bậc trước: rìu buộc dây, rìu râu, rìu răng cưa, rìu mây, rìu lửa, rìu trăng, rìu vỡ quanh lõi sao, rìu sóng thần. */
const SHAPES: AxeShape[] = [
  {
    inlayShade: 0.7,
    handle: HANDLE_WOOD,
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
    detail({ raster }, on) {
      raster
        .line(...on(-1.6, -2), ...on(1.6, 2), CORD)
        .line(...on(1.6, -2), ...on(-1.6, 2), CORD)
        .line(...on(-3, -1), ...on(-3, 1), CORD);
    },
  },
  {
    inlayShade: 0.7,
    handle: ramp('#4f7a40', '#7fae62', '#b4d890'),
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
    detail({ raster }, on) {
      for (const d of [-19, -13, -7]) {
        raster.line(...on(d, -1.4), ...on(d, 1.4), rgb('#3c5c34'));
      }
      raster.line(...on(-3, -1), ...on(-7, -3.8), LEAF, 2).line(...on(-1, 0), ...on(1, 0), HILT_GOLD, 2);
    },
  },
  {
    inlayShade: 0.62,
    handle: DARK_IRON,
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
    detail({ raster }, on) {
      raster.beginPart().capsule(...on(-2.6), 1.5, ...on(2.6), 1.5, DARK_IRON);
      raster.beginPart().polygon([...on(3, -1.6), ...on(9, 0), ...on(3, 1.6)], DARK_IRON, 0.6);
      raster.dot(...on(0), BLOOD_GEM).dot(...on(1), BLOOD_GEM);
    },
  },
  {
    inlayShade: 0.72,
    handle: ramp('#8aa0c0', '#c8d8ec', '#ffffff'),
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
    detail({ raster, weapon }, on) {
      // hai cuộn mây vàng chạm trên lưỡi
      for (const side of [-1, 1]) {
        raster
          .line(...on(side * 0.8, 2.4), ...on(side * 3.4, 5), HILT_GOLD)
          .line(...on(side * 3.4, 5), ...on(side * 1.6, 6.4), HILT_GOLD)
          .dot(...on(side * 3, -4), weapon.blade[0]);
      }
      raster.beginPart().capsule(...on(-2.4), 1.5, ...on(2.4), 1.5, [HILT_GOLD, HILT_GOLD, WHITE]);
      raster.line(...on(-20, -1), ...on(-20, 1), HILT_GOLD, 2).dot(...on(4), HILT_GOLD);
    },
  },
  {
    inlayShade: 0.46,
    handle: ramp('#5c1c24', '#8c2c30', '#c85048'),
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
    detail({ raster, weapon }, on) {
      // ba lưỡi lửa liếm từ cổ rìu ra mép
      raster
        .line(...on(-1, 3), ...on(-4, 6.4), EMBER)
        .line(...on(0, 3), ...on(0, 7), EMBER)
        .line(...on(1, 3), ...on(4, 6.4), EMBER);
      raster.beginPart().capsule(...on(-2.4), 1.6, ...on(2.4), 1.6, [HILT_GOLD, HILT_GOLD, WHITE]);
      raster
        .beginPart()
        .polygon([...on(3, -1.6), ...on(9, 0), ...on(3, 1.6)], weapon.blade, 0.6)
        .line(...on(-20, -1), ...on(-20, 1), HILT_GOLD, 2)
        .dot(...on(0), weapon.glow);
    },
  },
  {
    handle: ramp('#5c7088', '#a8bccc', '#f0f8ff'),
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
    detail({ raster }, on) {
      raster.line(...on(-5, 8.6), ...on(0, 9.6), JADE).line(...on(0, 9.6), ...on(5, 8.6), JADE);
      // viên nguyệt châu giữa đầu rìu
      raster.beginPart().ellipse(...on(0), 2.8, 2.8, [JADE, MOON, WHITE]);
      raster
        .beginPart()
        .polygon([...on(3, -1.4), ...on(8, 0), ...on(3, 1.4)], [JADE, MOON, WHITE], 0.6)
        .line(...on(-6, -1), ...on(-6, 1), JADE)
        .line(...on(-20, -1), ...on(-20, 1), HILT_GOLD, 2);
    },
  },
  {
    handle: ramp('#24244c', '#4848a0', '#a0a0f0'),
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
    detail({ raster }, on) {
      // lõi sao tám cánh hút các mảnh vỡ lại
      raster.line(...on(0, 3), ...on(0, 10), STARLIGHT);
      for (const side of [-1, 1]) {
        raster.line(...on(side * 2, 1), ...on(side * 8, 4.4), STARLIGHT);
      }
      raster
        .beginPart()
        .polygon([...on(-6, 0), ...on(0, -1.6), ...on(7.6, 0), ...on(0, 1.6)], STAR_GOLD, 0.6)
        .polygon([...on(0, -5), ...on(-1.6, 0), ...on(0, 5), ...on(1.6, 0)], STAR_GOLD, 0.6)
        .dot(...on(0), WHITE)
        .dot(...on(1), WHITE)
        .line(...on(-20, -1), ...on(-20, 1), HILT_GOLD, 2);
    },
  },
  {
    handle: ramp('#1c5c78', '#2c98b0', '#a0f0f0'),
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
    detail({ raster }, on) {
      // hai con sóng cuộn khắc trên lưỡi
      for (const side of [-1, 1]) {
        raster
          .line(...on(side * 0.6, 9), ...on(side * 6.4, 9), DEEP_SEA, 2)
          .line(...on(side * 6.4, 9), ...on(side * 11, 6), DEEP_SEA, 2)
          .line(...on(side * 11, 6), ...on(side * 9, 4), DEEP_SEA)
          .line(...on(side * 2, 6), ...on(side * 6, 6), SEA_FOAM);
        raster.beginPart().polygon([...on(side * 2, -1.4), ...on(side * 5.4, -5), ...on(side * 3.6, -1)], CORAL, 0.6);
      }
      raster
        .beginPart()
        .polygon([...on(3, -1.8), ...on(11, 0), ...on(3, 1.8)], CORAL, 0.6)
        .line(...on(-20, -1), ...on(-20, 1), HILT_GOLD, 2)
        .line(...on(-6, -1.4), ...on(-6, 1.4), CORAL[1], 2);
      raster.beginPart().ellipse(...on(0), 3, 3, PEARL);
    },
  },
];

/** Đại rìu: lưỡi lớn ở phía chém tới, lưỡi nhỏ phía sau, cán dài để cầm hai tay. */
export const AXE: WeaponArt = {
  reach: () => HEAD_AT + 4,
  trailLength: 25,
  floating: { height: 22, angle: Math.PI / 2 },
  paint(stroke) {
    const { raster, look, weapon, at, lift } = stroke;
    const { inlayShade, handle, front, back, edge, shards = [], detail } = SHAPES[weapon.tier];
    const on = (along: number, across = 0) => at(HEAD_AT + along, across);
    const inlay = front.map(([along, across]): [number, number] => [along * INLAY, across * INLAY]);
    const outline = (points: Outline) => points.flatMap(([along, across]) => on(along, across));
    raster.beginPart().capsule(...at(-8), 1, ...at(HEAD_AT + 3), 1, handle);
    raster.line(...at(-7, -0.6), ...at(HEAD_AT - 4, -0.6), handle[2]);
    raster.dot(...at(-9), HILT_GOLD);
    raster.beginPart().polygon(outline(back), darkenRamp(weapon.blade, 0.86), 0.8);
    raster.beginPart().polygon(outline(front), weapon.blade, 1.4);
    for (const shard of shards) {
      raster.beginPart().polygon(outline(shard), weapon.blade, 0.8);
    }
    if (inlayShade) {
      raster.polygon(outline(inlay), darkenRamp(weapon.blade, inlayShade), 0);
    }
    for (let i = 1; i < edge.length; i++) {
      raster.line(...on(...edge[i - 1]), ...on(...edge[i]), lift > 0.5 ? WHITE : weapon.glow);
    }
    detail(stroke, on);
    const [knotX, knotY] = on(-5);
    raster.line(knotX, knotY, knotX - 1, knotY + 4, look.sash[1]);
  },
};
