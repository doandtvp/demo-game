/** Tiếng đàn của Cầm Tu: dấu dây đàn, nốt nhạc, sóng âm, hoa sen, cỏ hoa, màn chuỗi ngọc, giấc ngủ. */
import { rgb } from '../drawing/colors';
import type { Spot } from '../drawing/curves';
import { clamp01, hash2d, noise, smooth, TAU } from '../drawing/math';
import type { Painter } from '../drawing/painter';
import { tones } from '../drawing/tones';
import type { Tones } from '../drawing/tones';
import { CYAN_STOPS, NEUTRAL_STOPS, PINK_STOPS } from './color-field';
import type { ColorStops } from './color-field';
import { createPixelAnimation, createSolidAnimation } from './effect-animation';
import { fillField, fillLines, ringHeat } from './field-kit';
import type { GlowLine } from './field-kit';

const PETAL = tones('#c03c70', '#ff98bc', '#fff2f6');
const PALE_PETAL = tones('#b87c98', '#fcdce8', '#ffffff');
const STAMEN = tones('#b8842c', '#f8d060', '#fffbd0');
const NOTE = tones('#b8407c', '#ff9cc4', '#ffffff');
const GREEN = tones('#1f6c3c', '#5cc46c', '#d8ffb0');
const JADE = tones('#2c8c70', '#8ce8c8', '#ffffff');
const VEIL_STOPS: ColorStops = [
  [0.7, rgb('#ffffff', 0.86)],
  [0.46, rgb('#ffd8e8', 0.6)],
  [0.26, rgb('#ff9cc4', 0.36)],
  [0.1, rgb('#d868a8', 0.18)],
];

/** Một dây đàn đang rung: đường sóng từ trái sang phải. */
const vibrating = (from: Spot, to: Spot, swing: number, phase: number, turns = 3): Spot[] =>
  Array.from({ length: 25 }, (_, k): Spot => {
    const u = k / 24;
    const wave = Math.sin(u * Math.PI) * Math.sin(u * Math.PI * turns + phase) * swing;
    return [from[0] + (to[0] - from[0]) * u, from[1] + (to[1] - from[1]) * u + wave];
  });

/** Dấu mở chiêu: năm dây sáng căng ngang người rồi bật rung, dưới chân nước gợn. Không màu, nơi gọi tự nhuốm. */
const SIGN = { w: 148, h: 76, frameCount: 11, groundY: 66 };
export const stringSignEffect = () =>
  createPixelAnimation({ ...SIGN, duration: 0.52, originY: SIGN.groundY / SIGN.h }, (frame, i) => {
    const t = i / (SIGN.frameCount - 1);
    const reach = 70 * smooth(t * 3 + 0.06);
    const fade = 1 - smooth((t - 0.5) / 0.5);
    fillField(
      frame,
      (x, y) => {
        const d = Math.hypot((x - 74) / 66, (y - SIGN.groundY) / 8.6);
        const rings = Math.max(
          ringHeat(d, smooth(t * 1.6) * 0.96, 0.05),
          ringHeat(d, smooth(t * 1.6 - 0.25) * 0.8, 0.045) * 0.8,
        );
        return d < 1 ? rings * (1 - t * 0.8) : 0;
      },
      NEUTRAL_STOPS,
    );
    const lines = Array.from({ length: 5 }, (_, k): GlowLine => {
      const y = 22 + k * 7.4;
      const pluck = clamp01((t - 0.2 - k * 0.05) * 6) * fade;
      const half = reach * (1 - Math.abs(k - 2) * 0.12);
      return {
        path: vibrating([74 - half, y - 3], [74 + half, y + 3], 5.4 * pluck, t * 40 + k),
        from: 0.5,
        to: 0.5,
        heat: 1.1 * fade,
      };
    });
    if (fade > 0.05) fillLines(frame, lines, NEUTRAL_STOPS, 2.2);
  });

