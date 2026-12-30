/** Pháp Tu: bùa vẽ giữa không trung, năm hạt linh khí, ấn ngũ hành, vết đen trên đất. */
import { rgb } from '../drawing/colors';
import type { Spot } from '../drawing/curves';
import { ditherAt } from '../drawing/dither';
import { clamp01, hash2d, smooth, TAU } from '../drawing/math';
import type { Painter } from '../drawing/painter';
import { tones } from '../drawing/tones';
import type { Tones } from '../drawing/tones';
import { CYAN_STOPS, FIRE_STOPS, NEUTRAL_STOPS } from './color-field';
import { createPixelAnimation, createSolidAnimation } from './effect-animation';
import { fillField, fillLines, ringHeat } from './field-kit';

const PAPER = tones('#c8b888', '#f4ecd0', '#ffffff');
const YELLOW_PAPER = tones('#b8892c', '#f4d070', '#fff8cc');
const INK = tones('#3c1c10', '#8c2c1c', '#d8503c');
const GRAY_INK = tones('#303030', '#585858', '#888888');

/** Nét chữ bùa, tính theo phần của tờ giấy; vẽ lần lượt từ trên xuống. */
const GLYPH: Spot[][] = [
  [
    [0.22, 0.1],
    [0.78, 0.1],
  ],
  [
    [0.5, 0.06],
    [0.5, 0.26],
  ],
  [
    [0.24, 0.26],
    [0.76, 0.24],
    [0.7, 0.36],
    [0.28, 0.38],
  ],
  [
    [0.5, 0.38],
    [0.3, 0.46],
    [0.66, 0.53],
    [0.32, 0.6],
    [0.68, 0.67],
    [0.34, 0.74],
  ],
  [
    [0.5, 0.74],
    [0.54, 0.86],
    [0.3, 0.92],
  ],
  [
    [0.62, 0.84],
    [0.78, 0.94],
  ],
];
/** Tờ bùa: `written` là đã viết tới đâu, từ 0 tới 1. */
function drawTalisman(
  painter: Painter,
  x: number,
  y: number,
  w: number,
  h: number,
  paper: Tones,
  ink: Tones,
  written = 1,
) {
  painter.plate(
    [x - w / 2, y - h / 2, x + w / 2, y - h / 2, x + w / 2, y + h / 2, x - w / 2, y + h / 2],
    paper,
    1,
    0.1,
  );
  painter.endPart(0, 1);
  const at = ([u, v]: Spot): Spot => [x + (u - 0.5) * w, y + (v - 0.5) * h];
  const width = Math.max(0.28, w * 0.035);
  GLYPH.forEach((line, i) => {
    const part = clamp01(written * GLYPH.length - i);
    if (!part) return;
    const shown = line.slice(0, Math.max(2, Math.ceil(line.length * part)));
    painter.stroke(shown.map(at), width, width * 0.8, ink, () => 0.42);
  });
  painter.endPart(0, 0);
}

