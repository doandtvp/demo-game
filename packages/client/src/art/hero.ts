import { Atlas, bake, cell, clamp01, flat, lerp, Oven, oven, ramp, Ramp, Ras, rgb, smooth } from './ras';
import { BASE, Clip, clipPainter, keys, Look, Pose, solve } from './rig';

export const HERO = { w: 88, h: 70, fx: 44, fy: 62 };
export interface HeroLook { cls: 'kiem' | 'phap'; robe: number; weapon: number; shadow?: boolean }
const ROBES: Record<'kiem' | 'phap', Ramp[]> = {
  kiem: [ramp('#53637d', '#7d8fa8', '#aebdd0'), ramp('#2f6e60', '#4aa088', '#92d8ba'), ramp('#2f3a62', '#4c5c8e', '#8c9fdc'), ramp('#a3b8da', '#e6edf8', '#ffffff'), ramp('#7c2424', '#c0402e', '#f4865a'), ramp('#143c4c', '#23707c', '#7ce0d4')],
  phap: [ramp('#6e5669', '#9a7f92', '#c8aec0'), ramp('#48693c', '#6f9e58', '#b0d890'), ramp('#452f62', '#6c4b90', '#ab88d8'), ramp('#bca0e0', '#efe5fa', '#ffffff'), ramp('#7a2438', '#b83c4c', '#f49a7c'), ramp('#1c3560', '#345c9c', '#9cd0f4')],
};
const BLADES = [ramp('#8a663e', '#bd9462', '#e2bd88'), ramp('#5fae74', '#9fe0a8', '#e0ffe0'), ramp('#5a6cb0', '#8fa4e6', '#d4dcff'), ramp('#a4c8ec', '#e4f4ff', '#ffffff'), ramp('#c0401c', '#ff9040', '#ffe08c'), ramp('#2c9c98', '#90f0e0', '#f0fffc')];
const GLOW = ['#f0d0a0', '#e8ffe8', '#e0e6ff', '#ffffff', '#fff0b0', '#ffffff'];

// ---------- Tư thế gốc theo từng đạo tu ----------
type Cls = 'kiem' | 'phap';
const REST: Record<Cls, Pose> = {
  kiem: { ...BASE, a1: 1.95, a2: 1.0, w: 0.62, b1: 1.95, b2: 1.5, ffx: 4, fbx: -4 },
  phap: { ...BASE, a1: 0.85, a2: 0.12, w: -1.5, b1: 1.85, b2: 1.35, ffx: 3.4, fbx: -3.8 },
};
const sin = (t: number, o = 0) => Math.sin((t + o) * Math.PI * 2);
export function runLegs(q: Pose, t: number, k = 1): Pose {
  const foot = (f: number) => { f -= Math.floor(f); return f < 0.42 ? [lerp(9, -8.5, f / 0.42), 0] : (g => [lerp(-8.5, 9, smooth(g)), -Math.sin(Math.PI * Math.min(1, g * 1.12)) * 7 * (1 - g * 0.35)])((f - 0.42) / 0.58); };
  const [a, b] = foot(t), [c, d] = foot(t + 0.5); return { ...q, ffx: a * k, ffy: b * k, fbx: c * k, fby: d * k, y: q.y + (-1.3 * Math.sin((t * 2 - 0.13) * Math.PI * 2) - 0.4) * k };
}
const AIR: Partial<Pose> = { ffx: 5, ffy: -4.5, fbx: -4.5, fby: -1 };

