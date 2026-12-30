/** Lũ quỷ của Ảnh Tu: Vô Thường cầm lưỡi hái, đoàn quỷ đi đêm, móng vuốt và con quỷ nhỏ vờn quanh người. */
import { rgb } from '../drawing/colors';
import type { Spot } from '../drawing/curves';
import { clamp01, hash2d, lerp, noise, smooth, TAU } from '../drawing/math';
import type { Point } from '../drawing/math';
import type { Painter } from '../drawing/painter';
import { tones } from '../drawing/tones';
import type { Tones } from '../drawing/tones';
import { createPixelAnimation, createSolidAnimation } from './effect-animation';
import { fillField } from './field-kit';
import { INK_STOPS, SHADE_STOPS } from './shadow-effects';

const ROBE = tones('#120a28', '#38246c', '#8460d8');
const HAT = tones('#8c78bc', '#e8dcff', '#ffffff');
const FACE = tones('#9c8cc4', '#e8e0fa', '#ffffff');
const TONGUE = tones('#7c1434', '#e03c64', '#ff9cac');
const HANDLE = tones('#1c1030', '#64448c', '#b898e0');
const MOON = tones('#7454c4', '#d8c8ff', '#ffffff');
const LANTERN = tones('#1c6c5c', '#5ce0b8', '#e8fff4');
const EYE_RED = rgb('#ff3c5c');
const GLOW = rgb('#a0ffe0');

/** Khung cuối của phần hiện hình; từ khung sau trở đi là nhát gặt. */
export const REAPER_RISEN_FRAME = 6;
const REAPER_FRAMES = 13;
/** Chỗ hai bàn tay cầm cán, cũng là tâm của nhát gặt. */
const PIVOT: Point = { x: 88, y: 122 };
/** Bóng Vô Thường: mũ cao, áo rủ tan thành khói, hai tay cầm lưỡi hái lớn. */
export const reaperEffect = () =>
  createSolidAnimation(
    { w: 212, h: 208, frameCount: REAPER_FRAMES, duration: 0.95, originX: 88 / 212, originY: 196 / 208 },
    (light, solid, i) => {
      const isRising = i < REAPER_RISEN_FRAME;
      const swing = isRising ? 0 : (i - REAPER_RISEN_FRAME) / (REAPER_FRAMES - 1 - REAPER_RISEN_FRAME);
      const angle = isRising
        ? lerp(-1.7, -2.35, smooth(i / (REAPER_RISEN_FRAME - 1)))
        : lerp(-2.35, 0.62, smooth(swing * 2.1));
      const strength = isRising ? smooth((i + 1.4) / 4) : 1 - smooth((swing - 0.5) / 0.5);
      if (!isRising) {
        fillField(
          light,
          (x, y) => {
            const depth = 1 - Math.hypot(x - PIVOT.x, y - PIVOT.y) / 120;
            const behind = angle + 0.1 - Math.atan2(y - PIVOT.y, x - PIVOT.x);
            if (depth < 0 || behind < 0 || behind > 2.4) return 0;
            const width = 0.42 * Math.sin(Math.min(1, behind / 0.45) * 1.57) * (1 - behind / 2.4) + 0.01;
            return depth < width
              ? // vòng quét rộng hơn tấm vẽ về phía sau lưng, nên cho nhạt dần trước khi chạm mép
                (1.12 - (depth / width) * 0.8) *
                  (1 - behind / 3.2) *
                  (1 - smooth((swing - 0.42) / 0.58)) *
                  smooth(x / 46)
              : 0;
          },
          SHADE_STOPS,
        );
      }
      drawReaper(solid, angle);
      drawScythe(solid, angle);
      // gấu áo rách thành khói, cả hình tan tụ theo hạt nhiễu
      solid.erase((x, y) => {
        const grain = noise(x * 0.13, y * 0.13 - i * 0.4);
        return grain < clamp01((y - 142) / 54) * 0.92 || grain > strength * 1.3;
      });
      solid.outline(0.9);
    },
  );
