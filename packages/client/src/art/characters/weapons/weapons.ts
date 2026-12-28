/** Hình của mọi loại vũ khí. Thêm vũ khí mới: viết một file cạnh đây rồi ghi vào bảng. */
import type { Raster } from '../../drawing/raster';
import type { BodyLook, WeaponKind } from '../skeleton';
import { STAFF } from './staff';
import { SWORD } from './sword';
import type { WeaponArt } from './weapon-kit';

export const WEAPON_ART: Record<WeaponKind, WeaponArt> = { sword: SWORD, staff: STAFF };

/** Vẽ vũ khí mà tay cầm nằm ở (x, y). */
export function drawWeapon(raster: Raster, look: BodyLook, x: number, y: number, angle: number, lift: number) {
  const weapon = look.weapon!;
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  const at = (d: number, n = 0): [number, number] => [x + c * d - s * n, y + s * d + c * n];
  raster.beginPart();
  WEAPON_ART[weapon.kind].paint({ raster, look, weapon, at, angle, lift });
}
