import { rgb } from '../../drawing/colors';
import type { Spot } from '../../drawing/curves';
import { TAU } from '../../drawing/math';
import type { Tones } from '../../drawing/tones';
import {
  BLOOD_GEM,
  CORAL,
  DARK_IRON,
  DEEP_SEA,
  drawAura,
  drawGrip,
  drawTassel,
  etch,
  FLAME,
  GOLD,
  LEAF,
  LEATHER,
  MOONLIGHT,
  onBothSides,
  orb,
  PEARL,
  rod,
  slab,
  STAR_GOLD,
  WOOD,
  spotsOf,
} from './weapon-kit';
import type { Mark, WeaponArt, WeaponStroke } from './weapon-kit';

const ORB_AT = 14;

/** Đầu trượng ôm lấy viên linh châu, vẽ trước viên châu. */
type StaffHead = (stroke: WeaponStroke) => void;

/** Cung tròn quanh viên châu, dày dần rồi thon lại. */
function drawArc(
  { painter, at }: WeaponStroke,
  radius: number,
  material: Tones,
  from: number,
  sweep: number,
  width = 0.7,
  belly = 0,
) {
  const [x, y] = at(ORB_AT);
  const spots = Array.from({ length: 17 }, (_, i): Spot => {
    const angle = from + (i / 16) * sweep;
    return [x + Math.cos(angle) * radius, y + Math.sin(angle) * radius];
  });
  painter
    .stroke(spots, width, width, material, (t, side) => 0.58 - side * 0.2 + Math.sin(t * TAU * 3) * 0.06, belly)
    .endPart(1, 1);
}
/** Hai nhánh ôm viên châu từ dưới lên. */
const prongs = (stroke: WeaponStroke, material: Tones, reach: number, width: number) =>
  onBothSides(side => {
    const { painter, at } = stroke;
    painter
      .stroke(
        [at(9.4, side * 0.4), at(12.4, side * 3.8), at(reach, side * 3)],
        width,
        0.3,
        material,
        (t, q) => 0.52 + q * 0.2 + t * 0.12,
      )
      .endPart(1, 1);
  });

/** Mỗi bậc một đầu trượng: chạc gỗ, lá trúc, nanh sắt, vòng mây, lửa, trăng khuyết, vòng tinh đồ, chạc san hô. */
const HEADS: StaffHead[] = [
  stroke => prongs(stroke, WOOD, 16, 1),
  stroke => {
    prongs(stroke, stroke.steel, 16, 0.8);
    onBothSides(side =>
      slab(
        stroke,
        [
          [10, side],
          [12.6, side * 5],
          [18, side * 6.4],
          [14.6, side * 2.6],
        ],
        LEAF,
        0.7,
        side * stroke.up * 0.06,
      ),
    );
  },
  stroke => {
    prongs(stroke, DARK_IRON, 19.6, 1.3);
    onBothSides(side =>
      slab(
        stroke,
        [
          [11.6, side * 3.4],
          [13, side * 6.6],
          [14.4, side * 3.8],
        ],
        DARK_IRON,
        0.6,
      ),
    );
    orb(stroke, [9.6, 0], 1.1, BLOOD_GEM);
  },
  stroke => {
    drawArc(stroke, 5, GOLD, stroke.angle + 0.5, TAU - 1, 0.6);
    onBothSides(side => {
      const curl = [
        [10.4, side * 3.2],
        [8.4, side * 5.4],
        [10, side * 7],
        [11.8, side * 5.8],
      ] as Mark[];
      stroke.painter.stroke(spotsOf(stroke, curl), 0.8, 0.4, GOLD, (_, q) => 0.6 + q * 0.2).endPart(1, 1);
    });
  },
  stroke => {
    onBothSides(side =>
      slab(
        stroke,
        [
          [9.6, 0],
          [12.6, side * 5],
          [20.6, side * 6],
          [16, side * 2.6],
        ],
        FLAME,
        0.9,
        side * stroke.up * 0.06,
      ),
    );
    slab(
      stroke,
      [
        [15, -1.8],
        [23.4, Math.sin(stroke.progress * TAU * 3) * 0.6],
        [15, 1.8],
      ],
      FLAME,
      0.8,
      0.12,
    );
  },
  stroke => {
    drawArc(stroke, 5.6, MOONLIGHT, stroke.angle + 0.8, 4.68, 0.25, 1.4);
    orb(stroke, [21.4, 0], 0.9, PEARL);
  },
  stroke => {
    // vòng tinh đồ xoay chậm, bốn mảnh sao vỡ quanh vòng
    drawArc(stroke, 6.4, stroke.steel, stroke.angle + 0.5, 5.28, 0.75);
    const [x, y] = stroke.at(ORB_AT);
    for (let i = 0; i < 6; i++) {
      const angle = (i / 6 + stroke.progress) * TAU;
      stroke.painter
        .ellipse(x + Math.cos(angle) * 6.4, y + Math.sin(angle) * 6.4, 0.8, 0.8, STAR_GOLD, 0, 0.1)
        .endPart(1, 0);
    }
    for (const [along, across, reach, lean] of [
      [21.6, 0, 6, 0],
      [17.6, 6.4, 3.4, 3.4],
      [17.6, -6.4, 3.4, -3.4],
      [10.4, 6.2, -2, 3],
      [10.4, -6.2, -2, -3],
    ]) {
      slab(
        stroke,
        [
          [along, across - 1.4],
          [along + reach, across + lean],
          [along, across + 1.4],
        ],
        STAR_GOLD,
        0.6,
      );
    }
  },
  stroke => {
    // hai nhánh san hô vươn lên như sừng rồng, có nhánh con
    const { painter, at } = stroke;
    onBothSides(side => {
      const horn = [
        [9, side * 0.4],
        [12.4, side * 4.8],
        [18, side * 6],
        [23.6, side * 3.4],
      ] as Mark[];
      painter.stroke(spotsOf(stroke, horn), 1.5, 0.4, CORAL, (t, q) => 0.5 + q * 0.22 + t * 0.12);
      painter.stroke([at(15, side * 5.4), at(18.6, side * 9.4)], 0.9, 0.3, CORAL, (_, q) => 0.56 + q * 0.2);
      painter
        .stroke([at(19.6, side * 5.4), at(23, side * 7.6)], 0.7, 0.3, CORAL, (_, q) => 0.6 + q * 0.2)
        .endPart(1, 1);
    });
    orb(stroke, [21.4, 0], 1.7, PEARL);
  },
];