function clips(cls: Cls): Record<string, Clip> {
  const R = REST[cls], K = cls === 'kiem', c: Record<string, Clip> = {};
  c.idle = { n: 24, dur: 2.6, loop: true, pose: t => { const b = sin(t); return { ...R, y: 0.55 + b * 0.55, hy: b * 0.35, a1: R.a1 + b * 0.05, a2: R.a2 + b * 0.07, b1: R.b1 - b * 0.05, w: R.w + (K ? sin(t, -0.1) * 0.05 : 0), eye: t > 0.86 && t < 0.93 ? 1 : 0 }; }, wind: t => [-46 - 60 * Math.max(0, sin(t * 2)), 10 * sin(t)] };
  c.run = { n: 18, dur: 0.5, loop: true, pose: t => { const s = Math.cos(t * Math.PI * 2); return runLegs({ ...R, lean: 0.36, hx: 1, a1: 2.45 - s * 0.35, a2: K ? 2.5 - s * 0.3 : 1.75 - s * 0.4, w: K ? 2.86 + s * 0.09 : 2.3 + s * 0.12, b1: 1.75 + s * 0.95, b2: 0.75 + s * 0.8 }, t); }, wind: t => [-760, -90 + 110 * sin(t * 2)] };
  const up: Partial<Pose> = { y: -0.5, lean: 0.12, a1: K ? 2.5 : 1.9, a2: K ? 2.2 : 0.9, w: K ? 2.5 : -1.2, b1: -0.4, b2: -0.9, ffx: 3.6, ffy: -6.5, fbx: -3, fby: -0.5 };
  c.jump = { n: 6, dur: 0.28, pose: keys(R, [[0, { y: 2.6, lean: 0.25, a1: 2.4, a2: 2.2, b1: 2.3, b2: 2, w: K ? 2.2 : -1.2, ffx: 4, fbx: -4 }], [0.35, { ...up, ffy: -3, fbx: -5, fby: 2.5, y: -1.5 }, 'out'], [1, up]]), wind: () => [-120, 500] };
  c.fall = { n: 10, dur: 0.5, loop: true, pose: t => ({ ...R, lean: 0.05, a1: K ? 2.7 : 2, a2: (K ? 2.9 : 0.5) + sin(t) * 0.1, w: K ? 2.75 + sin(t) * 0.05 : -1.05, b1: 3.5, b2: 3.9 + sin(t) * 0.16, ffx: 4 + sin(t) * 0.5, ffy: -3, fbx: -4, fby: 0.4 + sin(t, 0.4) * 0.5 }), wind: t => [-420 + 260 * sin(t), -1050] };
  c.land = { n: 7, dur: 0.24, pose: keys(R, [[0, { y: 1.5, ffx: 4, fbx: -4.5, b1: 2.9, b2: 3 }], [0.28, { y: 4.4, lean: 0.36, ffx: 6, fbx: -5.5, a1: 2.2, a2: 1.4, b1: 2.6, b2: 2.2 }, 'out'], [1, {}]]), wind: t => [-40, -500 * (1 - t)] };
  c.flip = { n: 12, dur: 0.36, pose: t => { const s = smooth(t); return { ...R, spin: s * 6.283, y: -2, lean: 0.35, hy: 1, ffx: 4.5, ffy: lerp(-8, -4, t), fbx: -1.5, fby: lerp(-7, -1, t), a1: 1.2, a2: 0.2, w: K ? 2.3 : 1, b1: 1.3, b2: 0.1 }; }, wind: () => [-120, -120] };
  c.dash = { n: 6, dur: 0.22, pose: keys(R, [[0, { lean: 0.5, y: 2, ffx: 5, fbx: -7 }], [0.3, { lean: 0.86, y: 3, x: 1, hx: 1, ffx: 9, ffy: -1.5, fbx: -12, fby: -1, a1: 2.75, a2: 2.95, w: 3.0, b1: 2.9, b2: 3.05, eye: 2 }, 'out'], [1, { lean: 0.7, y: 2.4, ffx: 7, ffy: -1, fbx: -10, a1: 2.6, a2: 2.8, w: K ? 2.9 : 2.7, b1: 2.7, b2: 2.6, eye: 2 }]]), wind: () => [-2400, -100] };
  // ba nhịp đánh thường: lấy đà ngắn, chém gọn, thu thế mềm
  const atk: [number, (t: number) => Pose][] = K ? [
    [0.36, keys(R, [[0, { a1: -2.0, a2: -2.3, w: -2.5, lean: -0.1, eye: 2 }], [0.16, { a1: -2.2, a2: -2.6, w: -2.95, lean: -0.16, x: -1, b1: 0.4, b2: 0, eye: 2 }], [0.42, { a1: 0.5, a2: 0.35, w: 0.75, lean: 0.34, x: 2.5, y: 1.4, ffx: 7, fbx: -7, b1: 2.6, b2: 2.9, eye: 2 }, 'out'], [0.62, { a1: 0.8, a2: 0.75, w: 1.15, lean: 0.3, x: 2.5, y: 1.4, ffx: 7, fbx: -7, b1: 2.6, b2: 2.8, eye: 2 }], [1, {}]])],
    [0.36, keys(R, [[0, { a1: 1.7, a2: 2.0, w: 2.0, lean: 0.2, eye: 2 }], [0.16, { a1: 2.2, a2: 2.5, w: 2.75, lean: 0.12, y: 1.5, ffx: 5, fbx: -5, eye: 2 }], [0.42, { a1: -0.7, a2: -0.9, w: -1.15, lean: 0.12, x: 2.5, y: -0.4, ffx: 7, fbx: -6, b1: 2.3, b2: 2.7, eye: 2 }, 'out'], [0.62, { a1: -0.95, a2: -1.2, w: -1.6, lean: 0.06, x: 2.5, ffx: 7, fbx: -6, b1: 2.3, b2: 2.5, eye: 2 }], [1, {}]])],
    [0.5, keys(R, [[0, { a1: -1.6, a2: -1.9, w: -1.7, lean: -0.05, eye: 2 }], [0.2, { a1: -2.1, a2: -2.6, w: -3.6, lean: -0.28, y: -3.5, x: -1, ffx: 5, ffy: -5, fbx: -4, b1: -1.2, b2: -1.8, eye: 2 }, 'out'], [0.42, { a1: 0.65, a2: 0.6, w: 1.0, lean: 0.5, x: 4.5, y: 3.2, ffx: 9, fbx: -8, b1: 2.8, b2: 3.2, eye: 2 }, 'out'], [0.68, { a1: 0.8, a2: 0.8, w: 1.3, lean: 0.46, x: 4.5, y: 3.4, ffx: 9, fbx: -8, b1: 2.8, b2: 3, eye: 2 }], [1, {}]])],
  ] : [
    [0.4, keys(R, [[0, { a1: 1.8, a2: 1.2, w: -1.8, eye: 2 }], [0.18, { a1: 2.3, a2: 1.5, w: -2.1, lean: -0.14, b1: 0.3, b2: 0, eye: 2 }], [0.42, { a1: 0.2, a2: -0.05, w: -0.3, lean: 0.28, x: 2, y: 1, ffx: 6, fbx: -6, b1: 2.4, b2: 2.7, eye: 2, glow: 1 }, 'out'], [0.65, { a1: 0.3, a2: 0.05, w: -0.42, lean: 0.24, x: 2, y: 1, ffx: 6, fbx: -6, b1: 2.4, b2: 2.6, eye: 2, glow: 0.6 }], [1, {}]])],
    [0.4, keys(R, [[0, { a1: 1.6, a2: 1, w: -0.6, eye: 2 }], [0.18, { a1: 2.0, a2: 1.9, w: 1.2, lean: 0.2, y: 1, eye: 2 }], [0.42, { a1: -0.3, a2: -0.6, w: -0.75, lean: 0.1, x: 1.5, ffx: 6, fbx: -5, b1: 0.1, b2: -0.2, eye: 2, glow: 1 }, 'out'], [0.65, { a1: -0.3, a2: -0.6, w: -0.95, lean: 0.08, x: 1.5, ffx: 6, fbx: -5, b1: 0.2, b2: 0, eye: 2, glow: 0.6 }], [1, {}]])],
    [0.54, keys(R, [[0, { a1: 1.0, a2: 0.2, w: -1.6, eye: 2 }], [0.26, { a1: -0.8, a2: -1.2, w: -7.3, lean: -0.15, y: -1.5, b1: -0.2, b2: -0.8, eye: 2, glow: 0.8 }, 'io'], [0.44, { a1: 0.1, a2: 0, w: -6.35, lean: 0.4, x: 3.5, y: 2.4, ffx: 8, fbx: -7, b1: 0.2, b2: 0.05, eye: 2, glow: 1.6 }, 'out'], [0.7, { a1: 0.15, a2: 0.05, w: -6.45, lean: 0.36, x: 3.5, y: 2.2, ffx: 8, fbx: -7, b1: 0.4, b2: 0.2, eye: 2, glow: 1 }], [1, { w: R.w - 6.283 }]])],
  ];
  atk.forEach(([dur, f], i) => {
    const wind = (t: number): readonly [number, number] => [t < 0.2 ? 60 : t < 0.5 ? -900 : -180, 0]; c['atk' + i] = { n: 14, dur, pose: f, wind };
    c['atkA' + i] = { n: 14, dur, pose: t => ({ ...f(t), ...AIR, y: Math.min(0, f(t).y) }), wind: t => [wind(t)[0], -300] }; c['atkR' + i] = { n: 14, dur, pose: t => { const q = f(t); return runLegs({ ...q, x: q.x * 0.4, y: q.y * 0.3, lean: q.lean * 0.6 + 0.2 }, t * dur / 0.5); }, wind: t => [wind(t)[0] - 400, 0] };
  });
  // tuyệt kỹ: mỗi chiêu một thế riêng
  const seal: Partial<Pose> = { b1: 0.55, b2: -0.9 }, cast: [number, (t: number) => Pose][] = K ? [
    [0.46, keys(R, [[0, { a1: 2.2, a2: 2.4, w: 2.9, lean: -0.05, eye: 2 }], [0.2, { a1: 2.7, a2: 3.0, w: 3.5, lean: -0.22, x: -2, y: 2, ffx: 4, fbx: -6, ...seal, eye: 2 }, 'out'], [0.42, { a1: -0.1, a2: 0, w: 0.1, lean: 0.48, x: 5, y: 2.8, ffx: 9, fbx: -9, b1: 2.9, b2: 3.1, eye: 2, glow: 1 }, 'snap'], [0.72, { a1: -0.15, a2: -0.1, w: -0.1, lean: 0.44, x: 5, y: 2.6, ffx: 9, fbx: -9, b1: 2.8, b2: 3, eye: 2 }], [1, {}]])],
    [0.7, keys(R, [[0, { eye: 1 }], [0.22, { a1: 0.55, a2: -0.8, w: -1.57, ...seal, y: 1.4, ffx: 5, fbx: -5, eye: 1 }, 'out'], [0.55, { a1: 0.4, a2: -1.0, w: -1.57, ...seal, y: 0.6, ffx: 5, fbx: -5, eye: 1, glow: 1 }], [0.72, { a1: -0.6, a2: -1.2, w: -1.4, b1: 2.8, b2: 3.2, y: -1, ffx: 5, fbx: -5, eye: 2, glow: 1 }, 'out'], [1, {}]])],
    [1.0, keys(R, [[0, { a1: 1.4, a2: 0, w: -0.6, eye: 1 }], [0.16, { a1: -1.35, a2: -1.5, w: -1.57, ...seal, y: 0.6, hy: -0.6, ffx: 4.5, fbx: -4.5, eye: 1, glow: 1 }, 'out'], [0.3, { a1: -1.3, a2: -1.45, w: -1.5, b1: 0.2, b2: -0.35, y: -0.8, hy: -0.8, ffx: 4.5, fbx: -4.5, eye: 2, glow: 1.4 }], [0.8, { a1: -1.35, a2: -1.5, w: -1.6, b1: 0.12, b2: -0.2, y: -0.4, hy: -0.6, ffx: 4.5, fbx: -4.5, eye: 2, glow: 1.4 }], [1, {}]])],
    // Truy Ảnh: rạp người lướt tới, vung ngang một nhát rồi quay lưng thu kiếm
    [0.62, keys(R, [[0, { a1: 2.4, a2: 2.7, w: 3.3, lean: 0.4, y: 2.4, ffx: 5, fbx: -7, eye: 2 }], [0.14, { a1: 2.6, a2: 2.9, w: 3.4, lean: 0.95, y: 3.6, x: 2, hx: 1, ffx: 10, ffy: -2, fbx: -12, fby: -1, b1: 2.7, b2: 2.9, eye: 2, glow: 1 }, 'out'], [0.34, { a1: 2.3, a2: 2.4, w: 2.8, lean: 0.95, y: 3.6, x: 3, ffx: 11, ffy: -2, fbx: -12, b1: 2.8, b2: 3, eye: 2, glow: 1 }], [0.52, { a1: -0.5, a2: -0.7, w: -0.9, lean: 0.5, x: 5, y: 3.2, ffx: 10, fbx: -9, b1: 2.6, b2: 3, eye: 2, glow: 1 }, 'snap'], [0.8, { a1: -0.7, a2: -1, w: -1.3, lean: 0.4, x: 4, y: 3, ffx: 9, fbx: -8, b1: 2.5, b2: 2.8, eye: 1 }], [1, {}]])],
    // Ngự Kiếm: hai ngón chỉ trời gọi kiếm rồi chỉ thẳng về trước
    [0.86, keys(R, [[0, { a1: 1.9, a2: 1.2, w: 1.2, eye: 1 }], [0.2, { a1: 2.1, a2: 1.8, w: 2.1, b1: -1.3, b2: -1.55, hy: -0.6, y: 0.4, ffx: 4.5, fbx: -4.5, eye: 1, glow: 1 }, 'out'], [0.36, { a1: 2.3, a2: 2.4, w: 2.6, b1: -0.05, b2: -0.05, lean: 0.24, x: 2, y: 1.2, ffx: 7, fbx: -6, eye: 2, glow: 1 }, 'snap'], [0.56, { a1: 2.35, a2: 2.5, w: 2.7, b1: -0.3, b2: -0.4, lean: 0.18, x: 1.5, y: 1, ffx: 7, fbx: -6, eye: 2, glow: 1 }], [0.66, { a1: 2.3, a2: 2.4, w: 2.6, b1: 0.05, b2: 0, lean: 0.28, x: 2.6, y: 1.4, ffx: 7.5, fbx: -6.5, eye: 2, glow: 1 }, 'snap'], [0.84, { a1: 2.3, a2: 2.4, w: 2.6, b1: 0, b2: -0.05, lean: 0.24, x: 2.4, y: 1.3, ffx: 7.5, fbx: -6.5, eye: 2 }], [1, {}]])],
    // Kiếm Vực: bật lên giơ kiếm rồi cắm xuống đất, quỳ một gối giữ trận
    [1.05, keys(R, [[0, { a1: 1.4, a2: 0.4, w: -0.4, y: 2, eye: 2 }], [0.18, { a1: -1.5, a2: -1.75, w: -1.4, b1: -1.2, b2: -1.7, y: -7, hy: -0.6, ffx: 4, ffy: -8, fbx: -4, fby: -5, eye: 2, glow: 1.4 }, 'out'], [0.32, { a1: 0.7, a2: 0.75, w: 1.5, b1: 0.9, b2: 0.7, lean: 0.5, y: 5, x: 1, ffx: 7, fbx: -7, eye: 2, glow: 1.6 }, 'in'], [0.8, { a1: 0.68, a2: 0.7, w: 1.52, b1: 0.86, b2: 0.62, lean: 0.46, y: 4.8, x: 1, ffx: 7, fbx: -7, eye: 1, glow: 1.4 }], [1, {}]])],
  ] : [
    [0.46, keys(R, [[0, { a1: 1.8, a2: 1.4, w: -1.7, eye: 2 }], [0.22, { a1: 2.5, a2: 2.0, w: -2.2, lean: -0.24, x: -1.5, b1: 2.6, b2: 1.4, eye: 2, glow: 1 }, 'out'], [0.42, { a1: 1.9, a2: 1.7, w: -1.9, lean: 0.42, x: 4, y: 1.6, ffx: 8, fbx: -7, b1: 0.05, b2: -0.1, eye: 2, glow: 1 }, 'snap'], [0.7, { a1: 1.9, a2: 1.7, w: -1.9, lean: 0.38, x: 4, y: 1.6, ffx: 8, fbx: -7, b1: 0, b2: -0.2, eye: 2 }], [1, {}]])],
    [0.6, keys(R, [[0, { a1: 0.6, a2: -0.4, w: -1.57, eye: 1 }], [0.24, { a1: -0.9, a2: -1.1, w: -1.57, y: -1.5, hy: -0.5, b1: -0.8, b2: -1.2, eye: 2, glow: 1.4 }, 'out'], [0.4, { a1: 0.9, a2: 0.7, w: -1.57, y: 3.6, lean: 0.3, ffx: 7, fbx: -7, b1: 0.6, b2: 0.3, eye: 2, glow: 1.6 }, 'in'], [0.72, { a1: 0.9, a2: 0.7, w: -1.57, y: 3.4, lean: 0.28, ffx: 7, fbx: -7, b1: 0.6, b2: 0.2, eye: 2, glow: 1 }], [1, {}]])],
    [1.25, keys(R, [[0, { eye: 1 }], [0.14, { a1: -1.2, a2: -1.45, w: -1.5, b1: 0.5, b2: -1, y: 0.4, hy: -0.7, ffx: 5, fbx: -5, eye: 1, glow: 1.2 }, 'out'], [0.3, { a1: -1.2, a2: -1.4, w: -1.25, b1: 3.3, b2: 3.9, y: -1, hy: -1, ffx: 5, fbx: -5, eye: 2, glow: 1.8 }], [0.82, { a1: -1.25, a2: -1.45, w: -1.35, b1: 3.2, b2: 3.8, y: -0.6, hy: -0.8, ffx: 5, fbx: -5, eye: 2, glow: 1.6 }], [1, {}]])],
    // Long Quyển: xoay trượng một vòng rồi hất gió ra trước
    [0.8, keys(R, [[0, { a1: 1.2, a2: 0.4, w: -1.5, eye: 2 }], [0.42, { a1: -0.5, a2: -0.8, w: 4.0, lean: -0.12, x: -1, y: 0.6, b1: -0.4, b2: -1, ffx: 5, fbx: -5, eye: 2, glow: 1.4 }, 'io'], [0.58, { a1: -0.1, a2: -0.25, w: 5.75, lean: 0.36, x: 3, y: 1.8, b1: 0.2, b2: -0.4, ffx: 8, fbx: -7, eye: 2, glow: 1.8 }, 'snap'], [0.8, { a1: -0.1, a2: -0.3, w: 5.65, lean: 0.32, x: 3, y: 1.7, b1: 0.1, b2: -0.5, ffx: 8, fbx: -7, eye: 2, glow: 1 }], [1, { w: R.w + 6.283 }]])],
    // Thuấn Di: thu mình kết ấn, hiện ra thì dang tay đáp đất
    [0.66, keys(R, [[0, { a1: 0.9, a2: -0.6, w: -1.57, b1: 0.6, b2: -0.8, y: 1.6, eye: 1, glow: 1 }], [0.45, { a1: 0.8, a2: -0.9, w: -1.57, b1: 0.5, b2: -1, y: 3.4, lean: 0.2, eye: 1, glow: 1.6 }, 'out'], [0.62, { a1: -0.2, a2: -0.4, w: -0.7, b1: 3.1, b2: 3.5, y: 2.6, lean: 0.12, ffx: 8, fbx: -7, eye: 2, glow: 1.6 }, 'snap'], [0.82, { a1: 0, a2: -0.2, w: -0.8, b1: 3, b2: 3.3, y: 2, ffx: 7, fbx: -6.5, eye: 2 }], [1, {}]])],
    // Thiên Hỏa: dồn sức giơ trượng gọi thiên thạch rồi giáng tay xuống
    [1.3, keys(R, [[0, { a1: 1.2, a2: 0.4, w: -1.4, y: 1.6, eye: 1 }], [0.16, { a1: -1.4, a2: -1.6, w: -1.6, b1: -1.5, b2: -1.7, y: -1.4, hy: -1, hx: -0.4, lean: -0.12, ffx: 5, fbx: -5, eye: 2, glow: 1.8 }, 'out'], [0.56, { a1: -1.45, a2: -1.65, w: -1.75, b1: -1.6, b2: -1.85, y: -1.8, hy: -1.2, hx: -0.5, lean: -0.16, ffx: 5.5, fbx: -5.5, eye: 2, glow: 2.4 }], [0.68, { a1: 0.4, a2: 0.2, w: 0.1, b1: 0.5, b2: 0.3, lean: 0.46, y: 3.6, x: 2, ffx: 8, fbx: -8, eye: 2, glow: 2 }, 'snap'], [0.88, { a1: 0.45, a2: 0.3, w: 0.15, b1: 0.6, b2: 0.4, lean: 0.42, y: 3.4, x: 2, ffx: 8, fbx: -8, eye: 2, glow: 1 }], [1, {}]])],
  ];
  cast.forEach(([dur, pose], i) => { const lunge = i === 0 || (K ? i === 3 : i === 4); c['cast' + i] = { n: lunge ? 16 : 20, dur, pose, wind: t => (lunge ? [t < 0.25 && i === 0 ? 100 : t < 0.55 ? -1200 : -160, 0] : [-60 + 90 * sin(t * 3), t > 0.15 && t < 0.85 ? -900 - 160 * sin(t * 6) : 0]) }; });
  c.hurt = { n: 6, dur: 0.28, pose: keys(R, [[0, { lean: -0.2, eye: 1 }], [0.3, { lean: -0.42, x: -2.5, hx: -1.4, hy: 1, ffx: 5.5, ffy: -1.5, fbx: -5, a1: 0.5, a2: 0.1, w: K ? -0.2 : -1.2, b1: 0.6, b2: 0.3, eye: 1 }, 'out'], [1, { eye: 1 }]]), wind: () => [500, 0] };
  c.dead = { n: 16, dur: 0.75, pose: keys(R, [[0, { lean: -0.3, eye: 1 }], [0.35, { spin: -0.75, y: 1, x: -3, a1: -0.4, a2: -0.8, w: -0.8, b1: 3.6, b2: 3.9, ffx: 5, ffy: -4, fbx: 0, eye: 1 }, 'io'], [0.7, { spin: -1.5, y: 9.4, x: -5, a1: 2.6, a2: 2.9, w: K ? 1.75 : 1.5, b1: 3.4, b2: 3.7, ffx: 1.5, ffy: 0, fbx: -1, fby: -0.5, eye: 1 }, 'in'], [1, { spin: -1.53, y: 9.6, x: -5, a1: 2.7, a2: 3.0, w: K ? 1.75 : 1.5, b1: 3.4, b2: 3.6, ffx: 1.5, ffy: 0.4, fbx: -1, fby: 0.4, eye: 1 }]]) };
  c.fly = { n: 18, dur: 1.4, loop: true, pose: t => ({ ...R, y: 1.6 + sin(t) * 0.5, lean: 0.2, ffx: 6, fbx: -6, a1: K ? 2.5 : 0.9, a2: K ? 2.2 : 0.1, w: K ? 2.55 : -1.35, b1: 2.7, b2: 2.9 + sin(t) * 0.08, wv: 1 }), wind: t => [-900, -260 + 200 * sin(t * 2) + 90 * sin(t * 3)] };
  c.sit = { n: 24, dur: 3.2, loop: true, pose: t => ({ ...R, y: 7.6 + sin(t) * 0.4, lean: 0, hy: 0.4 + sin(t) * 0.3, a1: 1.25, a2: 0.9, b1: 1.95, b2: 1.6, sit: 1, wv: 0, eye: 1 }), wind: t => [-30 + 24 * sin(t), -60 - 40 * sin(t * 2)] };
  return c;
}
export type ClipName = 'idle' | 'run' | 'jump' | 'fall' | 'land' | 'flip' | 'dash' | `atk${0 | 1 | 2}` | `atkA${0 | 1 | 2}` | `atkR${0 | 1 | 2}` | `cast${0 | 1 | 2 | 3 | 4 | 5}` | 'hurt' | 'dead' | 'fly' | 'sit';
const SETS: Record<Cls, Record<string, Clip>> = { kiem: clips('kiem'), phap: clips('phap') };
interface Slot { at: number; n: number; dur: number; loop: boolean }
const table = (l: Record<string, Clip>) => { let at = 0; return Object.fromEntries(Object.entries(l).map(([k, c]) => { const s: Slot = { at, n: c.n, dur: c.dur, loop: !!c.loop }; at += c.n; return [k, s]; })) as Record<ClipName, Slot>; };
/** Vị trí từng đoạn trong tấm khung hình. */
export const CLIP: Record<Cls, Record<ClipName, Slot>> = { kiem: table(SETS.kiem), phap: table(SETS.phap) };
/** Số thứ tự khung của một đoạn sau t giây. */
export function frameAt(cls: Cls, k: ClipName, t: number): number { const s = CLIP[cls][k], i = Math.floor(t / s.dur * s.n); return s.at + (s.loop ? ((i % s.n) + s.n) % s.n : Math.max(0, Math.min(s.n - 1, i))); }

