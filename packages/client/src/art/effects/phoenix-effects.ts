/** Phượng Minh Cửu Thiên: phượng hoàng bay lên từ thân đàn, lông rơi thành lửa hồi sinh. */
import { rgb } from '../drawing/colors';
import type { Spot } from '../drawing/curves';
import { noise, smooth, TAU } from '../drawing/math';
import type { Painter } from '../drawing/painter';
import { tones } from '../drawing/tones';
import { createSolidAnimation } from './effect-animation';
import { fillField } from './field-kit';

const CRIMSON = tones('#8c1c3c', '#f05c40', '#ffb470');
const FLAME = tones('#c0402c', '#ff9c48', '#ffe8a0');
const DOWN = tones('#d87828', '#ffd470', '#fffbe0');
const EYE = tones('#2c2c8c', '#6c74f0', '#d0e0ff');
const BEAK = tones('#8c5c14', '#f0b840', '#fff4b0');
const PHOENIX = { w: 224, h: 184, x: 112, frameCount: 10, groundY: 176 };

/** Lông dài có sống, hai mép sáng tối, đầu thon. */
const quill = (
  solid: Painter,
  root: Spot,
  bend: Spot,
  tip: Spot,
  width: number,
  material: typeof CRIMSON,
  light: number,
  side: number,
) =>
  solid
    .stroke(
      [root, bend, tip],
      width * 0.5,
      0.2,
      material,
      (t, across) => light + across * side * -0.18 + t * 0.14,
      width * 0.7,
    )
    .endPart(1, 1);

