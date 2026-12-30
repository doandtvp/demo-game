/** Chiêu của Ảnh Tu: dấu mực, lưỡi nguyệt nha bay, pha trăng, vũng bóng, xích trồi từ đất. */
import { rgb } from '../drawing/colors';
import { PLAIN_CRESCENT } from '../drawing/crescent-blade';
import type { Spot } from '../drawing/curves';
import { clamp01, hash2d, noise, smooth, TAU } from '../drawing/math';
import type { Painter } from '../drawing/painter';
import { tones } from '../drawing/tones';
import type { ColorStops } from './color-field';
import { createPixelAnimation, createSolidAnimation } from './effect-animation';
import { fillField, fillLines, ringHeat } from './field-kit';

export const SHADE_STOPS: ColorStops = [
  [0.84, rgb('#f8f0ff')],
  [0.62, rgb('#d2b0ff')],
  [0.42, rgb('#9460ec', 0.95)],
  [0.24, rgb('#4c2c9c', 0.85)],
  [0.12, rgb('#22123e', 0.62)],
];
/** Mực thì ngược lại: càng đặc càng tối, chỉ mép là ánh tím. */
export const INK_STOPS: ColorStops = [
  [0.4, rgb('#0e0820', 0.94)],
  [0.24, rgb('#241650', 0.92)],
  [0.12, rgb('#9468ec', 0.9)],
  [0.04, rgb('#5a34a8', 0.4)],
];
const MOON_STOPS: ColorStops = [
  [0.8, rgb('#ffffff')],
  [0.56, rgb('#ece4ff')],
  [0.36, rgb('#c4a8ff', 0.92)],
  [0.18, rgb('#7c54dc', 0.6)],
  [0.06, rgb('#4c2c9c', 0.3)],
];
const IRON = tones('#2c2048', '#9c88cc', '#f8f0ff');
const BLADE_EDGE = tones('#8c6cd8', '#e4d8ff', '#ffffff');
const BLADE_BODY = tones('#1c1040', '#54389c', '#a888ec');

/** Dấu mở chiêu: mực tóe thành vũng dưới chân, từ vũng mực một vầng trăng khuyết nhô lên. */
const SIGN = { w: 128, h: 84, frameCount: 11, groundY: 74 };
export const inkSignEffect = () =>
  createPixelAnimation({ ...SIGN, duration: 0.52, originY: SIGN.groundY / SIGN.h }, (frame, i) => {
    const t = i / (SIGN.frameCount - 1);
    const open = smooth(t * 2.6 + 0.08);
    const gone = smooth((t - 0.6) / 0.4);
    const moonY = SIGN.groundY - 10 - 34 * smooth(t * 1.7);
    fillField(
      frame,
      (x, y) => {
        const [dx, dy] = [x - 64, y - moonY];
        const isMoon = Math.hypot(dx, dy) < 15 && Math.hypot(dx - 6, dy + 4) > 13;
        return (
          (isMoon ? 0.7 + (-dx - dy) * 0.016 : 0.3 - Math.abs(Math.hypot(dx, dy) - 17) / 9) * (1 - gone) * smooth(t * 4)
        );
      },
      MOON_STOPS,
    );
    fillField(
      frame,
      (x, y) => {
        const angle = Math.atan2((y - SIGN.groundY) * 6, x - 64);
        const blob = 1 + Math.sin(angle * 5 + 1) * 0.1 + Math.sin(angle * 9) * 0.07;
        const pool = 0.6 * (1.06 - Math.hypot((x - 64) / (54 * open * blob), (y - SIGN.groundY) / (7.6 * open * blob)));
        // giọt mực bắn lên thành vương miện
        let drops = 0;
        for (let k = 0; k < 9; k++) {
          const lean = (k - 4) / 4;
          const fly = clamp01(t * 1.7);
          const [cx, cy] = [
            64 + lean * (18 + 32 * fly),
            SIGN.groundY - Math.sin(fly * Math.PI) * (20 + hash2d(k, 2) * 18),
          ];
          drops = Math.max(drops, 0.55 - Math.hypot((x - cx) / 1.3, (y - cy) / 2.2) * 0.2);
        }
        return Math.max(pool, t < 0.62 ? drops : 0) * (1 - gone);
      },
      INK_STOPS,
    );
  });

