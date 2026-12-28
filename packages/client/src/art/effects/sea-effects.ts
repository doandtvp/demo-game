/** Hiệu ứng của đảo Dạ Minh: phấn bướm, cột nước, đuôi Ngư Tinh, lưng Cá Ông. */
import { ramp, rgb } from '../drawing/colors';
import { clamp01, hash2d, lerp, noise, pulse, sinTurn, smooth } from '../drawing/math';
import { INK } from '../drawing/palette';
import type { Raster } from '../drawing/raster';
import { CYAN_STOPS, paintField } from './color-field';
import { createAnimation } from './effect-animation';

const POWDER_STOPS = [
  [0.78, rgb('#eaffd8', 0.5)],
  [0.56, rgb('#a8f4c0', 0.36)],
  [0.36, rgb('#62c8a0', 0.26)],
  [0.18, rgb('#3a8c88', 0.15)],
] as const;
const GRAIN_COLORS = [rgb('#f4ffe0'), rgb('#a8f8c8'), rgb('#6fe0b4', 0.85)];

/** Xóa phần nằm dưới mặt đất hay mặt nước, để hình trông như trồi lên từ dưới đó. */
const cutBelow = (raster: Raster, y: number) => raster.pixels.fill(0, raster.w * Math.round(y));

/** Đám phấn lơ lửng, hạt sáng rơi mãi không hết. */
export const powderCloudEffect = () =>
  createAnimation({ w: 88, h: 100, frameCount: 14, duration: 1.1, loop: true, originY: 95 / 100 }, (raster, frame) => {
    const t = frame / 14;
    paintField(
      raster,
      (x, y) => {
        const edge = 1.12 - Math.hypot((x - 44) / 41, (y - 58) / 46);
        return edge <= 0
          ? 0
          : edge * 0.8 + (noise(x * 0.09 + sinTurn(t) * 0.3, y * 0.09 - t * 4, 1 << 20, 4) - 0.5) * 0.7;
      },
      POWDER_STOPS,
    );
    for (let grain = 0; grain < 30; grain++) {
      const fall = (hash2d(grain, 1) + t) % 1;
      const sway = sinTurn(t + hash2d(grain, 2)) * 3;
      const x = 8 + hash2d(grain, 3) * 72 + sway;
      const size = grain % 4 ? 1 : 2;
      raster.box(x, 10 + fall * 84, size, size, GRAIN_COLORS[grain % 3]);
    }
  });

/** Cột nước đổ từ trên trời xuống, tan dần từ ngọn. */
export const waterFallEffect = () =>
  createAnimation({ w: 72, h: 210, frameCount: 14, duration: 0.5, originY: 202 / 210 }, (raster, frame) => {
    const t = frame / 13;
    const groundY = 202;
    const top = smooth((t - 0.2) / 0.8) * groundY;
    paintField(
      raster,
      (x, y) => {
        if (y < top || y > groundY) return 0;
        const nearGround = Math.max(0, 1 - (groundY - y) / 26);
        const width = 11 + nearGround * 20 * smooth(t * 3) + Math.sin(y * 0.09 + t * 20) * 1.6;
        const streaks = noise(x * 0.32, y * 0.035 - t * 9) * 0.55;
        return 1.02 - Math.abs(x - 36) / width + streaks - 0.24 - Math.max(0, 14 - (y - top)) * 0.05;
      },
      CYAN_STOPS,
    );
    for (let drop = 0; drop < 18; drop++) {
      const angle = -0.4 - hash2d(drop, 1) * 2.3;
      const speed = 46 + hash2d(drop, 2) * 60;
      const x = 36 + Math.cos(angle) * speed * t * 0.7;
      const y = groundY - 4 + Math.sin(angle) * speed * t + 90 * t * t;
      if (y < groundY) {
        raster.box(x, y, 2, 2, rgb(drop % 2 ? '#e8fbff' : '#7fd4ff', 1 - t * 0.5));
      }
    }
  });

const TAIL_SKIN = ramp('#173f4c', '#2c7078', '#74bcac');
const TAIL_FIN = ramp('#24566e', '#3f93a8', '#a8ecdf');
/** Từng này khung đầu là đuôi giơ lên rồi giáng xuống, các khung sau là nằm bẹp rồi tuột đi. */
export const TAIL_RAISE_FRAMES = 14;
const TAIL_FRAMES = 22;

export const fishTailEffect = () =>
  createAnimation({ w: 214, h: 184, frameCount: TAIL_FRAMES, duration: 1, originY: 174 / 184 }, (raster, frame) => {
    const groundY = 174;
    if (frame < TAIL_RAISE_FRAMES) {
      const t = frame / (TAIL_RAISE_FRAMES - 1);
      const rise = smooth(t / 0.5);
      const fall = clamp01((t - 0.84) / 0.16) ** 2;
      const tremble = t > 0.5 && t < 0.84 ? (frame % 2 ? 1.5 : -1.5) : 0;
      drawTail(raster, 107 + tremble, groundY, lerp(124 * rise, 26, fall), lerp(24 + 28 * rise, 98, fall));
    } else {
      const slide = smooth((frame - TAIL_RAISE_FRAMES - 2) / (TAIL_FRAMES - TAIL_RAISE_FRAMES - 3));
      drawTail(raster, 107, groundY + slide * 46, 26, 98 - slide * 20);
    }
    raster.outline();
    cutBelow(raster, groundY + 2);
  });

