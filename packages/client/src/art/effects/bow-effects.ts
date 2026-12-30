/** Linh tiễn của Cung Tu: năm loại tên, dấu mở chiêu, ấn ghim, sao và mặt trời. */
import { rgb } from '../drawing/colors';
import type { Spot } from '../drawing/curves';
import { clamp01, hash2d, noise, smooth, TAU } from '../drawing/math';
import type { Painter } from '../drawing/painter';
import { tones } from '../drawing/tones';
import type { Tones } from '../drawing/tones';
import { FIRE_STOPS, ICE_STOPS, LEAF_STOPS, NEUTRAL_STOPS, WIND_STOPS } from './color-field';
import type { ColorStops } from './color-field';
import { createPixelAnimation, createSolidAnimation } from './effect-animation';
import { fillField, fillLines, ringHeat } from './field-kit';

const SHAFT = tones('#7c5c34', '#d8bc84', '#fff6d8');
const LEAF_HEAD = tones('#2c8048', '#9cec84', '#ffffff');
const ICE_HEAD = tones('#2c6cc0', '#9cdcff', '#ffffff');
const SUN_HEAD = tones('#d86814', '#ffd868', '#ffffff');
const STAR_HEAD = tones('#5c6cd8', '#c8dcff', '#ffffff');
const WHITE_PLUME = tones('#7ca8a4', '#e0f8f0', '#ffffff');
const STAR_STOPS: ColorStops = [
  [0.72, rgb('#ffffff')],
  [0.48, rgb('#d8ecff', 0.95)],
  [0.3, rgb('#8ab8ff', 0.8)],
  [0.14, rgb('#5a58d8', 0.5)],
];

interface ArrowStyle {
  w: number;
  h: number;
  /** Đuôi sáng dày bao nhiêu. */
  tail: number;
  stops: ColorStops;
  head: Tones;
  headLength: number;
  fletching: Tones;
  /** Ánh sáng thêm quanh mũi tên, tính từ đầu mũi lùi về. */
  heatAround?: (fromTip: number, side: number, t: number) => number;
  paint?: (solid: Painter, tipX: number, middle: number, t: number) => void;
}
/** Mũi tên: đuôi là ba sợi gió bện nhau, thân gỗ, ba cánh lông, đầu nhọn hai mặt sáng tối. */
const arrowEffect = ({ w, h, tail, stops, head, headLength, fletching, heatAround, paint }: ArrowStyle) =>
  createSolidAnimation({ w, h, frameCount: 6, duration: 0.2, loop: true, originX: 1 - 12 / w }, (light, solid, i) => {
    const t = i / 6;
    const middle = h / 2;
    const tipX = w - 3;
    fillField(
      light,
      (x, y) => {
        const along = x / (tipX - 6);
        const side = y - middle;
        let stream = 0;
        if (along <= 1) {
          for (let k = -1; k <= 1; k++) {
            const lane =
              k * tail * 0.5 * (1 - along * 0.6) + Math.sin(x * 0.12 - t * TAU + k * 2) * tail * 0.22 * (1 - along);
            stream = Math.max(stream, (k ? 0.8 : 1.1) * along - Math.abs(side - lane) / (tail * (0.16 + along * 0.34)));
          }
          stream *= 0.8 + noise(x * 0.14 - t * 6, y * 0.4, 99) * 0.4;
        }
        return Math.max(stream, heatAround?.(tipX - x, side, t) ?? 0);
      },
      stops,
    );
    const nock = tipX - headLength - 17;
    solid
      .stroke(
        [
          [nock, middle],
          [tipX - headLength + 1, middle],
        ],
        0.7,
        0.7,
        SHAFT,
        (_, side) => 0.62 - side * 0.24,
      )
      .endPart(1, 1);
    for (const side of [-1, 1]) {
      solid
        .plate(
          [nock + 5, middle, nock + 1, middle + side * 2.6, nock - 5, middle + side * 3.4, nock - 1, middle],
          fletching,
          0.7,
          side * -0.12,
        )
        .endPart(1, 1);
    }
    const half = headLength * 0.4;
    solid
      .plate([tipX, middle, tipX - headLength, middle - half, tipX - headLength * 0.7, middle], head, 0.6, 0.18)
      .endPart(0, 1);
    solid
      .plate([tipX, middle, tipX - headLength, middle + half, tipX - headLength * 0.7, middle], head, 0.6, -0.12)
      .endPart(0, 1);
    paint?.(solid, tipX, middle, t);
    solid.outline(0.7);
  });