/** Nốt nhạc có khối: bầu nốt, thân, móc bay. (x, y) là tâm bầu nốt. */
function drawNote(solid: Painter, x: number, y: number, size: number, material: Tones = NOTE) {
  const stemX = x + size * 0.84;
  const top = y - size * 3.2;
  solid
    .stroke(
      [
        [stemX, y],
        [stemX, top],
      ],
      size * 0.17,
      size * 0.17,
      material,
      () => 0.72,
    )
    .endPart(1, 1);
  solid
    .stroke(
      [
        [stemX, top],
        [stemX + size * 1.2, top + size * 0.9],
        [stemX + size * 1.1, top + size * 2],
      ],
      size * 0.42,
      0.1,
      material,
      (t, side) => 0.7 - side * 0.2 - t * 0.1,
    )
    .endPart(1, 1);
  solid.ellipse(x, y, size, size * 0.76, material, -0.35, 0.06).endPart(1, 1);
}
/** Đòn thường: một nốt nhạc nhún nhảy trên dải lụa âm thanh. */
export const musicNoteEffect = () =>
  createSolidAnimation(
    { w: 40, h: 34, frameCount: 6, duration: 0.36, loop: true, originX: 0.62 },
    (light, solid, i) => {
      const t = i / 6;
      const bob = Math.sin(t * TAU) * 1.4;
      fillField(
        light,
        (x, y) => {
          const halo = 0.66 - Math.hypot(x - 25, y - 18 - bob) / 17;
          const ribbon = x < 24 ? 0.86 - Math.abs(y - 20 - Math.sin(x * 0.4 - t * TAU) * 3) / 2.6 - (24 - x) / 30 : 0;
          return Math.max(halo, ribbon);
        },
        VEIL_STOPS,
      );
      drawNote(solid, 23, 24 + bob, 4);
      solid.outline(0.7);
    },
  );

/** Sát Âm: một dây đàn cong thành lưỡi, ba lớp gợn bám theo. */
export const soundBladeEffect = () =>
  createPixelAnimation({ w: 66, h: 64, frameCount: 6, duration: 0.24, loop: true, originX: 0.82 }, (frame, i) => {
    const t = i / 6;
    fillField(
      frame,
      (x, y) => {
        const angle = Math.atan2(y - 32, x + 6);
        const distance = Math.hypot(x + 6, y - 32);
        let heat = 0;
        for (let k = 0; k < 4; k++) {
          const radius = 64 - k * 11 - t * 11 * (k ? 1 : 0) + (k ? 0 : Math.sin(angle * 26 + t * TAU) * 0.8);
          const reach = 1 - Math.abs(angle) / (0.5 - k * 0.05);
          const edge = 1 - Math.abs(distance - radius) / (k ? 1.8 : 4.4 * Math.max(0, reach) ** 0.6 + 0.1);
          heat = Math.max(heat, edge > 0 && reach > 0 ? (edge * 0.7 + reach * 0.5) * (1 - k * 0.2) : 0);
        }
        return heat;
      },
      PINK_STOPS,
    );
  });

/** Thất Huyền: bảy dây căng ngang trời; gảy tới dây nào dây ấy sáng rực, cắt chéo xuống rồi đứt. */
const STRINGS = { w: 196, h: 118, count: 7, frameCount: 15, seconds: 1.2, gap: 0.11 };
export const zitherStringsEffect = () =>
  createPixelAnimation(
    { w: STRINGS.w, h: STRINGS.h, frameCount: STRINGS.frameCount, duration: STRINGS.seconds, originY: 112 / 118 },
    (frame, i) => {
      const now = (i / STRINGS.frameCount) * STRINGS.seconds;
      const idle: GlowLine[] = [];
      const struck: GlowLine[] = [];
      for (let k = 0; k < STRINGS.count; k++) {
        const y = 12 + k * 14;
        const lean = (k % 2 ? 1 : -1) * 7;
        const since = now - 0.06 - k * STRINGS.gap;
        const from: Spot = [4, y - lean];
        const to: Spot = [STRINGS.w - 4, y + lean];
        if (since < 0) {
          const grown = clamp01(now / 0.06);
          idle.push({
            path: [from, [from[0] + (to[0] - from[0]) * grown, from[1] + (to[1] - from[1]) * grown]],
            from: 0.5,
            to: 0.5,
            heat: 0.8,
          });
        } else if (since < 0.36) {
          const left = 1 - since / 0.36;
          struck.push({
            path: vibrating(from, to, 9 * left, since * 70 + k, 5),
            from: 1.5 * left + 0.3,
            to: 1.5 * left + 0.3,
            heat: 0.6 + left * 0.7,
          });
        }
      }
      if (idle.length) fillLines(frame, idle, PINK_STOPS, 1.8);
      if (struck.length) fillLines(frame, struck, PINK_STOPS, 2.6);
      // chỗ vừa gảy: nốt sáng tỏa tia
      const k = Math.floor((now - 0.06) / STRINGS.gap);
      const since = now - 0.06 - k * STRINGS.gap;
      if (k >= 0 && k < STRINGS.count) {
        const [cx, cy] = [98 + (((k * 3) % 7) - 3) * 20, 12 + k * 14];
        fillField(
          frame,
          (x, y) => {
            const [dx, dy] = [Math.abs(x - cx), Math.abs(y - cy)];
            const size = 15 * (1 - since / STRINGS.gap) + 4;
            if (dx > size || dy > size) return 0;
            return Math.max(1.2 - dy / (2.2 * (1 - dx / size) + 0.05), 1.2 - dx / (2.2 * (1 - dy / size) + 0.05));
          },
          PINK_STOPS,
        );
      }
    },
  );

