/** Rìu của Thể Tu: dấu mở chiêu, vết nứt chạy sát đất, nhát chém lớn, vòng rìu xoay, hố đất, trời nứt đôi. */
import { rgb } from '../drawing/colors';
import type { Spot } from '../drawing/curves';
import { clamp01, hash2d, noise, smooth, TAU } from '../drawing/math';
import type { Painter } from '../drawing/painter';
import { tones } from '../drawing/tones';
import type { Tones } from '../drawing/tones';
import { AMBER_STOPS } from './color-field';
import { createPixelAnimation, createSolidAnimation } from './effect-animation';
import { fillField, fillLines, jaggedPath } from './field-kit';
import type { GlowLine } from './field-kit';

const ROCK = tones('#3c2a24', '#8c6c54', '#e0c098');
const TOP_ROCK = tones('#4c4a30', '#8c9458', '#d8e0a0');
const LAVA = tones('#c04818', '#ffa040', '#fff0b0');

/** Phiến đất bật lên: mặt trước hai mảng sáng tối, trên đỉnh còn dính cỏ. */
function drawSlab(
  solid: Painter,
  x: number,
  groundY: number,
  height: number,
  half: number,
  lean: number,
  seed: number,
) {
  const top = groundY - height;
  const at = (u: number, v: number): Spot => [x + u * half + lean * v, groundY - height * v];
  const left = 0.82 + hash2d(seed, 1) * 0.3;
  const right = 0.7 + hash2d(seed, 2) * 0.3;
  solid
    .plate([...at(-1, 0), ...at(-0.86, left), ...at(-0.1, 1), ...at(0.1, 0.5), ...at(0.05, 0)], ROCK, 1.4, -0.1)
    .endPart(1, 1);
  solid
    .plate([...at(0.05, 0), ...at(0.1, 0.5), ...at(-0.1, 1), ...at(0.84, right), ...at(1, 0)], ROCK, 1.4, 0.1)
    .endPart(1, 1);
  if (height > 9) {
    solid
      .stroke([at(-0.86, left), at(-0.1, 1), at(0.84, right)], 1, 0.8, TOP_ROCK, (_, side) => 0.6 - side * 0.2)
      .endPart(1, 0);
    solid.stroke([at(0.3, 0.12), at(0.16, 0.36), at(0.34, 0.56)], 0.4, 0.3, ROCK, () => 0.08).endPart(0, 0);
  }
  return top;
}

/** Dấu mở chiêu: đất rạn hình rẻ quạt quanh chân, năm phiến đá bật lên, bụi vàng dâng. */
const SIGN = { w: 132, h: 60, frameCount: 10, groundY: 50 };
export const earthSignEffect = () =>
  createSolidAnimation({ ...SIGN, duration: 0.5, originY: SIGN.groundY / SIGN.h }, (light, solid, i) => {
    const t = i / (SIGN.frameCount - 1);
    const spread = smooth(t * 2.6);
    const sink = smooth((t - 0.62) / 0.38);
    const cracks = Array.from({ length: 9 }, (_, k): GlowLine => {
      const angle = (k / 9) * TAU + 0.3;
      const reach = (34 + hash2d(k, 3) * 28) * spread;
      return {
        path: jaggedPath(
          k * 7 + 3,
          [66, SIGN.groundY],
          [66 + Math.cos(angle) * reach, SIGN.groundY + Math.sin(angle) * reach * 0.15],
          1.6,
          5,
        ),
        from: 0.9 * (1 - sink),
        to: 0.2,
        heat: 1.05 - sink * 0.6,
      };
    });
    fillLines(light, cracks, AMBER_STOPS, 2.4);
    fillField(
      light,
      (x, y) => {
        const up = SIGN.groundY - y;
        if (up < -1) return 0;
        const aside = Math.abs(x - 66) / (58 * spread + 1);
        return aside < 1
          ? (0.62 - up / (20 + 14 * t)) * (0.4 + noise(x * 0.16, y * 0.16 + t * 5)) * (1 - aside ** 3) * (1 - sink)
          : 0;
      },
      AMBER_STOPS.slice(2),
    );
    for (const k of [0, 4, 1, 3, 2]) {
      const side = k - 2;
      const rise = smooth((t - Math.abs(side) * 0.05) / 0.22) * (1 - sink);
      const height = (24 - Math.abs(side) * 4 + hash2d(k, 6) * 5) * rise;
      if (height > 2) drawSlab(solid, 66 + side * 23, SIGN.groundY + 1, height, 5.6, side * 4, k);
    }
    solid.outline();
  });

