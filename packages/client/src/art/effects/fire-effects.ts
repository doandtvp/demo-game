/** Hỏa: cầu lửa, sen lửa, thiên thạch, lửa cháy trên đất. */
import { rgb } from '../drawing/colors';
import type { Spot } from '../drawing/curves';
import { clamp01, hash2d, noise, smooth, TAU } from '../drawing/math';
import { tones } from '../drawing/tones';
import { FIRE_STOPS, SMOKE_STOPS } from './color-field';
import { createPixelAnimation, createSolidAnimation } from './effect-animation';
import { fillField, petalEdge, ringHeat } from './field-kit';

/** Đá nung: chỗ nguội đen tím, chỗ nóng ngả đỏ. */
const HOT_ROCK = tones('#1c1014', '#54302c', '#b4684c');
const MAGMA = tones('#c83c10', '#ff9c30', '#fff4b0');

/** Cầu lửa: ruột xoáy, đuôi tách thành ba lưỡi. */
export const fireballEffect = () =>
  createPixelAnimation({ w: 54, h: 36, frameCount: 8, duration: 0.32, loop: true }, (frame, i) => {
    const t = i / 8;
    fillField(
      frame,
      (x, y) => {
        const [dx, dy] = [x - 38, y - 18];
        const isTail = dx < 0;
        const radius = Math.hypot(dx * (isTail ? 0.4 : 1), dy);
        // ba lưỡi lửa ở đuôi, vẫy so le
        const tongues = isTail ? Math.cos(dy * 0.62 + Math.sin(t * TAU + dx * 0.16) * 0.9) * -dx * 0.02 : 0;
        const swirl = Math.sin(Math.atan2(dy, dx) * 2 + radius * 0.75 - t * TAU) * 0.2 * clamp01(1 - radius / 13);
        const ragged = isTail ? (noise(x * 0.2 + t * 8, y * 0.3, 8) - 0.5) * Math.min(1, -dx / 20) * 0.7 : 0;
        return 1.22 - radius / 11.6 + swirl + tongues + ragged;
      },
      FIRE_STOPS,
    );
  });

/** Nổ thành hoa sen lửa: ba lớp cánh nở, tim trắng, rồi cánh rách từ trong ra và khói bốc lên. */
export const explosionEffect = () =>
  createPixelAnimation({ w: 128, h: 112, frameCount: 11, duration: 0.56 }, (frame, i) => {
    const t = i / 10;
    const open = 1 - (1 - t) ** 3;
    const [cx, cy] = [64, 64 - t * 7];
    if (t > 0.3) {
      fillField(
        frame,
        (x, y) => {
          const cloud = 1.1 - Math.hypot((x - cx) / 44, (y - cy + 6 + t * 12) / 36);
          return cloud * noise(x * 0.1 + 9, y * 0.1 + t * 2) * 1.8 - (t - 0.3) * 1.15;
        },
        SMOKE_STOPS,
      );
    }
    const layers = [
      { petals: 9, turn: 0.2, reach: 50, squash: 0.92, heat: 0.86 },
      { petals: 7, turn: 0.62, reach: 38, squash: 0.86, heat: 1 },
      { petals: 5, turn: 0.1, reach: 24, squash: 0.8, heat: 1.2 },
    ];
    const hollow = smooth((t - 0.42) / 0.5);
    fillField(
      frame,
      (x, y) => {
        const [dx, dy] = [x - cx, y - cy];
        let best = 0;
        for (const { petals, turn, reach, squash, heat } of layers) {
          const angle = Math.atan2(dy / squash, dx) + turn;
          const edge = (8 + reach * open) * petalEdge(angle, petals, 0.7, 0.5);
          const d = Math.hypot(dx, dy / squash) / edge;
          if (d > 1) continue;
          // sống cánh sáng, kẽ cánh tối
          const rib = Math.abs(Math.cos((angle * petals) / 2)) ** 3 * 0.24;
          const torn = hollow * (1.5 - d) * (0.55 + noise(x * 0.16, y * 0.16 + t * 3) * 0.9);
          best = Math.max(best, heat * (1.02 - d * 0.62) + rib - torn);
        }
        const heart = 1.35 - Math.hypot(dx, dy) / (15 * (1 - t * 0.9) + 0.1);
        return Math.max(best - t * 0.22, t < 0.7 ? heart : 0);
      },
      FIRE_STOPS,
    );
    // vòng khí mỏng chạy trước
    if (t < 0.6) {
      fillField(
        frame,
        (x, y) => ringHeat(Math.hypot(x - 64, (y - 64) / 0.84), 12 + 50 * smooth(t / 0.6), 1.3) * (0.9 - t),
        FIRE_STOPS.slice(0, 3),
      );
    }
    for (let k = 0; k < 18; k++) {
      const angle = hash2d(k, 1) * TAU;
      const far = (20 + hash2d(k, 2) * 40) * (1 - (1 - t) ** 2);
      const px = Math.round((64 + Math.cos(angle) * far) * 2);
      const py = Math.round((62 + Math.sin(angle) * far + t * t * 26) * 2);
      const size = t < 0.4 ? 3 : t < 0.75 ? 2 : 1;
      for (let q = 0; q < size * size; q++) {
        const index = (py + Math.floor(q / size)) * frame.w + px + (q % size);
        if (py > 0 && py < frame.h - 3) frame.pixels[index] = rgb(t < 0.35 ? '#fff0a8' : k % 2 ? '#ffb048' : '#f26a28');
      }
    }
  });

