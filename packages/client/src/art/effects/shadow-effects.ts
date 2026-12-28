/** Hình chiêu của Ảnh Tu: lưỡi nguyệt nha bay, vòng trăng, vũng bóng, xích trồi từ đất và bóng Vô Thường. */
import { drawLinks } from '../drawing/chain';
import { ramp, rgb, withAlpha } from '../drawing/colors';
import type { Ramp } from '../drawing/colors';
import { drawCrescentBlade } from '../drawing/crescent-blade';
import type { CrescentColors } from '../drawing/crescent-blade';
import { clamp01, hash2d, lerp, noise, smooth, TAU } from '../drawing/math';
import type { Point } from '../drawing/math';
import type { Raster } from '../drawing/raster';
import { paintField } from './color-field';
import { createAnimation } from './effect-animation';

const SHADE_STOPS = [
  [0.84, rgb('#f8f0ff')],
  [0.62, rgb('#d2b0ff')],
  [0.42, rgb('#9460ec', 0.95)],
  [0.24, rgb('#4c2c9c', 0.85)],
  [0.12, rgb('#22123e', 0.62)],
] as const;
/** Bóng dưới đất thì ngược lại: càng đặc càng tối, chỉ mép là sáng. */
const POOL_STOPS = [
  [0.4, rgb('#140a26', 0.92)],
  [0.24, rgb('#2e1a5c', 0.9)],
  [0.12, rgb('#a070f0', 0.9)],
  [0.04, rgb('#5a34a8', 0.4)],
] as const;
const SHADE_CHAIN: Ramp = ramp('#3a2c5c', '#a890d8', '#f4ecff');
const FLYING_CRESCENT: CrescentColors = {
  edge: rgb('#ffffff'),
  steel: rgb('#5a3c9c'),
  ridge: rgb('#d8c4ff'),
  frame: rgb('#8878b0'),
};
const MOON_BLADE: Ramp = ramp('#7a54c8', '#d8c4ff', '#ffffff');

/** Trăng khuyết lưng quay về phía `angle`, dày nhất ở giữa, nhọn hai đầu. */
function drawCrescent(raster: Raster, center: Point, angle: number, radius: number, thickness: number, colors: Ramp) {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const outer: number[] = [];
  const inner: number[] = [];
  for (let i = 0; i <= 12; i++) {
    const across = (i / 6 - 1) * 0.96;
    const along = Math.sqrt(1 - across * across) * radius;
    const hollow = along - thickness * (1 - across * across);
    outer.push(center.x + cos * along - sin * across * radius, center.y + sin * along + cos * across * radius);
    inner.unshift(center.x + cos * hollow - sin * across * radius, center.y + sin * hollow + cos * across * radius);
  }
  raster.beginPart().polygon([...outer, ...inner], colors, 1.4);
}

/** Lưỡi nguyệt nha lao mũi về bên phải ở đầu sợi xích, kéo theo hai vệt sáng ở hai sừng. */
export const hookBladeEffect = () =>
  createAnimation({ w: 46, h: 30, frameCount: 4, duration: 0.12, loop: true, originX: 30 / 46 }, (raster, i) => {
    paintField(
      raster,
      (x, y) => {
        const behind = (32 - x) / 32;
        if (behind < 0) return 0;
        const beside = Math.abs(Math.abs(y - 15) - 9 + behind * 4);
        return (0.8 - behind * 0.8) * (1 - beside / 3.4) + (noise(x * 0.3 + i * 2.1, y * 0.5) - 0.5) * 0.24;
      },
      SHADE_STOPS,
    );
    drawCrescentBlade(raster, (along, across = 0) => [30 + along * 1.3, 15 + across * 1.3], FLYING_CRESCENT);
  });

/** Hai kiểu mắt xích, mỗi khung một kiểu; xếp dọc đường bay thành dây. */
export const chainLinkEffect = () =>
  createAnimation({ w: 11, h: 7, frameCount: 2, duration: 1, loop: true }, (raster, i) => {
    if (i) {
      raster.line(1, 3, 9, 3, SHADE_CHAIN[1]).line(2, 2, 8, 2, SHADE_CHAIN[2]).line(2, 4, 8, 4, SHADE_CHAIN[0]);
    } else {
      raster
        .line(2, 1, 8, 1, SHADE_CHAIN[2])
        .line(1, 2, 1, 4, SHADE_CHAIN[1])
        .line(9, 2, 9, 4, SHADE_CHAIN[1])
        .line(2, 5, 8, 5, SHADE_CHAIN[0]);
    }
  });