/** Lưỡi nguyệt nha vẽ gọn: viền sáng, lòng thép sẫm; mũi hướng theo `angle`. */
function drawCrescent(solid: Painter, x: number, y: number, size: number, angle: number) {
  const [c, s] = [Math.cos(angle), Math.sin(angle)];
  const at = (along: number, across: number): number[] => [
    x + (c * along - s * across) * size,
    y + (s * along + c * across) * size,
  ];
  const outline = (half: readonly (readonly [number, number])[]) => [
    ...half.flatMap(([d, n]) => at(d, n)),
    ...[...half]
      .reverse()
      .filter(([, n]) => n)
      .flatMap(([d, n]) => at(d, -n)),
  ];
  const hollow = [...PLAIN_CRESCENT.hollow];
  const inner = [...hollow.flatMap(([d, n]) => at(d, n)), ...[...hollow].reverse().flatMap(([d, n]) => at(d, -n))];
  solid.plate([...outline(PLAIN_CRESCENT.edge), ...inner], BLADE_EDGE, 0.9, 0.24).endPart(1, 1);
  solid.plate([...outline(PLAIN_CRESCENT.body), ...inner], BLADE_BODY, 1.4, 0).endPart(0, 1);
}
/** Lưỡi nguyệt nha lao mũi về bên phải ở đầu sợi xích, kéo theo hai vệt mực ở hai sừng. */
export const hookBladeEffect = () =>
  createSolidAnimation(
    { w: 54, h: 34, frameCount: 4, duration: 0.12, loop: true, originX: 36 / 54 },
    (light, solid, i) => {
      fillField(
        light,
        (x, y) => {
          const behind = (38 - x) / 38;
          if (behind < 0) return 0;
          const beside = Math.abs(Math.abs(y - 17) - 10 + behind * 6 + Math.sin(x * 0.3 + i * 1.6) * 0.8);
          return (0.9 - behind * 0.9) * (1 - beside / 3.2);
        },
        SHADE_STOPS,
      );
      drawCrescent(solid, 36, 17, 1.34, 0);
      solid.outline(0.8);
    },
  );

/** Mắt xích bầu dục, cái nằm cái đứng xen nhau; mỗi khung một kiểu. */
export const chainLinkEffect = () =>
  createSolidAnimation({ w: 12, h: 8, frameCount: 2, duration: 1, loop: true }, (_, solid, i) => {
    drawLink(solid, 6, 4, 0, !!i);
    solid.outline(0.9);
  });
function drawLink(solid: Painter, x: number, y: number, turn: number, isEdgeOn: boolean, size = 1) {
  if (isEdgeOn) {
    solid.ellipse(x, y, 4.2 * size, 1 * size, IRON, turn, 0.08).endPart(1, 1);
    return;
  }
  const [c, s] = [Math.cos(turn), Math.sin(turn)];
  const loop = Array.from({ length: 13 }, (_, k): Spot => {
    const angle = (k / 12) * TAU;
    const [u, v] = [Math.cos(angle) * 3.7 * size, Math.sin(angle) * 1.9 * size];
    return [x + u * c - v * s, y + u * s + v * c];
  });
  solid
    .stroke(loop, 0.75 * size, 0.75 * size, IRON, (t, side) => 0.6 - side * 0.16 + Math.sin(t * TAU) * -0.2)
    .endPart(1, 1);
}
/** Xích dọc theo một đường cong. */
function drawChain(solid: Painter, pointAt: (u: number) => Spot, count: number, size = 1) {
  for (let k = 0; k < count; k++) {
    const [x, y] = pointAt(k / Math.max(1, count - 1));
    const [nextX, nextY] = pointAt((k + 0.5) / Math.max(1, count - 1));
    drawLink(solid, x, y, Math.atan2(nextY - y, nextX - x), k % 2 === 1, size);
  }
}

/** Nửa phần hồn bị móc ra: bóng người mờ, chân kéo thành dải khói. */
export const soulEffect = () =>
  createPixelAnimation({ w: 54, h: 36, frameCount: 5, duration: 0.3, loop: true, originX: 0.24 }, (frame, i) => {
    const t = i / 5;
    fillField(
      frame,
      (x, y) => {
        const head = 1.05 - Math.hypot((x - 12) / 7.4, (y - 15) / 7.4);
        const chest = 0.95 - Math.hypot((x - 22) / 9, (y - 18) / 7);
        const along = (x - 24) / 28;
        const tail =
          along > 0
            ? 0.8 -
              Math.abs(y - 18 - Math.sin(x * 0.34 - t * TAU) * 3 * along) / (6.6 * (1 - along) + 0.4) -
              along * 0.3
            : 0;
        const arm = 0.7 - Math.abs(y - 25 - (x - 14) * -0.2) / 2 - Math.abs(x - 13) / 14;
        const eye = Math.hypot(x - 9.6, y - 14) < 1.3 || Math.hypot(x - 14, y - 13.4) < 1.3;
        return eye ? 0 : Math.max(head > 0.04 ? 0.34 + head * 0.4 : 0, chest > 0.04 ? 0.3 + chest * 0.3 : 0, tail, arm);
      },
      [
        [0.6, rgb('#ffffff', 0.86)],
        [0.42, rgb('#d4c0ff', 0.7)],
        [0.24, rgb('#9470e8', 0.5)],
        [0.08, rgb('#5c38b0', 0.3)],
      ],
    );
  });

