/** Hình của những mốc lớn: dải linh khí cuốn quanh người, vầng hào quang, nền ngọc Trúc Cơ và viên kim đan. */
import { rgb } from '../drawing/colors';
import type { Spot } from '../drawing/curves';
import { lerp, smooth, TAU } from '../drawing/math';
import type { Painter } from '../drawing/painter';
import { tones } from '../drawing/tones';
import { NEUTRAL_STOPS } from './color-field';
import { createPixelAnimation, createSolidAnimation } from './effect-animation';
import { fillField, fillLines, ringHeat } from './field-kit';
import type { GlowLine } from './field-kit';

const JADE = tones('#3c7c78', '#b8ece0', '#ffffff');
const DEEP_JADE = tones('#1c4c54', '#5cb4ac', '#d0fff0');
const GOLD = tones('#7c4410', '#e8a834', '#fff8c8');

/** Hai dải linh khí xoắn từ chân lên quá đầu; đoạn vòng ra sau lưng thì mảnh và mờ hơn. */
const COIL = { w: 88, h: 132, x: 44, bottom: 124, rise: 116, turns: 1.7, steps: 34, frames: 11 };
export const spiritCoilEffect = () =>
  createPixelAnimation(
    { w: COIL.w, h: COIL.h, frameCount: COIL.frames, duration: 0.9, originY: COIL.bottom / COIL.h },
    (frame, i) => {
      const t = i / (COIL.frames - 1);
      const [head, tail] = [smooth(t * 1.5), smooth((t - 0.34) / 0.66)];
      const lines: GlowLine[] = [];
      for (const strand of [0, 0.5]) {
        const spotAt = (k: number): { spot: Spot; nearness: number } => {
          const v = lerp(tail, head, k / COIL.steps);
          const angle = (v * COIL.turns + strand + t * 0.24) * TAU;
          const radius = lerp(36, 9, v ** 1.3);
          return {
            spot: [COIL.x + Math.cos(angle) * radius, COIL.bottom - v * COIL.rise + Math.sin(angle) * radius * 0.26],
            nearness: Math.sin(angle),
          };
        };
        for (let k = 0; k < COIL.steps; k++) {
          const [a, b] = [spotAt(k), spotAt(k + 1)];
          // hai đầu dải thon lại, đoạn ở trước mặt dày hơn đoạn sau lưng
          const width = Math.sin(((k + 0.5) / COIL.steps) * Math.PI) ** 0.7 * (1 + a.nearness * 0.62);
          lines.push({ path: [a.spot, b.spot], from: width, to: width });
        }
      }
      fillLines(frame, lines, NEUTRAL_STOPS, 2.6);
    },
  );

/** Vầng hào quang chạm vân mây, chỉ một khung; nơi gọi tự xoay, tự nhuốm màu. */
export const sunHaloEffect = () =>
  createPixelAnimation({ w: 132, h: 132, frameCount: 1, duration: 1, loop: true }, frame => {
    fillField(
      frame,
      (x, y) => {
        const [dx, dy] = [x - 66, y - 66];
        const d = Math.hypot(dx, dy);
        const angle = Math.atan2(dy, dx);
        // tia dài xen tia ngắn, càng ra xa càng nhọn
        const turn = (angle / TAU + 1) * 24;
        const isLong = Math.round(turn) % 2 === 0;
        const reach = (d - 47.5) / (isLong ? 17 : 8);
        const aside = Math.abs(turn - Math.round(turn));
        const spikes = reach > 0 && aside < 0.24 * (1 - reach) ? 1 - reach * 0.7 : 0;
        const beads = Math.hypot((((angle / TAU) * 32 + 32.5) % 1) - 0.5, (d - 40) / 9) < 0.24 ? 0.9 : 0;
        const scroll = ringHeat(d, 31 + Math.sin(angle * 12) * 2.4, 1) * 0.72;
        return Math.max(
          ringHeat(d, 46, 1.3),
          ringHeat(d, 35.6, 0.8) * 0.7,
          ringHeat(d, 24, 0.9) * 0.66,
          spikes,
          beads,
          scroll,
        );
      },
      NEUTRAL_STOPS,
    );
  });

/** Nền ngọc ba bậc, mặt trước chạm cánh sen, viền vàng: móng của Trúc Cơ. */
const DAIS = { w: 128, h: 40, x: 64, top: 9 };
export const jadeDaisEffect = () =>
  createSolidAnimation(
    { w: DAIS.w, h: DAIS.h, frameCount: 1, duration: 1, loop: true, originY: DAIS.top / DAIS.h },
    (_, solid) => {
      const { x } = DAIS;
      for (const [half, top, bottom] of [
        [60, 26, 38],
        [51, 17, 27],
        [42, 8, 18],
      ]) {
        solid
          .plate([x - half, top, x + half, top, x + half + 1.6, bottom, x - half - 1.6, bottom], JADE, 2, -0.08)
          .endPart(1, 1);
        solid
          .plate(
            [x - half - 1.6, top - 1, x + half + 1.6, top - 1, x + half + 1, top + 1.4, x - half - 1, top + 1.4],
            GOLD,
            0.8,
            0.1,
          )
          .endPart(1, 1);
        const count = Math.round(half / 5);
        for (let k = 0; k < count; k++) {
          const px = x + ((k + 0.5) / count - 0.5) * half * 1.94;
          drawPetal(solid, px, bottom - 1.2, bottom - top - 4);
        }
      }
      solid.outline(0.9);
    },
  );