/** Hai lưỡi đuổi nhau quanh người, nhìn nghiêng nên thành hình bầu dục. */
export const moonWhirlEffect = () =>
  createAnimation({ w: 172, h: 78, frameCount: 10, duration: 0.26, loop: true }, (raster, i) => {
    const head = (i / 10) * Math.PI;
    const [centerX, centerY] = [86, 39];
    paintField(
      raster,
      (x, y) => {
        const dx = (x - centerX) / 84;
        const dy = (y - centerY) / 36;
        const depth = 1 - Math.hypot(dx, dy);
        const behind = (((head - Math.atan2(dy, dx)) % Math.PI) + Math.PI) % Math.PI;
        if (depth < 0) return 0;
        const width = 0.36 * Math.sin(Math.min(1, behind / 0.4) * 1.57) * (1 - behind / 3.2) + 0.015;
        const nearness = 0.87 + 0.15 * dy;
        return depth < width ? (1.08 - (depth / width) * 0.76) * (1 - behind / 4) * nearness : 0;
      },
      SHADE_STOPS,
    );
  });

/** Vũng bóng loang ra trên đất, bóng dâng thành từng dải rồi tan. */
export const shadePoolEffect = () =>
  createAnimation({ w: 76, h: 88, frameCount: 12, duration: 0.5, originY: 78 / 88 }, (raster, i) => {
    const t = i / 11;
    const open = Math.sin(Math.PI * Math.min(1, t * 0.9 + 0.12)) ** 0.6;
    const groundY = 78;
    paintField(
      raster,
      (x, y) => {
        const pool = 0.5 * (1 - Math.hypot((x - 38) / (35 * open), (y - groundY) / (8 * open)));
        let wisp = 0;
        for (let k = 0; k < 5; k++) {
          const height = (34 + hash2d(k, 4) * 32) * smooth(t * 1.7);
          const up = (groundY - y) / height;
          if (up < 0 || up > 1) continue;
          const sway = Math.sin(y * 0.11 + t * 7 + k * 1.9) * 4 * up;
          const middle = 38 + (k - 2) * 11 * (1 - up * 0.35) + sway;
          const width = 7.5 * (1 - up) ** 0.7 * (1.15 - t);
          wisp = Math.max(wisp, (1 - Math.abs(x - middle) / width) * 0.62 * (1 - smooth((t - 0.55) / 0.45)));
        }
        return Math.max(pool, wisp + (noise(x * 0.2, y * 0.14 + t * 6) - 0.5) * 0.3 * (wisp > 0 ? 1 : 0));
      },
      POOL_STOPS,
    );
  });

/** Bốn sợi xích bật khỏi đất, vắt qua đầu cả nhóm rồi siết xuống. */
export const shadowChainsEffect = () =>
  createAnimation({ w: 190, h: 100, frameCount: 14, duration: 0.55, originY: 88 / 100 }, (raster, i) => {
    const t = i / 13;
    const groundY = 88;
    const alpha = 1 - smooth((t - 0.72) / 0.28);
    const open = smooth(t * 3) * (1 - 0.5 * smooth((t - 0.6) / 0.4));
    paintField(
      raster,
      (x, y) =>
        0.5 * alpha * (1.05 - Math.hypot((x - 95) / (92 * open + 1), (y - groundY) / (9 * open + 1))) +
        (noise(x * 0.12, y * 0.3 + t * 3) - 0.5) * 0.12,
      POOL_STOPS,
    );
    const grown = smooth(t * 2.4);
    const tighten = smooth((t - 0.45) / 0.35);
    const colors: Ramp = [
      withAlpha(SHADE_CHAIN[0], alpha),
      withAlpha(SHADE_CHAIN[1], alpha),
      withAlpha(SHADE_CHAIN[2], alpha),
    ];
    for (const [fromX, toX, height] of [
      [10, 118, 118],
      [180, 72, 118],
      [40, 164, 150],
      [150, 26, 150],
    ]) {
      const peak = groundY - height * (1 - tighten * 0.62);
      const pointAt = (u: number) => {
        const along = u * grown;
        const rest = 1 - along;
        return {
          x: rest * fromX + along * toX,
          y: rest * rest * groundY + 2 * rest * along * peak + along * along * groundY,
        };
      };
      const count = Math.round(((Math.abs(toX - fromX) + height * 0.7) / 6.4) * grown);
      drawLinks(raster, pointAt, count, colors);
      if (grown < 1) {
        const tip = pointAt(1);
        const before = pointAt(0.94);
        drawCrescent(raster, tip, Math.atan2(tip.y - before.y, tip.x - before.x), 7, 4, MOON_BLADE);
      }
    }
  });