/** Tên thường. */
export const spiritArrowEffect = () =>
  arrowEffect({
    w: 58,
    h: 16,
    tail: 5,
    stops: LEAF_STOPS,
    head: LEAF_HEAD,
    headLength: 7,
    fletching: tones('#2c7c40', '#8fe07a', '#f0ffd8'),
  });

/** Chim én gió: tên truy hồn hóa thành, đầu là mũi tên, cánh vỗ bốn nhịp. */
export const seekerArrowEffect = () =>
  createSolidAnimation(
    { w: 58, h: 40, frameCount: 6, duration: 0.24, loop: true, originX: 0.72 },
    (light, solid, i) => {
      const t = i / 6;
      const flap = Math.sin(t * TAU);
      const [x, y] = [40, 20];
      fillField(
        light,
        (px, py) => {
          const behind = (x - px) / 38;
          if (behind < 0 || behind > 1) return 0;
          const lane = Math.min(
            Math.abs(py - y - Math.sin(px * 0.16 + t * TAU) * 2 - 3),
            Math.abs(py - y + Math.sin(px * 0.16 + t * TAU) * 2 + 3),
          );
          return (1 - behind) * 0.9 - lane / 2.6;
        },
        WIND_STOPS,
      );
      const BODY = tones('#1c4c5c', '#4ca4ac', '#d8fff4');
      const wing = (side: 1 | -1, isFar: boolean) => {
        const lift = flap * side * -1;
        const tip: Spot = [x - 15, y + side * (12 + lift * 5)];
        solid
          .stroke(
            [[x + 1, y], [x - 4, y + side * (6 + lift * 3)], tip],
            3.4,
            0.3,
            BODY,
            (q, across) => (isFar ? 0.36 : 0.54) + across * -0.18 + q * 0.12,
            1.4,
          )
          .endPart(1, 1);
      };
      wing(-1, true);
      // đuôi chẻ đôi
      for (const side of [-1, 1]) {
        solid
          .stroke(
            [
              [x - 6, y],
              [x - 13, y + side * 2.2],
              [x - 22, y + side * 5],
            ],
            1.7,
            0.2,
            BODY,
            () => 0.42,
          )
          .endPart(1, 1);
      }
      solid
        .stroke(
          [
            [x - 9, y],
            [x, y - 0.4],
            [x + 8, y],
          ],
          2.4,
          1.8,
          BODY,
          (_, side) => 0.5 - side * 0.24,
          1.1,
        )
        .endPart(1, 1);
      solid
        .stroke(
          [
            [x - 4, y + 1.8],
            [x + 6, y + 1.4],
          ],
          1,
          0.8,
          WHITE_PLUME,
          () => 0.7,
        )
        .endPart(0, 0);
      wing(1, false);
      solid.plate([x + 14, y + 0.4, x + 7, y - 1.6, x + 7, y + 1.8], LEAF_HEAD, 0.6, 0.1).endPart(1, 1);
      solid.dot(x + 6.4, y - 0.8, rgb('#10202c'));
      solid.outline(0.8);
    },
  );

