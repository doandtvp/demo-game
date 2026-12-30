import { rgb } from '../../drawing/colors';
import { lerp, TAU } from '../../drawing/math';
import { dimTones, tonesOf } from '../../drawing/tones';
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
  flat,
  GOLD,
  LEAF,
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

/** Tính từ giữa thân đàn ra tọa độ của tay cầm. */
type OnBody = (along: number, across?: number) => Mark;

interface ZitherShape {
  /** Thân đàn từ đuôi tới đầu, tính từ giữa thân: tới đâu thì nửa bề ngang rộng bao nhiêu. */
  body: [along: number, halfWidth: number][];
  /** Dây chạy từ đâu tới đâu. */
  strings: [from: number, to: number];
  /** Phần lộ ra ngoài thân: sừng, cánh, vầng trăng ở đầu và đuôi đàn. */
  behind?: (stroke: WeaponStroke, on: OnBody) => void;
  /** Hoa văn trên mặt đàn. */
  detail: (stroke: WeaponStroke, on: OnBody) => void;
}

const SILK = rgb('#f4f0ff');
/** Hàng nhạc huy trên mép đàn. */
const frets = (stroke: WeaponStroke, on: OnBody, places: number[], material: Tones) => {
  for (const d of places) {
    const [x, y] = stroke.at(...on(d, -1.9));
    stroke.painter.ellipse(x, y, 0.55, 0.55, material, 0, 0.12);
  }
  stroke.painter.endPart(0, 0);
};
/** Ngựa đàn: thanh ngang đỡ dây. */
const bridge = (stroke: WeaponStroke, on: OnBody, along: number, half: number, material: Tones) =>
  slab(
    stroke,
    [on(along - 0.6, -half), on(along + 0.6, -half), on(along + 0.6, half), on(along - 0.6, half)],
    material,
    0.5,
    0.06,
  );

