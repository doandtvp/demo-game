/** Lôi: tia sét, điểm sét đánh, lôi trường. */
import type { Spot } from '../drawing/curves';
import { hash2d, lerp, seededRandom, smooth, TAU } from '../drawing/math';
import { VIOLET_STOPS } from './color-field';
import { createPixelAnimation } from './effect-animation';
import { fillField, fillLines, jaggedPath, ringHeat } from './field-kit';
import type { GlowLine } from './field-kit';

/** Tấm hình sét có bốn dáng, mỗi dáng năm khung: lóe dẫn, bùng, tắt, bùng lại, tàn. */
export const BOLT_SHAPES = 4;
export const BOLT_FRAMES = 5;
const BOLT = { w: 76, h: 280 };
const BOLT_POWER = [0.4, 1.15, 0.5, 0.95, 0.4];
export const lightningBoltEffect = () =>
  createPixelAnimation({ ...BOLT, frameCount: BOLT_SHAPES * BOLT_FRAMES, duration: 1, originY: 1 }, (frame, i) => {
    const shape = Math.floor(i / BOLT_FRAMES);
    const step = i % BOLT_FRAMES;
    const power = BOLT_POWER[step];
    const random = seededRandom(shape * 91 + 7);
    const trunk: Spot[] = [];
    let x = 38 + (random() - 0.5) * 34;
    for (let y = 0; y < BOLT.h; y += 13) {
      trunk.push([x, y]);
      // đoạn dài thẳng xen đoạn ngoặt gắt, càng gần đất càng về giữa
      const kink = random() < 0.4 ? 26 : 9;
      x = Math.max(12, Math.min(64, lerp(x + (random() - 0.5) * kink * 2, 38, (y / BOLT.h) ** 2 * 0.7)));
    }
    trunk.push([38, BOLT.h - 0.5]);
    const isLeader = step === 0;
    const shown = isLeader ? trunk.slice(0, Math.ceil(trunk.length * 0.7)) : trunk;
    const lines: GlowLine[] = [{ path: shown, from: 1.1 * power, to: 1.7 * power }];
    for (let k = 0; k < 6; k++) {
      const start = trunk[2 + Math.floor(random() * (trunk.length - 6))];
      const side = random() < 0.5 ? -1 : 1;
      const end: Spot = [start[0] + side * (12 + random() * 20), start[1] + 22 + random() * 34];
      const branch = jaggedPath(shape * 31 + k, start, end, 5, 4);
      if (step === 1 || step === 3) {
        lines.push({ path: branch, from: 0.7 * power, to: 0.25 });
        lines.push({
          path: jaggedPath(k * 7 + shape, branch[2], [branch[2][0] + side * 12, branch[2][1] + 14], 3, 3),
          from: 0.4 * power,
          to: 0.2,
          heat: 0.9,
        });
      }
    }
    fillLines(frame, step === 4 ? lines.map(line => ({ ...line, heat: 0.72 })) : lines, VIOLET_STOPS, 3.2);
  });

/** Vụ chạm đất của sét: chùm tia bò trên đất, quả cầu sáng ở giữa. */
export const lightningStrikeEffect = () =>
  createPixelAnimation({ w: 92, h: 46, frameCount: 7, duration: 0.32, originY: 42 / 46 }, (frame, i) => {
    const t = i / 6;
    const left = 1 - t;
    fillField(
      frame,
      (x, y) => (1.25 - Math.hypot((x - 46) / (15 + t * 26), (y - 42) / (22 * left + 3))) * left * 1.35,
      VIOLET_STOPS,
    );
    const rays = Array.from({ length: 9 }, (_, k): GlowLine => {
      const angle = -0.1 - (k / 8) * 2.94;
      const reach = 12 + 32 * smooth(t * 1.6) * (0.7 + hash2d(k, 1) * 0.5);
      const from: Spot = [46 + Math.cos(angle) * reach * t * 0.7, 41 + Math.sin(angle) * reach * t * 0.7];
      return {
        path: jaggedPath(k * 13 + i, from, [46 + Math.cos(angle) * reach, 41 + Math.sin(angle) * reach], 3.4, 4),
        from: 0.8 * left,
        to: 0.3 * left,
      };
    });
    if (t < 0.9) fillLines(frame, rays, VIOLET_STOPS, 2.6);
  });

/** Lôi trường nổ ở chỗ vừa thuấn di: vỏ cầu điện, tia chạy dọc vỏ. */
export const lightningFieldEffect = () =>
  createPixelAnimation({ w: 128, h: 108, frameCount: 9, duration: 0.5, originY: 82 / 108 }, (frame, i) => {
    const t = i / 8;
    const radius = 16 + 40 * (1 - (1 - t) ** 3);
    const [cx, cy] = [64, 54];
    fillField(
      frame,
      (x, y) => {
        const d = Math.hypot(x - cx, (y - cy) * 1.2);
        return Math.max(ringHeat(d, radius, 4.6 * (1 - t * 0.6)) * (1.05 - t * 0.75), d < radius ? 0.3 - t * 0.34 : 0);
      },
      VIOLET_STOPS,
    );
    const onShell = (angle: number, r = radius): Spot => [cx + Math.cos(angle) * r, cy + (Math.sin(angle) * r) / 1.2];
    const arcs = Array.from({ length: 11 }, (_, k): GlowLine => {
      const angle = (k / 11) * TAU + i * 0.5;
      const isShell = k % 2 === 0;
      return isShell
        ? { path: jaggedPath(k * 17 + i, onShell(angle), onShell(angle + 0.9), 5, 4), from: 1 - t * 0.6, to: 0.4 }
        : {
            path: jaggedPath(k * 23 + i, onShell(angle, radius * 0.16), onShell(angle), 6, 5),
            from: 0.9 - t * 0.6,
            to: 0.4,
          };
    });
    if (t < 0.92) {
      fillLines(
        frame,
        arcs.filter((_, k) => hash2d(k, i) > 0.2),
        VIOLET_STOPS,
        2.6,
      );
    }
  });
