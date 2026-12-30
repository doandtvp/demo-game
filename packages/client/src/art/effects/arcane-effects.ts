/** Trận pháp, khiên khí, cổng dịch chuyển và các vầng sáng. */
import { ramp, rgb, withAlpha } from '../drawing/colors';
import { ditherAt } from '../drawing/dither';
import { hash2d, noise, smooth, TAU } from '../drawing/math';
import { WHITE } from '../drawing/palette';
import { ART_DENSITY } from '../drawing/painter';
import { paintField, VIOLET_STOPS } from './color-field';
import { createAnimation, createPixelAnimation } from './effect-animation';

export const spiritOrbEffect = () =>
  createAnimation({ w: 34, h: 30, frameCount: 10, duration: 0.4, loop: true }, (raster, i) => {
    const t = i / 10;
    paintField(
      raster,
      (x, y) => {
        const dx = x - 21;
        const dy = y - 15;
        const d = Math.hypot(dx * (dx > 0 ? 1 : 0.6), dy);
        return 1.12 - d / 8.4 + (noise(x * 0.24 + t * 5, y * 0.28, 5) - 0.5) * 0.5 * (dx < 0 ? 1.3 : 0.6);
      },
      VIOLET_STOPS,
    );
    for (let k = 0; k < 3; k++) {
      const a = t * TAU + k * 2.094;
      raster.dot(21 + Math.cos(a) * 9, 15 + Math.sin(a) * 5, WHITE);
    }
  });

/** Trận pháp nằm trên mặt đất, xoay liền mạch nhờ hoa văn đối xứng tám hướng. */
export const runeCircleEffect = () =>
  createAnimation({ w: 120, h: 40, frameCount: 16, duration: 0.9, loop: true }, (raster, i) => {
    const g = ((i / 16) * TAU) / 8;
    const onRing = (a: number, d: number) => [60 + Math.cos(a) * d, 20 + Math.sin(a) * d * 0.31] as const;
    const ring = (d: number, al: number) => {
      for (let k = 0; k < 260; k++) {
        const [x, y] = onRing((k / 260) * TAU, d);
        raster.dot(x, y, withAlpha(WHITE, al * (0.62 + 0.38 * Math.sin((k / 260) * TAU))));
      }
    };
    ring(57, 1);
    ring(53, 0.55);
    ring(36, 0.85);
    ring(20, 0.6);
    for (let k = 0; k < 8; k++) {
      const a = g + (k * TAU) / 8;
      for (const [d, sp] of [
        [50, 0.13],
        [46.5, 0.13],
        [43, 0.13],
      ] as const) {
        for (let s = -6; s <= 6; s++) {
          if (d === 46.5 && Math.abs(s) < 2) continue;
          const [x, y] = onRing(a + (s / 6) * sp, d);
          raster.dot(x, y, withAlpha(WHITE, 0.95));
        }
      }
      const [x0, y0] = onRing(-a * 1, 35);
      const [x1, y1] = onRing(-a + (TAU * 3) / 8, 35);
      raster.line(x0, y0, x1, y1, withAlpha(WHITE, 0.5));
      const [q, w] = onRing(a * 1, 20);
      raster.dot(q, w, WHITE).dot(q + 1, w, WHITE);
    }
  });

/** Quả cầu khí hộ thân: vành mỏng như bong bóng, một dải sáng lượn quanh, ở giữa gần như trong suốt. */
export const spiritShieldEffect = () =>
  createPixelAnimation({ w: 64, h: 64, frameCount: 16, duration: 1.2, loop: true }, (frame, i) => {
    const t = i / 16;
    paintField(
      frame,
      (x, y) => {
        const dx = (x - 32) / 26;
        const dy = (y - 32) / 28;
        const distance = Math.hypot(dx, dy);
        if (distance > 1) return 0;
        const angle = Math.atan2(dy, dx);
        // vành sáng nhất ở phía nắng và phía đối diện, như mép bong bóng
        const facing = 0.5 + 0.5 * Math.cos(2 * (angle + 1.04));
        const rim = Math.max(0, (distance - 0.9) / 0.1) * (0.26 + facing * 0.7);
        const inner = distance > 0.8 && distance <= 0.9 ? 0.2 * facing : 0;
        const wander =
          Math.max(0, Math.sin(angle + distance * 1.6 - t * TAU)) ** 14 * smooth((distance - 0.45) / 0.5) * 0.44;
        const gleam = Math.hypot((dx - 0.42) / 0.2, (dy + 0.62) / 0.09) < 1 ? 0.8 : 0;
        return Math.max(rim, inner, wander, gleam, 0.07);
      },
      [
        [0.72, rgb('#ffffff', 0.95)],
        [0.46, rgb('#d8f4ff', 0.76)],
        [0.26, rgb('#a0daff', 0.46)],
        [0.14, rgb('#78bcf4', 0.26)],
        [0.05, rgb('#8cc8ff', 0.1)],
      ],
      ART_DENSITY,
    );
  });

