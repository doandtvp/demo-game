/** Hiệu ứng của Trầm Thiên Cung: bong bóng, nốt sáo, ngọc lệ, mảnh san hô, lệ rơi, vật sắp vỡ, cột bọt khí. */
import { mixColor, ramp, rgb } from '../drawing/colors';
import { clamp01, hash2d, noise, pulse, sinTurn, smooth, TAU } from '../drawing/math';
import { GOLD, WHITE } from '../drawing/palette';
import type { Raster } from '../drawing/raster';
import { CYAN_STOPS, FIRE_STOPS, paintField, RED_STOPS } from './color-field';
import { createAnimation } from './effect-animation';

const FILM = rgb('#8ce8f0', 0.34);
const FILM_EDGE = rgb('#d4fcff');

/** Một bong bóng: màng mỏng, viền sáng, đốm phản chiếu góc trên. */
function drawBubble(raster: Raster, x: number, y: number, radiusX: number, radiusY: number) {
  raster.ellipse(x, y, radiusX, radiusY, [FILM, FILM, FILM]);
  const steps = Math.ceil(radiusX * 7);
  for (let k = 0; k < steps; k++) {
    const angle = (k / steps) * TAU;
    raster.dot(x + Math.cos(angle) * radiusX, y + Math.sin(angle) * radiusY, k % 5 ? FILM_EDGE : rgb('#9cc8ff'));
  }
  if (radiusX < 3) return;
  raster
    .line(x - radiusX * 0.5, y - radiusY * 0.45, x - radiusX * 0.15, y - radiusY * 0.62, WHITE)
    .dot(x - radiusX * 0.6, y - radiusY * 0.2, WHITE)
    .dot(x + radiusX * 0.5, y + radiusY * 0.5, rgb('#ffc8ec'));
}

/** Đạn của Nhạc Sư: một bong bóng lớn kéo theo hai bong bóng con. */
export const bubbleShotEffect = () =>
  createAnimation({ w: 44, h: 30, frameCount: 8, duration: 0.6, loop: true, originX: 29 / 44 }, (raster, i) => {
    const wobble = sinTurn(i / 8);
    drawBubble(raster, 8, 17 + wobble * 2, 2.4, 2.4);
    drawBubble(raster, 15, 11 - wobble * 1.6, 3.4, 3.4);
    drawBubble(raster, 29, 15, 9 + wobble * 0.9, 9 - wobble * 0.9);
  });

/** Nốt sáo của Tả Sứ: làn âm cong như lưỡi liềm, giữa có nốt nhạc. */
export const fluteNoteEffect = () =>
  createAnimation({ w: 46, h: 32, frameCount: 8, duration: 0.4, loop: true, originX: 32 / 46 }, (raster, i) => {
    const t = i / 8;
    paintField(
      raster,
      (x, y) => {
        const v = (y - 16) / 13;
        const edge = 1 - v * v;
        if (edge <= 0) return 0;
        const behind = 40 - v * v * 14 - x;
        if (behind < 0) return 0;
        return (
          edge * (Math.max(0, 1 - behind / 5) + Math.max(0, 1 - behind / 30) * noise(x * 0.2 + t * 8, y * 0.4, 8) * 0.7)
        );
      },
      RED_STOPS,
    );
    const y = 17 + sinTurn(t) * 1;
    raster
      .beginPart()
      .ellipse(27, y + 4, 3.4, 2.6, GOLD, -0.3)
      .line(30, y + 3, 30, y - 7, GOLD[2], 2)
      .line(31, y - 7, 34, y - 4, GOLD[2], 2);
    raster.outline();
  });

