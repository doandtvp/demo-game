/** Kiếm khí và phi kiếm của Kiếm Tu: nét thẳng, lam bạc. Kiếm cổ trong hang cũng ở đây. */
import { ramp, rgb } from '../drawing/colors';
import { ditherAt } from '../drawing/dither';
import { hash2d, noise, smooth } from '../drawing/math';
import { ART_DENSITY } from '../drawing/painter';
import { WHITE } from '../drawing/palette';
import { NEUTRAL_STOPS, paintField } from './color-field';
import type { ColorStops } from './color-field';
import { createAnimation, createPixelAnimation, createSolidAnimation } from './effect-animation';
import { drawBlade } from './effect-shapes';
import { drawSword, GOLDEN_SWORD, SPIRIT_SWORD } from './sword-shape';

const DOWN = Math.PI / 2;

/** Kiếm khí: lõi trắng, thân lam, rìa chàm. */
export const SWORD_STOPS: ColorStops = [
  [0.88, WHITE],
  [0.66, rgb('#dcf5ff')],
  [0.46, rgb('#8ad8ff', 0.96)],
  [0.28, rgb('#3f98e8', 0.88)],
  [0.14, rgb('#2a5cc4', 0.62)],
  [0.05, rgb('#203e98', 0.3)],
];

/**
 * Kiếm khí: một vách kiếm quang cao và mỏng, gần như dựng đứng, hai đầu tan vào không khí chứ không nhọn.
 * Phía sau có hai lớp dư ảnh mảnh và những sợi khí kéo thẳng.
 */
export const swordWaveEffect = () =>
  createPixelAnimation({ w: 96, h: 112, frameCount: 12, duration: 0.4, loop: true }, (frame, i) => {
    const t = i / 12;
    paintField(
      frame,
      (x, y) => {
        const v = (y - 56) / 53;
        const room = 1 - v * v;
        if (room <= 0) return 0;
        const behind = 86 - v * v * 17 - x;
        if (behind < -0.6) return 0;
        // càng về hai đầu càng rách, nên không thành mũi nhọn
        const isTorn = noise(y * 0.42, behind * 0.12 - t * 6, 1 << 20, 6) < (1 - room) * 1.05 - 0.22;
        const thickness = 0.8 + 8.4 * room ** 0.7;
        const across = behind / thickness;
        const blade = across < 1 && !isTorn ? (1.08 - across * 0.78) * Math.min(1, 0.5 + room) : 0;
        let echo = 0;
        for (const [gap, strength] of [
          [13, 0.5],
          [22, 0.34],
        ]) {
          const width = 1.5 * room;
          const distance = Math.abs(behind - gap * (0.62 + room * 0.38));
          const isBroken = noise(y * 0.3 + gap, t * 4, 1 << 20, 4) < 0.34;
          echo = Math.max(echo, distance < width && !isBroken ? strength * (1.1 - distance / width) * room : 0);
        }
        const row = Math.floor(y * 1.3);
        const length = 14 + 58 * room * hash2d(row, 5);
        const streak = hash2d(row, 9) > 0.56 && across > 0.6 ? 1 - behind / length : 0;
        const flicker = 0.5 + 0.5 * Math.sin((behind * 0.11 - t + hash2d(row, 3)) * Math.PI * 2);
        return Math.max(blade, echo, streak * room * (0.16 + flicker * 0.26));
      },
      SWORD_STOPS,
      ART_DENSITY,
    );
  });

/** Nhát đâm: một tia sáng thẳng băng phóng ra trước, khí rẽ thành hai cánh dọc theo tia. Điểm đặt là tay cầm. */
export const swordThrustEffect = () =>
  createPixelAnimation({ w: 118, h: 36, frameCount: 12, duration: 0.26, originX: 0.06 }, (frame, i) => {
    const t = i / 11;
    const reach = smooth(t * 3.4) * 108;
    const leave = smooth((t - 0.32) / 0.68);
    paintField(
      frame,
      (x, y) => {
        const along = x - 7;
        if (along < 0 || along > reach) return 0;
        const u = along / 108;
        const aside = Math.abs(y - 18);
        // thân tia: dày ở giữa, thon hẳn về mũi, tan dần từ chuôi ra mũi
        const half = 3.6 * (1 - leave) * Math.min(1, u * 5) * (1 - u) ** 0.55 + 0.35;
        const body = u > leave * 0.86 ? 1.12 - aside / half : 0;
        // hai cánh khí rẽ ra phía sau
        const wing = [0.34, 0.58].reduce((most, at) => {
          const back = at - u;
          const spread = 2.4 + back * 58 * (0.5 + t);
          const near = back > 0 && back < 0.2 ? 0.78 - Math.abs(aside - spread) / 1.5 - back * 2.2 : 0;
          return Math.max(most, near * (1 - leave));
        }, 0);
        return Math.max(body, wing);
      },
      SWORD_STOPS,
      ART_DENSITY,
    );
  });