/** Hai sợi xích quấn chéo thân con quái, dưới chân là vũng bóng giữ chặt. */
export const chainBindEffect = () =>
  createAnimation({ w: 60, h: 52, frameCount: 12, duration: 1.2, loop: true, originY: 46 / 52 }, (raster, i) => {
    const t = i / 12;
    paintField(raster, (x, y) => 0.42 * (1 - Math.hypot((x - 30) / 29, (y - 45) / 6)), POOL_STOPS);
    const strain = Math.sin(t * TAU) * 1.2;
    for (const side of [-1, 1]) {
      // từ vai bên này vắt qua bụng xuống chân bên kia rồi cắm vào vũng bóng
      const pointAt = (u: number) => ({
        x: 30 + side * (24 - u * 46),
        y: 6 + u * 39 + Math.sin(Math.PI * u) * (3 + strain * side),
      });
      drawLinks(raster, pointAt, 13, SHADE_CHAIN);
    }
  });

const GHOST_ROBE: Ramp = [rgb('#1c1038', 0.9), rgb('#3c2670', 0.88), rgb('#8a68d8', 0.9)];
const GHOST_HAT: Ramp = [rgb('#b8a8dc', 0.95), rgb('#f0e8ff', 0.95), rgb('#ffffff', 0.95)];
const GHOST_FACE: Ramp = [rgb('#c8b8e8'), rgb('#ece4fc'), rgb('#ffffff')];
/** Khung cuối của phần hiện hình; từ khung sau trở đi là nhát gặt. */
export const REAPER_RISEN_FRAME = 8;
const REAPER_FRAMES = 18;
/** Chỗ hai bàn tay cầm cán, cũng là tâm của nhát gặt. */
const SCYTHE_PIVOT: Point = { x: 92, y: 128 };

/** Bóng Vô Thường: mũ cao, áo rủ tan thành khói, hai tay cầm lưỡi hái lớn. */
export const reaperEffect = () =>
  createAnimation(
    { w: 224, h: 218, frameCount: REAPER_FRAMES, duration: 0.95, originX: 92 / 224, originY: 204 / 218 },
    (raster, i) => {
      const isRising = i < REAPER_RISEN_FRAME;
      const swing = isRising ? 0 : (i - REAPER_RISEN_FRAME) / (REAPER_FRAMES - 1 - REAPER_RISEN_FRAME);
      const angle = isRising
        ? lerp(-1.7, -2.35, smooth(i / (REAPER_RISEN_FRAME - 1)))
        : lerp(-2.35, 0.62, smooth(swing * 2.1));
      drawGhost(raster, angle);
      dissolveHem(raster, i);
      drawScythe(raster, angle);
      dissolve(raster, isRising ? smooth((i + 1.5) / 5) : 1 - smooth((swing - 0.5) / 0.5), i);
      if (!isRising) {
        paintReapArc(raster, angle, 1 - smooth((swing - 0.42) / 0.58));
      }
    },
  );