/** Viên ngọc lệ: hạt ngọc sáng dịu, quầng thở phập phồng. */
export const pearlShotEffect = () =>
  createAnimation({ w: 34, h: 34, frameCount: 10, duration: 0.6, loop: true }, (raster, i) => {
    const t = i / 10;
    paintField(raster, (x, y) => (1 - Math.hypot(x - 17, y - 17) / (13 + sinTurn(t) * 1.6)) * 0.62, CYAN_STOPS);
    raster.beginPart().ellipse(17, 17, 6, 6, ramp('#7cb8e4', '#d8f2ff', '#ffffff'));
    raster.dot(15, 14, WHITE).dot(16, 14, WHITE).dot(15, 15, WHITE).dot(20, 20, rgb('#ffc8ec'));
    for (let ray = 0; ray < 4; ray++) {
      const angle = ((ray + t) / 4) * TAU;
      const reach = 10 + sinTurn(t + ray * 0.25) * 2;
      raster.dot(17 + Math.cos(angle) * reach, 17 + Math.sin(angle) * reach, WHITE);
    }
  });

/** Mảnh san hô vỡ, vừa bay vừa xoay, mép còn nóng đỏ. */
export const coralShardEffect = () =>
  createAnimation({ w: 26, h: 26, frameCount: 8, duration: 0.3, loop: true }, (raster, i) => {
    const turn = (i / 8) * TAU;
    const at = (x: number, y: number): [number, number] => [
      13 + Math.cos(turn) * x - Math.sin(turn) * y,
      13 + Math.sin(turn) * x + Math.cos(turn) * y,
    ];
    paintField(raster, (x, y) => (1 - Math.hypot(x - 13, y - 13) / 11) * 0.42, FIRE_STOPS);
    raster
      .beginPart()
      .polygon(
        [...at(-7, 1), ...at(-2, -4), ...at(8, -1), ...at(1, 3), ...at(-3, 5)],
        ramp('#94283c', '#e8645c', '#ffd0b0'),
        1.4,
      )
      .line(...at(-4, 0.6), ...at(5, -0.6), rgb('#fff0a8'));
    raster.outline();
  });

/** Giọt lệ lớn rơi xuống vỏ sò rồi tóe thành vành. */
export const tearSplashEffect = () =>
  createAnimation({ w: 76, h: 66, frameCount: 12, duration: 0.5, originY: 58 / 66 }, (raster, i) => {
    const t = i / 11;
    const height = 34 * pulse(0.18 + t * 0.82);
    paintField(
      raster,
      (x, y) => {
        if (y > 58) return 0;
        const spread = 6 + smooth(t * 1.6) * 26;
        const wall = 1 - Math.abs(Math.abs(x - 38) - spread * (0.6 + (58 - y) / 60)) / 5;
        const rise = 1 - (58 - y) / Math.max(1, height);
        return rise < 0
          ? 0
          : Math.max(0, wall) * (0.5 + rise * 0.5) - t * 0.2 + (noise(x * 0.3, y * 0.2 + t * 6) - 0.5) * 0.3;
      },
      CYAN_STOPS,
    );
    for (let drop = 0; drop < 12; drop++) {
      const angle = -0.5 - hash2d(drop, 3) * 2.1;
      const speed = 40 + hash2d(drop, 4) * 34;
      const x = 38 + Math.cos(angle) * speed * t;
      const y = 54 + Math.sin(angle) * speed * t + 60 * t * t;
      if (y < 58) {
        raster.box(x, y, 2, 2, rgb(drop % 2 ? '#ffffff' : '#a8e8ff', 1 - t * 0.6));
      }
    }
  });