function drawReaper(solid: Painter, angle: number) {
  const lean = Math.cos(angle) * 5;
  const [headX, headY] = [67 + lean, 86];
  // áo rủ, nếp dọc
  solid
    .cloth(
      (u, v) => [lerp(headX - 13, headX + 14, u) + (u - 0.5) * v * 44 + Math.sin(v * 5 + u * 3) * 2 * v, 99 + v * 96],
      (u, v) => 0.4 + Math.cos(u * 22 + v * 2) * 0.16 * (0.3 + v) + u * 0.18,
      ROBE,
      70,
      98,
    )
    .endPart(1, 1);
  solid
    .stroke(
      [
        [headX - 8, 102],
        [headX + 2, 116],
        [headX + 12, 102],
      ],
      2.4,
      2.4,
      HAT,
      (_, side) => 0.44 - side * 0.2,
    )
    .endPart(1, 1);
  // tóc xõa, mặt trắng
  solid
    .stroke(
      [
        [headX - 8, headY - 8],
        [headX - 14, headY + 10],
        [headX - 15, headY + 30],
      ],
      4.4,
      1,
      ROBE,
      (_, side) => 0.3 - side * 0.14,
    )
    .endPart(1, 1);
  solid.ellipse(headX, headY, 11, 12.4, FACE, 0, 0.04).endPart(2, 1);
  solid
    .stroke(
      [
        [headX + 9, headY - 7],
        [headX + 13, headY + 8],
        [headX + 13, headY + 22],
      ],
      2.6,
      0.6,
      ROBE,
      (_, side) => 0.34 - side * 0.14,
    )
    .endPart(1, 1);
  // mũ cao có chữ
  solid
    .plate([headX - 13, headY - 8, headX + 13, headY - 8, headX + 9, headY - 48, headX - 8, headY - 48], HAT, 3)
    .endPart(2, 1);
  solid
    .plate(
      [headX - 15, headY - 11, headX + 15, headY - 11, headX + 15, headY - 6, headX - 15, headY - 6],
      ROBE,
      1.4,
      0.14,
    )
    .endPart(1, 1);
  for (const stroke of [
    [
      [headX - 3, headY - 40],
      [headX + 5, headY - 41],
    ],
    [
      [headX + 1, headY - 43],
      [headX + 1, headY - 20],
    ],
    [
      [headX - 4, headY - 32],
      [headX + 6, headY - 33],
    ],
    [
      [headX - 3, headY - 24],
      [headX + 5, headY - 25],
    ],
  ] as Spot[][]) {
    solid.stroke(stroke, 0.9, 0.9, TONGUE, () => 0.42);
  }
  solid.endPart(0, 0);
  // mắt đỏ rực trong hốc, lưỡi dài
  for (const x of [2.6, 8]) {
    solid.ellipse(headX + x, headY - 0.4, 2.4, 1.9, ROBE, 0, -0.3).endPart(0, 0);
    for (const [dx, dy] of [
      [0, 0],
      [0.5, 0],
      [0, 0.5],
      [0.5, 0.5],
      [-0.5, 0],
    ]) {
      solid.dot(headX + x + dx, headY - 0.6 + dy, EYE_RED);
    }
  }
  solid
    .stroke(
      [
        [headX + 5, headY + 6.4],
        [headX + 5.4, headY + 14],
        [headX + 4, headY + 23],
      ],
      1.8,
      1.4,
      TONGUE,
      (_, side) => 0.54 - side * 0.2,
    )
    .endPart(1, 1);
  const back: Spot = [PIVOT.x - Math.cos(angle) * 22, PIVOT.y - Math.sin(angle) * 22];
  for (const [shoulder, hand] of [
    [[headX - 8, 106], back],
    [
      [headX + 10, 106],
      [PIVOT.x, PIVOT.y],
    ],
  ] as [Spot, Spot][]) {
    solid
      .stroke(
        [shoulder, [(shoulder[0] + hand[0]) / 2, (shoulder[1] + hand[1]) / 2 + 6], hand],
        6,
        7,
        ROBE,
        (_, side) => 0.44 - side * 0.2,
      )
      .endPart(1, 1);
    solid.ellipse(hand[0], hand[1], 3.2, 3, FACE).endPart(1, 1);
  }
}
function drawScythe(solid: Painter, angle: number) {
  const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
  const at = (along: number, across: number): Spot => [
    PIVOT.x + cos * along - sin * across,
    PIVOT.y + sin * along + cos * across,
  ];
  solid.capsule(...at(-38, 0), 1.9, ...at(82, 0), 2.1, HANDLE).endPart(1, 1);
  const outer: Spot[] = [at(74, -7), at(90, -4), at(97, 12), at(94, 30), at(82, 48), at(60, 62)];
  const inner: Spot[] = [at(76, 44), at(83, 26), at(82, 12), at(75, 5)];
  solid.plate([...outer, ...inner].flat(), MOON, 4, 0.06).endPart(1, 1);
  solid.stroke([at(88, 2), at(90, 16), at(86, 32), at(74, 48)], 0.8, 0.4, ROBE, () => 0.5).endPart(0, 0);
  solid.ellipse(...at(80, 0), 4.6, 4.6, ROBE, 0, 0.2).endPart(1, 1);
  solid.ellipse(...at(80, 0), 2, 2, TONGUE, 0, 0.1).endPart(1, 0);
}