/** Lửa xoáy vào lòng tay trước khi ném: ba dải lửa cuốn chặt dần. */
export const fireGatherEffect = () =>
  createPixelAnimation({ w: 56, h: 56, frameCount: 7, duration: 0.2 }, (frame, i) => {
    const t = (i + 1) / 7;
    const reach = 27 * (1 - t * 0.62);
    fillField(
      frame,
      (x, y) => {
        const [dx, dy] = [x - 28, y - 28];
        const r = Math.hypot(dx, dy);
        if (r > reach) return 0;
        const arm = Math.cos(Math.atan2(dy, dx) * 3 - r * 0.3 + t * 9);
        const core = 1.2 - r / (3 + 6 * t);
        return Math.max(core, (arm - 0.35) * (1.3 - (r / reach) * 0.8) * (0.5 + t * 0.5));
      },
      FIRE_STOPS,
    );
  });

/** Thiên thạch: tảng đá nứt rực đỏ kéo đuôi lửa lên góc trái, tâm đá nằm ở gốc. */
const METEOR = { w: 116, h: 140, x: 82, y: 106 };
export const meteorEffect = () =>
  createSolidAnimation(
    {
      w: METEOR.w,
      h: METEOR.h,
      frameCount: 6,
      duration: 0.24,
      loop: true,
      originX: METEOR.x / METEOR.w,
      originY: METEOR.y / METEOR.h,
    },
    (light, solid, i) => {
      const t = i / 6;
      const { x: rockX, y: rockY } = METEOR;
      fillField(
        light,
        (x, y) => {
          const [dx, dy] = [x - rockX, y - rockY];
          const behind = -(dx * 0.52 + dy * 0.854);
          const aside = dx * 0.854 - dy * 0.52;
          if (behind < -22) return 0;
          const width =
            behind < 0 ? Math.sqrt(Math.max(0, 1 - (behind / 23) ** 2)) * 23 : 23 * (1 - behind / 150) ** 0.7;
          const streak = Math.cos(aside * 0.75 + Math.sin(behind * 0.05 - t * TAU) * 1.4) * 0.16;
          const ragged = noise(aside * 0.12 + 20, behind * 0.06 - t * 6, 999, 6);
          return (
            1.1 -
            (Math.abs(aside) / (width + 0.1)) * 0.7 -
            Math.max(0, behind) / 170 +
            streak -
            (1 - ragged) * (0.14 + Math.max(0, behind) / 130)
          );
        },
        FIRE_STOPS,
      );
      const rock = [
        [-17, -4],
        [-11, -14],
        [1, -18],
        [13, -12],
        [18, 1],
        [13, 13],
        [2, 18],
        [-10, 14],
      ].flatMap(([dx, dy]) => [rockX + dx, rockY + dy]);
      solid.plate(rock, HOT_ROCK, 7, 0.06).endPart(1, 1);
      solid
        .plate(
          [rockX - 9, rockY - 9, rockX - 1, rockY - 12, rockX + 3, rockY - 4, rockX - 5, rockY - 1],
          HOT_ROCK,
          2.4,
          0.1,
        )
        .endPart(1, 1);
      const pulse = 0.62 + Math.sin(t * TAU) * 0.16;
      for (const crack of [
        [
          [-14, -2],
          [-5, -1],
          [1, 5],
          [3, 15],
        ],
        [
          [1, 5],
          [9, 2],
          [16, 4],
        ],
        [
          [-5, -1],
          [2, -6],
          [5, -15],
        ],
        [
          [-5, -1],
          [-8, 9],
        ],
      ] as Spot[][]) {
        solid.stroke(
          crack.map(([dx, dy]): Spot => [rockX + dx, rockY + dy]),
          0.9,
          0.5,
          MAGMA,
          (_, side) => pulse - Math.abs(side) * 0.3,
        );
      }
      solid.endPart(0, 0);
      solid.outline();
    },
  );

