import { Atlas, clamp01, lerp, oven, Ras, rgb, smooth } from './ras';

/** Hiệu ứng nhiều khung, nướng một lần rồi dùng lại. add: cộng sáng khi vẽ. */
export interface Anim { readonly atlas: Atlas; step(ms: number): boolean; w: number; h: number; n: number; dur: number; loop: boolean; ox: number; oy: number }
export const TAU = Math.PI * 2, W = 0xffffffff, A = (c: number, a: number) => ((Math.round(clamp01(a) * 255) << 24) | (c & 0xffffff)) >>> 0;
export const h2 = (x: number, y: number) => { let h = Math.imul(x * 374761393 + y * 668265263, 1274126177); h ^= h >>> 13; h = Math.imul(h, 1103515245); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
/** Nhiễu mềm, lặp theo px ở trục x và py ở trục y để ghép vòng được. */
export function noise(x: number, y: number, px = 1 << 20, py = 1 << 20) { const X = Math.floor(x), Y = Math.floor(y), u = smooth(x - X), v = smooth(y - Y), m = (a: number, b: number) => ((a % b) + b) % b, g = (i: number, j: number) => h2(m(X + i, px), m(Y + j, py)); return lerp(lerp(g(0, 0), g(1, 0), u), lerp(g(0, 1), g(1, 1), u), v); }
/** Tô theo hàm cường độ: 0 là trong suốt, các ngưỡng lấy màu theo bảng (nóng nhất đứng đầu). */
export function field(r: Ras, f: (x: number, y: number) => number, pal: readonly (readonly [number, number])[]) { for (let y = 0; y < r.h; y++) for (let x = 0; x < r.w; x++) { const v = f(x, y); for (const [k, c] of pal) if (v >= k) { r.d[y * r.w + x] = c; break; } } }
export const FIRE = [[0.86, rgb('#fffbe0')], [0.68, rgb('#ffe27a')], [0.5, rgb('#ffa638')], [0.33, rgb('#f2601e')], [0.2, rgb('#a82a18', 0.85)]] as const, SMOKE = [[0.5, rgb('#7a5a58', 0.6)], [0.3, rgb('#4a3a48', 0.42)]] as const;
export const VIO = [[0.84, W], [0.62, rgb('#ead4ff')], [0.42, rgb('#b27cff')], [0.24, rgb('#7038d8', 0.8)], [0.14, rgb('#4a1fa8', 0.45)]] as const, RED = [[0.84, W], [0.62, rgb('#ffb0ba')], [0.42, rgb('#ff4060')], [0.24, rgb('#a01838', 0.85)], [0.14, rgb('#5a0c24', 0.5)]] as const, GRN = [[0.84, W], [0.62, rgb('#e8ffa8')], [0.42, rgb('#a4e848')], [0.24, rgb('#5a9c28', 0.9)], [0.14, rgb('#336018', 0.5)]] as const;
export const CYAN = [[0.84, W], [0.6, rgb('#d2f4ff')], [0.4, rgb('#7fd4ff')], [0.22, rgb('#3a8fe0', 0.8)], [0.1, rgb('#2458b8', 0.45)]] as const;
/** Hoạt ảnh nướng dần được: step(ms) làm từng ít một, còn đọc atlas là nướng nốt ngay. */
export function mk(w: number, h: number, n: number, dur: number, loop: boolean, f: (r: Ras) => (i: number) => void, ox = 0.5, oy = 0.5): Anim { const o = oven(w, h, n, (r, i) => f(r)(i), false); return { get atlas() { o.step(1e9); return o.atlas!; }, step: ms => o.step(ms), w, h, n, dur, loop, ox, oy }; }