/** Đóa sen: ba lớp cánh, mở dần theo `open`. */
function drawLotus(solid: Painter, x: number, y: number, size: number, open: number) {
  const petal = (lean: number, reach: number, width: number, material: Tones, glow: number) => {
    const angle = -Math.PI / 2 + lean * (0.3 + open * 0.8);
    const length = size * reach * (0.5 + open * 0.5);
    const at = (d: number, n: number): Spot => [
      x + (Math.cos(angle) * d - Math.sin(angle) * n) * 1.12,
      y + (Math.sin(angle) * d + Math.cos(angle) * n) * 0.86,
    ];
    solid
      .stroke(
        [at(0, 0), at(length * 0.5, 0), at(length, 0)],
        width * 0.4,
        0.1,
        material,
        (t, side) => glow + side * Math.sign(lean || 1) * -0.16 + t * 0.2,
        width * 0.8,
      )
      .endPart(1, 1);
  };
  for (const lean of [-1.3, 1.3, -0.95, 0.95]) petal(lean, 0.94, size * 0.24, PETAL, 0.4);
  for (const lean of [-0.62, 0.62, -0.3, 0.3]) petal(lean, 1.04, size * 0.25, PETAL, 0.5);
  petal(0, 1, size * 0.27, PALE_PETAL, 0.56);
  for (const lean of [-0.8, 0.8, -0.38, 0.38]) petal(lean, 0.62, size * 0.22, PALE_PETAL, 0.6);
  if (open > 0.6) solid.ellipse(x, y - size * 0.2, size * 0.2, size * 0.14, STAMEN, 0, 0.1).endPart(1, 0);
}
/** Hồi Xuân Khúc: đóa sen nở dưới chân người được hồi máu. */
export const lotusBloomEffect = () =>
  createSolidAnimation({ w: 88, h: 52, frameCount: 11, duration: 0.95, originY: 44 / 52 }, (light, solid, i) => {
    const t = i / 10;
    const open = smooth(t / 0.42);
    const fade = clamp01((1 - t) / 0.35);
    fillField(
      light,
      (x, y) => (0.9 - Math.hypot((x - 44) / (40 * open + 2), (y - 44) / (8 * open + 1))) * fade,
      VEIL_STOPS,
    );
    drawLotus(solid, 44, 44, 26, open);
    solid.outline(0.6);
    return fade;
  });