/** Các pha trăng: từ lưỡi liềm mỏng tới trăng tròn, mỗi khung một pha. */
export const MOON_PHASES = 5;
export const moonPhaseEffect = () =>
  createPixelAnimation({ w: 72, h: 72, frameCount: MOON_PHASES, duration: 1, loop: true }, (frame, phase) => {
    const lit = (phase + 1) / MOON_PHASES;
    fillField(
      frame,
      (x, y) => {
        const [dx, dy] = [x - 36, y - 36];
        const r = Math.hypot(dx, dy);
        if (r > 26) return Math.max(0, 0.34 * lit - (r - 26) / 26);
        // ranh giới sáng tối là nửa hình bầu dục
        const edge = Math.sqrt(Math.max(0, 26 * 26 - dy * dy)) * (1 - 2 * lit);
        const crater = noise(x * 0.16 + 3, y * 0.16) > 0.62 ? -0.16 : 0;
        return dx > edge ? 0.78 + crater + (r > 24 ? 0.1 : 0) : r > 24.6 ? 0.2 : 0.08;
      },
      MOON_STOPS,
    );
  });
/** Hai lưỡi đuổi nhau quanh người, nhìn nghiêng nên thành hình bầu dục; đầu vệt là lưỡi nguyệt nha thật. */
export const moonWhirlEffect = () =>
  createSolidAnimation({ w: 176, h: 82, frameCount: 6, duration: 0.2, loop: true }, (light, solid, i) => {
    const head = (i / 6) * Math.PI;
    const [cx, cy] = [88, 41];
    fillField(
      light,
      (x, y) => {
        const [dx, dy] = [(x - cx) / 84, (y - cy) / 36];
        const depth = 1 - Math.hypot(dx, dy);
        const behind = (((head - Math.atan2(dy, dx)) % Math.PI) + Math.PI) % Math.PI;
        if (depth < 0) return 0;
        const width = 0.34 * Math.sin(Math.min(1, behind / 0.4) * 1.57) * (1 - behind / 3.2) + 0.015;
        const inner = Math.max(0, 0.5 - Math.abs(depth - width - 0.07) / 0.02);
        return depth < width
          ? (1.1 - (depth / width) * 0.8) * (1 - behind / 3.8) * (0.87 + 0.15 * dy)
          : inner * Math.max(0, 1 - behind / 2);
      },
      SHADE_STOPS,
    );
    for (const k of [1, 0]) {
      const angle = head + k * Math.PI;
      const near = 0.5 + Math.sin(angle) * 0.5;
      drawCrescent(
        solid,
        cx + Math.cos(angle) * 74,
        cy + Math.sin(angle) * 31,
        0.7 + near * 0.4,
        Math.atan2(Math.cos(angle) * 31, -Math.sin(angle) * 74),
      );
    }
    solid.outline(0.7);
  });

/** Vũng mực loang trên đất, mực dâng thành từng dải rồi tan. */
export const shadePoolEffect = () =>
  createPixelAnimation({ w: 84, h: 88, frameCount: 9, duration: 0.5, originY: 78 / 88 }, (frame, i) => {
    const t = i / 8;
    const open = Math.sin(Math.PI * Math.min(1, t * 0.9 + 0.12)) ** 0.6;
    const groundY = 78;
    fillField(
      frame,
      (x, y) => {
        const angle = Math.atan2((y - groundY) * 5, x - 42);
        const blob = 1 + Math.sin(angle * 5 + 2) * 0.08;
        const pool = 0.56 * (1 - Math.hypot((x - 42) / (38 * open * blob), (y - groundY) / (8 * open * blob)));
        let wisp = 0;
        for (let k = 0; k < 6; k++) {
          const height = (32 + hash2d(k, 4) * 34) * smooth(t * 1.7);
          const up = (groundY - y) / height;
          if (up < 0 || up > 1) continue;
          const curl = Math.sin(y * 0.12 + t * 7 + k * 1.9) * 5 * up;
          const middle = 42 + (k - 2.5) * 11 * (1 - up * 0.35) + curl;
          const width = 7 * (1 - up) ** 0.6 * (1.15 - t);
          wisp = Math.max(wisp, (1 - Math.abs(x - middle) / width) * 0.62 * (1 - smooth((t - 0.55) / 0.45)));
        }
        return Math.max(pool, wisp);
      },
      INK_STOPS,
    );
  });