function drawGhost(raster: Raster, angle: number) {
  const lean = Math.cos(angle) * 5;
  const [headX, headY] = [70 + lean, 90];
  raster
    .beginPart()
    .polygon([headX - 12, 104, headX + 14, 104, 96, 136, 104, 176, 100, 202, 34, 202, 36, 168, 46, 132], GHOST_ROBE, 4);
  for (const x of [52, 66, 80]) {
    raster.line(x, 144, x - 4, 200, GHOST_ROBE[0], 2);
  }
  raster.beginPart().ellipse(headX, headY, 11, 12, GHOST_FACE);
  // tóc xõa hai bên mặt
  raster
    .beginPart()
    .capsule(headX - 9, headY - 6, 4, headX - 13, headY + 24, 2, GHOST_ROBE)
    .capsule(headX + 10, headY - 5, 2.4, headX + 12, headY + 18, 1.4, GHOST_ROBE);
  raster.beginPart().polygon([headX - 13, 81, headX + 13, 81, headX + 9, 40, headX - 8, 40], GHOST_HAT, 3);
  raster.box(headX - 13, 78, 27, 4, rgb('#5a38a8')).line(headX + 1, 48, headX + 1, 70, rgb('#5a38a8'), 3);
  raster
    .box(headX + 1, headY - 1, 3, 2, rgb('#d02858'))
    .box(headX + 7, headY - 1, 3, 2, rgb('#d02858'))
    .box(headX + 4, headY + 7, 3, 13, rgb('#d83058'))
    .line(headX + 4, headY + 7, headX + 4, headY + 19, rgb('#ff8098'));
  const [handX, handY] = [SCYTHE_PIVOT.x, SCYTHE_PIVOT.y];
  const [backX, backY] = [handX - Math.cos(angle) * 22, handY - Math.sin(angle) * 22];
  raster
    .beginPart()
    .capsule(headX - 8, 110, 7, backX, backY, 5, GHOST_ROBE)
    .capsule(headX + 10, 110, 7, handX, handY, 5.4, GHOST_ROBE);
  raster.beginPart().ellipse(backX, backY, 3, 3, GHOST_FACE).ellipse(handX, handY, 3, 3, GHOST_FACE);
}

function drawScythe(raster: Raster, angle: number) {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const at = (along: number, across: number): [number, number] => [
    SCYTHE_PIVOT.x + cos * along - sin * across,
    SCYTHE_PIVOT.y + sin * along + cos * across,
  ];
  raster.beginPart().capsule(...at(-38, 0), 2, ...at(84, 0), 2, ramp('#2a1a40', '#6a4a90', '#b898e0'));
  raster
    .beginPart()
    .polygon(
      [
        ...at(76, -6),
        ...at(90, -4),
        ...at(96, 10),
        ...at(93, 28),
        ...at(82, 46),
        ...at(64, 60),
        ...at(78, 42),
        ...at(84, 24),
        ...at(82, 10),
        ...at(76, 4),
      ],
      MOON_BLADE,
      3,
    );
  raster.line(...at(66, 58), ...at(79, 41), rgb('#ffffff'), 2).line(...at(79, 41), ...at(84, 24), rgb('#ffffff'), 2);
  raster.beginPart().ellipse(...at(80, 0), 4.4, 4.4, ramp('#5a38a8', '#a070f0', '#f0e0ff'));
}

/** Xóa những điểm mà `isGone` chọn, theo hạt nhiễu tại chỗ đó. */
function erode(raster: Raster, seed: number, isGone: (grain: number, y: number) => boolean) {
  for (let y = 0; y < raster.h; y++) {
    for (let x = 0; x < raster.w; x++) {
      if (isGone(noise(x * 0.13, y * 0.13 - seed * 0.4), y)) {
        raster.pixels[y * raster.w + x] = 0;
      }
    }
  }
}
/** Gấu áo rách ra thành khói. */
const dissolveHem = (raster: Raster, seed: number) =>
  erode(raster, seed, (grain, y) => grain < clamp01((y - 148) / 56) * 0.9);
/** Cả hình tan hoặc tụ lại; `strength` là phần còn thấy được. */
const dissolve = (raster: Raster, strength: number, seed: number) =>
  erode(raster, seed, grain => grain > strength * 1.25);

function paintReapArc(raster: Raster, head: number, strength: number) {
  const { x: centerX, y: centerY } = SCYTHE_PIVOT;
  const drawn = raster.pixels.slice();
  paintField(
    raster,
    (x, y) => {
      const depth = 1 - Math.hypot(x - centerX, y - centerY) / 128;
      const behind = head + 0.1 - Math.atan2(y - centerY, x - centerX);
      if (depth < 0 || behind < 0 || behind > 2.4) return 0;
      const width = 0.42 * Math.sin(Math.min(1, behind / 0.45) * 1.57) * (1 - behind / 2.4) + 0.01;
      const grain = 0.94 + noise(x * 0.09, y * 0.09) * 0.12;
      return depth < width ? (1.08 - (depth / width) * 0.78) * (1 - behind / 3.4) * strength * grain : 0;
    },
    SHADE_STOPS,
  );
  // vệt gặt nằm sau thân bóng nhưng trước khoảng trống
  for (let i = 0; i < drawn.length; i++) {
    if (drawn[i]) {
      raster.pixels[i] = drawn[i];
    }
  }
}