/** Đầu vết nứt đang bò tới: phiến đá dựng lên rẽ đất, ánh dung nham rọi từ dưới. */
export const groundCrackEffect = () =>
  createSolidAnimation(
    { w: 72, h: 58, frameCount: 6, duration: 0.2, loop: true, originX: 0.7, originY: 45 / 58 },
    (light, solid, i) => {
      const t = i / 6;
      const groundY = 52;
      fillField(
        light,
        (x, y) => {
          const along = x / 62;
          const up = (groundY - y) / (8 + 26 * along ** 2);
          if (along > 1.1 || y > groundY + 1.6) return 0;
          // phía trước vuốt tròn, không cắt vuông
          const front = clamp01((67 - x - Math.abs(y - groundY + 6) * 0.3) / 9);
          return (1.05 - up) * (along * 0.9 + 0.1) * (0.6 + noise(x * 0.16 + t * 6, y * 0.2, 6) * 0.6) * front;
        },
        AMBER_STOPS,
      );
      for (let k = 2; k >= 0; k--) {
        const age = (t + k) / 3;
        const height = 34 * (1 - age * 0.55) * (0.86 + hash2d(k, i) * 0.16);
        drawSlab(solid, 56 - age * 34, groundY + 1, height, 6.4 - age, 7 - age * 9, k + 3);
      }
      for (let k = 0; k < 7; k++) {
        const fly = (hash2d(k, 1) + t) % 1;
        const [x, y] = [60 - fly * 44, groundY - 12 - Math.sin(fly * Math.PI) * 24 * (0.6 + hash2d(k, 5) * 0.6)];
        solid.plate([x - 1.6, y, x, y - 1.6, x + 1.7, y + 0.2, x - 0.2, y + 1.6], ROCK, 0.7).endPart(0, 1);
      }
      solid.outline();
    },
  );
/** Phiến đất bị bỏ lại sau vết nứt: bật lên, đứng một nhịp rồi lún xuống. Ba dáng nối nhau. */
export const SLAB_SHAPES = 3;
export const SLAB_FRAMES = 7;
const SLAB_RISE = [0.45, 1.08, 1, 1, 0.94, 0.6, 0.22];
export const stoneSlabEffect = () =>
  createSolidAnimation(
    { w: 34, h: 40, frameCount: SLAB_SHAPES * SLAB_FRAMES, duration: 3, originY: 38 / 40 },
    (light, solid, i) => {
      const shape = Math.floor(i / SLAB_FRAMES);
      const step = i % SLAB_FRAMES;
      const height = [27, 20, 32][shape] * SLAB_RISE[step];
      const glow = 1 - step / (SLAB_FRAMES - 1);
      fillField(light, (x, y) => (0.9 - Math.hypot((x - 17) / 15, (y - 37) / 4)) * glow, AMBER_STOPS);
      drawSlab(solid, 17, 38, height, [6, 7, 5][shape], [3, -2, 1][shape], shape * 5 + 1);
      if (shape !== 1) drawSlab(solid, 17 + (shape ? -7 : 8), 38, height * 0.5, 4, shape ? -3 : 4, shape + 9);
      solid.outline();
    },
  );