export function heroLook(o: HeroLook, armed = true): Look {
  const K = o.cls === 'kiem', w = { kind: K ? 'sword' as const : 'staff' as const, tier: o.weapon, blade: BLADES[o.weapon], glow: rgb(GLOW[o.weapon]) };
  if (o.shadow) return { robe: ramp('#25101a', '#4a1a2c', '#8a2c46'), pants: flat('#1c0a12'), skin: ramp('#3a1a29', '#51283a', '#6b3a4e'), hair: ramp('#0c0408', '#1c0a12', '#3a1522'), sash: ramp('#a81c34', '#ff3d5a', '#ff8a9a'), boot: flat('#14080e'), collar: rgb('#ff3d5a'), eye: rgb('#ff6a7e'), glint: false, weapon: { ...w, blade: ramp('#a81c34', '#ff3d5a', '#ffb0ba'), glow: rgb('#ffd0d6') } };
  return { robe: ROBES[o.cls][o.robe], pants: ramp('#3c3548', '#554c66', '#6e6482'), skin: ramp('#dba583', '#f8d8b8', '#ffe9d2'), hair: ramp('#1a1522', '#2f2638', '#5a4a70'), sash: o.robe === 4 ? ramp('#a87420', '#f0b840', '#fff0a8') : o.robe === 5 ? ramp('#8894a8', '#d4deea', '#ffffff') : K ? ramp('#8f2f2c', '#cf4a40', '#f0806c') : ramp('#a87c2c', '#e4b850', '#ffe08c'), boot: ramp('#241c2a', '#3f3345', '#5c4d64'), collar: rgb(o.robe === 3 ? (K ? '#5d86c8' : '#9468c8') : o.robe === 4 ? '#ffd070' : o.robe === 5 ? '#c8fff0' : '#f2ead8'), eye: rgb('#231a2c'), glint: true, weapon: armed ? w : undefined };
}
/** Tất cả khung hình của một bộ trang phục, nướng dần để đổi đồ hay gặp người lạ không bị khựng. */
export function heroOven(o: HeroLook): Oven {
  const look = heroLook(o), jobs: ((r: Ras) => void)[] = []; for (const c of Object.values(SETS[o.cls])) { let f: ReturnType<typeof clipPainter> | null = null; for (let i = 0; i < c.n; i++) jobs.push(r => (f ??= clipPainter(c, look, HERO.fx, HERO.fy))(r, i)); }
  return oven(HERO.w, HERO.h, jobs.length, (r, i) => jobs[i](r));
}
export const heroAtlas = (o: HeroLook): Atlas => { const v = heroOven(o); v.step(1e9); return v.atlas!; };
/** Một khung đơn lẻ, dùng cho chân dung và màn chọn nhân vật. */
export function heroStill(o: HeroLook, clip: ClipName, t: number, armed = true): HTMLCanvasElement {
  const c = SETS[o.cls][clip], f = clipPainter(c, heroLook(o, armed), HERO.fx, HERO.fy), i = Math.min(c.n - 1, Math.floor(t * c.n)); return bake(HERO.w, HERO.h, 1, r => f(r, i)).c;
}
/** Dải khung của một đoạn, dùng để chạy hoạt ảnh trên giao diện. */
export function heroReel(o: HeroLook, clip: ClipName): Atlas { const c = SETS[o.cls][clip], f = clipPainter(c, heroLook(o), HERO.fx, HERO.fy); return bake(HERO.w, HERO.h, c.n, f); }