const PORTAL = { x: 32, y: 40, rx: 25, ry: 34 };
/** Cổng dịch chuyển: vành sáng quệt như nét bút quanh một khoảng trời khác, có núi xa và mây trôi. */
export const portalEffect = () =>
  createPixelAnimation({ w: 64, h: 80, frameCount: 20, duration: 1.8, loop: true }, (frame, i) => {
    const t = i / 20;
    paintField(
      frame,
      (x, y) => {
        const dx = (x - PORTAL.x) / PORTAL.rx;
        const dy = (y - PORTAL.y) / PORTAL.ry;
        if (Math.hypot(dx, dy) > 0.96) return 0;
        // bên kia cổng: trời sáng dần xuống chân núi, hai lớp núi, mây lững lờ ngang sườn
        const far = 0.12 - Math.abs(Math.sin(dx * 4.2 + 0.6)) * 0.34 - noise(dx * 6 + 20, 3) * 0.14;
        const near = 0.46 - Math.abs(Math.sin(dx * 2.9 + 2.1)) * 0.3 - noise(dx * 9 + 40, 7) * 0.1;
        const cloud = noise((dx * 0.5 + 1 + t) * 8, dy * 13 + 2, 8) - Math.abs(dy - 0.26) * 2.1;
        if (cloud > 0.4) return 0.7;
        if (dy > near) return 0.16;
        if (dy > far) return 0.3;
        return 0.4 + Math.max(0, dy + 0.8) * 0.3 + (ditherAt(x * 2, y * 2) - 0.5) * 0.05;
      },
      [
        [0.68, rgb('#eefaff', 0.9)],
        [0.56, rgb('#b8ecfc', 0.94)],
        [0.47, rgb('#7cc8f0', 0.94)],
        [0.38, rgb('#4e98dc', 0.94)],
        [0.26, rgb('#3a6cb4', 0.95)],
        [0.1, rgb('#223f80', 0.96)],
      ],
      ART_DENSITY,
    );
    paintField(
      frame,
      (x, y) => {
        const dx = (x - PORTAL.x) / PORTAL.rx;
        const dy = (y - PORTAL.y) / PORTAL.ry;
        const distance = Math.hypot(dx, dy);
        if (distance > 1.22 || distance < 0.5) return 0;
        const angle = Math.atan2(dy, dx) / TAU + 0.5;
        // hai nét bút đuổi nhau quanh vành: đầu đậm, đuôi thon và tơi
        const along = (angle * 2 - t + 2) % 1;
        const head = Math.sqrt(Math.min(1, (1 - along) * 9));
        const width = 0.035 + 0.15 * along ** 1.6 * head;
        const bristle = noise(angle * 40, distance * 26, 40) * 0.34 * (1.1 - along);
        const rim = 1.12 - Math.abs(distance - 1 + (1 - along) * 0.05) / width - bristle;
        // vài sợi sáng xoáy vào trong
        const swirl = Math.sin(angle * TAU * 3 + distance * 9 - t * TAU);
        const thread = distance < 0.94 && swirl > 0.93 ? 0.34 + (distance - 0.5) * 0.5 : 0;
        return Math.max(rim, thread);
      },
      [
        [0.74, WHITE],
        [0.5, rgb('#d4f6ff', 0.96)],
        [0.3, rgb('#7fd8ff', 0.86)],
        [0.14, rgb('#3f90e8', 0.6)],
        [0.04, rgb('#2c5cc4', 0.3)],
      ],
      ART_DENSITY,
    );
  });

