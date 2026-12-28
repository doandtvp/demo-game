import { drawLinks } from '../../drawing/chain';
import { darkenRamp, ramp, rgb } from '../../drawing/colors';
import { drawCrescentBlade, PLAIN_CRESCENT } from '../../drawing/crescent-blade';
import type { CrescentShape } from '../../drawing/crescent-blade';
import { lerp } from '../../drawing/math';
import { WHITE } from '../../drawing/palette';
import { CORAL, DEEP_SEA, HILT_GOLD, PEARL, STARLIGHT } from './weapon-kit';
import type { WeaponArt, WeaponStroke } from './weapon-kit';

const FRAME_IRON = rgb('#5c546c');
const CHAIN_IRON = ramp('#4a4458', '#8c86a0', '#d8d4e6');
const LEAF = rgb('#7fb85c');
const BLOOD_GEM = rgb('#ff6a7a');
const EMBER = rgb('#ffd060');
const MOON = rgb('#d8fff8');
const JADE = rgb('#2cb8b0');
/** Phóng hết xích thì lưỡi rời tay bao xa. */
const CHAIN_REACH = 14;

interface TierArt extends CrescentShape {
  /** Hoa văn trên lưỡi, vẽ cho từng nửa. */
  detail: (
    raster: WeaponStroke['raster'],
    on: (along: number, across: number) => [number, number],
    weapon: WeaponStroke['weapon'],
  ) => void;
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
    detail(raster, on) {
      raster.line(...on(2, 4.4), ...on(4, 5), FRAME_IRON);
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
    detail(raster, on) {
      raster.line(...on(1.4, 7.4), ...on(4.6, 9.4), LEAF, 2).dot(...on(3, 4.6), LEAF);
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
    detail(raster, on) {
      raster
        .dot(...on(3.4, 3.4), BLOOD_GEM)
        .dot(...on(1.2, 6.4), BLOOD_GEM)
        .dot(...on(5, 0), BLOOD_GEM);
    },
  },
  {
    ...PLAIN_CRESCENT,
    edge: [
      [-1, -10.6],
      [-4.4, -10.4],
      [-3.6, -8.4],
      [1.4, -8.8],
      [5, -5.6],
      [6.2, -2.4],
      [11, 0],
    ],
    detail(raster, on) {
      raster
        .line(...on(2.2, 5.6), ...on(4, 3.4), HILT_GOLD)
        .line(...on(4, 3.4), ...on(3.2, 1.8), HILT_GOLD)
        .dot(...on(-2.6, 9), HILT_GOLD);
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
    detail(raster, on) {
      raster
        .line(...on(1.4, 6.6), ...on(4.4, 4), EMBER)
        .line(...on(4.4, 4), ...on(4.6, 1.4), EMBER)
        .line(...on(-0.4, 2.6), ...on(3.4, 4), HILT_GOLD);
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
    detail(raster, on) {
      // vầng trăng thứ hai nằm trong lòng vầng thứ nhất
      raster
        .line(...on(-3.4, 6.2), ...on(-0.6, 5.4), MOON)
        .line(...on(-0.6, 5.4), ...on(0.8, 3.2), MOON)
        .line(...on(1, 7.6), ...on(4, 5), JADE)
        .line(...on(4, 5), ...on(5, 2), JADE)
        .dot(...on(3.6, 0), WHITE);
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
    detail(raster, on, { blade }) {
      // sừng vỡ rời thành hai mảnh, ánh sao kéo lại
      raster.beginPart().polygon([...on(-2.6, 9.4), ...on(-0.6, 12), ...on(-6.4, 12.4)], blade, 0.6);
      raster.beginPart().polygon([...on(-7.4, 11.4), ...on(-9, 13), ...on(-11.4, 9.4)], blade, 0.6);
      raster
        .line(...on(1.4, 9), ...on(-3, 11), STARLIGHT)
        .dot(...on(-7, 11.8), STARLIGHT)
        .line(...on(4, 0), ...on(4, 4), STARLIGHT)
        .line(...on(2, 1.8), ...on(8, 1), STARLIGHT);
      raster.dot(...on(4, 1), WHITE);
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
    detail(raster, on) {
      raster
        .line(...on(-4, 8.6), ...on(1, 8), CORAL[1])
        .line(...on(1, 8), ...on(4.4, 4.4), CORAL[1])
        .line(...on(-1, 9), ...on(-1.4, 11), CORAL[2])
        .line(...on(3, 7), ...on(4.6, 8.4), CORAL[2])
        .line(...on(5, 3), ...on(8, 0.8), DEEP_SEA);
      raster.beginPart().ellipse(...on(3.4, 0), 1.7, 1.7, PEARL);
    },
  },
];

/** Từ nắm tay tới mũi giữa. */
const lengthOf = ({ edge }: CrescentShape) => edge[edge.length - 1][0];

/** Song nguyệt nha: mỗi nắm tay một lưỡi, phóng ra bằng xích. */
export const TWIN_CRESCENTS: WeaponArt = {
  reach: tier => lengthOf(SHAPES[tier]),
  trailLength: 16,
  chainReach: CHAIN_REACH,
  isPaired: true,
  floating: { height: 20, angle: Math.PI },
  paint({ raster, weapon, at: fromHand, lift, pull }) {
    const { tier, blade } = weapon;
    const away = pull * CHAIN_REACH;
    const at = (along: number, across = 0) => fromHand(along + away, across);
    if (away > 3) {
      const [handX, handY] = fromHand(0);
      const [ringX, ringY] = at(-0.4);
      const pointAt = (t: number) => ({ x: lerp(handX, ringX, t), y: lerp(handY, ringY, t) });
      drawLinks(raster, pointAt, Math.round(away / 4), CHAIN_IRON, 0.8);
    }
    const isCharged = lift > 0.5;
    const colors = {
      edge: isCharged ? WHITE : blade[2],
      steel: isCharged ? blade[0] : darkenRamp(blade, 0.62)[0],
      ridge: blade[1],
      frame: tier >= 4 ? HILT_GOLD : FRAME_IRON,
    };
    drawCrescentBlade(raster, at, colors, 1, SHAPES[tier]);
    for (const side of [-1, 1]) {
      SHAPES[tier].detail(raster, (along, across) => at(along, across * side), weapon);
    }
  },
};
