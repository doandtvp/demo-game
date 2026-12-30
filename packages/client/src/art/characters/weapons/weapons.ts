/** Hình của mọi loại vũ khí. Thêm vũ khí mới: viết một file cạnh đây rồi ghi vào bảng. */
import type { Point } from '../../drawing/math';
import type { Painter } from '../../drawing/painter';
import { tonesOf } from '../../drawing/tones';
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
  painter: Painter,
  look: BodyLook,
  hand: Point,
  stroke: Pick<WeaponStroke, 'angle' | 'lift' | 'pull' | 'otherHand' | 'progress'>,
) {
  const { x, y } = hand;
  const weapon = look.weapon!;
  const c = Math.cos(stroke.angle);
  const s = Math.sin(stroke.angle);
  painter.endPart();
  WEAPON_ART[weapon.kind].paint({
    ...stroke,
    painter,
    look,
    weapon,
    steel: tonesOf(weapon.blade),
    at: (d, n = 0) => [x + c * d - s * n, y + s * d + c * n],
    local: (px, py) => [(px - x) * c + (py - y) * s, (py - y) * c - (px - x) * s],
    // pháp tuyến của thân là (-s, c): c dương thì phía n dương quay xuống đất
    up: c > 0 ? -1 : 1,
  });
  painter.endPart();
}
