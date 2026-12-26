/** Băng: gai băng, khối đóng băng, hơi thở Giao Long. */
import { rgb, withAlpha } from '../drawing/colors';
import { clamp01, hash2d, noise, smooth, TAU } from '../drawing/math';
import { WHITE } from '../drawing/palette';
import type { Raster } from '../drawing/raster';
import { ICE_STOPS, paintField } from './color-field';
import { createAnimation } from './effect-animation';

const SPIKES = { w: 164, h: 84, frameCount: 22, groundY: 80, count: 11 };

/** Băng mọc từ đất, lóe sáng rồi vỡ. */
export const iceSpikesEffect = () =>
  createAnimation(
    {
      w: SPIKES.w,
      h: SPIKES.h,
      frameCount: SPIKES.frameCount,
      duration: 1.25,
      originY: SPIKES.groundY / SPIKES.h,
    },
    (raster, frame) => {
      const progress = frame / (SPIKES.frameCount - 1);
      for (let index = 0; index < SPIKES.count; index++) {
        drawIceSpike(raster, index, progress);
      }
      raster.outline();
      tintOutlineBlue(raster);
      if (progress < 0.34) {
        drawFrostRing(raster, progress / 0.34);
      }
      drawFrostMotes(raster, progress);
    },
  );

/** Một gai băng: mọc lên, gai ở giữa mọc trước và cao hơn, rồi vỡ thành mảnh. */
function drawIceSpike(raster: Raster, index: number, progress: number) {
  const { groundY } = SPIKES;
  const offset = index - 5;
  const x = 82 + offset * 14 + hash2d(index, 4) * 6 - 3;
  const fullHeight = (56 - Math.abs(offset) * 7.2) * (0.78 + hash2d(index, 7) * 0.36);
  const height = fullHeight * smooth((progress - Math.abs(offset) * 0.024) / 0.12);
  const breaking = smooth((progress - 0.72 - hash2d(index, 9) * 0.08) / 0.2);
  const lean = offset * 1.9 + hash2d(index, 3) * 6 - 3;
  const halfWidth = 4.4 + hash2d(index, 5) * 3;
  if (height < 2) return;
  if (breaking > 0) {
    drawIceShards(raster, index, x, height, lean, breaking);
    return;
  }
  // mặt tối bên trái, mặt sáng bên phải
  raster
    .beginPart()
    .polygon(
      [
        ...[x - halfWidth, groundY],
        ...[x - halfWidth * 0.8 + lean * 0.6, groundY - height * 0.7],
        ...[x + lean, groundY - height],
        ...[x + lean * 0.2, groundY],
      ],
      [rgb('#3a88d0'), rgb('#62b4ee'), rgb('#8ed4ff')],
      1,
    )
    .polygon(
      [
        ...[x + lean * 0.2, groundY],
        ...[x + lean, groundY - height],
        ...[x + halfWidth * 0.9 + lean * 0.6, groundY - height * 0.62],
        ...[x + halfWidth, groundY],
      ],
      [rgb('#a8e4ff'), rgb('#ccf2ff'), WHITE],
      0.8,
    );
  raster.line(x + lean * 0.3, groundY - 2, x + lean * 0.94, groundY - height * 0.92, WHITE);
  if (progress < 0.7) {
    const glint = (progress * 3 + index * 0.13) % 1;
    raster.box(x + lean * glint - 1, groundY - height * glint, 3, 1, WHITE);
  }
}
function drawIceShards(raster: Raster, index: number, x: number, height: number, lean: number, breaking: number) {
  if (breaking >= 0.98) return;
  const { groundY } = SPIKES;
  const halfHeight = 3 * (1 - breaking);
  for (let shard = 0; shard < 9; shard++) {
    const shardX = x + lean * hash2d(index, shard) + (hash2d(index, shard + 20) - 0.5) * 34 * breaking;
    const fall = breaking * breaking * 26 - 10 * breaking;
    const shardY = groundY - height * hash2d(shard, index + 3) + fall;
    if (shardY >= groundY) continue;
    raster.polygon(
      [
        ...[shardX, shardY - halfHeight],
        ...[shardX + 2.6 * (1 - breaking * 0.6), shardY],
        ...[shardX, shardY + halfHeight],
        ...[shardX - 2 * (1 - breaking * 0.6), shardY],
      ],
      [rgb('#6ac0f0'), rgb('#a8e4ff'), WHITE],
      0.6,
    );
  }
}
/** Viền đen mặc định trông bẩn trên băng, đổi sang xanh thẫm hơi trong. */
function tintOutlineBlue({ pixels }: Raster) {
  const blue = withAlpha(rgb('#1c4a8c'), 0.8);
  for (let i = 0; i < pixels.length; i++) {
    if (pixels[i] >>> 24 && (pixels[i] & 0xff) < 60) {
      pixels[i] = blue;
    }
  }
}
function drawFrostRing(raster: Raster, spread: number) {
  const radius = 20 + 60 * smooth(spread);
  for (let k = 0; k < 150; k++) {
    const angle = (k / 150) * TAU;
    const y = SPIKES.groundY - 5 + Math.sin(angle) * radius * 0.1;
    raster.dot(82 + Math.cos(angle) * radius, y, withAlpha(rgb('#e0f8ff'), 1 - spread));
  }
}
function drawFrostMotes(raster: Raster, progress: number) {
  const brightness = progress < 0.85 ? 0.9 : 0.4;
  for (let k = 0; k < 16; k++) {
    const rise = (progress * 1.3 + hash2d(k, 31)) % 1;
    const x = 82 + (hash2d(k, 32) - 0.5) * 140;
    raster.dot(x, SPIKES.groundY - rise * 46, withAlpha(WHITE, (1 - rise) * brightness));
  }
}