/** Mỗi bậc một cây đàn: đàn ván, đàn ống trúc, đàn sừng, đàn mây, đàn phượng, đàn nguyệt, đàn vỡ sao, đàn long ngâm. */
const SHAPES: ZitherShape[] = [
  {
    body: [
      [-10, 2.2],
      [10, 2.2],
    ],
    strings: [-8, 7],
    detail(stroke, on) {
      bridge(stroke, on, 8, 2, WOOD);
      bridge(stroke, on, -8.6, 2, WOOD);
      etch(stroke, [on(-5, 1.5), on(0, 1.3), on(5, 1.6)], WOOD, 0.2, 0.2);
      rod(stroke, on(9.4, -3.6), on(9.4, -2.4), WOOD, 0.6);
    },
  },
  {
    body: [
      [-12, 2],
      [-5.6, 2],
      [-5, 2.8],
      [-4.4, 2],
      [3.4, 2.2],
      [4, 3],
      [4.6, 2.2],
      [12, 2.4],
    ],
    strings: [-10, 8],
    behind(stroke, on) {
      slab(stroke, [on(11, -1.6), on(13.4, -5.4), on(16.4, -6), on(13.6, -1.8)], LEAF, 0.7);
      slab(stroke, [on(11.4, -0.6), on(17, -2.6), on(14.6, 0.4)], LEAF, 0.6, 0.06);
      slab(stroke, [on(-11, 0.6), on(-14.6, 4.2), on(-11.4, 2.4)], LEAF, 0.6);
    },
    detail(stroke, on) {
      bridge(stroke, on, -5, 2.7, stroke.steel);
      bridge(stroke, on, 4, 2.9, stroke.steel);
      bridge(stroke, on, 9.4, 2.2, GOLD);
    },
  },
  {
    body: [
      [-15, -0.6],
      [-12.6, 1.2],
      [-12, 2.6],
      [-7.6, 2.7],
      [-6.8, 1.5],
      [-5.4, 2.9],
      [4, 3.2],
      [5, 1.9],
      [6.6, 3.5],
      [13, 3],
    ],
    strings: [-11, 9],
    behind(stroke, on) {
      // cặp sừng sắt chĩa thẳng tới trước
      slab(stroke, [on(10, -3.4), on(15, -5.6), on(20.4, -5.6), on(14.4, -0.8)], DARK_IRON, 0.9);
      slab(stroke, [on(10, 3.4), on(17.4, 3.2), on(14, 0)], DARK_IRON, 0.8);
    },
    detail(stroke, on) {
      bridge(stroke, on, 9.8, 2.6, DARK_IRON);
      orb(stroke, on(12, 0), 1, BLOOD_GEM);
      orb(stroke, on(-12, 1), 0.8, BLOOD_GEM);
      frets(stroke, on, [-8, -3, 2, 7], BLOOD_GEM);
    },
  },
  {
    body: [
      [-13, 2.2],
      [-8, 2.5],
      [-7, 1.7],
      [-5.6, 2.7],
      [4, 3.1],
      [5, 2.3],
      [6.4, 3.2],
      [13, 3],
    ],
    strings: [-11, 9],
    behind(stroke, on) {
      // đầu và đuôi cuộn lại như mây, bằng vàng
      const { painter } = stroke;
      for (const curl of [
        [on(12, 0), on(16.6, 0.8), on(19, -1.6), on(17.4, -4.4), on(15, -3.6), on(15.8, -2)],
        [on(-12.6, 0), on(-15.6, 0.4), on(-16.6, 2.6), on(-14.6, 3)],
      ]) {
        painter.stroke(spotsOf(stroke, curl), 1.8, 0.6, GOLD, (t, side) => 0.58 - side * 0.2 + t * 0.06).endPart(1, 1);
      }
    },
    detail(stroke, on) {
      bridge(stroke, on, 9.6, 2.6, GOLD);
      bridge(stroke, on, 12.2, 2.8, GOLD);
      bridge(stroke, on, -12, 2, GOLD);
      frets(stroke, on, [-7, -3, 1, 5], PEARL);
    },
  },
  {
    body: [
      [-13, 1.8],
      [-8, 2.6],
      [-7, 1.7],
      [-5.6, 2.9],
      [4, 3.3],
      [5, 2.3],
      [6.4, 3.5],
      [13, 2.8],
    ],
    strings: [-11, 9],
    behind(stroke, on) {
      const { painter, at, progress } = stroke;
      // lông đuôi phượng, đầu lông có mắt
      for (const [length, spread, light] of [
        [-18, -6, 0.4],
        [-20, -1, 0.5],
        [-17, 4, 0.44],
      ]) {
        const sway = Math.sin(progress * TAU * 2 + spread) * 0.6;
        painter
          .stroke(
            [at(...on(-10.6, 0)), at(...on(length * 0.76, spread * 0.4 + sway)), at(...on(length, spread + sway))],
            1.2,
            0.4,
            FLAME,
            (t, side) => light - side * 0.2 + t * 0.2,
            0.9,
          )
          .endPart(1, 1);
        orb(stroke, on(length + 1.4, spread + sway), 0.8, BLOOD_GEM);
      }
      // cổ, mỏ và mào phượng
      slab(
        stroke,
        [on(11, -2.8), on(13, -7.8), on(15, -4.4), on(19, -7), on(17, -2), on(21, 1.2), on(12, 2.6)],
        FLAME,
        1.1,
      );
      orb(stroke, on(15.4, -1.8), 0.6, PEARL);
    },
    detail(stroke, on) {
      bridge(stroke, on, 9.6, 2.8, GOLD);
      etch(stroke, [on(-12, 1.9), on(-6, 2.2), on(8, 3)], GOLD, 0.64, 0.25);
      frets(stroke, on, [-7, -4, -1, 2, 5], GOLD);
    },
  },
  {
    body: [
      [-14, 1.2],
      [-9, 2.8],
      [-7, 1.7],
      [-5.6, 3],
      [4, 3.4],
      [5, 2.4],
      [6.4, 3.6],
      [12, 3],
    ],
    strings: [-12, 10],
    behind(stroke, on) {
      // vầng trăng khuyết ôm đầu đàn
      slab(
        stroke,
        [
          on(13.4, -7.8),
          on(16.6, -6.6),
          on(19, -3.2),
          on(19.2, 1.4),
          on(16.2, 6.2),
          on(11, 8.8),
          on(14, 4),
          on(15, 0),
          on(14.8, -4),
        ],
        MOONLIGHT,
        1.3,
      );
      slab(
        stroke,
        [on(-11, -4.6), on(-15.8, -2.4), on(-17, 0), on(-15.8, 2.4), on(-11, 4.6), on(-13.6, 0)],
        MOONLIGHT,
        1,
      );
    },
    detail(stroke, on) {
      bridge(stroke, on, 10.6, 2.8, PEARL);
      etch(stroke, [on(-12, 2), on(-6, 2.4), on(8, 3.1)], MOONLIGHT, 0.8, 0.25);
      frets(stroke, on, [-7, -4, -1, 2, 5, 8], PEARL);
    },
  },
  {
    body: [
      [-12, 0.8],
      [-9.4, 3.2],
      [-6, 3.4],
      [-5, 2.2],
      [-3.6, 3.4],
      [6, 3.8],
      [9, 2.4],
      [11.4, 0.6],
    ],
    strings: [-11, 10],
    behind(stroke, on) {
      // đầu đàn vỡ thành bốn mảnh tỏa ra quanh một ngôi sao
      for (const [along, across, reach, lean] of [
        [12, -4.4, 6.6, -5],
        [14.6, -2, 8.6, -2.4],
        [15, 1.4, 7.6, 1],
        [13, 4, 6.6, 4],
      ]) {
        slab(
          stroke,
          [on(along, across - 1.4), on(along + reach, across + lean * 0.6), on(along + 0.6, across + 1.5)],
          stroke.steel,
          0.8,
        );
      }
      slab(stroke, [on(-13, -3.4), on(-18.8, -4.6), on(-14.4, -0.4)], stroke.steel, 0.8);
      slab(stroke, [on(-13.4, 1), on(-19.8, 2.6), on(-13, 3.4)], stroke.steel, 0.8);
    },
    detail(stroke, on) {
      etch(stroke, [on(-12, 0), on(-16.4, -2.4)], STAR_GOLD, 0.8, 0.25);
      etch(stroke, [on(-12, 0.6), on(-17, 2)], STAR_GOLD, 0.8, 0.25);
      stroke.painter.endPart(0, 0);
      slab(stroke, [on(7.6, 0), on(12, -1.8), on(17.6, 0), on(12, 1.8)], STAR_GOLD, 0.7);
      slab(stroke, [on(12, -7.4), on(13.8, 0), on(12, 7.4), on(10.2, 0)], STAR_GOLD, 0.7, 0.06);
      orb(stroke, on(12, 0), 1, PEARL);
      frets(stroke, on, [-8, -5, -2, 1, 4], STAR_GOLD);
    },
  },
  {
    body: [
      [-15, 1.6],
      [-12, 3.2],
      [-8, 2.4],
      [-5, 3.4],
      [-1, 2.8],
      [4, 3.8],
      [7, 3],
      [12, 3.4],
    ],
    strings: [-12, 9],
    behind(stroke, on) {
      // đuôi đàn là vây sóng
      for (const [length, spread, tilt] of [
        [-21, -6, -0.08],
        [-22.4, 0, 0],
        [-20, 5.4, 0.08],
      ]) {
        slab(stroke, [on(-12, -2.4), on(length, spread), on(-12, 2.4)], DEEP_SEA, 1, tilt);
        etch(stroke, [on(-12, 0), on(length * 0.94, spread * 0.92)], PEARL, 0.6, 0.2);
      }
      stroke.painter.endPart(0, 0);
      // sừng san hô, đầu rồng há miệng
      slab(stroke, [on(13.4, -3), on(12.4, -7), on(14.6, -6), on(16.4, -10.6), on(17.4, -6.2), on(19.4, -4)], CORAL, 1);
      slab(
        stroke,
        [
          on(11, -4),
          on(15.4, -6),
          on(18, -4.2),
          on(23.4, -5.8),
          on(25.4, -3),
          on(19, -1.2),
          on(18.4, 0.6),
          on(23.4, 2.2),
          on(21.6, 4.8),
          on(15.4, 5.2),
          on(11, 4),
        ],
        stroke.steel,
        1.2,
      );
    },
    detail(stroke, on) {
      bridge(stroke, on, 9.6, 3.2, CORAL);
      etch(stroke, [on(-12, 2.4), on(-4, 2.8), on(8, 3.2)], DEEP_SEA, 0.6, 0.35);
      stroke.painter.endPart(0, 0);
      // mắt rồng, râu san hô, miệng ngậm ngọc
      orb(stroke, on(16.6, -2.8), 0.9, DEEP_SEA);
      etch(stroke, [on(15, 3.6), on(13.6, 6), on(11.4, 7.6)], CORAL, 0.7, 0.35);
      stroke.painter.endPart(1, 0);
      orb(stroke, on(22, -0.4), 1.7, PEARL);
      frets(stroke, on, [-10, -7, -4, -1, 2, 5], PEARL);
    },
  },
];