// ---------- Vệt vũ khí: quét đúng theo đường đi của lưỡi kiếm ----------
export const TRAIL = { w: 112, h: 96, fx: 52, fy: 76 };
const TRAILED = ['atk0', 'atk1', 'atk2', 'atkA0', 'atkA1', 'atkA2', 'atkR0', 'atkR1', 'atkR2', 'cast0', 'cast3', 'cast5'] as const;
export function trailAtlas(cls: Cls): { atlas: Atlas; at: Partial<Record<ClipName, number>> } {
  const at: Partial<Record<ClipName, number>> = {}, jobs: ((r: Ras) => void)[] = [], K = cls === 'kiem', long = K ? 24 : 18;
  for (const k of TRAILED) {
    const c = SETS[cls][k], big = k.endsWith('2') || k.startsWith('cast'), col = K ? (big ? ['#ffb84a', '#ffe9a8'] : ['#4ab0ff', '#c8f0ff']) : ['#9a5aff', '#e8d0ff'], lo = rgb(col[0]), hi = rgb(col[1]); at[k] = jobs.length;
    for (let i = 0; i < c.n; i++) jobs.push(r => {
      const t1 = (i + 0.5) / c.n, span = 0.2, N = 26, a = new Float32Array(r.w * r.h), kk = new Float32Array(r.w * r.h);
      for (let s = 0; s < N; s++) {
        const u0 = Math.max(0, t1 - span * (1 - s / N)), u1 = Math.max(0, t1 - span * (1 - (s + 1) / N)), p0 = c.pose(u0), p1 = c.pose(u1), A = solve(p0, TRAIL.fx, TRAIL.fy, long), B = solve(p1, TRAIL.fx, TRAIL.fy, long), sp = Math.hypot(A.tip.x - B.tip.x, A.tip.y - B.tip.y) / ((u1 - u0) * c.dur || 1);
        if (sp < 260) continue; const f = (s + 1) / N, pw = Math.min(1, (sp - 260) / 500) * f;
        const steps = Math.ceil(Math.hypot(A.tip.x - B.tip.x, A.tip.y - B.tip.y) * 1.6) + 1;
        for (let q = 0; q <= steps; q++) { const e = q / steps, gx = lerp(A.hand.x, B.hand.x, e), gy = lerp(A.hand.y, B.hand.y, e), an = lerp(p0.w + p0.spin, p1.w + p1.spin, e), cx = Math.cos(an), cy = Math.sin(an); for (let d = long * (1 - 0.62 * f); d <= long; d += 0.5) { const x = Math.round(gx + cx * d), y = Math.round(gy + cy * d); if (x < 0 || y < 0 || x >= r.w || y >= r.h) continue; const j = y * r.w + x, v = pw * clamp01(0.25 + (d / long - 0.38) * 1.3); if (v > a[j]) { a[j] = v; kk[j] = d / long; } } }
      }
      for (let j = 0; j < a.length; j++) if (a[j] > 0.04) { const v = a[j], c2 = kk[j] > 0.93 || v > 0.86 ? 0xffffffff : v > 0.5 ? hi : lo; r.d[j] = ((Math.round(Math.min(1, v * 1.25) * 5) / 5 * 255 << 24) | (c2 & 0xffffff)) >>> 0; }
    });
  }
  return { atlas: bake(TRAIL.w, TRAIL.h, jobs.length, (r, i) => jobs[i](r), false), at };
}
export { cell };
