/** Các hàm toán nhỏ dùng khắp nơi khi vẽ. */

export interface Point {
  x: number;
  y: number;
}

export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export const clamp01 = (value: number) => Math.max(0, Math.min(1, value));

export const smooth = (t: number) => {
  t = clamp01(t);
  return t * t * (3 - 2 * t);
};

export const TAU = Math.PI * 2;

/** Sin tính theo vòng: t đi từ 0 tới 1 là hết một nhịp. */
export const sinTurn = (t: number, offset = 0) => Math.sin((t + offset) * TAU);

export const cosTurn = (t: number) => Math.cos(t * TAU);

/** Đi lên rồi về lại không khi k chạy từ 0 tới 1. */
export const pulse = (progress: number) => Math.sin(Math.PI * clamp01(progress));

export type RandomFn = () => number;

export function seededRandom(seed: number) {
  let s = seed | 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const hash2d = (x: number, y: number) => {
  let h = Math.imul(x * 374761393 + y * 668265263, 1274126177);
  h ^= h >>> 13;
  h = Math.imul(h, 1103515245);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};

/** Nhiễu mềm, lặp theo px ở trục x và py ở trục y để ghép vòng được. */
export function noise(x: number, y: number, periodX = 1 << 20, periodY = 1 << 20) {
  const cellX = Math.floor(x);
  const cellY = Math.floor(y);
  const u = smooth(x - cellX);
  const value = smooth(y - cellY);
  const wrap = (a: number, b: number) => ((a % b) + b) % b;
  const corner = (i: number, j: number) => hash2d(wrap(cellX + i, periodX), wrap(cellY + j, periodY));
  return lerp(lerp(corner(0, 0), corner(1, 0), u), lerp(corner(0, 1), corner(1, 1), u), value);
}