/** Con quỷ nhỏ: đầu tròn, hai hốc mắt, đuôi khói. */
function drawImp(solid: Painter, x: number, y: number, sway: number, material: Tones) {
  solid
    .stroke(
      [
        [x, y],
        [x + sway, y + 10],
        [x - sway * 1.4, y + 19],
      ],
      7,
      0.4,
      material,
      (t, side) => 0.5 - side * 0.2 - t * 0.12,
    )
    .endPart(0, 1);
  solid.ellipse(x, y, 7.4, 7.2, material, 0, 0.08).endPart(1, 1);
  for (const side of [-1, 1]) solid.ellipse(x + 0.8 + side * 2.7, y - 0.4, 1.7, 2.1, ROBE, side * 0.3, -0.34);
  solid.ellipse(x + 0.8, y + 3.6, 1.8, 1.3, ROBE, 0, -0.34).endPart(0, 0);
}
export const orbitingGhostEffect = () =>
  createSolidAnimation({ w: 24, h: 34, frameCount: 4, duration: 0.5, loop: true }, (light, solid, i) => {
    const sway = Math.sin((i / 4) * TAU) * 2.6;
    fillField(light, (x, y) => 0.5 - Math.hypot((x - 12) / 13, (y - 14) / 17) * 0.44, [
      [0.26, rgb('#a884ff', 0.36)],
      [0.1, rgb('#6c48c8', 0.2)],
    ]);
    drawImp(solid, 12, 10, sway, MOON);
    solid.outline(0.8);
    return 0.92;
  });

/** Đoàn quỷ đi đêm: quỷ xách đèn, quỷ đội nón, quỷ một chân che ô. Ba dáng, mỗi dáng bốn khung. */
export const PARADE_SHAPES = 3;
export const PARADE_FRAMES = 4;
export const paradeGhostEffect = () =>
  createSolidAnimation(
    { w: 58, h: 76, frameCount: PARADE_SHAPES * PARADE_FRAMES, duration: 1.8, loop: true, originY: 72 / 76 },
    (light, solid, i) => {
      const shape = Math.floor(i / PARADE_FRAMES);
      const t = (i % PARADE_FRAMES) / PARADE_FRAMES;
      const bob = Math.sin(t * TAU) * 1.8;
      const x = 28;
      const top = 24 + bob;
      // thân áo rách, gấu là khói
      solid
        .cloth(
          (u, v) => [
            x + (u - 0.5) * (13 + v * 14) + Math.sin(v * 6 + t * TAU + u * 2) * 2.4 * v,
            top + 8 + v * 40 * (1 - 0.14 * Math.abs(Math.sin(u * 14))),
          ],
          (u, v) => 0.44 + Math.cos(u * 16 + v * 2) * 0.16 + u * 0.14 - v * 0.1,
          ROBE,
          26,
          42,
        )
        .endPart(1, 1);
      solid.ellipse(x + 2, top, 8.4, 9, FACE, 0, 0.02).endPart(2, 1);
      if (shape === 2) {
        // độc nhãn
        solid
          .ellipse(x + 4, top - 0.6, 4, 4.4, HAT)
          .endPart(1, 0)
          .ellipse(x + 5, top, 1.9, 2.4, ROBE, 0, -0.3)
          .endPart(0, 0);
      } else {
        // hốc mắt sâu, trong hốc le lói một đốm
        for (const eye of [0.8, 6.4]) solid.ellipse(x + eye, top + 0.2, 2.2, 2.8, ROBE, eye > 3 ? -0.3 : 0.3, -0.4);
        solid.endPart(0, 0);
        for (const eye of [1, 6.4]) solid.dot(x + eye, top + 0.6, GLOW).dot(x + eye + 0.5, top + 0.6, GLOW);
      }
      // miệng há không tiếng, tóc rũ một bên
      solid.ellipse(x + 3.8, top + 5.4, 1.5, 2, ROBE, 0, -0.4).endPart(0, 0);
      solid
        .stroke(
          [
            [x - 4, top - 8],
            [x - 8, top],
            [x - 8.4, top + 14],
          ],
          3.4,
          0.5,
          ROBE,
          (_, side) => 0.34 - side * 0.16,
        )
        .endPart(1, 1);
      solid
        .stroke(
          [
            [x + 1, top - 8.6],
            [x + 8, top - 6],
            [x + 10.4, top + 5],
          ],
          1.9,
          0.3,
          ROBE,
          (_, side) => 0.36 - side * 0.16,
        )
        .endPart(1, 1);
      if (shape === 0) {
        // đèn lồng ma trơi
        const [lx, ly] = [x + 20, top + 18 + Math.sin(t * TAU + 1) * 1.6];
        fillField(light, (px, py) => 0.8 - Math.hypot(px - lx, py - ly) / 15, [
          [0.4, rgb('#a0ffdc', 0.5)],
          [0.14, rgb('#4cc89c', 0.28)],
        ]);
        solid
          .stroke(
            [
              [x + 6, top + 14],
              [x + 14, top + 8],
              [lx, top + 8],
            ],
            1,
            0.8,
            HANDLE,
            () => 0.6,
          )
          .endPart(1, 1);
        solid.ellipse(lx, ly, 4.6, 5.6, LANTERN, 0, 0.08).endPart(1, 1);
        solid
          .stroke(
            [
              [lx - 3, ly - 5],
              [lx + 3, ly - 5],
            ],
            0.9,
            0.9,
            HANDLE,
            () => 0.4,
          )
          .stroke(
            [
              [lx - 3, ly + 5],
              [lx + 3, ly + 5],
            ],
            0.9,
            0.9,
            HANDLE,
            () => 0.4,
          )
          .endPart(1, 0);
      } else if (shape === 1) {
        solid.plate([x - 16, top - 4, x + 2, top - 20, x + 20, top - 4], HAT, 3, -0.08).endPart(2, 1);
        solid
          .stroke(
            [
              [x - 6, top + 16],
              [x + 8, top + 22],
              [x + 15, top + 14],
            ],
            3,
            1.8,
            ROBE,
            (_, side) => 0.5 - side * 0.2,
          )
          .endPart(1, 1);
        solid.ellipse(x + 16, top + 13, 2, 2, FACE).endPart(1, 1);
      } else {
        solid
          .stroke(
            [
              [x + 12, top + 26],
              [x + 12, top - 22],
            ],
            0.9,
            0.9,
            HANDLE,
            () => 0.6,
          )
          .endPart(1, 1);
        for (let rib = -3; rib < 3; rib++) {
          solid.plate(
            [
              x + 12,
              top - 26,
              x + 12 + rib * 7,
              top - 14,
              x + 12 + rib * 7 + 3.5,
              top - 11.4,
              x + 12 + (rib + 1) * 7,
              top - 14,
            ],
            TONGUE,
            1,
            rib * 0.05 - 0.06,
          );
        }
        solid.endPart(1, 1);
      }
      solid.erase((px, py) => py > top + 30 && noise(px * 0.24, py * 0.2 - t * 4, 1 << 20, 4) < (py - top - 30) / 22);
      solid.outline(0.8);
      return 0.9;
    },
  );

