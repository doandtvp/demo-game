/** Biểu tượng vũ khí: vẽ thẳng từ hình vũ khí cầm trên tay, nên bậc nào ra đúng dáng bậc đó. */
import type { ClassId } from '@ctl/shared';
import { bodyLookOf } from '../characters/hero/hero-look';
import type { WeaponKind } from '../characters/skeleton';
import { drawWeapon } from '../characters/weapons/weapons';
import type { Painter } from '../drawing/painter';
import { atlasFrameCanvas, bakeNow, createPaintJob } from '../drawing/atlas';

const ICON_SIZE = 24;
const RISING = -Math.PI / 4;

/** Chỗ đặt vũ khí trong ô: tay cầm nằm đâu, quay hướng nào, thu nhỏ còn bao nhiêu để lọt ô. */
interface Placement {
  x: number;
  y: number;
  angle: number;
  scale: number;
  /** Dây cung kéo tới đâu. */
  pull?: number;
}

/** Vũ khí đôi thì đặt hai chiếc. */
const PLACEMENTS: Record<WeaponKind, Placement[]> = {
  sword: [{ x: 5.5, y: 17.8, angle: RISING, scale: 0.9 }],
  staff: [{ x: 8, y: 16, angle: RISING, scale: 0.85 }],
  axe: [{ x: 5.4, y: 17.4, angle: RISING, scale: 0.74 }],
  bow: [{ x: 13.5, y: 10.5, angle: RISING, scale: 0.76, pull: 0.55 }],
  zither: [{ x: 7.4, y: 16.4, angle: -0.7, scale: 0.7 }],
  crescents: [
    { x: 9.4, y: 14.4, angle: Math.PI, scale: 0.7 },
    { x: 13.6, y: 8.8, angle: 0, scale: 0.7 },
  ],
};
/** Tay kéo dây cách tay cầm cung bao xa. */
const DRAW_LENGTH = 13;
/** Vũ khí Kim Đan to hơn hẳn, phải thu nhỏ thêm mới lọt ô. */
const GRAND_TIER = 6;
const GRAND_SCALE = 0.88;

export function weaponIcon(classId: ClassId, tier: number): HTMLCanvasElement {
  const look = bodyLookOf({ classId, robe: tier, weapon: tier });
  const placements = PLACEMENTS[look.weapon!.kind];
  const scale = placements[0].scale * (tier >= GRAND_TIER ? GRAND_SCALE : 1);
  const paint = (painter: Painter) => {
    for (const { x, y, angle, pull = 0 } of placements) {
      const hand = { x: x / scale, y: y / scale };
      const otherHand = { x: hand.x - Math.cos(angle) * DRAW_LENGTH, y: hand.y - Math.sin(angle) * DRAW_LENGTH };
      drawWeapon(painter, look, hand, { angle, lift: 0, pull, otherHand, progress: 0.2 });
    }
  };
  return atlasFrameCanvas(bakeNow(createPaintJob(ICON_SIZE, ICON_SIZE, 1, paint, undefined, scale)));
}