/** Khối băng bọc quanh kẻ bị đóng băng. */
export const iceBlockEffect = () =>
  createAnimation({ w: 40, h: 40, frameCount: 1, duration: 1, loop: true, originY: 38 / 40 }, raster => {
    raster.polygon(
      [5, 38, 2, 20, 9, 5, 24, 1, 36, 9, 38, 28, 34, 38],
      [rgb('#4a9ee0', 0.62), rgb('#8ed4ff', 0.42), rgb('#e0f8ff', 0.75)],
      4,
    );
    raster
      .line(10, 8, 7, 30, rgb('#ffffff', 0.8))
      .line(24, 3, 30, 20, rgb('#ffffff', 0.5))
      .line(30, 20, 26, 37, rgb('#ffffff', 0.4))
      .line(13, 10, 11, 20, rgb('#ffffff', 0.7), 2);
  });

/** Hơi băng của Giao Long, phun từ miệng (gốc bên trái) ra trước. */
export const iceBreathEffect = () =>
  createAnimation(
    { w: 200, h: 92, frameCount: 10, duration: 0.32, loop: true, originX: 0, originY: 30 / 92 },
    (raster, i) => {
      const t = i / 10;
      paintField(
        raster,
        (x, y) => {
          const q = x / 200;
          const w = 5 + 37 * q ** 0.75;
          const cy = 30 + q * 18;
          const d = Math.abs(y - cy) / w;
          if (d > 1.1) return 0;
          const n = noise(x * 0.055 - t * 7 + 70, y * 0.11, 7);
          const v = (1.12 - d) * (0.42 + n * 0.85) * (1.05 - q * 0.5) + clamp01(1 - q * 5) * 0.34;
          return v - clamp01((q - 0.8) * 5) * (0.18 + (1 - n) * 0.7);
        },
        ICE_STOPS,
      );
      for (let k = 0; k < 20; k++) {
        const q = (hash2d(k, 1) + t) % 1;
        const x = q * 192;
        const y = 30 + q * 18 + (hash2d(k, 2) - 0.5) * 72 * q;
        raster
          .dot(x, y, WHITE)
          .dot(x + 1, y, WHITE)
          .dot(x, y + 1, rgb('#c8f4ff'))
          .dot(x - 1, y, rgb('#c8f4ff'));
      }
    },
  );