/** Chỉ còn đôi mắt nhìn lên từ vũng mực, chớp một lần. */
export const inkEyesEffect = () =>
  createPixelAnimation({ w: 60, h: 24, frameCount: 8, duration: 1.2, loop: true, originY: 15 / 24 }, (frame, i) => {
    const t = i / 8;
    const lid = i === 5 ? 0.12 : i === 4 || i === 6 ? 0.55 : 1;
    fillField(
      frame,
      (x, y) => {
        const angle = Math.atan2((y - 15) * 4, x - 30);
        const blob = 1 + Math.sin(angle * 5 + t * TAU) * 0.05;
        return 0.62 * (1.02 - Math.hypot((x - 30) / (28 * blob), (y - 15) / (7 * blob)));
      },
      INK_STOPS,
    );
    fillField(
      frame,
      (x, y) => {
        let best = 0;
        for (const side of [-1, 1]) {
          const [dx, dy] = [
            x - 30 - side * 7,
            y - 14 - Math.abs(x - 30 - side * 7) * side * (x > 30 + side * 7 ? -0.1 : 0.1),
          ];
          best = Math.max(best, 1.15 - Math.hypot(dx / 4.6, dy / (2.1 * lid)));
        }
        return best;
      },
      MOON_STOPS,
    );
  });
/** Bóng người đen viền tím, gấu tan thành khói: hai bóng đổi chỗ cho nhau. */
export const shadowFigureEffect = () =>
  createPixelAnimation({ w: 44, h: 48, frameCount: 4, duration: 0.24, loop: true, originY: 45 / 48 }, (frame, i) => {
    const t = i / 4;
    fillField(
      frame,
      (x, y) => {
        const head = 0.7 * (1.05 - Math.hypot((x - 26) / 7.6, (y - 12) / 8.6));
        const cloak = y > 14 ? 0.62 * (1.05 - Math.abs(x - 24 + (y - 14) * 0.14) / (6 + (y - 14) * 0.3)) : 0;
        const ragged = y > 32 ? (noise(x * 0.3, y * 0.2 - t * 4, 1 << 20, 4) - 0.2) * ((y - 32) / 13) : 0;
        const scarf = x < 22 ? 0.5 - Math.abs(y - 18 - Math.sin(x * 0.4 - t * TAU) * 2.4) / 3 - (22 - x) / 60 : 0;
        const eye = Math.abs(y - 12) < 0.9 && x > 27 && x < 31;
        return eye ? 0.13 : Math.max(head, cloak - ragged, scarf);
      },
      INK_STOPS,
    );
  });

/** Cột xích trồi từ bóng: vọt lên, căng thẳng, lóe sáng rồi tan thành mực. */
export const chainPillarEffect = () =>
  createSolidAnimation({ w: 40, h: 112, frameCount: 9, duration: 0.62, originY: 100 / 112 }, (light, solid, i) => {
    const t = i / 8;
    const groundY = 100;
    const grown = smooth(t * 3.4);
    const taut = smooth((t - 0.3) / 0.12);
    const gone = smooth((t - 0.66) / 0.34);
    fillField(
      light,
      (x, y) => 0.56 * (1.05 - Math.hypot((x - 20) / (18 * grown + 1), (y - groundY) / (5 * grown + 1))) * (1 - gone),
      INK_STOPS,
    );
    const pointAt = (u: number): Spot => [20 + Math.sin(u * 7 + 1) * 7 * (1 - taut) * u, groundY - u * 92 * grown];
    drawChain(solid, pointAt, Math.max(2, Math.round(16 * grown)), 0.86);
    const [tipX, tipY] = pointAt(1);
    drawCrescent(solid, tipX, tipY, 0.6, -Math.PI / 2);
    solid.outline(0.8);
    if (taut > 0.2 && gone < 0.3) {
      fillLines(
        light,
        [
          {
            path: [
              [20, groundY],
              [20, tipY],
            ],
            from: 2.2 * (1 - gone),
            to: 1.2,
          },
        ],
        SHADE_STOPS,
        2.4,
      );
    }
    return 1 - gone;
  });
