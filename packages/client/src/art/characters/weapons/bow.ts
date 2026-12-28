import { ramp, rgb } from '../../drawing/colors';
import { lerp } from '../../drawing/math';
import { WHITE } from '../../drawing/palette';
import { CORAL, DEEP_SEA, HANDLE_WOOD, HILT_GOLD, PEARL, SEA_FOAM, STAR_GOLD, STARLIGHT } from './weapon-kit';
import type { WeaponArt, WeaponStroke } from './weapon-kit';

/** Một đốt cánh cung: nằm trước (dương) hay sau tay cầm bao nhiêu, cách tay cầm bao xa, dày bao nhiêu. */
type LimbJoint = [forward: number, outward: number, radius: number];
/** Điểm trên hình ở phía cánh `side`, đã tính độ cong lúc kéo dây. */
type OnLimb = (forward: number, outward: number) => [number, number];

interface BowShape {
  /** Cánh cung từ tay cầm ra đầu; hai cánh giống nhau. */
  limb: LimbJoint[];
  /** Hoa văn trên một cánh. */
  detail: (stroke: WeaponStroke, on: OnLimb) => void;
}

/** Kéo quá mức này thì đã có tên trên dây. */
const NOCKED_FROM = 0.3;
/** Mũi tên đã dồn linh lực. */
const CHARGED = ramp('#a8e8ff', '#ffffff', '#ffffff');
const DARK_IRON = ramp('#26263e', '#44446c', '#7474a8');
const FLAME = ramp('#c06018', '#ffb040', '#fff0b0');
const MOONLIGHT = ramp('#2cb8b0', '#a8fff0', '#ffffff');
const BLOOD_GEM = rgb('#ff6a7a');
const LEAF = rgb('#7fb85c');
const CORD = rgb('#c8493f');