/** Hòn đá văng: ba dáng, mỗi dáng một khung. */
export const STONE_SHAPES = 3;
export const stoneChunkEffect = () =>
  createSolidAnimation({ w: 14, h: 14, frameCount: STONE_SHAPES, duration: 1, loop: true }, (_, solid, i) => {
    const outline = [
      [2, 6, 6, 2, 11, 4, 12, 9, 8, 12, 3, 11],
      [3, 4, 9, 3, 12, 8, 6, 12, 2, 9],
      [4, 5, 8, 3, 11, 7, 9, 11, 4, 10],
    ][i];
    solid.plate(outline, ROCK, 2.6).endPart(1, 1);
    solid.outline();
  });

/** Hố đất: vành đất vồng, lòng tối, rạn tỏa ra còn rực rồi nguội dần theo bốn khung. */
export const craterEffect = () =>
  createSolidAnimation({ w: 152, h: 34, frameCount: 5, duration: 2.4, originY: 0.5 }, (light, solid, i) => {
    const cool = i / 4;
    fillLines(
      light,
      Array.from({ length: 13 }, (_, k): GlowLine => {
        const angle = (k / 13) * TAU + 0.2;
        const reach = 46 + hash2d(k, 3) * 28;
        return {
          path: jaggedPath(
            k * 11 + 5,
            [76 + Math.cos(angle) * 20, 17 + Math.sin(angle) * 4],
            [76 + Math.cos(angle) * reach, 17 + Math.sin(angle) * reach * 0.2],
            2,
            5,
          ),
          from: 1.1,
          to: 0.25,
          heat: 1.05 - cool * 0.72,
        };
      }),
      AMBER_STOPS,
      2.2,
    );
    solid.shape(40, 8, 112, 26, ROCK, (x, y) => {
      const d = Math.hypot((x - 76) / 34, (y - 17) / 8);
      return d < 1 ? 0.06 + Math.max(0, d - 0.6) * 0.5 + (y > 17 ? 0.08 : 0) : NaN;
    });
    solid.endPart(0, 0);
    for (let k = 0; k < 15; k++) {
      const angle = (k / 15) * TAU;
      const [x, y] = [76 + Math.cos(angle) * 35, 17 + Math.sin(angle) * 8];
      const size = 3 + hash2d(k, 8) * 2.4;
      solid
        .plate(
          [x - size, y + 1.4, x - size * 0.4, y - size * 0.7, x + size * 0.7, y - size * 0.5, x + size, y + 1.2],
          ROCK,
          1.2,
          Math.sin(angle) * -0.08,
        )
        .endPart(1, 1);
    }
    solid.outline(0.8);
    return 1 - cool * 0.15;
  });

/** Nhát bổ từ trên đỉnh đầu xuống sát đất: vệt dày, mép trong lởm chởm như đá bị xé. */
const CLEAVE = { w: 220, h: 160, x: 108, y: 98 };
export const axeCleaveEffect = () =>
  createPixelAnimation(
    { w: CLEAVE.w, h: CLEAVE.h, frameCount: 9, duration: 0.36, originX: CLEAVE.x / CLEAVE.w, originY: 148 / CLEAVE.h },
    (frame, i) => {
      const t = i / 8;
      const head = -2.5 + smooth(t * 2) * 3.05;
      const fade = 1 - smooth((t - 0.5) / 0.5);
      fillField(
        frame,
        (x, y) => {
          const [dx, dy] = [(x - CLEAVE.x) / 104, (y - CLEAVE.y) / 92];
          const distance = Math.hypot(dx, dy);
          const behind = head - Math.atan2(dy, dx);
          if (behind < 0 || behind > 2.7 || distance > 1) return 0;
          const jag = (hash2d(Math.floor(behind * 9), 4) - 0.5) * 0.12;
          const width =
            0.46 * Math.sin(Math.min(1, behind / 0.36) * 1.57) * (1 - behind / 2.7) + jag * (1 - behind / 2.7) + 0.02;
          const depth = 1 - distance;
          if (depth >= width) return 0;
          const streak = Math.abs(Math.sin(depth * 46)) > 0.94 ? 0.12 : 0;
          return (1.12 - (depth / width) * 0.8 + streak) * (1 - behind / 3.4) * fade;
        },
        AMBER_STOPS,
      );
    },
  );

