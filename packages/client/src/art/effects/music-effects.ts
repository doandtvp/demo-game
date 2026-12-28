/** Tiếng đàn của Cầm Tu: nốt nhạc, sóng âm, dây đàn, hoa sen, vùng tiên nhạc và giấc ngủ. */
import { ramp, rgb, withAlpha } from '../drawing/colors';
import { clamp01, noise, TAU } from '../drawing/math';
import { WHITE } from '../drawing/palette';
import type { Raster } from '../drawing/raster';
import { paintField, PINK_STOPS } from './color-field';
import { createAnimation } from './effect-animation';

const NOTE_INK = ramp('#ff8ac0', '#ffffff', '#ffffff');
const PALE_ROSE = rgb('#ffd8ea');
const ROSE = rgb('#ff8ac0');

/** Nốt móc đơn, (x, y) là tâm bầu nốt. */
function drawNote(raster: Raster, x: number, y: number, size: number) {
  raster.beginPart().ellipse(x, y, size, size * 0.76, NOTE_INK, -0.35);
  const stemX = x + size * 0.86;
  const top = y - size * 3.2;
  raster.line(stemX, y - 1, stemX, top, WHITE, 2);
  raster
    .beginPart()
    .polygon(
      [stemX, top, stemX + size * 1.5, top + size * 1.1, stemX + size * 1.2, top + size * 2.1, stemX, top + size],
      NOTE_INK,
      0.6,
    );
}

/** Đòn thường: một nốt nhạc nhún nhảy trong quầng sáng. */
export const musicNoteEffect = () =>
  createAnimation({ w: 34, h: 32, frameCount: 6, duration: 0.36, loop: true, originX: 0.58 }, (raster, i) => {
    const t = i / 6;
    const bob = Math.sin(t * TAU) * 1.4;
    paintField(
      raster,
      (x, y) => {
        const tail = x < 16 ? 0.5 - Math.abs(y - 18 - Math.sin(x * 0.5 - t * TAU) * 2) / 6 - (16 - x) / 34 : 0;
        return Math.max(0.62 - Math.hypot(x - 20, y - 17) / 24, tail);
      },
      [
        [0.4, rgb('#ff8ac0', 0.55)],
        [0.2, rgb('#c8489a', 0.35)],
      ],
    );
    drawNote(raster, 17, 23 + bob, 3.8);
  });

/** Sát Âm: ba lưỡi sóng âm nối nhau, lưỡi đầu sắc nhất. */
export const soundBladeEffect = () =>
  createAnimation({ w: 64, h: 60, frameCount: 6, duration: 0.24, loop: true, originX: 0.82 }, (raster, i) => {
    const t = i / 6;
    paintField(
      raster,
      (x, y) => {
        const angle = Math.atan2(y - 30, x + 6);
        const distance = Math.hypot(x + 6, y - 30);
        let heat = 0;
        for (let k = 0; k < 3; k++) {
          const radius = 62 - k * 13 - t * 3;
          const reach = 1 - Math.abs(angle) / (0.5 - k * 0.06);
          const edge = 1 - Math.abs(distance - radius) / (k ? 3 : 4.6);
          heat = Math.max(heat, edge > 0 && reach > 0 ? (edge * 0.7 + reach * 0.62) * (1 - k * 0.24) : 0);
        }
        return heat * (0.88 + noise(x * 0.2 - t * 5, y * 0.3, 41) * 0.24);
      },
      PINK_STOPS,
    );
  });

const STRING_COUNT = 7;
/** Thất Huyền: bảy dây lần lượt căng chéo qua vùng, bật rung rồi tan. */
export const zitherStringsEffect = () =>
  createAnimation({ w: 180, h: 118, frameCount: 24, duration: 1.2, originY: 112 / 118 }, (raster, i) => {
    const now = (i / 24) * 1.2;
    for (let k = 0; k < STRING_COUNT; k++) {
      const age = now - k * 0.11;
      if (age < 0 || age > 0.5) continue;
      const slant = (k % 2 ? 1 : -1) * (44 - k * 3);
      const middleX = 90 + (((k * 3) % STRING_COUNT) - 3) * 15;
      const strength = 1 - age / 0.5;
      const grown = clamp01(age / 0.05);
      const thickness = age < 0.07 ? 5 : age < 0.2 ? 3 : 2;
      for (let step = 0; step <= 110 * grown; step++) {
        const u = step / 110;
        const wobble = Math.sin(u * Math.PI) * Math.sin(age * 90 + k) * 5 * strength;
        const x = middleX + (u - 0.5) * 2 * slant + wobble;
        const y = 4 + u * 108;
        raster.box(x - 2, y, thickness + 4, 1, withAlpha(ROSE, 0.6 * strength));
        raster.box(x, y, thickness, 1, withAlpha(strength > 0.5 ? WHITE : PALE_ROSE, Math.min(1, strength * 1.6)));
      }
    }
  });