/** Tay ôm lệch khỏi giữa thân bao nhiêu: lúc ôm cầm gần đuôi, lúc gảy đỡ gần giữa. */
const HUGGED_OFFSET = 6;
const PLAYED_OFFSET = -2;
/** Thân đàn tối hơn màu của bậc để dây và nhạc huy nổi lên. */
const LACQUER = 0.74;

/** Cổ cầm: pull bằng 1 là đặt trên tay sau để tay trước gảy, bằng 0 là tay trước ôm. */
export const ZITHER: WeaponArt = {
  reach: () => 12,
  floating: { height: 17, angle: -0.5 },
  paint(held) {
    const { painter, look, weapon, at: fromHand, local: toHand, lift, pull, otherHand, progress } = held;
    const { body, strings, behind, detail } = SHAPES[weapon.tier];
    const [handX, handY] = fromHand(0);
    const [shiftX, shiftY] = [(otherHand.x - handX) * pull, (otherHand.y - handY) * pull];
    const offset = lerp(HUGGED_OFFSET, PLAYED_OFFSET, pull);
    // mọi thứ tính từ giữa thân đàn, thân đàn dời từ tay ôm sang tay đỡ
    const stroke: WeaponStroke = {
      ...held,
      at: (d, n = 0) => {
        const [x, y] = fromHand(d + offset, n);
        return [x + shiftX, y + shiftY];
      },
      local: (x, y) => {
        const [d, n] = toHand(x - shiftX, y - shiftY);
        return [d - offset, n];
      },
    };
    const on: OnBody = (along, across = 0) => [along, across];
    behind?.(stroke, on);
    drawTassel(stroke, -11, 1, 6);
    const wood = dimTones(tonesOf(weapon.blade), LACQUER);
    const marks: Mark[] = [...body.map(([d, n]): Mark => [d, -n]), ...[...body].reverse()];
    // cạnh dưới là bề dày của thân đàn
    painter
      .plate(
        flat(stroke, marks).map((value, i) => value + (i % 2 ? 1.1 : 0)),
        dimTones(wood, 0.62),
        0.5,
        -0.2,
      )
      .endPart(1, 1);
    painter.plate(flat(stroke, marks), wood, 0.9, 0.04).endPart(1, 0);
    // vân sơn mài chạy dọc mặt đàn
    const [tail, front] = [body[0][0] + 1.5, body[body.length - 1][0] - 1.5];
    for (const [n, light] of [
      [1.35, 0.4],
      [-1.3, 0.72],
    ]) {
      etch(
        stroke,
        [
          [tail, n],
          [(tail + front) / 2, n * 0.9],
          [front, n],
        ],
        wood,
        light,
        0.2,
      );
    }
    painter.endPart(0, 0);
    // ba dây tơ, đang vận chiêu thì rung
    const color = lift > 0.3 ? brightOf(stroke) : SILK;
    for (const n of [-1, 0, 1]) {
      const [from, to] = strings;
      for (let d = from; d <= to; d += 0.5) {
        const swing =
          lift * 0.6 * Math.sin(((d - from) / (to - from)) * Math.PI) * Math.sin(progress * TAU * 8 + n * 2);
        painter.dot(...stroke.at(d, n * 1.2 + swing), color);
      }
    }
    detail(stroke, on);
    if (lift > 0) {
      const spread = 1.5 + lift * 1.5;
      for (const [d, from, to] of [
        [1, -spread - 2, -2],
        [-2, -spread, -1],
        [4, -spread, -1],
      ]) {
        for (let n = from; n <= to; n += 0.5) {
          painter.dot(...stroke.at(d, n), brightOf(stroke));
        }
      }
    }
    drawAura({ ...stroke, look }, -12, 16, 5, 9);
  },
};
