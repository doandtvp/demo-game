/** Hình của mọi loại vũ khí. Thêm vũ khí mới: viết một file cạnh đây rồi ghi vào bảng. */
import type { Point } from '../../drawing/math';
import type { Raster } from '../../drawing/raster';
import type { BodyLook, WeaponKind } from '../skeleton';
import { AXE } from './axe';
import { BOW } from './bow';
import { STAFF } from './staff';
import { SWORD } from './sword';
import { TWIN_CRESCENTS } from './twin-crescents';
import type { WeaponArt, WeaponStroke } from './weapon-kit';
import { ZITHER } from './zither';

export const WEAPON_ART: Record<WeaponKind, WeaponArt> = {
  sword: SWORD,
  staff: STAFF,
  axe: AXE,
  bow: BOW,
  zither: ZITHER,
  crescents: TWIN_CRESCENTS,
};

/** Vẽ vũ khí trên tay `hand`. */
export function drawWeapon(
  raster: Raster,
  look: BodyLook,
  hand: Point,
  stroke: Pick<WeaponStroke, 'angle' | 'lift' | 'pull' | 'otherHand'>,
) {
  const { x, y } = hand;
  const { angle } = stroke;
  const weapon = look.weapon!;
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  const at = (d: number, n = 0): [number, number] => [x + c * d - s * n, y + s * d + c * n];
  raster.beginPart();
  WEAPON_ART[weapon.kind].paint({ ...stroke, raster, look, weapon, at });
}
