import { darkenRamp, ramp } from '../../drawing/colors';
import type { Ramp } from '../../drawing/colors';
import { lerp } from '../../drawing/math';
import { WHITE } from '../../drawing/palette';
import { HILT_GOLD } from './weapon-kit';
import type { WeaponArt } from './weapon-kit';

/** Thân đàn từ đuôi tới đầu, tính từ giữa thân; hai chỗ thắt là eo đàn. */
const OUTLINE: [along: number, halfWidth: number][] = [
  [-12, 2],
  [-8, 2.3],
  [-7, 1.8],
  [-5.6, 2.5],
  [4, 2.9],
  [5, 2.3],
  [6.4, 3],
  [12, 2.9],
];
/** Tay ôm lệch khỏi giữa thân bao nhiêu: lúc ôm cầm gần đuôi, lúc gảy đỡ gần giữa. */
const HUGGED_OFFSET = 6;
const PLAYED_OFFSET = -2;
/** Thân đàn tối hơn màu của bậc để dây và nhạc huy nổi lên. */
const LACQUER = 0.72;

/** Hai bậc cao nhất có mây cuộn ở đầu đàn. */
const CRESTS: Partial<Record<number, Ramp>> = {
  4: ramp('#c06018', '#ffb040', '#fff0b0'),
  5: ramp('#2cb8b0', '#a8fff0', '#ffffff'),
};

/** Cổ cầm: pull bằng 1 là đặt trên tay sau để tay trước gảy, bằng 0 là tay trước ôm. */
export const ZITHER: WeaponArt = {
  reach: () => 12,
  floating: { height: 17, angle: -0.5 },
  paint({ raster, look, weapon, at: fromHand, lift, pull, otherHand }) {
    const { tier, blade, glow } = weapon;
    const [handX, handY] = fromHand(0);
    const [shiftX, shiftY] = [(otherHand.x - handX) * pull, (otherHand.y - handY) * pull];
    const offset = lerp(HUGGED_OFFSET, PLAYED_OFFSET, pull);
    const at = (d: number, n = 0): [number, number] => {
      const [x, y] = fromHand(d + offset, n);
      return [x + shiftX, y + shiftY];
    };
    const crest = CRESTS[tier];
    if (crest) {
      raster
        .beginPart()
        .polygon(
          [...at(11, -2.6), ...at(14, -4), ...at(16, -2.4), ...at(14.6, -0.4), ...at(15.4, 1.6), ...at(11, 2.6)],
          crest,
          0.6,
        );
    }
    const [tailX, tailY] = at(-11, 1);
    raster.line(tailX, tailY, tailX - 1, tailY + 5, look.sash[1]).dot(tailX - 1, tailY + 6, look.sash[2]);
    const wood = darkenRamp(blade, LACQUER);
    const top = OUTLINE.flatMap(([d, n]) => at(d, -n));
    const bottom = [...OUTLINE].reverse().flatMap(([d, n]) => at(d, n));
    // cạnh dưới là bề dày của thân đàn
    raster.beginPart().polygon(
      [...top, ...bottom].map((value, i) => value + (i % 2 ? 1 : 0)),
      darkenRamp(blade, 0.42),
      0,
    );
    raster.polygon([...top, ...bottom], wood, 0.6);
    const stringColor = lift > 0.3 ? WHITE : glow;
    for (const n of [-0.9, 0.9]) {
      raster.line(...at(-10, n), ...at(9, n), stringColor);
    }
    raster.line(...at(9.6, -2), ...at(9.6, 2), HILT_GOLD);
    for (const d of [-7, -3, 1, 5]) {
      raster.dot(...at(d, -2), HILT_GOLD);
    }
    if (lift > 0) {
      const spread = 1.5 + lift * 1.5;
      raster
        .line(...at(1, -spread - 2), ...at(1, -2), glow)
        .line(...at(-2, -spread), ...at(-2, -1), WHITE)
        .line(...at(4, -spread), ...at(4, -1), WHITE);
    }
  },
};
