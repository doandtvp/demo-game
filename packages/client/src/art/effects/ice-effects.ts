/** Băng: gai băng, mảnh vỡ, sương bò, khối đóng băng, hơi thở Giao Long. */
import { rgb } from '../drawing/colors';
import { clamp01, hash2d, noise, smooth, TAU } from '../drawing/math';
import { WHITE } from '../drawing/palette';
import type { Painter } from '../drawing/painter';
import { tones } from '../drawing/tones';
import type { Tones } from '../drawing/tones';
import { ICE_STOPS } from './color-field';
import { createPixelAnimation, createSolidAnimation } from './effect-animation';
import { fillField } from './field-kit';

const ICE = tones('#2c6cbc', '#7cccf8', '#f4feff');
const DEEP_ICE = tones('#1c4890', '#4a9ce0', '#a8e4ff');

/** Tinh thể sáu cạnh: mặt trái khuất, mặt giữa trong, mặt phải hứng nắng, có vân phản chiếu. */
function drawCrystal(solid: Painter, x: number, groundY: number, height: number, half: number, lean: number) {
  const at = (u: number, v: number): [number, number] => [
    x + u * half * (1 - v * 0.42) + lean * v,
    groundY - v * height,
  ];
  const tip: [number, number] = [x + lean * 1.12, groundY - height * 1.12];
  const face = (from: number, to: number, material: Tones, tilt: number) =>
    solid
      .plate([...at(from, 0), ...at(from, 0.78), ...tip, ...at(to, 0.86), ...at(to, 0)], material, 0.8, tilt)
      .endPart(0, 1);
  face(-1, -0.3, DEEP_ICE, -0.08);
  face(-0.3, 0.44, ICE, -0.1);
  face(0.44, 1, ICE, 0.22);
  // vệt soi bóng chéo qua mặt giữa
  solid.stroke([at(-0.1, 0.16), at(0.3, 0.44)], 0.5, 0.3, ICE, () => 0.98);
  solid.stroke([at(-0.16, 0.42), at(0.2, 0.68)], 0.35, 0.2, ICE, () => 0.9).endPart(0, 0);
}

const SPIKES = { w: 156, h: 84, frameCount: 10, groundY: 79, count: 11 };
/** Băng mọc từ giữa lan ra hai bên; khung cuối đứng yên được, vỡ thì nơi gọi ném `iceShard`. */
export const iceSpikesEffect = () =>
  createSolidAnimation(
    { w: SPIKES.w, h: SPIKES.h, frameCount: SPIKES.frameCount, duration: 0.3, originY: SPIKES.groundY / SPIKES.h },
    (light, solid, i) => {
      const t = (i + 1) / SPIKES.frameCount;
      const { groundY, count } = SPIKES;
      // băng loang trên đất
      fillField(
        light,
        (x, y) => {
          const d = Math.hypot((x - 78) / (76 * smooth(t * 1.6)), (y - groundY) / 5.6);
          return d < 1 ? 0.5 + noise(x * 0.3, y * 0.6) * 0.4 - d * 0.3 : 0;
        },
        ICE_STOPS,
      );
      const order = Array.from({ length: count }, (_, k) => k).sort((a, b) => Math.abs(b - 5) - Math.abs(a - 5));
      for (const k of order) {
        const offset = k - 5;
        const rise = smooth((t - Math.abs(offset) * 0.075) / 0.5);
        if (rise < 0.06) continue;
        // vọt quá một chút rồi lùi lại
        const spring = rise * (1 + Math.sin(rise * Math.PI) * 0.12);
        const height = (54 - Math.abs(offset) * 7) * (0.72 + hash2d(k, 7) * 0.4) * spring;
        drawCrystal(
          solid,
          78 + offset * 13 + hash2d(k, 4) * 5 - 2.5,
          groundY,
          height,
          4.6 + hash2d(k, 5) * 2.8,
          offset * 1.9 + hash2d(k, 3) * 5 - 2.5,
        );
        if (k % 2) {
          drawCrystal(solid, 78 + offset * 13 + 6, groundY, height * 0.42, 3, offset * 1.4 + 2);
        }
      }
      solid.outline(0.5);
    },
  );
/** Mảnh băng vỡ: ba dáng, mỗi dáng một khung. */
export const ICE_SHARD_SHAPES = 3;
export const iceShardEffect = () =>
  createSolidAnimation({ w: 14, h: 16, frameCount: ICE_SHARD_SHAPES, duration: 1, loop: true }, (_, solid, i) => {
    const [tall, half] = [
      [7, 3],
      [5.4, 4],
      [4, 2.4],
    ][i];
    solid.plate([7, 8 - tall, 7 + half, 8 - 1, 7, 8 + tall * 0.8], ICE, 0.8, 0.2).endPart(0, 1);
    solid.plate([7, 8 - tall, 7 - half, 8 + 1, 7, 8 + tall * 0.8], DEEP_ICE, 0.8, 0.04).endPart(0, 1);
    solid.dot(7.5, 8 - tall * 0.4, WHITE);
    solid.outline(0.5);
  });