export const STAFF: WeaponArt = {
  reach: () => 14,
  trailLength: 18,
  floating: { height: 15, angle: -Math.PI / 2 },
  paint(stroke) {
    const { painter, weapon, steel, at, lift, progress } = stroke;
    const { tier } = weapon;
    const shaft = tier === 2 ? DARK_IRON : tier === 7 ? DEEP_SEA : WOOD;
    rod(stroke, [-10, 0], [11, 0], shaft, 0.9, 1.05);
    // thớ gỗ, đai vàng, chỗ cầm quấn da
    etch(
      stroke,
      [
        [-8.4, -0.4],
        [-2.4, -0.2],
      ],
      shaft,
      0.78,
      0.2,
    );
    etch(
      stroke,
      [
        [3, -0.4],
        [9, -0.3],
      ],
      shaft,
      0.78,
      0.2,
    );
    painter.endPart(0, 0);
    drawGrip(stroke, -2, 2, 1.15, LEATHER, tier >= 3 ? GOLD : WOOD);
    for (const d of tier === 0 ? [] : [-9.6, 8.4]) {
      slab(
        stroke,
        [
          [d - 0.6, -1.5],
          [d + 0.7, -1.5],
          [d + 0.7, 1.5],
          [d - 0.6, 1.5],
        ],
        tier === 7 ? CORAL : GOLD,
        0.6,
      );
    }
    if (tier >= 1) {
      drawTassel(stroke, 8, 1, 6);
    }
    HEADS[tier](stroke);
    const [orbX, orbY] = at(ORB_AT);
    const radius = (tier >= 6 ? 3.6 : 2.8) + lift;
    // viên châu: khí bên trong xoay chậm, đốm sáng trên vai
    painter.shape(orbX - radius, orbY - radius, orbX + radius, orbY + radius, steel, (x, y) => {
      const [u, v] = [(x - orbX) / radius, (y - orbY) / radius];
      const r = Math.hypot(u, v);
      if (r > 1) return NaN;
      const swirl = Math.sin(Math.atan2(v, u) * 2 + r * 5 - progress * TAU * 2) * 0.12;
      return 0.56 + u * 0.16 - v * 0.3 + swirl + (r > 0.82 ? -0.14 : 0) + lift * 0.2;
    });
    painter.endPart(1, 1);
    const shine = rgb('#ffffff');
    painter
      .dot(orbX + 0.8, orbY - 1.4, shine)
      .dot(orbX + 1.3, orbY - 1.4, shine)
      .dot(orbX + 0.8, orbY - 0.9, shine);
    drawAura(stroke, 9, 20, 6, 8);
  },
};
