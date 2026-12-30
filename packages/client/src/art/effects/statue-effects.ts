/** Pháp tướng kim thân của Thể Tu: tọa sen, bát thủ, vầng lửa. */
import type { PixelFrame } from '../drawing/atlas';
import { rgb } from '../drawing/colors';
import type { Spot } from '../drawing/curves';
import { hash2d, TAU } from '../drawing/math';
import type { Painter } from '../drawing/painter';
import { tones } from '../drawing/tones';
import { createSolidAnimation } from './effect-animation';
import { fillField, fillLines, jaggedPath, ringHeat } from './field-kit';
import type { GlowLine } from './field-kit';

/** Bốn khung, khung sau nứt nhiều hơn khung trước. */
const STATUE_STAGES = 4;
const GOLD = tones('#7c4410', '#e0a030', '#fff4b8');
const DARK_GOLD = tones('#4c260c', '#a4681e', '#f0c060');
const STATUE = { w: 132, h: 132, groundY: 127, x: 66 };
export const goldenStatueEffect = () =>
  createSolidAnimation(
    {
      w: STATUE.w,
      h: STATUE.h,
      frameCount: STATUE_STAGES,
      duration: 1,
      loop: true,
      originY: STATUE.groundY / STATUE.h,
    },
    (light, solid, stage) => {
      drawHalo(light);
      drawBackArms(solid);
      drawLotusSeat(solid);
      drawTorso(solid);
      drawHead(solid);
      solid.outline(0.9);
      crackGold(light, solid, stage);
      return 0.9;
    },
  );