/** Tên ghim chân: buộc lá bùa, đầu tên kết băng lam. */
export const pinArrowEffect = () =>
  arrowEffect({
    w: 66,
    h: 24,
    tail: 6,
    stops: ICE_STOPS,
    head: ICE_HEAD,
    headLength: 9,
    fletching: tones('#2c64a8', '#8fd0ff', '#ffffff'),
    paint(solid, tipX, middle, t) {
      const sway = Math.sin(t * TAU) * 1.6;
      const TAG = tones('#b08828', '#f8dc80', '#fffbe0');
      solid
        .plate(
          [
            tipX - 18,
            middle + 0.6,
            tipX - 12,
            middle + 0.6,
            tipX - 15 + sway,
            middle + 10,
            tipX - 21 + sway,
            middle + 9,
          ],
          TAG,
          0.8,
        )
        .endPart(1, 1);
      solid
        .stroke(
          [
            [tipX - 15, middle + 2.4],
            [tipX - 17 + sway * 0.4, middle + 5],
            [tipX - 16 + sway * 0.8, middle + 8],
          ],
          0.4,
          0.4,
          tones('#5c1810', '#c83c2c', '#ff9c80'),
          () => 0.4,
        )
        .endPart(0, 0);
    },
  });

/** Tên xuyên vân: đầu tên rẽ khí thành hai lớp nón. */
export const pierceArrowEffect = () =>
  arrowEffect({
    w: 116,
    h: 50,
    tail: 8,
    stops: LEAF_STOPS,
    head: LEAF_HEAD,
    headLength: 13,
    fletching: WHITE_PLUME,
    heatAround(fromTip, side, t) {
      if (fromTip < -2 || fromTip > 56) return 0;
      const outer = 1.05 - Math.abs(Math.abs(side) - fromTip * 0.4 - 1) / (1.4 + fromTip * 0.03);
      const inner = 0.8 - Math.abs(Math.abs(side) - fromTip * 0.2 - 0.6) / (1 + fromTip * 0.02);
      return Math.max(outer, inner) * (1 - fromTip / 58) * (0.86 + noise(fromTip * 0.2 + t * 8, side * 0.3) * 0.3);
    },
  });

/** Tên xạ nhật: mũi tên cắm giữa một vầng mặt trời đang bay. */
export const sunArrowEffect = () =>
  arrowEffect({
    w: 136,
    h: 68,
    tail: 16,
    stops: FIRE_STOPS,
    head: SUN_HEAD,
    headLength: 16,
    fletching: tones('#c86418', '#ffc850', '#fff8d0'),
    heatAround(fromTip, side, t) {
      const [dx, dy] = [fromTip - 24, side];
      const angle = Math.atan2(dy, dx);
      const rays = Math.abs(Math.cos(angle * 6 + t * Math.PI)) ** 3 * 7;
      const distance = Math.hypot(dx, dy);
      return Math.max(1.24 - distance / (16 + rays), ringHeat(distance, 25, 1.4) * 0.8);
    },
  });

/** Tên sao của Cửu Tinh: đầu là ngôi sao tám cánh, đuôi rải bụi sao. */
export const starArrowEffect = () =>
  createSolidAnimation(
    { w: 78, h: 30, frameCount: 6, duration: 0.2, loop: true, originX: 1 - 14 / 78 },
    (light, solid, i) => {
      const t = i / 6;
      const [x, y] = [64, 15];
      fillField(
        light,
        (px, py) => {
          const along = px / x;
          return along > 1
            ? 0
            : (along * 1.1 - Math.abs(py - y - Math.sin(px * 0.1 - t * TAU) * 1.4 * (1 - along)) / (1.4 + along * 5)) *
                (0.62 + noise(px * 0.16 - t * 6, py * 0.4, 99) * 0.5);
        },
        STAR_STOPS,
      );
      drawStar(solid, x, y, 12.4 * (1 + 0.12 * Math.sin(t * TAU)), 2.6, STAR_HEAD);
      for (let k = 0; k < 6; k++) {
        const px = ((hash2d(k, 2) + 1 - t) % 1) * 54;
        const color = rgb(k % 2 ? '#ffe9a0' : '#ffffff', 0.76 * (px / 54));
        const py = 6 + hash2d(k, 6) * 18;
        solid
          .mote(px, py, color)
          .mote(px + 0.5, py, color)
          .mote(px - 0.5, py, color)
          .mote(px, py + 0.5, color)
          .mote(px, py - 0.5, color);
      }
      solid.outline(0.6);
    },
  );
