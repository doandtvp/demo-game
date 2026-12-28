import { ramp, rgb } from '../../drawing/colors';
import type { Ramp } from '../../drawing/colors';
import { lerp } from '../../drawing/math';
import { WHITE } from '../../drawing/palette';
import { HANDLE_WOOD, HILT_GOLD } from './weapon-kit';
import type { WeaponArt } from './weapon-kit';

/** Từ tay cầm tới đầu cánh cung. */
const LIMB_LENGTH = 15;
const LIMB_PARTS = 6;
/** Dây thẳng thì nằm sau tay cầm chừng này. */
const STRING_BACK = -4.2;
/** Kéo quá mức này thì đã có tên trên dây. */
const NOCKED_FROM = 0.3;

/** Mũi tên đã dồn linh lực. */
const CHARGED = ramp('#a8e8ff', '#ffffff', '#ffffff');
/** Hai bậc cao nhất có thêm vây ở cánh cung. */
const FINS: Partial<Record<number, Ramp>> = {
  4: ramp('#c06018', '#ffb040', '#fff0b0'),
  5: ramp('#2cb8b0', '#a8fff0', '#ffffff'),
};

/** Cánh cung cong về phía dây rồi hất ngược ra ở đầu; u đi từ 0 ở tay cầm tới 1 ở đầu cánh. */
const limbDepth = (u: number) => 1.6 - 6.6 * Math.sin(u * 2.1) * u + (u > 0.8 ? (u - 0.8) * 9 : 0);

/** Linh cung: weaponAngle là hướng mũi tên bay. */
export const BOW: WeaponArt = {
  reach: () => 5,
  floating: { height: 20, angle: -Math.PI / 5 },
  paint({ raster, look, weapon, at, lift, pull, otherHand }) {
    const { tier, blade, glow } = weapon;
    const [restX, restY] = at(STRING_BACK);
    const stringX = lerp(restX, otherHand.x, pull);
    const stringY = lerp(restY, otherHand.y, pull);
    const flex = pull * 2.4;
    const onLimb = (u: number, side: number) => at(limbDepth(u) - flex * u * u, side * u * (LIMB_LENGTH - pull * 1.4));
    const stringColor = lift > 0.5 ? WHITE : rgb('#f0e8d4');
    for (const side of [-1, 1]) {
      const [tipX, tipY] = onLimb(1, side);
      raster.line(tipX, tipY, stringX, stringY, stringColor);
    }
    for (const side of [-1, 1]) {
      raster.beginPart();
      for (let i = 0; i < LIMB_PARTS; i++) {
        const [from, to] = [i / LIMB_PARTS, (i + 1) / LIMB_PARTS];
        raster.capsule(...onLimb(from, side), 1.5 - from * 0.7, ...onLimb(to, side), 1.5 - to * 0.7, blade);
      }
      raster.dot(...onLimb(1, side), HILT_GOLD).dot(...onLimb(0.62, side), glow);
      if (tier === 2) {
        raster.dot(...onLimb(0.4, side), rgb('#ff6a7a'));
      }
      const fin = FINS[tier];
      if (fin) {
        const [tipX, tipY] = onLimb(0.8, side);
        const [finX, finY] = at(2.6, side * LIMB_LENGTH * 0.86);
        raster.beginPart().polygon([...onLimb(0.45, side), finX, finY, tipX, tipY], fin, 0.5);
      }
    }
    raster.beginPart().capsule(...at(1.4, -2.2), 1.5, ...at(1.4, 2.2), 1.5, HANDLE_WOOD);
    raster.dot(...at(2.4), tier >= 3 ? rgb('#8af0ff') : HILT_GOLD);
    if (pull > NOCKED_FROM) {
      const [headX, headY] = at(9);
      raster.line(stringX, stringY, headX, headY, lift > 0 ? WHITE : rgb('#e8d8b0'));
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
    const [knotX, knotY] = onLimb(0.96, 1);
    raster.line(knotX, knotY, knotX - 1, knotY + 3, look.sash[1]);
  },
};