/** Vệt chém rộng đi cùng nhát đánh. Không màu, nơi gọi tự nhuốm. */
export const swordSweepEffect = () =>
  createPixelAnimation({ w: 104, h: 84, frameCount: 12, duration: 0.26 }, (frame, i) => {
    const t = i / 11;
    const head = -2.3 + smooth(t * 1.35) * 3.7;
    const age = smooth((t - 0.42) / 0.58);
    paintField(
      frame,
      (x, y) => {
        const dx = (x - 40) / 60;
        const dy = (y - 42) / 40;
        const radius = Math.hypot(dx, dy);
        const angle = Math.atan2(dy, dx);
        const behind = head - angle;
        const span = 2.6 * (1 - age * 0.35);
        if (behind < 0 || behind > span || radius > 1) return 0;
        const along = behind / span;
        const width =
          (0.36 * Math.sin(Math.min(1, behind / 0.45) * 1.57) * (1 - along) ** 1.2 + 0.012) * (1 - age * 0.6);
        const depth = (1 - radius) / width;
        if (depth > 1 || noise(radius * 26, angle * 1.6 + 5) < age * 0.7 + along * 0.18 - 0.1) return 0;
        return 1.02 - depth * 0.78 - along * 0.26 - (depth > 0.7 ? ditherAt(x * 2, y * 2) * 0.14 : 0);
      },
      NEUTRAL_STOPS,
      ART_DENSITY,
    );
  });

/** Kiếm rơi từ trời: vệt sáng dài thẳng băng nối lên trên. Điểm đặt là mũi kiếm. */
export const spiritSwordEffect = () =>
  createSolidAnimation(
    { w: 26, h: 140, frameCount: 6, duration: 0.18, loop: true, originY: 138 / 140 },
    (light, solid, i) => {
      const t = i / 6;
      paintField(
        light,
        (x, y) => {
          if (y > 118) return 0;
          const rise = y / 118;
          const aside = Math.abs(x - 13);
          const core = 1 - aside / (0.8 + rise * 2.6);
          const line = hash2d(Math.floor(x * 2), 4) > 0.55 ? 0.34 * (1 - aside / 9) : 0;
          return Math.max(core * (0.2 + rise * 0.75), line * rise ** 2 * (0.6 + 0.4 * Math.sin((rise * 3 + t) * 6.28)));
        },
        SWORD_STOPS,
        ART_DENSITY,
      );
      drawSword(solid, { tipX: 13, tipY: 138, angle: DOWN, length: 63, width: 2.6 }, SPIRIT_SWORD);
      solid.outline(0.5);
    },
  );

/** Kiếm đã cắm xuống đất: đứng rung một nhịp rồi rã thành hạt sáng bay lên. Điểm đặt là mặt đất. */
export const plantedSwordEffect = () =>
  createSolidAnimation({ w: 40, h: 72, frameCount: 14, duration: 0.7, originY: 66 / 72 }, (light, solid, i) => {
    const t = i / 13;
    const sway = Math.sin(t * 40) * 0.05 * Math.max(0, 1 - t * 4);
    const isLeaving = smooth((t - 0.5) / 0.4);
    const tip = { tipX: 20 + Math.sin(sway) * 40, tipY: 74, angle: DOWN + sway, length: 63, width: 2.6 };
    drawSword(solid, tip, SPIRIT_SWORD);
    solid.outline(0.5);
    drawRisingMotes(light.pixels, light.w, isLeaving, { centerX: 20, bottom: 64, height: 50 });
    // phần chìm dưới đất
    solid.erase((x, y) => y > 66 || hash2d(Math.floor(x * 1.2), Math.floor(y * 1.2)) < isLeaving);
  });

interface MoteField {
  centerX: number;
  bottom: number;
  height: number;
}
/** Hạt sáng rời khỏi lưỡi kiếm bay lên, `t` là đã tan bao nhiêu phần. */
function drawRisingMotes(pixels: Uint32Array, w: number, t: number, { centerX, bottom, height }: MoteField) {
  if (t <= 0) return;
  for (let mote = 0; mote < 16; mote++) {
    const x = centerX + (hash2d(mote, 2) - 0.5) * (6 + t * 16);
    const y = bottom - hash2d(mote, 6) * height - t * (6 + hash2d(mote, 8) * 14);
    const size = hash2d(mote, 11) > 0.6 && t < 0.7 ? 2 : 1;
    const color = rgb(mote % 3 ? '#bdeaff' : '#ffffff', 1 - t * 0.7);
    for (let dy = 0; dy < size; dy++) {
      for (let dx = 0; dx < size; dx++) {
        const px = Math.round(x * ART_DENSITY) + dx;
        const py = Math.round(y * ART_DENSITY) + dy;
        if (px >= 0 && px < w && py >= 0) {
          pixels[py * w + px] = color;
        }
      }
    }
  }
}