/** Ngôi sao tám cánh: bốn cánh dài, bốn cánh ngắn. */
function drawStar(solid: Painter, x: number, y: number, size: number, waist: number, material: Tones) {
  for (const [reach, turn, tilt] of [
    [size * 0.56, TAU / 8, -0.08],
    [size, 0, 0.08],
  ]) {
    const points = Array.from({ length: 8 }, (_, k): Spot => {
      const angle = turn + (k / 8) * TAU;
      const r = k % 2 ? waist : reach;
      return [x + Math.cos(angle) * r, y + Math.sin(angle) * r];
    });
    solid.plate(points.flat(), material, 1.2, tilt).endPart(0, 1);
  }
}
/** Sao trên trời: lóe lên rồi đứng sáng. Khung cuối giữ nguyên được. */
export const skyStarEffect = () =>
  createPixelAnimation({ w: 44, h: 44, frameCount: 6, duration: 0.3 }, (frame, i) => {
    const t = (i + 1) / 6;
    const burst = Math.sin(Math.min(1, t * 1.3) * Math.PI) * 0.9 + 0.5 * t;
    fillField(
      frame,
      (x, y) => {
        const [dx, dy] = [Math.abs(x - 22), Math.abs(y - 22)];
        const cross = Math.max(
          1.1 - dy / (1.5 * (1 - dx / (20 * burst + 0.1)) + 0.05),
          1.1 - dx / (1.5 * (1 - dy / (20 * burst + 0.1)) + 0.05),
        );
        const diagonal = 0.8 - Math.abs(dx - dy) / 1.4 - (dx + dy) / (22 * burst);
        return Math.max(
          dx < 20 * burst && dy < 20 * burst ? cross : 0,
          diagonal,
          1.3 - Math.hypot(dx, dy) / (4 * burst + 0.2),
        );
      },
      NEUTRAL_STOPS,
    );
  });
/** Mặt trời ở đầu mũi tên: đĩa sáng, vành tia xoay. */
export const sunDiscEffect = () =>
  createPixelAnimation({ w: 96, h: 96, frameCount: 6, duration: 0.5, loop: true }, (frame, i) => {
    const turn = (i / 6) * (TAU / 12);
    fillField(
      frame,
      (x, y) => {
        const [dx, dy] = [x - 48, y - 48];
        const r = Math.hypot(dx, dy);
        const angle = Math.atan2(dy, dx) + turn;
        const beam = Math.abs(Math.cos(angle * 6));
        const long = beam ** 6 * 22;
        const lick = Math.sin(angle * 12 + r * 0.3) * 1.2;
        return Math.max(1.5 - r / 19, r > 21 ? 1 - (r - 21 + lick) / (6 + long) : 0.6);
      },
      FIRE_STOPS,
    );
  });
/** Lỗ thủng giữa tầng mây: vành mây xoáy ra, giữa rỗng. */
export const cloudRingEffect = () =>
  createPixelAnimation({ w: 56, h: 96, frameCount: 8, duration: 0.5 }, (frame, i) => {
    const t = i / 7;
    const open = smooth(t * 1.6 + 0.12);
    fillField(
      frame,
      (x, y) => {
        const [dx, dy] = [(x - 28) / 11, (y - 48) / 40];
        const r = Math.hypot(dx, dy) / open;
        const angle = Math.atan2(dy, dx);
        const puff = 0.16 + Math.abs(Math.sin(angle * 5 + 0.6)) * 0.12 + noise(angle * 3 + 10, r * 4 - t * 4) * 0.12;
        return (1.1 - Math.abs(r - 0.84) / puff) * (1 - smooth((t - 0.4) / 0.6)) * (dx > 0 ? 1 : 0.8);
      },
      [
        [0.7, rgb('#ffffff', 0.96)],
        [0.46, rgb('#e4f4ec', 0.86)],
        [0.26, rgb('#b4d8cc', 0.62)],
        [0.1, rgb('#84b8b0', 0.32)],
      ],
    );
  });

