/** Rìu của Thể Tu: vết nứt chạy sát đất, nhát chém lớn, vòng rìu xoay, đá hộ thân. */
import { ramp, rgb } from '../drawing/colors';
import { clamp01, hash2d, noise, smooth, TAU } from '../drawing/math';
import { AMBER_STOPS, paintField } from './color-field';
import { createAnimation } from './effect-animation';
import { drawShard } from './effect-shapes';

const WARM_ROCK = ramp('#4a3428', '#8a6a50', '#d0ac84');

/** Vết nứt bò tới trước, đá trồi lên ở đầu rồi lún dần về sau. */
export const groundCrackEffect = () =>
  createAnimation(
    { w: 84, h: 58, frameCount: 8, duration: 0.24, loop: true, originX: 0.76, originY: 45 / 58 },
    (raster, i) => {
      const t = i / 8;
      const groundY = 52;
      paintField(
        raster,
        (x, y) => {
          const reach = x / 72;
          if (x > 76 || y > groundY + 2) return 0;
          const height = (groundY - y) / (6 + 22 * reach);
          return (reach * 1.15 - height) * (0.5 + noise(x * 0.16 + t * 8, y * 0.2, 8) * 0.8) * clamp01((78 - x) / 9);
        },
        AMBER_STOPS,
      );
      for (let k = 0; k < 6; k++) {
        const age = (t + k) / 6;
        const x = 74 - age * 66;
        const height = 30 * (1 - age) ** 0.8 * (0.7 + hash2d(k, 3) * 0.5);
        if (height > 3) {
          drawShard(raster, x, groundY + 1, height, 3.4 + 3 * (1 - age), 5 - 7 * hash2d(k, 7), WARM_ROCK);
        }
      }
      for (let k = 0; k < 9; k++) {
        const x = 78 - ((hash2d(k, 1) + t) % 1) * 60;
        raster.box(x, groundY - 6 - hash2d(k, 5) * 34 * ((x - 10) / 70), 2, 2, rgb(k % 2 ? '#ffd8a0' : '#a07c5c'));
      }
    },
  );

/** Nhát bổ từ trên đỉnh đầu xuống sát đất, trăng khuyết dựng đứng. */
export const axeCleaveEffect = () =>
  createAnimation(
    { w: 228, h: 160, frameCount: 11, duration: 0.36, originX: 112 / 228, originY: 148 / 160 },
    (raster, i) => {
      const t = i / 10;
      const head = -2.5 + smooth(t * 2) * 3.05;
      const fade = 1 - smooth((t - 0.5) / 0.5);
      paintField(
        raster,
        (x, y) => {
          const dx = (x - 112) / 104;
          const dy = (y - 98) / 92;
          const distance = Math.hypot(dx, dy);
          const behind = head - Math.atan2(dy, dx);
          if (behind < 0 || behind > 2.9 || distance > 1) return 0;
          const width = 0.46 * Math.sin(Math.min(1, behind / 0.4) * 1.57) * (1 - behind / 2.9) + 0.02;
          const depth = 1 - distance;
          if (depth >= width) return 0;
          const grain = 0.86 + noise(x * 0.08, y * 0.08 + t * 3) * 0.28;
          return (1.06 - (depth / width) * 0.74) * (1 - behind / 3.6) * fade * grain;
        },
        AMBER_STOPS,
      );
      if (i < 4) return;
      // chạm đất thì đá vụn văng lên ở chỗ lưỡi rìu cắm xuống
      const since = (i - 4) / 6;
      for (let k = 0; k < 16; k++) {
        const angle = -0.3 - hash2d(k, 2) * 2.4;
        const speed = 26 + 40 * hash2d(k, 5);
        const x = 200 + Math.cos(angle) * speed * since;
        const y = 146 + Math.sin(angle) * speed * since + 34 * since * since;
        const size = 2 + hash2d(k, 6) * 2;
        raster.box(x, y, size, size, rgb(k % 3 ? '#a07c5c' : '#ffd8a0', 1 - since * 0.8));
      }
    },
  );

/** Vòng rìu quét ngang quanh người, nhìn nghiêng nên thành hình bầu dục. */
export const axeWhirlEffect = () =>
  createAnimation({ w: 168, h: 64, frameCount: 8, duration: 0.24, loop: true }, (raster, i) => {
    const head = (i / 8) * TAU;
    paintField(
      raster,
      (x, y) => {
        const dx = (x - 84) / 80;
        const dy = (y - 32) / 28;
        const distance = Math.hypot(dx, dy);
        const ring = 1 - Math.abs(distance - 0.84) / 0.16;
        if (ring <= 0) return 0;
        const behind = (((head - Math.atan2(dy, dx)) % TAU) + TAU) % TAU;
        const isFar = dy < 0 ? 0.72 : 1;
        return ring ** 0.7 * (1.05 - behind / 3.9) * isFar;
      },
      AMBER_STOPS,
    );
  });

/** Mảnh đá bay quanh người khi vận Huyền Thiết Thân. */
export const orbitingRockEffect = () =>
  createAnimation({ w: 18, h: 22, frameCount: 1, duration: 1, loop: true }, raster => {
    raster
      .beginPart()
      .polygon([4, 8, 9, 2, 14, 6, 15, 14, 10, 20, 4, 15], ramp('#4a4448', '#8a8288', '#dcd4d0'), 1.6)
      .line(9, 3, 9, 12, rgb('#ffc880'))
      .line(9, 12, 13, 15, rgb('#ff9a48'))
      .outline();
  });

/** Ba ngôi sao lượn vòng trên đầu kẻ bị choáng. */
export const dizzyStarsEffect = () =>
  createAnimation({ w: 44, h: 20, frameCount: 12, duration: 0.9, loop: true }, (raster, i) => {
    for (let k = 0; k < 3; k++) {
      const angle = ((i / 12 + k) / 3) * TAU;
      const x = 22 + Math.cos(angle) * 16;
      const y = 10 + Math.sin(angle) * 5;
      const isNear = Math.sin(angle) > 0;
      const size = isNear ? 4 : 2;
      const color = rgb(isNear ? '#ffe27a' : '#d89a3c');
      raster
        .line(x - size, y, x + size, y, color)
        .line(x, y - size, x, y + size, color)
        .box(x - 1, y - 1, 2, 2, rgb(isNear ? '#fffbe0' : '#ffd870'));
    }
  });