/** Kiếm nhỏ của kiếm trận hộ thân và của quạt kiếm sau lưng. */
export const orbitingSwordEffect = () =>
  createSolidAnimation({ w: 18, h: 44, frameCount: 1, duration: 1, loop: true }, (_, solid) => {
    drawSword(solid, { tipX: 9, tipY: 42, angle: DOWN, length: 39, width: 2 }, SPIRIT_SWORD);
    solid.outline(0.6);
  });

/** Tiểu kiếm vàng quây quanh kim đan, và mọc lên từ đất nứt. */
export const goldenDaggerEffect = () =>
  createSolidAnimation({ w: 18, h: 44, frameCount: 1, duration: 1, loop: true }, (_, solid) => {
    drawSword(solid, { tipX: 9, tipY: 42, angle: DOWN, length: 39, width: 2.1 }, GOLDEN_SWORD);
    solid.outline(0.6);
  });

/** Phi kiếm bay ngang, sau chuôi là vệt sáng thẳng. */
export const flyingSwordEffect = () =>
  createSolidAnimation({ w: 96, h: 22, frameCount: 8, duration: 0.24, loop: true }, (light, solid, i) => {
    const t = i / 8;
    paintField(
      light,
      (x, y) => {
        if (x > 58) return 0;
        const rise = x / 58;
        const aside = Math.abs(y - 11);
        const core = (1 - aside / (0.6 + rise * 2.4)) * (0.12 + rise * 0.72);
        const line = hash2d(Math.floor(y * 2), 6) > 0.5 ? 0.3 * (1 - aside / 7) : 0;
        return Math.max(core, line * rise * (0.6 + 0.4 * Math.sin((rise * 2 - t) * 6.28)));
      },
      SWORD_STOPS,
      ART_DENSITY,
    );
    drawSword(solid, { tipX: 95, tipY: 11, angle: 0, length: 50, width: 2.4 }, SPIRIT_SWORD);
    solid.outline(0.6);
  });

/** Thanh kiếm lớn đứng cắm trong đất, trấn giữa Kiếm Vực và khép lại mưa kiếm. Điểm đặt là mặt đất. */
export const greatSwordEffect = () =>
  createSolidAnimation({ w: 64, h: 148, frameCount: 1, duration: 1, loop: true, originY: 142 / 148 }, (_, solid) => {
    drawSword(solid, { tipX: 32, tipY: 160, angle: DOWN, length: 152, width: 5.6 }, SPIRIT_SWORD);
    solid.outline(0.7);
    solid.erase((_, y) => y > 142);
  });

/** Thanh kiếm kim đan hóa thành: cao hơn cả màn hình đứng cạnh người. Điểm đặt là mặt đất. */
export const goldenSwordEffect = () =>
  createSolidAnimation({ w: 96, h: 246, frameCount: 1, duration: 1, loop: true, originY: 238 / 246 }, (_, solid) => {
    drawSword(solid, { tipX: 48, tipY: 262, angle: DOWN, length: 254, width: 8.6 }, GOLDEN_SWORD);
    solid.outline(0.7);
    solid.erase((_, y) => y > 238);
  });
export const GOLDEN_STOPS: ColorStops = [
  [0.86, rgb('#fffdf0')],
  [0.64, rgb('#fff0b0')],
  [0.44, rgb('#ffd05c', 0.96)],
  [0.27, rgb('#f0962c', 0.86)],
  [0.13, rgb('#f0a848', 0.5)],
  [0.05, rgb('#f8c878', 0.22)],
];

/** Kiếm cổ rơi từ trần hang. */
export const fallingSwordEffect = () =>
  createAnimation({ w: 44, h: 150, frameCount: 12, duration: 0.5, originY: 146 / 150 }, (raster, i) => {
    const t = i / 11;
    const y = i < 4 ? 146 - (3 - i) * 44 : 146;
    if (i < 5) {
      for (let k = -5; k <= 5; k++) {
        raster.line(22 + k, 0, 22 + k, Math.max(0, y - 60), rgb('#a8fff4', 0.4 * (1 - Math.abs(k) / 6)));
      }
    }
    const a = t > 0.7 ? 1 - (t - 0.7) / 0.3 : 1;
    drawBlade(raster, 22, y, 62, 4.6, ramp('#2a7c90', '#8ae8e4', '#f0ffff'), a);
    if (i >= 3) {
      for (let k = 0; k < 12; k++) {
        const g = -0.1 - hash2d(k, 3) * 2.9;
        const l = 26 * (t - 0.2) * (0.5 + hash2d(k, 4));
        raster.box(22 + Math.cos(g) * l, 146 + Math.sin(g) * l, 2, 2, rgb(k % 2 ? '#c8fff4' : '#6c98a4', 1 - t));
      }
    }
  });