/** Quầng trắng trong, đậm dần vào giữa, không có viền xám. */
const HALO_STOPS = [
  [0.5, rgb('#ffffff', 0.62)],
  [0.34, rgb('#ffffff', 0.42)],
  [0.2, rgb('#ffffff', 0.26)],
  [0.08, rgb('#ffffff', 0.13)],
] as const;
/** Dấu mở chiêu: tờ bùa hiện giữa không trung, chữ tự viết từ trên xuống, lóe lên rồi cháy từ dưới lên. Không màu, nơi gọi tự nhuốm. */
const SIGN = { w: 72, h: 96, frameCount: 13, groundY: 88 };
export const talismanSignEffect = () =>
  createSolidAnimation({ ...SIGN, duration: 0.5, originY: SIGN.groundY / SIGN.h }, (light, solid, i) => {
    const t = i / (SIGN.frameCount - 1);
    const written = smooth(t / 0.45);
    const flash = Math.exp(-(((t - 0.5) / 0.09) ** 2));
    const burnt = smooth((t - 0.56) / 0.4);
    const [x, y] = [36, 36 - 4 * t];
    // vòng chữ dưới chân
    fillField(
      light,
      (px, py) => {
        const [dx, dy] = [(px - 36) / 30, (py - SIGN.groundY) / 6.4];
        const distance = Math.hypot(dx, dy);
        const angle = Math.atan2(dy, dx);
        const marks = Math.sin(angle * 9 + t * 6) > 0.1 ? 0.55 : 0;
        const grow = smooth(t * 3);
        const ring = Math.max(ringHeat(distance, 0.92 * grow, 0.07), ringHeat(distance, 0.62 * grow, 0.05) * 0.8);
        return (
          Math.max(ring, distance > 0.68 * grow && distance < 0.86 * grow ? marks : 0) * (1 - smooth((t - 0.6) / 0.4))
        );
      },
      NEUTRAL_STOPS,
    );
    // quầng sáng sau tờ bùa
    fillField(
      light,
      (px, py) => {
        const [dx, dy] = [px - x, py - y];
        // tia sáng tỏa ra lúc viết xong, ngày thường chỉ là quầng rất nhạt
        const rays = Math.abs(Math.cos(Math.atan2(dy, dx) * 6)) ** 4;
        const reach = 1 - Math.hypot(dx / (22 + flash * 16 * (0.6 + rays)), dy / (32 + flash * 16 * (0.6 + rays)));
        return reach * (0.34 + flash * 0.8) * (1 - burnt) * smooth(t * 5);
      },
      HALO_STOPS,
    );
    if (burnt < 1) {
      drawTalisman(solid, x, y, 23, 42, PAPER, GRAY_INK, written);
      const edge = y + 24 - burnt * 52;
      solid.erase((px, py) => burnt > 0 && py > edge + Math.sin(px * 1.4) * 2 + hash2d(Math.floor(px * 2), i) * 2);
      if (flash < 0.6) solid.outline(0.6);
    }
    // chữ sáng rực lúc viết xong, mép giấy cháy bốc tàn
    if (flash > 0.2) {
      fillLines(
        light,
        GLYPH.map(line => ({
          path: line.map(([u, v]): Spot => [x + (u - 0.5) * 23, y + (v - 0.5) * 42]),
          from: 0.7 + flash,
          to: 0.5 + flash,
        })),
        NEUTRAL_STOPS,
        2.2,
      );
    }
    for (let k = 0; k < 16; k++) {
      const rise = burnt * (14 + hash2d(k, 3) * 26);
      if (!burnt) break;
      solid.mote(x + (hash2d(k, 1) - 0.5) * 24, y + 20 - hash2d(k, 2) * 40 - rise, rgb('#ffffff', 0.77 * (1 - burnt)));
    }
    return 1 - flash * 0.25;
  });

/** Tờ bùa vàng bay lật trong gió: bốn khung lật một vòng. */
export const talismanSlipEffect = () =>
  createSolidAnimation({ w: 16, h: 22, frameCount: 6, duration: 0.36, loop: true }, (_, solid, i) => {
    const turn = Math.cos((i / 6) * TAU);
    drawTalisman(solid, 8, 11, Math.max(1.6, Math.abs(turn) * 9), 16, YELLOW_PAPER, INK, Math.abs(turn) > 0.4 ? 1 : 0);
    solid.outline();
  });

/** Bóng đen loang trên đất, mép rải hạt: chỗ sắp có vật rơi xuống, chỗ đất cháy. Màu do nơi gọi nhuốm. */
export const groundShadeEffect = () =>
  createPixelAnimation({ w: 120, h: 16, frameCount: 1, duration: 1, loop: true }, ({ pixels, w, h }) => {
    for (let py = 0; py < h; py++) {
      for (let px = 0; px < w; px++) {
        const distance = Math.hypot((px - w / 2) / (w / 2), (py - h / 2) / (h / 2));
        const dark = 1.05 - distance;
        if (dark > 0 && dark * 2.6 > ditherAt(px, py)) {
          pixels[py * w + px] = rgb('#ffffff', Math.min(0.62, 0.2 + dark * 0.7));
        }
      }
    }
  });