/** Bốn sợi xích bật khỏi đất, vắt qua đầu cả nhóm rồi siết xuống. */
export const shadowChainsEffect = () =>
  createSolidAnimation({ w: 190, h: 100, frameCount: 10, duration: 0.55, originY: 88 / 100 }, (light, solid, i) => {
    const t = i / 9;
    const groundY = 88;
    const fade = 1 - smooth((t - 0.72) / 0.28);
    const open = smooth(t * 3) * (1 - 0.5 * smooth((t - 0.6) / 0.4));
    fillField(
      light,
      (x, y) =>
        0.56 * fade * (1.05 - Math.hypot((x - 95) / (92 * open + 1), (y - groundY) / (9 * open + 1))) +
        (noise(x * 0.12, y * 0.3 + t * 3) - 0.5) * 0.1,
      INK_STOPS,
    );
    const grown = smooth(t * 2.4);
    const tighten = smooth((t - 0.45) / 0.35);
    for (const [fromX, toX, height] of [
      [40, 164, 150],
      [150, 26, 150],
      [10, 118, 118],
      [180, 72, 118],
    ]) {
      const peak = groundY - height * (1 - tighten * 0.62);
      const pointAt = (u: number): Spot => {
        const along = u * grown;
        const rest = 1 - along;
        return [rest * fromX + along * toX, rest * rest * groundY + 2 * rest * along * peak + along * along * groundY];
      };
      drawChain(solid, pointAt, Math.max(2, Math.round(((Math.abs(toX - fromX) + height * 0.7) / 5.8) * grown)), 0.84);
      if (grown < 1) {
        const [tip, before] = [pointAt(1), pointAt(0.94)];
        drawCrescent(solid, tip[0], tip[1], 0.8, Math.atan2(tip[1] - before[1], tip[0] - before[0]));
      }
    }
    solid.outline(0.8);
    return fade;
  });
/** Hai sợi xích quấn chéo thân con quái, dưới chân là vũng mực giữ chặt. */
export const chainBindEffect = () =>
  createSolidAnimation(
    { w: 60, h: 54, frameCount: 8, duration: 1.1, loop: true, originY: 46 / 54 },
    (light, solid, i) => {
      const t = i / 8;
      fillField(light, (x, y) => 0.5 * (1 - Math.hypot((x - 30) / 29, (y - 46) / 6.4)), INK_STOPS);
      const strain = Math.sin(t * TAU) * 1.2;
      for (const side of [-1, 1]) {
        // từ vai bên này vắt qua bụng xuống chân bên kia rồi cắm vào vũng mực
        drawChain(
          solid,
          u => [30 + side * (24 - u * 46), 6 + u * 39 + Math.sin(Math.PI * u) * (3 + strain * side)],
          11,
          0.86,
        );
      }
      solid.outline(0.8);
    },
  );

/** Một nét trăng khổng lồ cắt ngang màn: mỏng, dài, lóe rồi rạn thành mảnh. */
export const moonSlashEffect = () =>
  createPixelAnimation({ w: 264, h: 104, frameCount: 7, duration: 0.42 }, (frame, i) => {
    const t = i / 6;
    const drawn = smooth(t * 3 + 0.1);
    const gone = smooth((t - 0.4) / 0.6);
    fillField(
      frame,
      (x, y) => {
        const u = (x - 132) / 128;
        const behindTip = drawn - (u + 1) / 2;
        if (Math.abs(u) > 1 || behindTip < 0) return 0;
        const spine = 78 - 58 * (1 - u * u) ** 0.8;
        const thickness =
          (15 * (1 - u * u) ** 1.3 + 0.8) *
          (1 - gone * 0.8) *
          clamp01(behindTip / 0.22 + (drawn > 0.99 ? 1 : 0)) ** 0.7;
        const d = (y - spine) / thickness;
        if (d < -0.12 || d > 1.1) return 0;
        const broken = noise(x * 0.09, y * 0.16) < gone * 1.1;
        return broken ? 0 : 1.12 - Math.abs(d) * 0.72;
      },
      MOON_STOPS,
    );
    if (t < 0.3) {
      fillField(frame, (x, y) => ringHeat(Math.hypot((x - 132) / 1.6, y - 40), 30 + t * 90, 1) * 0.6, MOON_STOPS);
    }
  });
