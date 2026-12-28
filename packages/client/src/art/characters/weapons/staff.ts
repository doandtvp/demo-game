import { rgb } from '../../drawing/colors';
import type { Ramp } from '../../drawing/colors';
import { TAU } from '../../drawing/math';
import { WHITE } from '../../drawing/palette';
import { CORAL, DEEP_SEA, HANDLE_WOOD, HILT_GOLD, PEARL, SEA_FOAM, STAR_GOLD, STARLIGHT } from './weapon-kit';
import type { WeaponArt, WeaponStroke } from './weapon-kit';

const LEAF = rgb('#7fb85c');
const DARK_IRON = rgb('#4b5a86');
const FLAME: Ramp = [rgb('#a83018'), rgb('#f07030'), rgb('#ffd070')];
const ORB_AT = 14;

/** Đầu trượng ôm lấy viên linh châu, vẽ trước viên châu. */
type StaffHead = (stroke: WeaponStroke) => void;

/** Chấm rải đều trên một cung tròn quanh viên châu. */
function drawRing({ raster, at }: WeaponStroke, radius: number, color: number, from = 0, sweep = TAU) {
  const [x, y] = at(ORB_AT);
  const count = Math.round(radius * 4 * (sweep / TAU));
  for (let i = 0; i < count; i++) {
    const q = from + (i / (count - 1)) * sweep;
    raster.dot(x + Math.cos(q) * radius, y + Math.sin(q) * radius, color);
  }
}

/** Mỗi bậc một đầu trượng: chạc gỗ, lá trúc, nanh sắt, vòng mây, lửa, trăng khuyết, vòng tinh đồ, chạc san hô. */
const HEADS: StaffHead[] = [
  ({ raster, at }) =>
    raster.line(...at(11), ...at(14, 2.6), HANDLE_WOOD[0], 2).line(...at(11), ...at(14, -2.6), HANDLE_WOOD[0], 2),
  ({ raster, at }) => raster.line(...at(10), ...at(16, 3), LEAF).line(...at(10), ...at(16, -3), LEAF),
  ({ raster, at }) => raster.line(...at(11), ...at(18, 3), DARK_IRON, 2).line(...at(11), ...at(18, -3), DARK_IRON, 2),
  ({ raster, at }) => {
    const [x, y] = at(ORB_AT);
    for (let i = 0; i < 12; i++) {
      const q = (i / 12) * 6.283;
      raster.dot(x + Math.cos(q) * 4.6, y + Math.sin(q) * 4.6, HILT_GOLD);
    }
  },
  ({ raster, at }) => {
    for (const n of [-1, 1]) {
      raster.beginPart().polygon([...at(10, 0), ...at(13, n * 4.4), ...at(19, n * 5.4), ...at(15, n * 2)], FLAME, 0.7);
    }
    raster.beginPart().polygon([...at(15, -1.4), ...at(21), ...at(15, 1.4)], FLAME, 0.6);
  },
  ({ raster, at, angle }) => {
    const [x, y] = at(ORB_AT);
    for (let i = 0; i < 20; i++) {
      const q = angle + 0.85 + (i / 19) * 4.58;
      raster
        .dot(x + Math.cos(q) * 5.6, y + Math.sin(q) * 5.6, rgb('#c8fff4'))
        .dot(x + Math.cos(q) * 4.8, y + Math.sin(q) * 4.8, rgb('#4cb8b4'));
    }
  },
  stroke => {
    const { raster, at, weapon } = stroke;
    drawRing(stroke, 6.6, weapon.blade[0], stroke.angle + 0.5, 5.28);
    drawRing(stroke, 5.8, weapon.blade[1], stroke.angle + 0.5, 5.28);
    // bốn mảnh sao vỡ quanh vòng tinh đồ, mảnh trên cùng dài nhất
    for (const [along, across, reach, lean] of [
      [21.6, 0, 6, 0],
      [17.6, 6.4, 3.4, 3.4],
      [17.6, -6.4, 3.4, -3.4],
      [10.4, 6.2, -2, 3],
      [10.4, -6.2, -2, -3],
    ]) {
      raster
        .beginPart()
        .polygon(
          [...at(along, across - 1.4), ...at(along + reach, across + lean), ...at(along, across + 1.4)],
          STAR_GOLD,
          0.6,
        );
    }
    raster.line(...at(9), ...at(11), STARLIGHT, 2);
  },
  ({ raster, at }) => {
    // hai nhánh san hô vươn lên như sừng rồng, có nhánh con
    for (const n of [-1, 1]) {
      raster
        .beginPart()
        .capsule(...at(9), 1.3, ...at(12.4, n * 4.6), 1.3, CORAL)
        .capsule(...at(12.4, n * 4.6), 1.3, ...at(18, n * 5.8), 1.1, CORAL)
        .capsule(...at(18, n * 5.8), 1, ...at(23, n * 3.6), 0.6, CORAL)
        .capsule(...at(15.4, n * 5.4), 0.9, ...at(18, n * 9), 0.6, CORAL);
      raster.line(...at(10.4, n * 2), ...at(13, n * 4.6), SEA_FOAM);
    }
    raster.line(...at(6, -1.6), ...at(6, 1.6), HILT_GOLD, 2).line(...at(8, -1.4), ...at(8, 1.4), DEEP_SEA, 2);
    raster.beginPart().ellipse(...at(20.6), 1.8, 1.8, PEARL);
  },
];

export const STAFF: WeaponArt = {
  reach: () => 14,
  trailLength: 18,
  floating: { height: 15, angle: -Math.PI / 2 },
  paint(stroke) {
    const { raster, weapon, at, lift } = stroke;
    raster.capsule(...at(-10), 0.8, ...at(11), 0.95, HANDLE_WOOD);
    raster.line(...at(-9, -0.6), ...at(10, -0.6), rgb('#9a7248'));
    HEADS[weapon.tier](stroke);
    const [orbX, orbY] = at(ORB_AT);
    const radius = (weapon.tier >= 6 ? 3.4 : 2.6) + lift;
    raster
      .ellipse(orbX, orbY, radius, radius, weapon.blade)
      .dot(orbX - 1, orbY - 1, WHITE)
      .dot(orbX, orbY - 1, WHITE);
  },
};