// ---------- Năm hạt ngũ hành ----------
export const ELEMENT_ORB_FRAMES = 6;
const ORB = { w: 34, h: 34, x: 17, y: 17 };
const METAL = tones('#8c7834', '#f0dc94', '#ffffff');
const LEAF = tones('#2c6c34', '#6cc858', '#e0ffb0');
const BARK = tones('#4c3018', '#946838', '#d8a868');
const STONE = tones('#5c3818', '#b07c3c', '#f0cc88');
type OrbPainter = (light: Parameters<typeof fillField>[0], solid: Painter, t: number) => void;
/** Kim: tinh thể vàng tám mặt xoay. */
const metalOrb: OrbPainter = (_, solid, t) => {
  const { x, y } = ORB;
  const turn = t * Math.PI;
  for (const [from, to, tilt] of [
    [-1, Math.cos(turn), -0.1],
    [Math.cos(turn), 1, 0.12],
  ]) {
    solid.plate([x, y - 11, x + to * 8, y, x, y + 11, x + from * 8, y], METAL, 1.4, tilt).endPart(0, 1);
  }
  solid.plate([x + 2, y - 3, x + 4, y - 5, x + 5, y - 2, x + 3, y], METAL, 0.4, 0.3).endPart(0, 0);
};
/** Thủy: giọt nước tròn, sóng lượn bên trong. */
const waterOrb: OrbPainter = (light, _, t) => {
  const { x, y } = ORB;
  fillField(
    light,
    (px, py) => {
      const [dx, dy] = [px - x, py - y];
      const edge = 10.5 + Math.sin(Math.atan2(dy, dx) * 3 + t * TAU) * 0.9;
      const r = Math.hypot(dx, dy) / edge;
      if (r > 1) return 0;
      const wave = Math.abs(dy - Math.sin(dx * 0.42 + t * TAU) * 2.6 - 1) < 0.9 ? 0.34 : 0;
      const gleam = Math.hypot(dx - 3.4, dy + 4.4) < 2.3 ? 0.7 : 0;
      return Math.max(0.26 + (r > 0.84 ? 0.4 : 0) + wave + (dy > 0 ? -0.04 : 0.06), gleam + 0.2);
    },
    CYAN_STOPS,
  );
};
/** Mộc: hạt mầm, lá xoáy quanh. */
const woodOrb: OrbPainter = (_, solid, t) => {
  const { x, y } = ORB;
  const leaf = (angle: number) => {
    const [cx, cy] = [x + Math.cos(angle) * 9.6, y + Math.sin(angle) * 6];
    const [dx, dy] = [-Math.sin(angle) * 5, Math.cos(angle) * 4];
    solid
      .stroke(
        [
          [cx - dx, cy - dy],
          [cx, cy - 1],
          [cx + dx, cy + dy],
        ],
        0.5,
        0.1,
        LEAF,
        (_, side) => 0.55 + side * 0.24,
        1.9,
      )
      .endPart(1, 1);
  };
  const angles = [0, 1, 2, 3, 4].map(k => ((k / 5 + t / 5) % 1) * TAU);
  angles.filter(angle => Math.sin(angle) < 0).forEach(leaf);
  solid.ellipse(x, y, 5.6, 6.6, BARK).endPart(1, 1);
  solid
    .stroke(
      [
        [x, y - 6],
        [x + 1, y - 9],
        [x + 4, y - 11],
      ],
      0.7,
      0.3,
      LEAF,
      () => 0.6,
    )
    .endPart(1, 1);
  angles.filter(angle => Math.sin(angle) >= 0).forEach(leaf);
};
/** Hỏa: đốm lửa tròn, lưỡi lửa bốc lên. */
const fireOrb: OrbPainter = (light, _, t) => {
  const { x, y } = ORB;
  fillField(
    light,
    (px, py) => {
      const [dx, dy] = [px - x, py - y - 3];
      const lick = dy < 0 ? 1 + Math.sin(px * 0.9 + t * TAU) * 0.18 + Math.sin(px * 0.5 - t * TAU * 2) * 0.16 : 1;
      return 1.15 - Math.hypot(dx / 8.6, dy / (dy < 0 ? 15 * lick : 8.6));
    },
    FIRE_STOPS,
  );
};
/** Thổ: hòn đá nứt, vụn đá bay quanh. */
const earthOrb: OrbPainter = (_, solid, t) => {
  const { x, y } = ORB;
  solid
    .plate(
      [x - 8, y - 3, x - 4, y - 8.6, x + 3, y - 9, x + 8.4, y - 3, x + 7, y + 5, x + 1, y + 8.6, x - 6, y + 6],
      STONE,
      3,
    )
    .endPart(1, 1);
  solid.stroke(
    [
      [x - 3, y - 8],
      [x - 1, y - 2],
      [x - 4, y + 2],
    ],
    0.4,
    0.3,
    STONE,
    () => 0.08,
  );
  solid
    .stroke(
      [
        [x - 1, y - 2],
        [x + 4, y + 1],
        [x + 3, y + 6],
      ],
      0.4,
      0.3,
      STONE,
      () => 0.08,
    )
    .endPart(0, 0);
  for (let k = 0; k < 3; k++) {
    const angle = (k / 3 + t / 3) * TAU;
    solid.ellipse(x + Math.cos(angle) * 12.4, y + Math.sin(angle) * 5, 1.5, 1.4, STONE).endPart(1, 1);
  }
};
/** Theo vòng tương sinh: Kim, Thủy, Mộc, Hỏa, Thổ; mỗi hạt sáu khung nối nhau. */
const ORB_PAINTERS = [metalOrb, waterOrb, woodOrb, fireOrb, earthOrb];
export const elementOrbEffect = () =>
  createSolidAnimation(
    { w: ORB.w, h: ORB.h, frameCount: ELEMENT_ORB_FRAMES * 5, duration: 2.6, loop: true },
    (light, solid, i) => {
      ORB_PAINTERS[Math.floor(i / ELEMENT_ORB_FRAMES)](light, solid, (i % ELEMENT_ORB_FRAMES) / ELEMENT_ORB_FRAMES);
      solid.outline();
    },
  );

