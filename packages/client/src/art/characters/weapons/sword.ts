import { rgb } from '../../drawing/colors';
import { WHITE } from '../../drawing/palette';
import { HANDLE_WOOD, HILT_GOLD } from './weapon-kit';
import type { WeaponArt } from './weapon-kit';

const swordLength = (tier: number) => 17 + Math.min(4, tier);

export const SWORD: WeaponArt = {
  reach: swordLength,
  trailLength: 24,
  floating: { height: 25, angle: Math.PI / 2 },
  paint({ raster, look, weapon, at }) {
    const length = swordLength(weapon.tier);
    const wd = [1.15, 1, 1.35, 1.1, 1.5, 1.2][weapon.tier];
    raster.capsule(...at(-3.4), 0.9, ...at(0.5), 0.9, HANDLE_WOOD);
    raster.capsule(...at(3), wd, ...at(length), 0.55, weapon.blade);
    raster.line(...at(4), ...at(length - 2), weapon.glow);
    raster.line(...at(2, -2.2), ...at(2, 2.2), HILT_GOLD);
    raster.dot(...at(-4.4), HILT_GOLD);
    if (weapon.tier === 2) {
      raster.dot(...at(6), rgb('#ff6a7a')).dot(...at(9), rgb('#ff6a7a'));
    }
    if (weapon.tier === 3) {
      raster.dot(...at(length + 1), WHITE);
    }
    if (weapon.tier === 4) {
      for (const d of [6, 10, 14]) {
        raster.line(...at(d, 1.4), ...at(d + 2, 2.6), rgb('#ffd060'));
      }
      raster.line(...at(2.4, -3.2), ...at(0.8, -4), HILT_GOLD).line(...at(2.4, 3.2), ...at(0.8, 4), HILT_GOLD);
    }
    if (weapon.tier === 5) {
      raster
        .line(...at(2.2, -3), ...at(4.4, -4), rgb('#d8fff8'))
        .line(...at(2.2, 3), ...at(4.4, 4), rgb('#d8fff8'))
        .dot(...at(2.2), rgb('#5cf0dc'));
      for (const d of [7, 11, 15]) {
        raster.dot(...at(d), rgb('#2cb8b0'));
      }
    }
    raster.line(...at(-4.4), at(-4.4)[0] - 1, at(-4.4)[1] + 3, look.sash[1]);
  },
};
