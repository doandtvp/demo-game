import { darkenRamp, ramp, rgb } from '../../drawing/colors';
import { lerp } from '../../drawing/math';
import { WHITE } from '../../drawing/palette';
import { CORAL, DEEP_SEA, HANDLE_WOOD, HILT_GOLD, PEARL, STAR_GOLD, STARLIGHT } from './weapon-kit';
import type { WeaponArt, WeaponStroke } from './weapon-kit';

type At = WeaponStroke['at'];

interface ZitherShape {
  /** Thân đàn từ đuôi tới đầu, tính từ giữa thân: tới đâu thì nửa bề ngang rộng bao nhiêu. */
  body: [along: number, halfWidth: number][];
  /** Dây chạy từ đâu tới đâu. */
  strings: [from: number, to: number];
  /** Phần lộ ra ngoài thân: sừng, cánh, vầng trăng ở đầu và đuôi đàn. */
  behind?: (stroke: WeaponStroke, at: At) => void;
  /** Hoa văn trên mặt đàn. */
  detail: (stroke: WeaponStroke, at: At) => void;
}

const LEAF = rgb('#7fb85c');
const DARK_IRON = ramp('#26263e', '#44446c', '#7474a8');
const BLOOD_GEM = rgb('#ff6a7a');
const FLAME = ramp('#c06018', '#ffb040', '#fff0b0');
const DARK_FLAME = ramp('#a83018', '#f07030', '#ffd070');
const MOONLIGHT = ramp('#2cb8b0', '#a8fff0', '#ffffff');
const WAVE_FIN = ramp('#1c7c9c', '#5cd0dc', '#e0fff8');

/** Hàng nhạc huy bằng vàng trên mép đàn. */
const paintFrets = ({ raster }: WeaponStroke, at: At, places: number[]) => {
  for (const d of places) {
    raster.dot(...at(d, -2), HILT_GOLD);
  }
};