const CRACKS = 7;
/** Vật sắp vỡ: kẽ nứt sáng rực lan từ giữa ra, càng lúc càng nóng. */
export const crackleEffect = () =>
  createAnimation({ w: 72, h: 60, frameCount: 14, duration: 0.6, originY: 52 / 60 }, (raster, i) => {
    const t = i / 13;
    const reach = 8 + smooth(t) * 20;
    const color = mixColor(rgb('#ff6a30'), rgb('#fffbe0'), t);
    paintField(
      raster,
      (x, y) => (y > 54 ? 0 : (1 - Math.hypot(x - 36, (y - 40) * 1.1) / (6 + t * 16)) * (0.5 + t * 0.5)),
      FIRE_STOPS,
    );
    for (let crack = 0; crack < CRACKS; crack++) {
      const angle = (-Math.PI * (crack + 0.5)) / CRACKS;
      let [x, y] = [36, 44];
      for (let joint = 1; joint <= 3; joint++) {
        const bend = angle + (hash2d(crack, joint) - 0.5) * 1.1;
        const toX = x + (Math.cos(bend) * reach) / 3;
        const toY = y + (Math.sin(bend) * reach) / 3;
        raster.line(x, y, toX, toY, color, joint === 1 ? 2 : 1);
        [x, y] = [toX, toY];
      }
    }
    // rung bần bật ngay trước lúc vỡ
    const shiver = t > 0.6 ? (i % 2 ? 2 : -2) : 0;
    for (let chip = 0; chip < 8; chip++) {
      const angle = -hash2d(chip, 7) * Math.PI;
      const distance = clamp01(t * 1.2) * (12 + hash2d(chip, 8) * 14);
      raster.box(
        36 + Math.cos(angle) * distance + shiver,
        44 + Math.sin(angle) * distance,
        2,
        2,
        rgb(chip % 2 ? '#ffb070' : '#e8645c'),
      );
    }
  });

/** Một câu hát chữa lành: vòng sóng nước lan ra, trên sóng có nốt sáng. */
export const healingSongEffect = () =>
  createAnimation({ w: 160, h: 90, frameCount: 16, duration: 0.8 }, (raster, i) => {
    const t = i / 15;
    for (const [delay, color] of [
      [0, '#e8fffa'],
      [0.18, '#8cf0dc'],
      [0.36, '#4cc0c8'],
    ] as const) {
      const life = clamp01((t - delay) / 0.64);
      if (life <= 0 || life >= 1) continue;
      const radius = 10 + smooth(life) * 66;
      for (let k = 0; k < 150; k++) {
        const angle = (k / 150) * TAU;
        const ripple = Math.sin(angle * 9 + life * 10) * 2.4;
        raster.box(
          80 + Math.cos(angle) * (radius + ripple),
          45 + Math.sin(angle) * (radius + ripple) * 0.54,
          life < 0.6 ? 2 : 1,
          1,
          rgb(color, 1 - life * 0.8),
        );
      }
    }
  });

const COLUMN_BUBBLES = 16;
/** Một đoạn cột bọt khí, ghép chồng lên nhau được: luồng sáng dọc và bọt nổi không dứt. */
export const bubbleColumnEffect = () =>
  createAnimation({ w: 40, h: 96, frameCount: 24, duration: 1.2, loop: true }, (raster, i) => {
    const t = i / 24;
    for (let y = 0; y < 96; y++) {
      for (let x = 3; x < 37; x++) {
        const edge = 1 - Math.abs(x - 20) / 17;
        const streak = noise(x * 0.3, y / 12 + t * 8, 1 << 20, 8);
        const strength = edge * 0.3 + (streak > 0.62 ? 0.16 : 0);
        raster.pixels[y * 40 + x] = rgb(streak > 0.62 ? '#c8fcff' : '#6cd0e4', Math.min(0.5, strength));
      }
    }
    for (let bubble = 0; bubble < COLUMN_BUBBLES; bubble++) {
      const laps = bubble % 3 === 0 ? 2 : 1;
      const y = 96 - ((hash2d(bubble, 1) + t * laps) % 1) * 96;
      const x = 7 + hash2d(bubble, 2) * 26 + sinTurn(t * laps + hash2d(bubble, 3)) * 2;
      const size = 1.2 + hash2d(bubble, 4) * 3.2;
      // vẽ lặp ở hai đầu để hai đoạn ghép vào nhau không bị cụt bọt
      for (const shift of [-96, 0, 96]) {
        drawBubble(raster, x, y + shift, size, size);
      }
    }
  });