/** Lông chim đơn: bốn khung lật nhẹ khi rơi. */
export const plumeEffect = () =>
  createSolidAnimation({ w: 22, h: 14, frameCount: 4, duration: 0.6, loop: true }, (_, solid, i) => {
    const bend = [2, 0.6, -1.4, 0.6][i];
    solid
      .stroke(
        [
          [2, 8 + bend * 0.4],
          [11, 6 - bend],
          [20, 7 + bend * 0.5],
        ],
        0.9,
        0.2,
        WHITE_PLUME,
        (q, side) => 0.62 - side * 0.24 - q * 0.1,
        2,
      )
      .endPart(1, 1);
    solid
      .stroke(
        [
          [1, 8.4 + bend * 0.4],
          [11, 6 - bend],
          [19, 7 + bend * 0.5],
        ],
        0.25,
        0.2,
        tones('#2c6c68', '#5cb0a8', '#b0ece0'),
        () => 0.4,
      )
      .endPart(0, 0);
    solid.outline(0.8);
  });
/** Dấu mở chiêu: hai cánh lông xòe từ mặt đất lên hai bên người, giữa là một đường gió. Không màu, nơi gọi tự nhuốm. */
const SIGN = { w: 124, h: 72, frameCount: 10, groundY: 62 };
export const featherSignEffect = () =>
  createSolidAnimation({ ...SIGN, duration: 0.5, originY: SIGN.groundY / SIGN.h }, (light, solid, i) => {
    const t = i / (SIGN.frameCount - 1);
    const open = smooth(t * 2.4 + 0.06);
    const leave = smooth((t - 0.56) / 0.44);
    fillField(
      light,
      (x, y) => {
        const d = Math.hypot((x - 62) / (56 * open), (y - SIGN.groundY) / 7);
        const swirl = Math.sin(Math.atan2((y - SIGN.groundY) * 8, x - 62) * 3 - t * 9 + d * 7) * 0.3;
        return Math.max(ringHeat(d, 0.94, 0.05), d < 0.94 ? swirl + 0.1 : 0) * (1 - leave);
      },
      NEUTRAL_STOPS,
    );
    const GRAY = tones('#6c7474', '#e4ecea', '#ffffff');
    for (const side of [-1, 1]) {
      for (let k = 6; k >= 0; k--) {
        const angle = -TAU / 4 + side * (0.36 + k * 0.19) * open;
        const length = (46 - k * 3.6) * open * (1 - leave * 0.3);
        const root: Spot = [62 + side * 8, SIGN.groundY - 4];
        const at = (d: number, n: number): Spot => [
          root[0] + Math.cos(angle) * d - Math.sin(angle) * n,
          root[1] + Math.sin(angle) * d + Math.cos(angle) * n - leave * 8,
        ];
        solid
          .stroke(
            [at(5, 0), at(length * 0.6, side * -3), at(length, side * -1)],
            1,
            0.3,
            GRAY,
            (q, across) => 0.66 + across * side * 0.2 - k * 0.03 - q * 0.06,
            2.8 * open,
          )
          .endPart(1, 1);
      }
    }
    solid.outline(0.6);
    return 0.94 * (1 - leave);
  });