/** Mỗi bậc một cây đàn: đàn ván, đàn ống trúc, đàn sừng, đàn mây, đàn phượng, đàn nguyệt, đàn vỡ sao, đàn long ngâm. */
const SHAPES: ZitherShape[] = [
  {
    body: [
      [-10, 2.2],
      [10, 2.2],
    ],
    strings: [-8, 7],
    detail({ raster }, at) {
      raster
        .line(...at(8, -2), ...at(8, 2), HANDLE_WOOD[0])
        .line(...at(-8.6, -2), ...at(-8.6, 2), HANDLE_WOOD[0])
        .line(...at(9.4, -3.4), ...at(9.4, -2.6), HANDLE_WOOD[1], 2);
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
    behind({ raster }, at) {
      raster
        .line(...at(11, -2), ...at(14.4, -5), LEAF, 2)
        .line(...at(11.4, -1), ...at(16, -2), LEAF)
        .line(...at(-11, 1), ...at(-14, 3.4), LEAF, 2);
    },
    detail({ raster, weapon }, at) {
      for (const d of [-5, 4]) {
        raster.line(...at(d, -2.6), ...at(d, 2.6), weapon.blade[0]);
      }
      raster.line(...at(9.4, -2), ...at(9.4, 2), HILT_GOLD);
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
    behind({ raster }, at) {
      // cặp sừng sắt chĩa thẳng tới trước
      raster.beginPart().polygon([...at(10, -3.4), ...at(19.4, -5.4), ...at(14, -0.8)], DARK_IRON, 0.6);
      raster.beginPart().polygon([...at(10, 3.4), ...at(16.4, 3), ...at(14, 0)], DARK_IRON, 0.6);
    },
    detail(stroke, at) {
      const { raster } = stroke;
      raster
        .line(...at(9.8, -2.4), ...at(9.8, 2.4), DARK_IRON[0], 2)
        .dot(...at(12), BLOOD_GEM)
        .dot(...at(-12), BLOOD_GEM);
      for (const d of [-8, -3, 2, 7]) {
        raster.dot(...at(d, -2.2), BLOOD_GEM);
      }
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
    behind({ raster }, at) {
      // đầu và đuôi cuộn lại như mây, bằng vàng
      const cloud = [HILT_GOLD, HILT_GOLD, WHITE] as const;
      raster
        .beginPart()
        .capsule(...at(12.6, 0), 1.9, ...at(16.6, 0), 1.4, cloud)
        .capsule(...at(16.6, 0), 1.2, ...at(17.4, -3), 1, cloud)
        .capsule(...at(17.4, -3), 0.9, ...at(15.4, -3.8), 0.8, cloud)
        .capsule(...at(-13, 0), 1.5, ...at(-15.6, 1.6), 1, cloud);
    },
    detail(stroke, at) {
      const { raster } = stroke;
      raster
        .line(...at(9.6, -2.4), ...at(9.6, 2.4), HILT_GOLD)
        .line(...at(12.4, -2.6), ...at(12.4, 2.6), HILT_GOLD)
        .line(...at(-12, -1.8), ...at(-12, 1.8), HILT_GOLD);
      paintFrets(stroke, at, [-7, -3, 1, 5]);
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
    behind({ raster }, at) {
      // lông đuôi phượng
      for (const [length, spread] of [
        [-17, -5],
        [-18.6, -1],
        [-16, 3.4],
      ]) {
        raster.beginPart().polygon([...at(-11, -1.6), ...at(length, spread), ...at(-11, 1.6)], DARK_FLAME, 0.7);
      }
      // cổ và mào phượng
      raster
        .beginPart()
        .polygon(
          [
            ...at(11, -2.8),
            ...at(13, -7.4),
            ...at(15, -4.4),
            ...at(19, -6.6),
            ...at(17, -2),
            ...at(20, 1),
            ...at(12, 2.6),
          ],
          FLAME,
          0.7,
        )
        .dot(...at(15.4, -2), WHITE);
    },
    detail(stroke, at) {
      const { raster } = stroke;
      raster.line(...at(9.6, -2.6), ...at(9.6, 2.6), HILT_GOLD, 2).line(...at(-12, 2), ...at(8, 3.2), HILT_GOLD);
      paintFrets(stroke, at, [-7, -4, -1, 2, 5]);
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
    behind({ raster }, at) {
      // vầng trăng khuyết ôm đầu đàn
      raster
        .beginPart()
        .polygon(
          [
            ...at(9, -9.4),
            ...at(14.6, -8),
            ...at(18.4, -3.6),
            ...at(18.8, 1.4),
            ...at(16, 6),
            ...at(11, 8.4),
            ...at(14, 4),
            ...at(14.6, 0),
            ...at(13, -4.6),
          ],
          MOONLIGHT,
          0.9,
        );
      raster
        .beginPart()
        .polygon(
          [...at(-11, -4.4), ...at(-15.6, -2.4), ...at(-16.6, 0), ...at(-15.6, 2.4), ...at(-11, 4.4), ...at(-13.6, 0)],
          MOONLIGHT,
          0.7,
        );
    },
    detail(stroke, at) {
      const { raster } = stroke;
      raster
        .line(...at(10.6, -2.6), ...at(10.6, 2.6), HILT_GOLD, 2)
        .line(...at(-12, 2.2), ...at(8, 3.4), MOONLIGHT[2])
        .dot(...at(0, 0), WHITE);
      paintFrets(stroke, at, [-7, -4, -1, 2, 5, 8]);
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
    behind({ raster, weapon }, at) {
      // đầu đàn vỡ thành năm mảnh tỏa ra quanh một ngôi sao
      for (const [along, across, reach, lean] of [
        [12, -4.4, 6, -5],
        [14.6, -2, 8, -2.4],
        [15, 1.4, 7, 1],
        [13, 4, 6, 4],
      ]) {
        raster
          .beginPart()
          .polygon(
            [...at(along, across - 1.4), ...at(along + reach, across + lean * 0.6), ...at(along + 0.6, across + 1.5)],
            weapon.blade,
            0.7,
          );
      }
      raster
        .beginPart()
        .polygon([...at(-13, -3.4), ...at(-18.4, -4.4), ...at(-14.4, -0.4)], weapon.blade, 0.7)
        .polygon([...at(-13.4, 1), ...at(-19.4, 2.4), ...at(-13, 3.4)], weapon.blade, 0.7);
    },
    detail(stroke, at) {
      const { raster } = stroke;
      raster.line(...at(-12, 0), ...at(-16.4, -2.4), STARLIGHT).line(...at(-12, 0.6), ...at(-17, 2), STARLIGHT);
      raster
        .beginPart()
        .polygon([...at(8, 0), ...at(12, -1.6), ...at(17, 0), ...at(12, 1.6)], STAR_GOLD, 0.6)
        .polygon([...at(12, -7), ...at(13.6, 0), ...at(12, 7), ...at(10.4, 0)], STAR_GOLD, 0.6)
        .dot(...at(12), WHITE);
      paintFrets(stroke, at, [-8, -5, -2, 1, 4]);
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
    behind({ raster, weapon }, at) {
      // đuôi đàn là vây sóng
      for (const [length, spread] of [
        [-21, -6],
        [-22, 0],
        [-20, 5.4],
      ]) {
        raster.beginPart().polygon([...at(-12, -2.4), ...at(length, spread), ...at(-12, 2.4)], WAVE_FIN, 0.7);
      }
      // sừng san hô, đầu rồng há miệng
      raster
        .beginPart()
        .polygon(
          [...at(12.6, -3), ...at(3.6, -10.4), ...at(9, -8.6), ...at(9.6, -13), ...at(12, -8.4), ...at(16, -4)],
          CORAL,
          0.7,
        );
      raster
        .beginPart()
        .polygon(
          [
            ...at(11, -4),
            ...at(15.4, -6),
            ...at(18, -4.2),
            ...at(23.4, -5.6),
            ...at(25, -3),
            ...at(19, -1.2),
            ...at(18.4, 0.6),
            ...at(23.4, 2.2),
            ...at(21.6, 4.6),
            ...at(15.4, 5),
            ...at(11, 4),
          ],
          weapon.blade,
          0.9,
        );
    },
    detail(stroke, at) {
      const { raster } = stroke;
      raster
        .line(...at(9.6, -3), ...at(9.6, 3), CORAL[1], 2)
        .line(...at(-12, 2.6), ...at(8, 3.6), DEEP_SEA)
        .dot(...at(16.4, -3), DEEP_SEA)
        .line(...at(15, 3.4), ...at(12, 7.4), CORAL[2]);
      raster.beginPart().ellipse(...at(22, -0.4), 1.7, 1.7, PEARL);
      paintFrets(stroke, at, [-10, -7, -4, -1, 2, 5]);
    },
  },
];

/** Tay ôm lệch khỏi giữa thân bao nhiêu: lúc ôm cầm gần đuôi, lúc gảy đỡ gần giữa. */
const HUGGED_OFFSET = 6;
const PLAYED_OFFSET = -2;
/** Thân đàn tối hơn màu của bậc để dây và nhạc huy nổi lên. */
const LACQUER = 0.72;

/** Cổ cầm: pull bằng 1 là đặt trên tay sau để tay trước gảy, bằng 0 là tay trước ôm. */
export const ZITHER: WeaponArt = {
  reach: () => 12,
  floating: { height: 17, angle: -0.5 },
  paint(stroke) {
    const { raster, look, weapon, at: fromHand, lift, pull, otherHand } = stroke;
    const { blade, glow, tier } = weapon;
    const { body, strings, behind, detail } = SHAPES[tier];
    const [handX, handY] = fromHand(0);
    const [shiftX, shiftY] = [(otherHand.x - handX) * pull, (otherHand.y - handY) * pull];
    const offset = lerp(HUGGED_OFFSET, PLAYED_OFFSET, pull);
    const at: At = (d, n = 0) => {
      const [x, y] = fromHand(d + offset, n);
      return [x + shiftX, y + shiftY];
    };
    behind?.(stroke, at);
    const [tailX, tailY] = at(-11, 1);
    raster.line(tailX, tailY, tailX - 1, tailY + 5, look.sash[1]).dot(tailX - 1, tailY + 6, look.sash[2]);
    const wood = darkenRamp(blade, LACQUER);
    const top = body.flatMap(([d, n]) => at(d, -n));
    const bottom = [...body].reverse().flatMap(([d, n]) => at(d, n));
    // cạnh dưới là bề dày của thân đàn
    raster.beginPart().polygon(
      [...top, ...bottom].map((value, i) => value + (i % 2 ? 1 : 0)),
      darkenRamp(blade, 0.42),
      0,
    );
    raster.polygon([...top, ...bottom], wood, 0.6);
    const stringColor = lift > 0.3 ? WHITE : glow;
    for (const n of [-0.9, 0.9]) {
      raster.line(...at(strings[0], n), ...at(strings[1], n), stringColor);
    }
    detail(stroke, at);
    if (lift > 0) {
      const spread = 1.5 + lift * 1.5;
      raster
        .line(...at(1, -spread - 2), ...at(1, -2), glow)
        .line(...at(-2, -spread), ...at(-2, -1), WHITE)
        .line(...at(4, -spread), ...at(4, -1), WHITE);
    }
  },
};