/** Lưỡi rìu nhỏ vẽ gọn, xoay theo góc `turn`. */
function drawAxeHead(solid: Painter, x: number, y: number, size: number, turn: number, material: Tones) {
  const at = (d: number, n: number): Spot => [
    x + Math.cos(turn) * d - Math.sin(turn) * n,
    y + Math.sin(turn) * d + Math.cos(turn) * n,
  ];
  solid.capsule(...at(-size * 1.5, 0), size * 0.14, ...at(size * 0.5, 0), size * 0.16, ROCK).endPart(1, 1);
  const blade = [
    at(-0.3 * size, 0),
    at(-0.9 * size, 0.9 * size),
    at(0, 1.3 * size),
    at(0.9 * size, 0.9 * size),
    at(0.3 * size, 0),
  ];
  solid.plate(blade.flat(), material, size * 0.3, 0.14).endPart(1, 1);
  const back = [at(-0.25 * size, 0), at(-0.5 * size, -0.6 * size), at(0.5 * size, -0.6 * size), at(0.25 * size, 0)];
  solid.plate(back.flat(), material, size * 0.2, -0.1).endPart(1, 1);
}
/** Vòng rìu quét ngang quanh người thành con quay: hai vành sáng, bốn bóng rìu nối đuôi. */
export const axeWhirlEffect = () =>
  createSolidAnimation({ w: 168, h: 66, frameCount: 6, duration: 0.2, loop: true }, (light, solid, i) => {
    const head = (i / 6) * TAU;
    fillField(
      light,
      (x, y) => {
        const [dx, dy] = [(x - 84) / 80, (y - 33) / 28];
        const distance = Math.hypot(dx, dy);
        const behind = (((head - Math.atan2(dy, dx)) % Math.PI) + Math.PI) % Math.PI;
        const isFar = dy < 0 ? 0.74 : 1;
        const outer = 1 - Math.abs(distance - 0.86) / 0.14;
        const inner = (1 - Math.abs(distance - 0.58) / 0.07) * 0.7;
        const ring = Math.max(outer, inner);
        return ring > 0 ? ring ** 0.7 * (1.12 - behind / 2.9) * isFar : 0;
      },
      AMBER_STOPS,
    );
    for (const k of [1, 0]) {
      const angle = head + k * Math.PI;
      const isNear = Math.sin(angle) > 0;
      drawAxeHead(
        solid,
        84 + Math.cos(angle) * 66,
        33 + Math.sin(angle) * 23,
        isNear ? 9 : 7,
        angle + Math.PI / 2,
        LAVA,
      );
    }
    solid.outline(0.7);
  });

/** Cây rìu linh khí khổng lồ, một khung dựng đứng, điểm đặt ở cuối cán để nơi gọi tự bổ xuống. */
const GIANT = { w: 84, h: 124 };
export const giantAxeEffect = () =>
  createSolidAnimation(
    { w: GIANT.w, h: GIANT.h, frameCount: 1, duration: 1, loop: true, originX: 32 / GIANT.w, originY: 118 / GIANT.h },
    (_, solid) => {
      solid.capsule(32, 118, 2, 32, 12, 2.4, ROCK).endPart(1, 1);
      for (let y = 60; y < 112; y += 5) {
        solid.stroke(
          [
            [29.4, y],
            [34.6, y - 2.6],
          ],
          0.6,
          0.6,
          LAVA,
          () => 0.5,
        );
      }
      solid.endPart(0, 0);
      solid.plate([32, 22, 48, 6, 66, 2, 78, 14, 81, 34, 78, 54, 66, 65, 48, 61, 32, 46], LAVA, 7, 0.02).endPart(1, 1);
      solid.plate([36, 26, 50, 16, 62, 16, 68, 34, 62, 52, 50, 51, 36, 42], ROCK, 3, 0.02).endPart(1, 1);
      solid
        .stroke(
          [
            [44, 34],
            [54, 24],
            [60, 34],
            [54, 44],
            [44, 34],
          ],
          1,
          1,
          LAVA,
          () => 0.7,
        )
        .endPart(1, 0);
      solid.plate([32, 24, 20, 14, 10, 22, 14, 34, 10, 46, 20, 54, 32, 44], LAVA, 4, -0.12).endPart(1, 1);
      solid.ellipse(32, 34, 6, 6, LAVA, 0, 0.1).endPart(1, 1);
      solid.outline(0.8);
      return 0.9;
    },
  );