export const lightBeamEffect = () =>
  createAnimation({ w: 40, h: 150, frameCount: 12, duration: 0.5, loop: true, originY: 1 }, (raster, i) => {
    const t = i / 12;
    paintField(
      raster,
      (x, y) => {
        const d = Math.abs(x - 20) / 19;
        const g = y / 150;
        return (1 - d) * (0.25 + g * 0.6) * (0.6 + noise(x * 0.3, y * 0.05 + t * 5, 99, 5) * 0.8);
      },
      [
        [0.66, WHITE],
        [0.44, rgb('#ffffff', 0.72)],
        [0.26, rgb('#ffffff', 0.42)],
        [0.12, rgb('#ffffff', 0.2)],
      ],
    );
  });

/** Khe không gian mở ra rồi khép lại. */
export const riftEffect = () =>
  createAnimation({ w: 56, h: 72, frameCount: 12, duration: 0.42 }, (raster, i) => {
    const t = i / 11;
    const w = 20 * Math.sin(Math.PI * Math.min(1, t * 1.05)) + 0.3;
    paintField(
      raster,
      (x, y) => {
        const dy = (y - 36) / 33;
        const e = 1 - dy * dy;
        if (e <= 0) return 0;
        const d = Math.abs(x - 28 - Math.sin(y * 0.2 + t * 7) * 2) / (w * e + 0.4);
        return d > 1.3 ? 0 : d > 0.8 ? 0.95 - Math.abs(d - 1) * 2.2 : 0.2 + noise(x * 0.2 + t * 5, y * 0.12) * 0.36;
      },
      VIOLET_STOPS,
    );
  });

/** Dấu báo thủ lĩnh sắp tung chiêu. */
export const attackOmenEffect = () =>
  createAnimation({ w: 64, h: 64, frameCount: 12, duration: 0.6 }, (raster, i) => {
    const t = i / 11;
    const o = smooth(t * 5);
    const f = t > 0.65 ? 1 - (t - 0.65) / 0.35 : 1;
    const g = t * 1.2;
    for (let k = 0; k < 12; k++) {
      const a = g + (k / 12) * TAU;
      const l0 = 12 * o;
      const l1 = (k % 3 ? 17 : 27) * o;
      raster.line(
        32 + Math.cos(a) * l0,
        32 + Math.sin(a) * l0,
        32 + Math.cos(a) * l1,
        32 + Math.sin(a) * l1,
        withAlpha(rgb(k % 3 ? '#ff9a5a' : '#ff4a3c'), f),
        k % 3 ? 1 : 2,
      );
    }
    if (f > 0.3) {
      raster.beginPart().ellipse(32, 32, 10.5 * o, 10.5 * o, ramp('#7a1018', '#d8283a', '#ff7a6c'));
      raster.box(30, 25, 4, 9, rgb('#fff0c0')).box(30, 36, 4, 3, rgb('#fff0c0'));
    }
  });

/** Hào quang dưới chân thủ lĩnh. */
export const leaderAuraEffect = () =>
  createAnimation({ w: 112, h: 84, frameCount: 16, duration: 1, loop: true, originY: 74 / 84 }, (raster, i) => {
    const t = i / 16;
    const groundY = 74;
    paintField(
      raster,
      (x, y) => {
        const d = Math.hypot((x - 56) / 50, (y - groundY) / 7.5);
        return d > 1 ? 0 : d > 0.86 ? 0.4 : 0.06 + d * 0.13;
      },
      [
        [0.34, rgb('#ffffff', 0.75)],
        [0.12, rgb('#ffffff', 0.24)],
        [0.05, rgb('#ffffff', 0.12)],
      ],
    );
    for (let k = 0; k < 15; k++) {
      const a = (k / 15) * TAU + 0.2;
      const u = (t + hash2d(k, 3)) % 1;
      const x0 = 56 + Math.cos(a) * 45;
      const y0 = groundY + Math.sin(a) * 6.4;
      const l = 14 + hash2d(k, 7) * 16;
      const rise = u * 34;
      for (let j = 0; j < l; j++) {
        const y = y0 - rise - j;
        const f = Math.sin(Math.PI * Math.min(1, u)) * (1 - j / l);
        const x = x0 + Math.sin(j * 0.22 + k + t * TAU) * 2.2;
        if (f > 0.05) {
          raster.dot(x, y, rgb('#ffffff', f * 0.95));
          if (j < l * 0.6) {
            raster.dot(x + 1, y, rgb('#ffffff', f * 0.55));
          }
        }
      }
    }
  });