/** Cỏ non và hoa dại nhú lên quanh chỗ đứng rồi tan. */
export const springGrassEffect = () =>
  createSolidAnimation({ w: 104, h: 30, frameCount: 8, duration: 1.4, originY: 28 / 30 }, (_, solid, i) => {
    const t = i / 7;
    const grown = smooth(t * 2.2 + 0.1);
    for (let k = 0; k < 26; k++) {
      const x = 5 + (k / 25) * 94 + (hash2d(k, 1) - 0.5) * 4;
      const middle = 1 - Math.abs(x - 52) / 60;
      const height = (6 + hash2d(k, 2) * 10) * grown * (0.6 + middle * 0.6);
      const lean = (hash2d(k, 3) - 0.5) * 8 * grown;
      solid
        .stroke(
          [
            [x, 28],
            [x + lean * 0.3, 28 - height * 0.6],
            [x + lean, 28 - height],
          ],
          0.9,
          0.15,
          GREEN,
          (q, side) => 0.44 - side * 0.16 + q * 0.3,
        )
        .endPart(1, 1);
      if (k % 4 === 1 && grown > 0.55) {
        for (let petal = 0; petal < 5; petal++) {
          const angle = (petal / 5) * TAU;
          solid.ellipse(
            x + lean + Math.cos(angle) * 1.7,
            28 - height + Math.sin(angle) * 1.7,
            1.3,
            1.1,
            k % 8 === 1 ? PETAL : PALE_PETAL,
            angle,
          );
        }
        solid
          .endPart(1, 1)
          .ellipse(x + lean, 28 - height, 0.9, 0.9, STAMEN, 0, 0.1)
          .endPart(0, 0);
      }
    }
    solid.outline(0.7);
    return clamp01((1 - t) / 0.3);
  });
/** Cánh hoa mận, bốn khung lật. */
export const plumPetalEffect = () =>
  createSolidAnimation({ w: 14, h: 12, frameCount: 4, duration: 0.5, loop: true }, (_, solid, i) => {
    const width = [2.6, 1.6, 0.8, 1.6][i];
    solid
      .stroke(
        [
          [2.4, 8],
          [7, 5.4],
          [11.6, 5],
        ],
        0.6,
        0.4,
        i === 2 ? PETAL : PALE_PETAL,
        (t, side) => 0.6 - side * 0.2 - t * 0.12,
        width,
      )
      .endPart(1, 1);
    solid.dot(3.2, 7.6, rgb('#e05c90'));
    solid.outline(0.7);
  });
/** Bước chân trên mặt nước: vòng gợn đôi, vương miện nước nhỏ, bóng soi. */
export const waterStepEffect = () =>
  createPixelAnimation({ w: 92, h: 40, frameCount: 9, duration: 0.55, originY: 30 / 40 }, (frame, i) => {
    const t = i / 8;
    const fade = 1 - t ** 1.5;
    fillField(
      frame,
      (x, y) => {
        const d = Math.hypot((x - 46) / 44, (y - 30) / 8.4);
        const rings = Math.max(
          ringHeat(d, 0.2 + 0.78 * smooth(t * 1.3), 0.07),
          ringHeat(d, 0.1 + 0.6 * smooth(t * 1.1), 0.055) * 0.85,
        );
        const sheen = d < 0.9 ? 0.3 + (Math.sin(y * 2.4 + x * 0.1) > 0.6 ? 0.2 : 0) : 0;
        // vương miện nước ở chỗ chân chạm
        const up = 30 - y;
        const tall = 17 * Math.sin(Math.PI * Math.min(1, t * 1.5 + 0.12));
        const spread = 7 + t * 14;
        const crown =
          up > 0 && up < tall
            ? 1.05 - Math.abs(Math.abs(x - 46) - spread * (0.5 + up / 30)) / (1.6 * (1 - up / (tall + 1)) + 0.4)
            : 0;
        const spikes = Math.abs(Math.sin(x * 0.5)) > 0.4 ? crown : crown * 0.5;
        return Math.max(rings * fade, sheen * fade, spikes * fade);
      },
      CYAN_STOPS,
    );
  });

/** Chuỗi ngọc rủ từ trời: hạt ngọc bích xen hoa, đầu chuỗi là tua lụa. Lắc nhẹ. */
export const jadeStrandEffect = () =>
  createSolidAnimation({ w: 26, h: 176, frameCount: 6, duration: 1.6, loop: true, originY: 1 }, (_, solid, i) => {
    const t = i / 6;
    const at = (y: number): Spot => [13 + Math.sin(t * TAU + y * 0.022) * (y / 176) * 4, y];
    solid.stroke([at(0), at(50), at(100), at(150)], 0.3, 0.3, STAMEN, () => 0.6).endPart(0, 0);
    for (let k = 0; k < 13; k++) {
      const [x, y] = at(6 + k * 11.4);
      if (k % 4 === 3) {
        for (let petal = 0; petal < 5; petal++) {
          const angle = (petal / 5) * TAU + 0.3;
          solid
            .ellipse(x + Math.cos(angle) * 2.8, y + Math.sin(angle) * 2.8, 2.3, 1.8, PETAL, angle, 0.04)
            .endPart(1, 0);
        }
        solid.ellipse(x, y, 1.5, 1.5, STAMEN, 0, 0.1).endPart(1, 0);
      } else {
        const size = k % 2 ? 2 : 2.9;
        solid.ellipse(x, y, size, size, k % 2 ? PALE_PETAL : JADE, 0, 0.08).endPart(1, 1);
      }
    }
    const [x, y] = at(154);
    solid.ellipse(x, y, 2.8, 2.2, STAMEN).endPart(1, 1);
    for (const spread of [-2, 2, -1, 1, 0]) {
      solid
        .stroke(
          [
            [x, y + 1],
            [x + spread, y + 9],
            [x + spread * 1.5 + Math.sin(t * TAU + 1) * 1.2, y + 19],
          ],
          0.5,
          0.4,
          PETAL,
          q => 0.44 + spread * 0.05 + q * 0.14,
        )
        .endPart(1, 0);
    }
    solid.outline(0.7);
  });
