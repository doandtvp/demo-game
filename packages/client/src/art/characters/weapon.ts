import { flatRamp, rgb } from '../drawing/colors';
import type { Ramp } from '../drawing/colors';
import { WHITE } from '../drawing/palette';
import type { Raster } from '../drawing/raster';
import type { BodyLook } from './skeleton';

const SWORD_WOOD = flatRamp('#6b4a2f');

export const HILT_GOLD = rgb('#e8bc54');

export function drawWeapon(raster: Raster, look: BodyLook, x: number, y: number, a: number, lift: number) {
  const weapon = look.weapon!;
  const c = Math.cos(a);
  const s = Math.sin(a);
  const at = (d: number, n = 0): [number, number] => [x + c * d - s * n, y + s * d + c * n];
  raster.beginPart();
  if (weapon.kind === 'sword') {
    const length = 17 + Math.min(4, weapon.tier);
    const wd = [1.15, 1, 1.35, 1.1, 1.5, 1.2][weapon.tier];
    raster.capsule(...at(-3.4), 0.9, ...at(0.5), 0.9, SWORD_WOOD);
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
  } else {
    raster.capsule(...at(-10), 0.8, ...at(11), 0.95, SWORD_WOOD);
    raster.line(...at(-9, -0.6), ...at(10, -0.6), rgb('#9a7248'));
    const orb = at(14);
    if (weapon.tier === 0) {
      raster.line(...at(11), ...at(14, 2.6), SWORD_WOOD[0], 2).line(...at(11), ...at(14, -2.6), SWORD_WOOD[0], 2);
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
        const q = a + 0.85 + (i / 19) * 4.58;
        raster
          .dot(orb[0] + Math.cos(q) * 5.6, orb[1] + Math.sin(q) * 5.6, rgb('#c8fff4'))
          .dot(orb[0] + Math.cos(q) * 4.8, orb[1] + Math.sin(q) * 4.8, rgb('#4cb8b4'));
      }
    }
    raster
      .ellipse(orb[0], orb[1], 2.6 + lift, 2.6 + lift, weapon.blade)
      .dot(orb[0] - 1, orb[1] - 1, WHITE)
      .dot(orb[0], orb[1] - 1, WHITE);
  }
}
