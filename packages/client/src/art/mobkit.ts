import { clamp01, lerp, ramp, Ramp, Ras, rgb, smooth } from './ras';
import type { Clip, Look } from './rig';

/** Trạng thái liên tục của một con quái: w pha bước, a độ mạnh bước, b nhịp thở, còn lại là tiến độ 0..1 của từng động tác. lead: bản thủ lĩnh, thêm giáp trụ và đổi màu. */
export interface M { w: number; a: number; b: number; wind: number; act: number; hurt: number; t: number; howl: number; rush: number; tail: number; lead: boolean }
export type MobClip = 'idle' | 'walk' | 'wind' | 'act' | 'hurt' | 'die' | 'rush' | 'howl' | 'tail';
/** Quái dáng thú thì tự vẽ (draw), quái dáng người thì mượn bộ xương của nhân vật (rig). */
export interface Def { w: number; h: number; walk: number; glow?: string; draw?: (r: Ras, m: M, C: number, G: number) => void; rig?: (lead: boolean, G: number) => { look: Look; clips: Partial<Record<MobClip, Clip>> }; k?: number; rush?: number; howl?: boolean; tail?: boolean; fly?: boolean }

export const T2 = Math.PI * 2, S = (t: number) => Math.sin(t * T2), Co = (t: number) => Math.cos(t * T2), W = 0xffffffff, INK = rgb('#1a1420'), R = ramp;
/** Chi hai đốt: đầu gối lệch theo bend. */
export function limb(r: Ras, x0: number, y0: number, x1: number, y1: number, bend: number, r0: number, r1: number, c: Ramp) { const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy) || 1, mx = (x0 + x1) / 2 - dy / l * bend, my = (y0 + y1) / 2 + dx / l * bend; r.part().cap(x0, y0, r0, mx, my, (r0 + r1) / 2, c).cap(mx, my, (r0 + r1) / 2, x1, y1, r1, c); return [mx, my] as const; }
/** Bước chân thú: trả về vị trí bàn chân theo pha. */
export const step = (x: number, G: number, ph: number, stride: number, lift: number) => { ph -= Math.floor(ph); return ph < 0.5 ? [x + lerp(stride, -stride, ph * 2), G] : [x + lerp(-stride, stride, smooth(ph * 2 - 1)), G - Math.sin((ph * 2 - 1) * Math.PI) * lift]; };
/** Đuôi hoặc dây lượn sóng. */
export function tail(r: Ras, x: number, y: number, a: number, n: number, len: number, r0: number, r1: number, c: Ramp, wave: (i: number) => number) { r.part(); let px = x, py = y; for (let i = 0; i < n; i++) { a += wave(i); const nx = px + Math.cos(a) * len, ny = py + Math.sin(a) * len; r.cap(px, py, lerp(r0, r1, i / n), nx, ny, lerp(r0, r1, (i + 1) / n), c); px = nx; py = ny; } return [px, py] as const; }
/** Đuôi cáo: phình ở giữa, thon hai đầu, chóp khác màu. */
export function brush(r: Ras, x: number, y: number, a: number, len: number, rad: number, c: Ramp, tip: Ramp, wave: (i: number) => number) { const n = 9, w = (q: number) => Math.max(0.5, rad * Math.sin(Math.PI * (0.1 + q * 0.86))); r.part(); let px = x, py = y; for (let i = 0; i < n; i++) { a += wave(i); const nx = px + Math.cos(a) * len / n, ny = py + Math.sin(a) * len / n; r.cap(px, py, w(i / n), nx, ny, w((i + 1) / n), i >= n - 3 ? tip : c); px = nx; py = ny; } return [px, py, a] as const; }
export const bump = (k: number) => Math.sin(Math.PI * clamp01(k));
/** Đốm lửa nhỏ có lõi sáng. */
export function flame(r: Ras, x: number, y: number, s: number, c: Ramp, t: number) { if (s < 0.6) return; r.part().ell(x, y, s, s * 0.95, c).poly([x - s * 0.9, y - s * 0.2, x + s * 0.9, y - s * 0.2, x + S(t) * s * 0.6, y - s * 2.6], c, 0.6); r.ell(x, y + s * 0.15, s * 0.5, s * 0.5, [c[2], W, W]); }
/** Đường cong mềm qua các điểm. */
export function spline(p: [number, number][], n: number): [number, number, number, number][] {
  const o: [number, number, number, number][] = [], m = p.length - 1;
  for (let i = 0; i <= n; i++) { const u = i / n * m, k = Math.min(m - 1, Math.floor(u)), t = u - k, a = p[Math.max(0, k - 1)], b = p[k], c = p[k + 1], d = p[Math.min(m, k + 2)], f = (j: 0 | 1) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t); o.push([f(0), f(1), 0, 0]); }
  for (let i = 0; i <= n; i++) { const a = o[Math.max(0, i - 1)], b = o[Math.min(n, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; o[i][2] = (b[0] - a[0]) / l; o[i][3] = (b[1] - a[1]) / l; } return o;
}