/** Cánh sen ngửa: bụng cánh phình, đầu cánh nhọn. */
function drawPetal(solid: Painter, x: number, y: number, height: number) {
  solid
    .plate(
      [
        x,
        y - height,
        x + 2.6,
        y - height * 0.56,
        x + 2.9,
        y - height * 0.2,
        x,
        y,
        x - 2.9,
        y - height * 0.2,
        x - 2.6,
        y - height * 0.56,
      ],
      DEEP_JADE,
      1.6,
      0.06,
    )
    .endPart(1, 0);
}

/** Cột ngọc quấn mây, đầu cột là bát lửa vàng. */
export const jadePillarEffect = () =>
  createSolidAnimation({ w: 26, h: 98, frameCount: 1, duration: 1, loop: true, originY: 95 / 98 }, (light, solid) => {
    const x = 13;
    fillField(light, (px, py) => 0.72 - Math.hypot((px - x) / 12, (py - 10) / 13) * 0.6, [
      [0.4, rgb('#fff4b0', 0.6)],
      [0.2, rgb('#ffcc58', 0.34)],
    ]);
    solid.capsule(x, 24, 4.6, x, 92, 5.4, JADE).endPart(2, 1);
    for (let k = 0; k < 4; k++) {
      const y = 84 - k * 15;
      solid
        .stroke(
          [
            [x - 5.6, y + 4],
            [x - 1, y + 2],
            [x + 5.8, y - 5],
          ],
          2,
          1.2,
          DEEP_JADE,
          (_, side) => 0.5 - side * 0.24,
        )
        .endPart(1, 0);
      solid.ellipse(x + 3.4, y - 5.4, 2.4, 2, DEEP_JADE, 0, 0.12).endPart(1, 0);
    }
    for (const [y, half] of [
      [92, 8],
      [25, 7.4],
    ]) {
      solid
        .plate([x - half, y - 2.4, x + half, y - 2.4, x + half + 1, y + 2.4, x - half - 1, y + 2.4], GOLD, 1.4)
        .endPart(1, 1);
    }
    solid.plate([x - 8.6, 15.6, x + 8.6, 15.6, x + 5, 23, x - 5, 23], GOLD, 2, 0.04).endPart(1, 1);
    solid.outline(0.9);
    // lửa vẽ sau viền để không bị mực ôm quanh
    solid.shape(x - 6, 2, x + 6, 16, GOLD, (px, py) => {
      const up = (16 - py) / 13;
      const half = 5.4 * Math.sin(Math.min(1, up * 1.6 + 0.24) * 1.57) * (1 - up) ** 0.7;
      const d = Math.abs(px - x - Math.sin(up * 5) * 1.2) / half;
      return up >= 0 && d < 1 ? 1.02 - d * 0.44 - up * 0.1 : NaN;
    });
  });

/** Viên kim đan: cầu vàng khắc vân mây xoay tròn, vành sáng ôm ngoài. Tám khung là một vòng xoay. */
const CORE = { size: 56, center: 28, radius: 13.4, frames: 8 };
export const innerCoreEffect = () =>
  createSolidAnimation(
    { w: CORE.size, h: CORE.size, frameCount: CORE.frames, duration: 0.64, loop: true },
    (light, solid, i) => {
      const turn = i / CORE.frames;
      const { center, radius } = CORE;
      fillField(
        light,
        (x, y) => {
          const [dx, dy] = [x - center, y - center];
          const d = Math.hypot(dx, dy);
          const ray = Math.abs(Math.cos(Math.atan2(dy, dx) * 5 + turn * Math.PI)) ** 8;
          return Math.max(1.06 - d / 24, d < 27 ? ray * (1.12 - d / 27) : 0);
        },
        [
          [0.62, rgb('#fffce0', 0.9)],
          [0.42, rgb('#ffe07c', 0.62)],
          [0.2, rgb('#ffb43c', 0.36)],
        ],
      );
      solid.shape(center - radius, center - radius, center + radius, center + radius, GOLD, (x, y) => {
        const [u, v] = [(x - center) / radius, (y - center) / radius];
        const flat = u * u + v * v;
        if (flat > 1) return NaN;
        const depth = Math.sqrt(1 - flat);
        const longitude = Math.atan2(u, depth) / TAU + turn * 0.5;
        const swirl = Math.sin((longitude * 4 + Math.sin(v * 4) * 0.22) * TAU) * Math.cos(v * 1.4);
        const shade = 0.5 - u * 0.2 - v * 0.34 + depth * 0.14;
        return shade + (swirl > 0.72 ? -0.26 : swirl > 0.5 ? 0.16 : 0);
      });
      solid.endPart(1, 1);
      solid.ellipse(center - 4.6, center - 6, 3, 1.8, tones('#fff0a0', '#fffbe0', '#ffffff'), -0.6, 0.3).endPart(0, 0);
      solid.outline(0.8);
    },
  );