/** Hồi Xuân Khúc: đóa sen nở dưới chân người được hồi máu. */
export const lotusBloomEffect = () =>
  createAnimation({ w: 84, h: 48, frameCount: 16, duration: 0.95, originY: 40 / 48 }, (raster, i) => {
    const t = i / 15;
    const open = clamp01(t / 0.4);
    const fade = clamp01((1 - t) / 0.35);
    const petals = [
      [-1.25, 0.8],
      [1.25, 0.8],
      [-0.8, 0.95],
      [0.8, 0.95],
      [-0.36, 1.05],
      [0.36, 1.05],
      [0, 0.86],
    ];
    const colors = (['#f0689c', '#ffb4d0', '#fff0f6'] as const).map(hex => withAlpha(rgb(hex), fade));
    for (const [lean, size] of petals) {
      const angle = -Math.PI / 2 + lean * (0.35 + open * 0.75);
      const length = (10 + open * 18) * size;
      const at = (d: number, n: number): [number, number] => [
        42 + (Math.cos(angle) * d - Math.sin(angle) * n) * 1.15,
        40 + (Math.sin(angle) * d + Math.cos(angle) * n) * 0.8,
      ];
      const width = 3 + open * 3.4;
      raster
        .beginPart()
        .polygon(
          [...at(0, 0), ...at(length * 0.5, -width), ...at(length, 0), ...at(length * 0.5, width)],
          [colors[0], colors[1], colors[2]],
          1.4,
        );
    }
    for (let k = 0; k < 10; k++) {
      const rise = (t * 1.3 + k * 0.17) % 1;
      raster.box(8 + ((k * 29) % 68), 40 - rise * 38, 2, 2, withAlpha(rgb('#c8ffb0'), fade * (1 - rise)));
    }
  });

/** Cửu Tiêu Hoàn Bội: mặt đàn trải trên đất, bảy dây rung, nốt nhạc xoay quanh vành. Bán kính 110. */
export const musicSanctumEffect = () =>
  createAnimation({ w: 236, h: 58, frameCount: 16, duration: 1.6, loop: true }, (raster, i) => {
    const t = i / 16;
    const [centerX, centerY, radiusX, radiusY] = [118, 32, 112, 22];
    paintField(
      raster,
      (x, y) => {
        const inside = 1 - Math.hypot((x - centerX) / radiusX, (y - centerY) / radiusY);
        return inside > 0 ? 0.16 + 0.1 * noise(x * 0.05 + t * 2, y * 0.12, 7) - inside * 0.06 : 0;
      },
      [
        [0.2, rgb('#ff8ac0', 0.26)],
        [0.1, rgb('#c05aa8', 0.18)],
      ],
    );
    for (let k = -3; k <= 3; k++) {
      const y = centerY + k * 5.6;
      const half = radiusX * Math.sqrt(Math.max(0, 1 - ((k * 5.6) / radiusY) ** 2));
      const pluck = Math.max(0, Math.sin(t * TAU + k * 1.7));
      for (let x = -half; x <= half; x++) {
        const wave = Math.sin((x / half) * Math.PI * 3 + t * TAU * 4) * pluck * 1.6;
        raster.dot(centerX + x, y + wave, withAlpha(pluck > 0.7 ? WHITE : PALE_ROSE, 0.4 + pluck * 0.5));
      }
    }
    for (let k = 0; k < 420; k++) {
      const angle = (k / 420) * TAU;
      raster.dot(centerX + Math.cos(angle) * radiusX, centerY + Math.sin(angle) * radiusY, PALE_ROSE);
      if (k % 30 < 20) {
        const inner = angle + (t * TAU) / 14;
        raster.dot(centerX + Math.cos(inner) * (radiusX - 7), centerY + Math.sin(inner) * (radiusY - 1.8), ROSE);
      }
    }
    for (let k = 0; k < 6; k++) {
      const angle = ((k + t) / 6) * TAU;
      drawNote(raster, centerX + Math.cos(angle) * 96, centerY + Math.sin(angle) * 18, 2.2);
    }
  });

/** Trên đầu kẻ đang ngủ: ba chữ z bay lên. */
export const sleepEffect = () =>
  createAnimation({ w: 38, h: 32, frameCount: 12, duration: 1.5, loop: true, originY: 1 }, (raster, i) => {
    for (let k = 0; k < 3; k++) {
      const t = (i / 12 + k / 3) % 1;
      const size = Math.round(3 + t * 4);
      const left = Math.round(10 + t * 16 + Math.sin(t * TAU) * 2);
      const top = Math.round(24 - t * 22);
      const alpha = Math.min(1, t * 5, (1 - t) * 3);
      for (const [offset, color] of [
        [1, rgb('#4a3a7c', alpha)],
        [0, rgb('#f0e4ff', alpha)],
      ] as const) {
        const [x, y] = [left + offset, top + offset];
        raster
          .line(x, y, x + size, y, color)
          .line(x + size, y, x, y + size, color)
          .line(x, y + size, x + size, y + size, color);
      }
    }
  });