/** Bàn tay quỷ thò ra cào: năm ngón vuốt dài, năm vệt rách kéo theo. */
export const ghostClawEffect = () =>
  createSolidAnimation({ w: 84, h: 76, frameCount: 7, duration: 0.32 }, (light, solid, i) => {
    const t = i / 6;
    const reach = smooth(t * 2.2);
    const gone = smooth((t - 0.5) / 0.5);
    fillField(
      light,
      (x, y) => {
        let best = 0;
        for (let k = 0; k < 4; k++) {
          const u = (x - 8) / 70;
          if (u < 0 || u > reach) continue;
          const lane = 12 + k * 13 + (u - 0.5) ** 2 * 26 - u * 8;
          const width = 3.4 * Math.sin(Math.PI * clamp01(u * 0.92 + 0.06)) * (1 - gone * 0.7);
          best = Math.max(best, 1.15 - Math.abs(y - lane) / (width + 0.1));
        }
        return best * (1 - gone);
      },
      SHADE_STOPS,
    );
    const [px, py] = [10 + 62 * reach, 36];
    solid
      .stroke(
        [
          [px - 40, py + 10],
          [px - 18, py + 3],
          [px - 2, py],
        ],
        1,
        7.4,
        ROBE,
        (_, side) => 0.44 - side * 0.2,
      )
      .endPart(1, 1);
    for (let k = 0; k < 4; k++) {
      const root: Spot = [px, py - 9 + k * 6];
      solid
        .stroke(
          [root, [px + 9, root[1] - 3 + (k - 1.5) * 3], [px + 16, root[1] + 3 + (k - 1.5) * 4]],
          2.6,
          0.3,
          k === 3 ? ROBE : MOON,
          (q, side) => 0.5 - side * 0.2 + q * 0.2,
        )
        .endPart(1, 1);
    }
    solid.outline(0.8);
    return (1 - gone) * 0.95;
  });

/** Khói mực lững lờ ở chân đoàn quỷ, một khung kéo dài được. */
export const inkMistEffect = () =>
  createPixelAnimation({ w: 220, h: 34, frameCount: 1, duration: 1, loop: true, originY: 28 / 34 }, frame => {
    fillField(
      frame,
      (x, y) => {
        const edge = 1 - Math.abs(x - 110) / 110;
        const crest = 8 + noise(x * 0.06, 3) * 16;
        return (
          (0.5 - Math.abs(y - 26 + crest * 0.3) / crest) * Math.min(1, edge * 3) +
          (hash2d(Math.floor(x), 1) - 0.5) * 0.02
        );
      },
      INK_STOPS,
    );
  });