/** Bóng của kẻ bị ghim: hai mũi tên cắm chéo vào bóng, bóng bị kéo căng thành sợi. */
export const pinSealEffect = () =>
  createSolidAnimation(
    { w: 68, h: 50, frameCount: 8, duration: 0.8, loop: true, originY: 38 / 50 },
    (light, solid, i) => {
      const t = i / 8;
      const groundY = 38;
      const pull = 0.5 + 0.5 * Math.sin(t * TAU);
      // bóng đen bị ghim ở hai đầu, phình ở giữa
      fillField(
        light,
        (x, y) => {
          const u = (x - 34) / 30;
          if (Math.abs(u) > 1) return 0;
          const half = 1.2 + (4.6 + pull) * (1 - u * u) ** 2;
          return 1.1 - Math.abs(y - groundY - 1) / half;
        },
        [
          [0.4, rgb('#0c1c3c', 0.72)],
          [0.16, rgb('#1c3c70', 0.5)],
          [0.02, rgb('#5c9cdc', 0.36)],
        ],
      );
      fillLines(
        light,
        [-1, 1].map(side => ({
          path: [
            [34 + side * 24, groundY],
            [34 + side * 12, groundY - 6 - pull * 2],
            [34, groundY - 13],
          ] as Spot[],
          from: 0.5,
          to: 0.4,
          heat: 1,
        })),
        ICE_STOPS,
        2,
      );
      for (const side of [-1, 1]) {
        const [x, lean] = [34 + side * 24, side * 7];
        solid
          .stroke(
            [
              [x, groundY + 1.6],
              [x + lean, groundY - 20],
            ],
            0.7,
            0.7,
            SHAFT,
            (_, across) => 0.6 - across * side * 0.2,
          )
          .endPart(1, 1);
        for (const wing of [-1, 1]) {
          solid
            .plate(
              [
                x + lean * 0.72,
                groundY - 14,
                x + lean * 0.86 + wing * 3,
                groundY - 19,
                x + lean * 1.16 + wing * 3,
                groundY - 25,
                x + lean,
                groundY - 20,
              ],
              tones('#2c64a8', '#8fd0ff', '#ffffff'),
              0.8,
              wing * 0.08,
            )
            .endPart(1, 1);
        }
        solid
          .plate([x - 2.4, groundY + 1.4, x, groundY - 2.4, x + 2.6, groundY + 1.2, x, groundY + 2.6], ICE_HEAD, 0.8)
          .endPart(1, 1);
      }
      solid.outline(0.8);
    },
  );

/** Chòm sao nối nét: chín ngôi sao, nét nối chạy dần. Khung cuối giữ nguyên được. */
export const STAR_CHART: Spot[] = [
  [8, 52],
  [26, 40],
  [40, 50],
  [58, 34],
  [74, 42],
  [90, 22],
  [108, 32],
  [124, 14],
  [146, 20],
];
export const constellationEffect = () =>
  createPixelAnimation({ w: 156, h: 64, frameCount: 9, duration: 0.8, originX: 0.5, originY: 0.5 }, (frame, i) => {
    fillLines(
      frame,
      STAR_CHART.slice(1, i + 1).map((spot, k) => ({ path: [STAR_CHART[k], spot], from: 0.5, to: 0.5, heat: 0.82 })),
      STAR_STOPS,
      1.8,
    );
    fillField(
      frame,
      (x, y) => {
        let best = 0;
        STAR_CHART.forEach(([sx, sy], k) => {
          if (k > i) return;
          const size = k === i ? 8 : k === 8 ? 7 : 4.6;
          const [dx, dy] = [Math.abs(x - sx), Math.abs(y - sy)];
          if (dx > size || dy > size) return;
          best = Math.max(
            best,
            1.2 - Math.hypot(dx, dy) / 2.2,
            1.05 - dy / (1.1 * (1 - dx / size) + 0.05),
            1.05 - dx / (1.1 * (1 - dy / size) + 0.05),
          );
        });
        return clamp01(best);
      },
      STAR_STOPS,
    );
  });