/** Mỗi bậc một cây cung: cung gỗ, cung trúc, cung sừng sắt đen, cung mây, cung lửa, cung trăng, cung chòm sao, cung vây rồng. */
const SHAPES: BowShape[] = [
  {
    limb: [
      [2.7, 0, 1.6],
      [2.2, 5, 1.5],
      [0.2, 10, 1.3],
      [-3.2, 15, 0.9],
    ],
    detail({ raster }, on) {
      raster.line(...on(1.2, 7), ...on(2.4, 8), CORD, 2).line(...on(-2.9, 14.6), ...on(-3.6, 15.6), HANDLE_WOOD[0], 2);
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
    detail({ raster, weapon }, on) {
      raster
        .line(...on(1.5, 5), ...on(4.1, 5.4), weapon.blade[0])
        .line(...on(-0.4, 9.6), ...on(1.9, 10.8), weapon.blade[0])
        .line(...on(-2.4, 16), ...on(0.2, 17.6), LEAF, 2)
        .line(...on(0.7, 11), ...on(3.2, 12.6), LEAF);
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
    detail({ raster }, on) {
      raster.beginPart().polygon([...on(4.7, 2.6), ...on(8.6, 6.6), ...on(3.9, 6.8)], DARK_IRON, 0.6);
      raster.beginPart().polygon([...on(1.5, 8), ...on(4.1, 12.4), ...on(-0.4, 11)], DARK_IRON, 0.6);
      raster.dot(...on(3.9, 4.6), BLOOD_GEM).dot(...on(-0.7, 11.6), BLOOD_GEM);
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
    detail({ raster }, on) {
      raster
        .line(...on(4.7, 3), ...on(5.6, 5.4), HILT_GOLD)
        .line(...on(5.6, 5.4), ...on(3.9, 7), HILT_GOLD)
        .dot(...on(0.5, 15.4), HILT_GOLD);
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
    detail({ raster, weapon }, on) {
      raster.beginPart().polygon([...on(3.9, 3), ...on(8.1, 8.4), ...on(4.9, 7.6), ...on(2.5, 8)], FLAME, 0.5);
      raster.beginPart().polygon([...on(1.9, 8.4), ...on(5.3, 14), ...on(1.7, 12.6), ...on(-1.2, 12.4)], FLAME, 0.5);
      raster.dot(...on(3.4, 5), weapon.glow);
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
    detail({ raster }, on) {
      // viền trăng sáng chạy ngoài lưng cung
      raster
        .line(...on(5.6, 1.4), ...on(5.1, 6), MOONLIGHT[2])
        .line(...on(5.1, 6), ...on(2.2, 11.4), MOONLIGHT[2])
        .line(...on(2.2, 11.4), ...on(-2.1, 16), MOONLIGHT[2])
        .dot(...on(2.5, 7), MOONLIGHT[0])
        .dot(...on(0.2, 11), MOONLIGHT[0]);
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
    detail({ raster, weapon }, on) {
      // mảnh vỡ lơ lửng ngoài lưng cung, mỗi khúc gãy là một ngôi sao
      raster.beginPart().polygon([...on(7.4, 7), ...on(9.6, 9.6), ...on(6, 11.4), ...on(5.2, 9)], weapon.blade, 0.6);
      raster.beginPart().polygon([...on(4.6, 14), ...on(5.6, 17.6), ...on(1.4, 17)], weapon.blade, 0.6);
      raster
        .line(...on(6.4, 4.4), ...on(7.6, 8.6), STARLIGHT)
        .line(...on(2.8, 12.4), ...on(4, 15.6), STARLIGHT)
        .beginPart()
        .polygon([...on(6.6, 1.6), ...on(9.4, 4.4), ...on(6.6, 7), ...on(4.4, 4.4)], STAR_GOLD, 0.6)
        .dot(...on(2.8, 12.4), STAR_GOLD[2])
        .dot(...on(-3.8, 16.4), STAR_GOLD[2]);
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
    detail({ raster }, on) {
      // vây rồng san hô dựng dọc sống cung, đầu cánh ngậm ngọc
      for (const [forward, outward] of [
        [6.6, 2],
        [6.4, 6.4],
        [3.4, 11],
      ]) {
        raster
          .beginPart()
          .polygon(
            [
              ...on(forward - 0.6, outward - 1.6),
              ...on(forward + 4.4, outward + 3),
              ...on(forward - 1.6, outward + 2.4),
            ],
            CORAL,
            0.6,
          );
      }
      raster
        .line(...on(4.4, 2), ...on(5, 5.4), DEEP_SEA)
        .line(...on(5, 5.4), ...on(3, 10), DEEP_SEA)
        .line(...on(3, 10), ...on(-2.6, 14), SEA_FOAM);
      raster.beginPart().ellipse(...on(1.6, 18), 1.7, 1.7, PEARL);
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
    const { raster, look, weapon, at, lift, pull, otherHand } = stroke;
    const { limb, detail } = SHAPES[weapon.tier];
    const nock = nockOf(limb);
    const longest = limb[limb.length - 1][1];
    const onLimb =
      (side: number): OnLimb =>
      (forward, outward) => {
        const bend = pull * (outward / longest) ** 2;
        return at(forward - bend * 2.4, side * outward * (1 - pull * 0.09));
      };
    const [restX, restY] = at(nock[0]);
    const stringX = lerp(restX, otherHand.x, pull);
    const stringY = lerp(restY, otherHand.y, pull);
    const stringColor = lift > 0.5 ? WHITE : rgb('#f0e8d4');
    for (const side of [-1, 1]) {
      raster.line(...onLimb(side)(nock[0], nock[1]), stringX, stringY, stringColor);
    }
    for (const side of [-1, 1]) {
      const on = onLimb(side);
      raster.beginPart();
      for (let i = 1; i < limb.length; i++) {
        const [[fromForward, fromOutward, fromRadius], [toForward, toOutward, toRadius]] = [limb[i - 1], limb[i]];
        raster.capsule(
          ...on(fromForward, fromOutward),
          fromRadius,
          ...on(toForward, toOutward),
          toRadius,
          weapon.blade,
        );
      }
      detail(stroke, on);
    }
    raster.beginPart().capsule(...at(2.2, -2.2), 1.5, ...at(2.2, 2.2), 1.5, HANDLE_WOOD);
    raster.dot(...at(3.2), weapon.tier >= 3 ? rgb('#8af0ff') : HILT_GOLD);
    if (pull > NOCKED_FROM) {
      paintArrow(stroke, stringX, stringY);
    }
    const [knotX, knotY] = onLimb(1)(nock[0], nock[1]);
    raster.line(knotX, knotY, knotX - 1, knotY + 3, look.sash[1]);
  },
};

function paintArrow({ raster, weapon, at, lift }: WeaponStroke, tailX: number, tailY: number) {
  const { blade, glow } = weapon;
  raster.line(tailX, tailY, ...at(9), lift > 0 ? WHITE : rgb('#e8d8b0'));
  raster.beginPart().polygon([...at(7.4, -1.7), ...at(12), ...at(7.4, 1.7)], lift > 0 ? CHARGED : blade, 0.6);
  if (lift > 0) {
    const spark = 1.5 + lift * 1.6;
    raster
      .line(...at(10, -spark), ...at(10, spark), glow)
      .line(...at(10), ...at(12 + spark), WHITE)
      .dot(...at(11, -1), WHITE)
      .dot(...at(11, 1), WHITE);
  }
}