/** Thiên thạch chạm đất: cột lửa hình nấm bốc lên rồi rách thành khói. Vành lửa và đá văng do nơi gọi đẩy. */
const IMPACT = { w: 168, h: 128, frameCount: 11, groundY: 122 };
export const meteorImpactEffect = () =>
  createPixelAnimation({ ...IMPACT, duration: 0.85, originY: IMPACT.groundY / IMPACT.h }, (frame, i) => {
    const t = i / (IMPACT.frameCount - 1);
    const grow = 1 - (1 - t) ** 2.6;
    const height = 34 + 76 * grow;
    const radius = 22 + 34 * grow;
    if (t > 0.25) {
      fillField(
        frame,
        (x, y) => {
          const cloud =
            1.12 - Math.hypot((x - 84) / (radius * 1.12), (IMPACT.groundY - height * 0.86 - y) / (radius * 0.82));
          return cloud * noise(x * 0.08 + 9, y * 0.08 + t * 2) * 1.8 - (t - 0.25) * 1.05;
        },
        SMOKE_STOPS,
      );
    }
    fillField(
      frame,
      (x, y) => {
        const dx = x - 84;
        const up = IMPACT.groundY - y;
        if (up < 0) return 0;
        const stem = 1.15 - Math.abs(dx) / (17 + 18 * (1 - t) + up * 0.06) - Math.max(0, up - height * 0.72) / 22;
        // mũ nấm cuộn: hai vai lửa quặp xuống
        const [capX, capY] = [dx / (radius * 0.86), (up - height * 0.76) / (radius * 0.54)];
        const curl = Math.sin(Math.atan2(capY, Math.abs(capX)) * 3 - t * 5 + Math.hypot(capX, capY) * 4) * 0.16;
        const cap = 1.18 - Math.hypot(capX, capY) + curl;
        const skirt = 1.2 - Math.hypot(dx / (radius * 1.45), up / (13 + 8 * (1 - t)));
        const shape = Math.max(stem, cap, skirt);
        if (shape < 0.1) return 0;
        const n = noise(x * 0.09, y * 0.09 + t * 3.2) * 0.6 + noise(x * 0.2, y * 0.2 + t * 5) * 0.4;
        return shape * 1.12 - (1 - n) * (0.2 + t * 0.86) - t * 0.3 + (t < 0.15 ? 0.7 : 0);
      },
      FIRE_STOPS,
    );
  });

/** Tảng đá nung văng ra, một khung, nơi gọi tự ném cho xoay. */
export const hotStoneEffect = () =>
  createSolidAnimation({ w: 14, h: 14, frameCount: 1, duration: 1, loop: true }, (_, solid) => {
    solid.plate([2, 6, 5, 2, 10, 2.6, 12, 7, 9, 12, 4, 11], HOT_ROCK, 2.6).endPart(1, 1);
    solid
      .stroke(
        [
          [4, 5],
          [7, 7],
          [9, 11],
        ],
        0.7,
        0.4,
        MAGMA,
        () => 0.66,
      )
      .endPart(0, 0);
    solid.outline();
  });

/** Lửa cháy lan trên mặt đất: từng ngọn riêng, cao thấp khác nhau. */
export const groundFireEffect = () =>
  createPixelAnimation({ w: 176, h: 46, frameCount: 8, duration: 0.5, loop: true, originY: 42 / 46 }, (frame, i) => {
    const t = i / 8;
    fillField(
      frame,
      (x, y) => {
        const up = 43 - y;
        if (up < -1) return 0;
        const edge = clamp01((1 - ((x - 88) / 88) ** 2) * 1.6);
        let best = 0;
        for (let k = Math.max(0, Math.floor(x / 11) - 1); k <= Math.floor(x / 11) + 1; k++) {
          const beat = Math.sin(t * TAU + k * 2.4);
          const tall = (14 + hash2d(k, 5) * 18) * (0.82 + beat * 0.18);
          const sway = Math.sin(t * TAU + k * 1.7 + up * 0.16) * up * 0.12;
          const dx = (x - (k + 0.5) * 11 - sway) / (6.6 * (1 - up / (tall * 1.15)) + 0.2);
          if (up < tall) best = Math.max(best, 1.08 - Math.abs(dx) * 0.6 - (up / tall) * 0.62);
        }
        return best * edge;
      },
      FIRE_STOPS,
    );
  });