const { x } = STATUE;
function limb(solid: Painter, points: Spot[], from: number, to: number, glow: number, material = GOLD) {
  solid.stroke(points, from, to, material, (t, side) => glow + side * -0.22 + t * 0.06).endPart(1, 1);
}
/** Vầng sáng lớn, mép là lưỡi lửa. */
function drawHalo(light: PixelFrame) {
  fillField(
    light,
    (px, py) => {
      const angle = Math.atan2(py - 50, px - x);
      const d = Math.hypot(px - x, py - 50);
      const flame = 44 + Math.abs(Math.sin(angle * 7 + 0.4)) ** 0.7 * 5.4;
      const rays = Math.abs(Math.cos(angle * 12)) > 0.94 && d > 22 && d < 38 ? 0.36 : 0;
      return Math.max(
        ringHeat(d, 40, 1.8),
        ringHeat(d, 20, 1.1) * 0.8,
        d > 41 && d < flame ? 0.6 : 0,
        d < 40 ? 0.14 : 0,
        rays,
      );
    },
    [
      [0.7, rgb('#fffbe0', 0.92)],
      [0.5, rgb('#ffd060', 0.8)],
      [0.3, rgb('#ffb848', 0.42)],
      [0.1, rgb('#ffa838', 0.2)],
    ],
  );
}
/** Sáu tay sau xòe như quạt. */
function drawBackArms(solid: Painter) {
  for (const [reach, lift] of [
    [42, 34],
    [46, 8],
    [40, -16],
  ]) {
    for (const side of [-1, 1]) {
      const elbow: Spot = [x + side * (reach * 0.62), 68 - lift * 0.36];
      const palm: Spot = [x + side * reach, 60 - lift];
      limb(solid, [[x + side * 13, 68], elbow, palm], 4.2, 2.8, 0.4, DARK_GOLD);
      solid.ellipse(palm[0] + side * 1.4, palm[1] - 2, 3.6, 4, GOLD).endPart(1, 1);
      solid.ellipse(elbow[0], elbow[1], 3.4, 2, GOLD, side * 0.6).endPart(1, 0);
    }
  }
}
/** Đài sen hai lớp, chân xếp bằng, áo phủ gối. */
function drawLotusSeat(solid: Painter) {
  for (const [count, spread, top, material] of [
    [8, 47, 108, DARK_GOLD],
    [7, 40, 112, GOLD],
  ] as const) {
    for (let k = 0; k < count; k++) {
      const u = (k / (count - 1)) * 2 - 1;
      const px = x + u * spread;
      solid
        .stroke(
          [
            [x + u * spread * 0.6, 127],
            [px, 121],
            [px + u * 4, top + Math.abs(u) * 3],
          ],
          4,
          0.4,
          material,
          (t, side) => 0.44 + side * -0.16 + t * 0.2,
          4,
        )
        .endPart(1, 1);
    }
  }
  // chân xếp bằng, áo phủ gối
  solid
    .stroke(
      [
        [28, 106],
        [48, 101],
        [x, 105],
        [84, 101],
        [104, 106],
      ],
      7,
      7,
      GOLD,
      (t, side) => 0.5 - side * 0.24 + Math.sin(t * 40) * 0.05,
      3,
    )
    .endPart(1, 1);
  for (const side of [-1, 1]) solid.ellipse(x + side * 37, 105, 8, 7, GOLD, 0, side * 0.03).endPart(1, 1);
}
/** Thân, vạt áo chéo vai, chuỗi hạt, hai tay trước kết ấn. */
function drawTorso(solid: Painter) {
  solid.plate([47, 66, 55, 60, 77, 60, 85, 66, 80, 84, 77, 101, 55, 101, 52, 84], GOLD, 7, 0.02).endPart(1, 1);
  solid
    .stroke(
      [
        [80, 62],
        [66, 76],
        [53, 92],
      ],
      3.4,
      4.6,
      DARK_GOLD,
      (t, side) => 0.5 - side * 0.2 + Math.sin(t * 30) * 0.06,
    )
    .endPart(1, 1);
  for (let k = 0; k < 9; k++) {
    const u = k / 8;
    solid
      .ellipse(
        56 + u * 20,
        63 + Math.sin(u * Math.PI) * 8,
        1.5,
        1.5,
        k === 4 ? tones('#1f7a5c', '#56c79a', '#e0fff0') : GOLD,
        0,
        0.16,
      )
      .endPart(1, 0);
  }
  // hai tay trước kết ấn
  for (const side of [-1, 1]) {
    limb(
      solid,
      [
        [x + side * 17, 67],
        [x + side * 21, 82],
        [x + side * 5, 90],
      ],
      4.8,
      3.4,
      0.5,
    );
    solid.ellipse(x + side * 15.6, 72, 5, 2.2, GOLD, side * 0.3, 0.1).endPart(1, 0);
  }
  solid
    .ellipse(x - 2.6, 90, 4.2, 3.4, GOLD)
    .ellipse(x + 2.6, 89, 4.2, 3.4, GOLD, 0, 0.05)
    .endPart(1, 1);
}
/** Tai dài, tóc xoắn ốc, mắt khép. */
function drawHead(solid: Painter) {
  for (const side of [-1, 1]) {
    solid.capsule(x + side * 10.4, 44, 2, x + side * 10.8, 53, 1.5, GOLD, -0.06).endPart(1, 1);
  }
  solid.capsule(x, 54, 4.4, x, 61, 5, GOLD, -0.12).endPart(1, 1);
  solid.ellipse(x, 45, 10.4, 12, GOLD, 0, 0.03).endPart(2, 1);
  solid.ellipse(x, 24.6, 4.6, 4.2, DARK_GOLD).endPart(1, 1);
  solid.shape(x - 11.4, 26, x + 11.4, 42, DARK_GOLD, (px, py) => {
    const d = Math.hypot((px - x) / 11.2, (py - 41) / 14);
    const curl = Math.hypot((((px - x) * 0.32 + 20) % 1) - 0.5, ((py * 0.32) % 1) - 0.5);
    return d < 1 && py < 38.4 - Math.cos((px - x) * 0.2) * 1.6
      ? 0.34 + (curl < 0.34 ? 0.24 : 0) + (px > x ? 0.08 : 0)
      : NaN;
  });
  solid.endPart(1, 1);
  for (const side of [-1, 1]) {
    solid.stroke(
      [
        [x + side * 1.8, 42],
        [x + side * 5, 40.4],
        [x + side * 8, 42],
      ],
      0.5,
      0.35,
      DARK_GOLD,
      () => 0.12,
    );
    solid.stroke(
      [
        [x + side * 2, 45.4],
        [x + side * 4.8, 46.6],
        [x + side * 7.6, 45],
      ],
      0.55,
      0.4,
      DARK_GOLD,
      () => 0.06,
    );
  }
  solid.stroke(
    [
      [x, 44],
      [x + 0.8, 49],
      [x - 1, 49.6],
    ],
    0.35,
    0.35,
    DARK_GOLD,
    () => 0.3,
  );
  solid
    .stroke(
      [
        [x - 3, 52.6],
        [x, 53.2],
        [x + 3, 52.6],
      ],
      0.6,
      0.6,
      DARK_GOLD,
      () => 0.12,
    )
    .endPart(0, 0);
  solid.ellipse(x, 38.6, 1.2, 1.2, tones('#a01c10', '#ff5030', '#ffd0a0'), 0, 0.2).endPart(0, 0);
}
/** Vết nứt: càng chịu nhiều đòn càng dày. */
function crackGold(light: PixelFrame, solid: Painter, stage: number) {
  const cracks = Array.from({ length: stage * 6 }, (_, k): GlowLine => {
    const from: Spot = [44 + hash2d(k, 1) * 44, 34 + hash2d(k, 2) * 76];
    const angle = hash2d(k, 3) * TAU;
    return {
      path: jaggedPath(k * 5 + 1, from, [from[0] + Math.cos(angle) * 20, from[1] + Math.sin(angle) * 20], 3, 4),
      from: 0.8,
      to: 0.3,
    };
  });
  const { w } = light;
  const glow = { ...light, pixels: new Uint32Array(light.pixels.length) };
  fillLines(
    glow,
    cracks,
    [
      [0.6, rgb('#fffef0')],
      [0.24, rgb('#ff8428', 0.9)],
    ],
    1.6,
  );
  glow.pixels.forEach((color, index) => {
    if (color && solid.isPainted(index % w, Math.floor(index / w))) {
      solid.dotPixel(index % w, Math.floor(index / w), color);
    }
  });
}

/** Mảnh vảy vàng bay quanh người trong lúc kim thân bất hoại. */
export const orbitingPlateEffect = () =>
  createSolidAnimation({ w: 14, h: 18, frameCount: 1, duration: 1, loop: true }, (_, solid) => {
    solid.plate([7, 1, 12.4, 5, 11.6, 12, 7, 17, 2.4, 12, 1.6, 5], GOLD, 2.2, 0.04).endPart(1, 1);
    solid.stroke(
      [
        [7, 3.4],
        [7, 13],
      ],
      0.6,
      0.4,
      GOLD,
      () => 0.98,
    );
    solid
      .stroke(
        [
          [4, 7],
          [10, 7],
        ],
        0.5,
        0.5,
        DARK_GOLD,
        () => 0.3,
      )
      .endPart(0, 0);
    solid.outline();
  });