function drawTail(raster: Raster, x: number, groundY: number, height: number, spread: number) {
  if (height < 4) return;
  const finY = groundY - height;
  raster
    .beginPart()
    .capsule(x, groundY + 12, 23, x, lerp(groundY, finY, 0.5), 15, TAIL_SKIN)
    .capsule(x, lerp(groundY, finY, 0.5), 15, x, finY + 8, 8, TAIL_SKIN);
  for (let row = 0; row * 9 < height - 14; row++) {
    const y = groundY - 4 - row * 9;
    const half = 15 - row * 0.8;
    for (let k = -2; k <= 2; k++) {
      raster.line(x + (k * half) / 2.6 - 2, y, x + (k * half) / 2.6 + 2, y + 2, TAIL_SKIN[k % 2 ? 2 : 0]);
    }
  }
  const lift = Math.min(30, height * 0.4);
  for (const side of [-1, 1]) {
    raster
      .beginPart()
      .polygon(
        [
          ...[x - side * 5, finY + 10],
          ...[x + side * spread * 0.3, finY - lift * 0.45],
          ...[x + side * spread * 0.72, finY - lift],
          ...[x + side * spread, finY - lift * 0.75],
          ...[x + side * spread * 0.86, finY + 2],
          ...[x + side * spread * 0.5, finY + 7],
          ...[x + side * spread * 0.24, finY + 15],
        ],
        TAIL_FIN,
        3,
      );
    for (const reach of [0.4, 0.62, 0.84]) {
      raster.line(x + side * 4, finY + 6, x + side * spread * reach, finY - lift * reach * 0.86, TAIL_FIN[0]);
    }
  }
}

const WHALE_SKIN = ramp('#22344e', '#3c5878', '#86a8c4');
const WHALE_BELLY = ramp('#8ea4b4', '#cfdde4', '#ffffff');

/** Lưng Cá Ông nhô lên khỏi mặt nước, phun một hơi rồi lặn. */
export const whaleBackEffect = () =>
  createAnimation({ w: 210, h: 140, frameCount: 20, duration: 1.3, originY: 122 / 140 }, (raster, frame) => {
    const t = frame / 19;
    const seaY = 122;
    const rise = smooth(Math.min(1, t * 4)) * (1 - smooth((t - 0.55) / 0.45));
    const y = seaY + 40 - rise * 52;
    const breath = pulse((t - 0.12) / 0.5);
    if (breath > 0) {
      drawWhaleSpout(raster, 138, y - 32, breath, t);
    }
    raster.beginPart().ellipse(102, y, 88, 34, WHALE_SKIN);
    raster.beginPart().ellipse(150, y + 18, 40, 16, WHALE_BELLY);
    raster.beginPart().polygon([62, y - 28, 44, y - 46, 40, y - 26], WHALE_SKIN, 2);
    for (const [offsetX, offsetY] of [
      [-30, -22],
      [-22, -25],
      [18, -28],
      [48, -20],
    ]) {
      raster.box(102 + offsetX, y + offsetY, 3, 2, WHALE_BELLY[1]);
    }
    // mắt hiền, nhắm hờ
    raster.line(164, y - 5, 170, y - 5, INK, 2).line(163, y - 8, 171, y - 8, WHALE_SKIN[2]);
    raster.outline();
    cutBelow(raster, seaY + 3);
    if (rise < 0.05) return;
    for (let k = 0; k < 26; k++) {
      const x = 102 + (k / 25 - 0.5) * 196 * (0.7 + rise * 0.3);
      const swell = Math.abs(sinTurn(t * 2 + k * 0.17)) * 4 * rise;
      raster.box(x, seaY - 1 - swell, 6, 3, rgb(k % 2 ? '#ffffff' : '#c8f4ff', 0.9));
    }
  });

function drawWhaleSpout(raster: Raster, x: number, y: number, strength: number, t: number) {
  for (let drop = 0; drop < 34; drop++) {
    const life = (hash2d(drop, 4) + t * 2.6) % 1;
    const side = (hash2d(drop, 5) - 0.5) * 2;
    const dropX = x + side * life * 26;
    const dropY = y - pulse(life * 0.62 + 0.02) * 52 * strength;
    const size = life < 0.5 ? 3 : 2;
    raster.box(dropX, dropY, size, size, rgb(drop % 3 ? '#d8f8ff' : '#8adcff', 0.95 - life * 0.4));
  }
}