/** Ấn ngũ hành: vòng kép, sao năm cánh, năm ô chữ. Một khung không màu, nơi gọi tự xoay và nhuốm. */
export const fiveSealEffect = () =>
  createPixelAnimation({ w: 116, h: 116, frameCount: 1, duration: 1, loop: true }, frame => {
    const tips = [0, 1, 2, 3, 4].map((k): Spot => [
      58 + Math.cos(k * TAU * 0.2 - TAU / 4) * 40,
      58 + Math.sin(k * TAU * 0.2 - TAU / 4) * 40,
    ]);
    fillField(
      frame,
      (x, y) => {
        const distance = Math.hypot(x - 58, y - 58);
        const angle = Math.atan2(y - 58, x - 58);
        const rings = Math.max(
          ringHeat(distance, 55, 1.6),
          ringHeat(distance, 41, 1),
          ringHeat(distance, 15, 1.1) * 0.9,
        );
        const block = Math.floor(((angle / TAU + 1) % 1) * 30);
        const nodes = Math.min(...tips.map(([tipX, tipY]) => Math.abs(Math.hypot(x - tipX, y - tipY) - 7)));
        const isWritten = distance > 44 && distance < 52 && hash2d(block, Math.floor((distance - 44) / 2)) > 0.44;
        return Math.max(rings, 1.1 - nodes / 0.9, isWritten ? 0.6 : 0, distance < 55 ? 0.09 : 0);
      },
      NEUTRAL_STOPS,
    );
    fillLines(
      frame,
      tips.map((tip, k) => ({ path: [tip, tips[(k + 2) % 5]], from: 0.8, to: 0.8, heat: 1 })),
      NEUTRAL_STOPS,
      1.8,
    );
  });
