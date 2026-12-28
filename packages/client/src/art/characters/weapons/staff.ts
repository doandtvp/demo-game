import { rgb } from '../../drawing/colors';
import type { Ramp } from '../../drawing/colors';
import { WHITE } from '../../drawing/palette';
import { HANDLE_WOOD, HILT_GOLD } from './weapon-kit';
import type { WeaponArt } from './weapon-kit';

export const STAFF: WeaponArt = {
  reach: () => 14,
  trailLength: 18,
  floating: { height: 15, angle: -Math.PI / 2 },
  paint({ raster, weapon, at, angle, lift }) {
    raster.capsule(...at(-10), 0.8, ...at(11), 0.95, HANDLE_WOOD);
    raster.line(...at(-9, -0.6), ...at(10, -0.6), rgb('#9a7248'));
    const orb = at(14);
    if (weapon.tier === 0) {
      raster.line(...at(11), ...at(14, 2.6), HANDLE_WOOD[0], 2).line(...at(11), ...at(14, -2.6), HANDLE_WOOD[0], 2);
    }
    if (weapon.tier === 1) {
      raster.line(...at(10), ...at(16, 3), rgb('#7fb85c')).line(...at(10), ...at(16, -3), rgb('#7fb85c'));
    }
    if (weapon.tier === 2) {
      raster.line(...at(11), ...at(18, 3), rgb('#4b5a86'), 2).line(...at(11), ...at(18, -3), rgb('#4b5a86'), 2);
    }
    if (weapon.tier === 3) {
      for (let i = 0; i < 12; i++) {
        const q = (i / 12) * 6.283;
        raster.dot(orb[0] + Math.cos(q) * 4.6, orb[1] + Math.sin(q) * 4.6, HILT_GOLD);
      }
    }
    if (weapon.tier === 4) {
      const flame: Ramp = [rgb('#a83018'), rgb('#f07030'), rgb('#ffd070')];
      for (const n of [-1, 1]) {
        raster
          .beginPart()
          .polygon([...at(10, 0), ...at(13, n * 4.4), ...at(19, n * 5.4), ...at(15, n * 2)], flame, 0.7);
      }
      raster.beginPart().polygon([...at(15, -1.4), ...at(21), ...at(15, 1.4)], flame, 0.6);
    }
    if (weapon.tier === 5) {
      for (let i = 0; i < 20; i++) {
        const q = angle + 0.85 + (i / 19) * 4.58;
        raster
          .dot(orb[0] + Math.cos(q) * 5.6, orb[1] + Math.sin(q) * 5.6, rgb('#c8fff4'))
          .dot(orb[0] + Math.cos(q) * 4.8, orb[1] + Math.sin(q) * 4.8, rgb('#4cb8b4'));
      }
    }
    raster
      .ellipse(orb[0], orb[1], 2.6 + lift, 2.6 + lift, weapon.blade)
      .dot(orb[0] - 1, orb[1] - 1, WHITE)
      .dot(orb[0], orb[1] - 1, WHITE);
  },
};