/** Cánh: xương cánh cong lên, ba hàng lông mọc xuôi xuống, càng ra đầu cánh càng xòe ngang. */
function drawWing(solid: Painter, side: 1 | -1, y: number, open: number, flap: number) {
  const boneAt = (u: number): Spot => [
    PHOENIX.x + side * (6 + (66 * u - 12 * u * u) * open),
    y - (92 * u - 50 * u * u) * open + flap * u * u * 1.5,
  ];
  for (const [material, length, width, count, light] of [
    [CRIMSON, 46, 5.6, 11, 0.42],
    [FLAME, 30, 4.8, 10, 0.5],
    [DOWN, 15, 4, 9, 0.56],
  ] as const) {
    for (let k = 0; k < count; k++) {
      const u = k / (count - 1);
      const root = boneAt(u);
      const angle = 1.36 - u * 1.5 - flap * 0.012;
      const reach = length * (0.72 + u * 0.4) * open;
      const [dx, dy] = [side * Math.cos(angle) * reach, Math.sin(angle) * reach];
      quill(
        solid,
        root,
        [root[0] + dx * 0.5, root[1] + dy * 0.5 + 2],
        [root[0] + dx, root[1] + dy],
        width * (0.8 + u * 0.3),
        material,
        light,
        side,
      );
    }
  }
  const bone = [0, 0.25, 0.5, 0.75, 1].map(boneAt);
  solid.stroke(bone, 5, 1.6, FLAME, (t, across) => 0.6 - across * side * 0.2 + t * 0.1).endPart(1, 1);
}
/** Dải lông đuôi uốn sóng, cuối dải có mắt như lông công. */
function drawPlume(solid: Painter, k: number, top: number, open: number, t: number) {
  const spots = Array.from({ length: 7 }, (_, step): Spot => {
    const u = step / 6;
    return [
      PHOENIX.x + k * (2 + u * u * 34) + Math.sin(t * TAU * 1.5 - u * 5 + k) * u * 7,
      top + u * (88 - Math.abs(k) * 9) * open,
    ];
  });
  solid.stroke(spots, 3.6, 1.6, CRIMSON, (q, side) => 0.44 - side * 0.2 + q * 0.12).endPart(1, 1);
  for (const u of [2, 3, 4, 5]) {
    for (const side of [-1, 1]) {
      quill(
        solid,
        spots[u],
        [spots[u][0] + side * 3, spots[u][1] + 3],
        [spots[u][0] + side * 5.4, spots[u][1] + 9],
        1.6,
        FLAME,
        0.54,
        side,
      );
    }
  }
  const [x, y] = spots[6];
  solid.ellipse(x, y, 5.4, 7, DOWN, 0, 0.04).endPart(1, 1);
  solid.ellipse(x, y + 0.6, 3, 4, CRIMSON).endPart(1, 0);
  solid.ellipse(x, y + 1, 1.7, 2.3, EYE, 0, 0.1).endPart(1, 0);
}
export const phoenixEffect = () =>
  createSolidAnimation(
    { w: PHOENIX.w, h: PHOENIX.h, frameCount: PHOENIX.frameCount, duration: 1, originY: PHOENIX.groundY / PHOENIX.h },
    (light, solid, i) => {
      const t = i / (PHOENIX.frameCount - 1);
      const open = 0.2 + 0.8 * smooth(t * 2.2);
      const fade = 1 - smooth((t - 0.74) / 0.26);
      const y = 126 - 40 * smooth(t * 1.2);
      fillField(
        light,
        (px, py) => {
          const glow = 0.66 - Math.hypot((px - PHOENIX.x) / (108 * open), (py - y + 16) / (80 * open)) * 0.6;
          return glow * fade * (0.6 + noise(px * 0.06, py * 0.06 + t * 5) * 0.7);
        },
        [
          [0.4, rgb('#fff4d0', 0.5)],
          [0.28, rgb('#ffe0a0', 0.34)],
          [0.18, rgb('#ffd090', 0.18)],
        ],
      );
      for (const k of [-2, 2, -1, 1, 0]) drawPlume(solid, k, y + 14, open, t);
      const flap = Math.sin(t * TAU * 1.5) * 13;
      drawWing(solid, -1, y - 2, open, flap);
      drawWing(solid, 1, y - 2, open, flap);
      // thân, lông ngực xếp vảy
      const { x } = PHOENIX;
      solid
        .stroke(
          [
            [x, y - 12],
            [x + 1, y + 4],
            [x, y + 20],
          ],
          6,
          3,
          FLAME,
          (_, side) => 0.54 - side * 0.22,
          4.4,
        )
        .endPart(1, 1);
      for (let row = 0; row < 5; row++) {
        for (let k = -1; k <= 1; k++) {
          const [px, py] = [x + k * 4.2 + (row % 2) * 2.1 - 1, y - 9 + row * 4.6];
          solid
            .stroke(
              [
                [px, py],
                [px + k * 0.4, py + 3],
                [px + k, py + 6.4],
              ],
              1.6,
              0.2,
              row % 2 ? FLAME : DOWN,
              (q, side) => 0.6 - side * 0.14 - q * 0.16,
              0.9,
            )
            .endPart(1, 0);
        }
      }
      // cổ cong, đầu ngoảnh, mào ba nhánh
      solid
        .stroke(
          [
            [x, y - 10],
            [x + 8, y - 22],
            [x + 3, y - 34],
            [x + 7, y - 42],
          ],
          5,
          3.4,
          FLAME,
          (q, side) => 0.54 - side * 0.22 + q * 0.06,
        )
        .endPart(1, 1);
      for (const [dx, dy] of [
        [-15, -5],
        [-13, -13],
        [-5, -18],
      ]) {
        const tip: Spot = [x + 6 + dx, y - 44 + dy];
        solid
          .stroke([[x + 6, y - 45], [x + 6 + dx * 0.5, y - 46 + dy * 0.8], tip], 1.3, 0.7, CRIMSON, () => 0.6)
          .endPart(1, 1);
        solid.ellipse(...tip, 2.2, 2.2, EYE, 0, 0.1).endPart(1, 1);
      }
      solid.ellipse(x + 8, y - 44, 6.2, 5.4, FLAME, 0, 0.06).endPart(1, 1);
      solid.plate([x + 12, y - 47, x + 23, y - 42.6, x + 20, y - 39, x + 12, y - 41], BEAK, 1.2, 0.06).endPart(1, 1);
      solid.stroke(
        [
          [x + 8, y - 45.6],
          [x + 12.6, y - 45],
        ],
        0.8,
        0.3,
        tones('#1c0c1c', '#3c1c34', '#6c3c5c'),
        () => 0.2,
      );
      solid.dot(x + 10, y - 45.6, rgb('#ffffff')).endPart(0, 0);
      solid.outline(0.8);
      return fade;
    },
  );

/** Lông phượng rơi, viền lửa. Bốn khung chao qua chao lại. */
export const phoenixPlumeEffect = () =>
  createSolidAnimation({ w: 26, h: 18, frameCount: 4, duration: 0.7, loop: true }, (light, solid, i) => {
    const bend = [3, 0.8, -2, 0.8][i];
    fillField(light, (x, y) => 0.6 - Math.hypot((x - 13) / 13, (y - 9) / 7), [
      [0.3, rgb('#ffe0a0', 0.4)],
      [0.08, rgb('#ff9060', 0.24)],
    ]);
    solid
      .stroke(
        [
          [2, 11 + bend * 0.4],
          [13, 8 - bend],
          [24, 9 + bend * 0.5],
        ],
        1,
        0.2,
        CRIMSON,
        (q, side) => 0.5 - side * 0.24 + q * 0.2,
        2.6,
      )
      .endPart(1, 1);
    solid
      .stroke(
        [
          [2, 11 + bend * 0.4],
          [13, 8 - bend],
          [22, 9 + bend * 0.4],
        ],
        0.5,
        0.2,
        DOWN,
        () => 0.7,
      )
      .endPart(0, 0);
    solid.outline(0.8);
  });