/** Trời nứt đôi: khe tối mép rực lửa chạy từ trời xuống đất, há ra rồi khép lại. */
const SPLIT = { w: 64, h: 236 };
export const skySplitEffect = () =>
  createPixelAnimation({ w: SPLIT.w, h: SPLIT.h, frameCount: 7, duration: 0.5, originY: 1 }, (frame, i) => {
    const t = i / 6;
    const open = Math.sin(Math.PI * clamp01(t * 0.92 + 0.12));
    const middle = jaggedPath(77, [32, 0], [32, SPLIT.h], 7, 15);
    const centerAt = (y: number) => {
      const along = Math.min(14.999, (y / SPLIT.h) * 15);
      const k = Math.floor(along);
      return middle[k][0] + (middle[k + 1][0] - middle[k][0]) * (along - k);
    };
    fillField(
      frame,
      (x, y) => {
        const half = (3 + 11 * Math.sin((y / SPLIT.h) * Math.PI * 0.86 + 0.24)) * open + 0.3;
        const d = Math.abs(x - centerAt(y)) - half * (0.86 + hash2d(Math.floor(y / 7), x > 32 ? 1 : 2) * 0.3);
        return d < -1.4 ? 2 : 1.08 - Math.abs(d) / (2.6 * open + 0.4);
      },
      [[1.5, rgb('#160a1c', 0.86)], ...AMBER_STOPS],
    );
  });

/** Mảnh đá bay quanh người khi vận Huyền Thiết Thân: có mạch sắt nung đỏ. */
export const orbitingRockEffect = () =>
  createSolidAnimation({ w: 18, h: 22, frameCount: 1, duration: 1, loop: true }, (_, solid) => {
    solid.plate([4, 8, 9, 2, 14, 6, 15, 14, 10, 20, 4, 15], tones('#30343c', '#7c8490', '#dce4ec'), 3).endPart(1, 1);
    solid.stroke(
      [
        [8, 4],
        [9.6, 9],
        [7.4, 13],
        [10, 18],
      ],
      0.6,
      0.4,
      LAVA,
      () => 0.6,
    );
    solid
      .stroke(
        [
          [9.6, 9],
          [13, 11],
        ],
        0.5,
        0.3,
        LAVA,
        () => 0.6,
      )
      .endPart(0, 0);
    solid.outline();
  });

/** Ba ngôi sao lượn vòng trên đầu kẻ bị choáng. */
const STAR = tones('#b06c1c', '#ffcc48', '#fff8d0');
export const dizzyStarsEffect = () =>
  createSolidAnimation({ w: 44, h: 22, frameCount: 10, duration: 0.8, loop: true }, (_, solid, i) => {
    const angles = [0, 1, 2].map(k => ((i / 10 + k) / 3) * TAU).sort((a, b) => Math.sin(a) - Math.sin(b));
    for (const angle of angles) {
      const near = 0.5 + Math.sin(angle) * 0.5;
      const [x, y] = [22 + Math.cos(angle) * 16, 11 + Math.sin(angle) * 5];
      const size = 2.6 + near * 1.8;
      const points = Array.from({ length: 10 }, (_, k): Spot => {
        const turn = (k / 10) * TAU - TAU / 4;
        const reach = k % 2 ? size * 0.46 : size;
        return [x + Math.cos(turn) * reach, y + Math.sin(turn) * reach];
      });
      solid.plate(points.flat(), STAR, 0.9, near * 0.14 - 0.1).endPart(1, 1);
    }
    solid.outline();
  });