/** Sương lạnh bò sát đất từ giữa ra hai bên, đi trước băng. */
export const frostCreepEffect = () =>
  createPixelAnimation({ w: 168, h: 26, frameCount: 9, duration: 0.5, originY: 22 / 26 }, (frame, i) => {
    const t = i / 8;
    const reach = 82 * smooth(t * 1.5 + 0.1);
    fillField(
      frame,
      (x, y) => {
        const aside = Math.abs(x - 84);
        const up = 22 - y;
        if (up < -2.4 * (1 - (aside / reach) ** 4) || aside > reach) return 0;
        const front = Math.exp(-(((aside - reach * 0.86) / 12) ** 2));
        // mỏng dần rồi tan ở mép ngoài
        const edge = 1 - smooth((aside - reach * 0.84) / (reach * 0.16));
        const thick = (4 + front * 13 * (1 - t * 0.5)) * edge + 0.1;
        const curl = noise(aside * 0.14 - t * 6, up * 0.22) * 0.9;
        return (1.05 - up / thick) * (0.28 + curl * 0.6 + front * 0.2) * (1 - smooth((t - 0.6) / 0.4));
      },
      [
        [0.7, rgb('#ffffff', 0.9)],
        [0.48, rgb('#e0f6ff', 0.72)],
        [0.3, rgb('#b0e0fc', 0.5)],
        [0.14, rgb('#88c4f0', 0.28)],
      ],
    );
  });

/** Khối băng bọc quanh kẻ bị đóng băng. */
export const iceBlockEffect = () =>
  createPixelAnimation({ w: 40, h: 40, frameCount: 1, duration: 1, loop: true, originY: 38 / 40 }, frame => {
    const corners = [
      [5, 38],
      [2, 20],
      [9, 5],
      [24, 1],
      [36, 9],
      [38, 28],
      [34, 38],
    ];
    fillField(
      frame,
      (x, y) => {
        let inside = Infinity;
        corners.forEach(([ax, ay], k) => {
          const [bx, by] = corners[(k + 1) % corners.length];
          const length = Math.hypot(bx - ax, by - ay);
          inside = Math.min(inside, ((bx - ax) * (y - ay) - (by - ay) * (x - ax)) / length);
        });
        if (inside < 0) return 0;
        const rim = Math.max(0, 1 - inside / 2.4) * 0.62;
        const facet = Math.abs(x - 13 - y * 0.1) < 0.5 || Math.abs(x - 27 - (y - 20) * 0.32) < 0.5 ? 0.6 : 0;
        const gleam = Math.abs(x + y * 0.5 - 24) < 1.4 && y > 8 && y < 24 ? 0.8 : 0;
        return Math.max(rim + (x > 20 ? 0.12 : 0), facet, gleam, 0.2);
      },
      [
        [0.74, rgb('#ffffff', 0.86)],
        [0.5, rgb('#d4f4ff', 0.76)],
        [0.32, rgb('#8ed4ff', 0.6)],
        [0.1, rgb('#5cb0ec', 0.42)],
      ],
    );
  });

/** Hơi băng của Giao Long, phun từ miệng (gốc bên trái) ra trước. */
export const iceBreathEffect = () =>
  createPixelAnimation(
    { w: 200, h: 92, frameCount: 8, duration: 0.28, loop: true, originX: 0, originY: 30 / 92 },
    (frame, i) => {
      const t = i / 8;
      fillField(
        frame,
        (x, y) => {
          const q = x / 200;
          const width = 5 + 37 * q ** 0.75;
          const d = Math.abs(y - 30 - q * 18) / width;
          if (d > 1.1) return 0;
          const n = noise(x * 0.055 - t * 6 + 60, y * 0.11, 6);
          const streak = Math.max(0, Math.sin(d * 9 + x * 0.05 - t * TAU)) * 0.14;
          return (
            (1.12 - d) * (0.42 + n * 0.85) * (1.05 - q * 0.5) +
            clamp01(1 - q * 5) * 0.34 +
            streak -
            clamp01((q - 0.8) * 5) * (0.18 + (1 - n) * 0.7)
          );
        },
        ICE_STOPS,
      );
      for (let k = 0; k < 24; k++) {
        const q = (hash2d(k, 1) + t) % 1;
        const px = Math.round(q * 192 * 2);
        const py = Math.round((30 + q * 18 + (hash2d(k, 2) - 0.5) * 72 * q) * 2);
        for (const [dx, dy] of [
          [0, 0],
          [1, 0],
          [0, 1],
          [-1, 0],
          [0, -1],
        ]) {
          const index = (py + dy) * frame.w + px + dx;
          if (index > 0 && index < frame.pixels.length) frame.pixels[index] = dx || dy ? rgb('#c8f4ff') : WHITE;
        }
      }
    },
  );