/** Cửu Tiêu Hoàn Bội: mặt đàn trải trên đất, bảy dây rung, vành hoa. Bán kính 110. */
const SANCTUM = { x: 118, y: 32, rx: 112, ry: 22 };
export const musicSanctumEffect = () =>
  createPixelAnimation({ w: 236, h: 60, frameCount: 9, duration: 1.4, loop: true }, (frame, i) => {
    const t = i / 9;
    const { x: cx, y: cy, rx, ry } = SANCTUM;
    fillField(
      frame,
      (x, y) => {
        const [dx, dy] = [(x - cx) / rx, (y - cy) / ry];
        const d = Math.hypot(dx, dy);
        if (d > 1.02) return 0;
        const angle = Math.atan2(dy, dx);
        const petals = 0.9 + Math.abs(Math.cos(angle * 9 + (t * TAU) / 18)) * 0.08;
        const inner = ringHeat(d, 0.86, 0.02) * 0.8;
        return Math.max(
          1.1 - Math.abs(d - petals) / 0.03,
          inner,
          d < 0.86 ? 0.13 + noise(x * 0.05 + t * 7, y * 0.14, 7) * 0.12 : 0.24,
        );
      },
      VEIL_STOPS,
    );
    const strings = Array.from({ length: 7 }, (_, k): GlowLine => {
      const y = cy + (k - 3) * 5.4;
      const half = rx * 0.84 * Math.sqrt(Math.max(0, 1 - (((k - 3) * 5.4) / (ry * 0.86)) ** 2));
      const pluck = Math.max(0, Math.sin(t * TAU + k * 1.7)) ** 2;
      return {
        path: vibrating([cx - half, y], [cx + half, y], pluck * 2.2, t * TAU * 4 + k, 5),
        from: 0.4,
        to: 0.4,
        heat: 0.5 + pluck * 0.6,
      };
    });
    fillLines(frame, strings, VEIL_STOPS, 2);
  });

/** Trên đầu kẻ đang ngủ: chữ z lớn dần bay lên, một vầng trăng con đung đưa. */
export const sleepEffect = () =>
  createSolidAnimation({ w: 40, h: 34, frameCount: 10, duration: 1.5, loop: true, originY: 1 }, (_, solid, i) => {
    const INK = tones('#4c3c8c', '#b8a4f8', '#ffffff');
    for (let k = 0; k < 3; k++) {
      const t = (i / 10 + k / 3) % 1;
      const size = 2.6 + t * 4.4;
      const [x, y] = [10 + t * 18 + Math.sin(t * TAU) * 2, 26 - t * 20];
      if (Math.min(t * 5, (1 - t) * 4) < 0.3) continue;
      const thick = 0.5 + t * 0.4;
      solid
        .stroke(
          [
            [x, y],
            [x + size, y],
          ],
          thick,
          thick,
          INK,
          () => 0.8,
        )
        .stroke(
          [
            [x + size, y],
            [x, y + size],
          ],
          thick,
          thick,
          INK,
          () => 0.7,
        )
        .stroke(
          [
            [x, y + size],
            [x + size, y + size],
          ],
          thick,
          thick,
          INK,
          () => 0.64,
        )
        .endPart(1, 1);
    }
    solid.outline(0.9);
  });
