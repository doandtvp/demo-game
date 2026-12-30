/** Vật liệu xây dựng: gỗ có vân, đá đẽo, giấy hắt sáng. Kích thước tính bằng điểm ảnh, bút vẽ có độ nét 1. */
import { noise } from '../drawing/math';
import type { Painter } from '../drawing/painter';
import { tones } from '../drawing/tones';
import type { Tones } from '../drawing/tones';

export const WOOD = tones('#4a2a22', '#80503a', '#b98558');
export const DARK_WOOD = tones('#2c1a1c', '#523430', '#84594a');
export const PALE_WOOD = tones('#7a5838', '#b88e5c', '#ecc890');
export const STONE = tones('#4c5162', '#828a98', '#c2c8cc');
export const PLASTER = tones('#a08c74', '#dccbab', '#f8eed6');
export const GOLD = tones('#8a5a1c', '#d9a53a', '#ffe28a');
export const PAPER = tones('#c07a34', '#f6c468', '#fff0b4');
export const RED_CLOTH = tones('#7c1c26', '#c8383c', '#ff8a70');
export const MOSS = tones('#2f5a34', '#5b8f45', '#a4cc6a');
export const CLAY = tones('#5c3026', '#a05a3c', '#dc9a6a');
export const LEAVES = tones('#1f5a3c', '#3f9450', '#9fd86a');
export const STRAW = tones('#8a6a34', '#caa254', '#f4dc94');
export const IRON = tones('#23262f', '#474e5c', '#8a94a4');

/** Khối chữ nhật đẽo tay: mép trên bắt sáng, mép dưới tối, mặt hơi loang. Khối lớn thì sứt bốn góc. */
export function paintBlock(
  painter: Painter,
  x: number,
  y: number,
  w: number,
  h: number,
  material: Tones,
  value: number,
  seed = 0,
  roughness = 0.3,
) {
  for (let down = 0; down < h; down++) {
    for (let across = 0; across < w; across++) {
      const isCorner = (across === 0 || across === w - 1) && (down === 0 || down === h - 1);
      if (isCorner && w > 6) continue;
      const edge = down === 0 ? 0.2 : across === w - 1 ? 0.08 : down === h - 1 ? -0.24 : across === 0 ? -0.12 : 0;
      const patch = (noise((x + across) * 0.23 + seed, (y + down) * 0.31) - 0.5) * roughness;
      painter.putPixel(x + across, y + down, material, value + edge + patch);
    }
  }
}

/** Thanh gỗ: vân chạy theo chiều dài, thanh đứng thì tròn như cột, thanh ngang thì vuông như xà. */
export function paintTimber(painter: Painter, x: number, y: number, w: number, h: number, wood: Tones, value: number) {
  const isUpright = h > w;
  for (let down = 0; down < h; down++) {
    for (let across = 0; across < w; across++) {
      const grain = noise((isUpright ? x + across : y + down) * 0.9, (isUpright ? y + down : x + across) * 0.07) - 0.5;
      const t = isUpright ? across / Math.max(1, w - 1) : down / Math.max(1, h - 1);
      const round = isUpright ? 0.22 - Math.abs(t - 0.66) * 0.62 : t < 0.2 ? 0.22 : t > 0.8 ? -0.18 : 0;
      painter.putPixel(x + across, y + down, wood, value + round + grain * 0.34);
    }
  }
}
