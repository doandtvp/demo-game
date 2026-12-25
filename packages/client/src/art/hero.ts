import { strip, mix } from './px';

export const HERO = { w: 52, h: 46, fx: 26, fy: 43 };
/** Thứ tự khung hình trong dải. */
export const HF = { idle: [0, 1, 2, 3], run: [4, 5, 6, 7, 8, 9], jump: [10], fall: [11], atk: [12, 13, 14, 15, 16, 17], cast: [18, 19], dash: [20], fly: [21, 22], hurt: [23], dead: [24] };
const N = 25;
export interface HeroLook { cls: 'kiem' | 'phap'; robe: number; weapon: number; shadow?: boolean }
const ROBES = {
  kiem: [['#7d8fa8', '#a9b8cc', '#4f5f78'], ['#4f9a86', '#8ed0b4', '#2f6459'], ['#4b5a86', '#8ea2dc', '#2c3558'], ['#e8eef8', '#ffffff', '#9db4d8']],
  phap: [['#9a7f92', '#c4aabd', '#6a5265'], ['#6f9a58', '#a9d088', '#446239'], ['#6a4a8c', '#a884d4', '#41295c'], ['#f0e6fa', '#ffffff', '#b89adc']],
};
const BLADE = ['#b98f5e', '#9fe0a8', '#8fa4e6', '#e4f4ff'], GLOW = ['#d8b27a', '#d8ffd8', '#cfd8ff', '#ffffff'];

interface Pose { dy?: number; lean?: number; l1?: number; l2?: number; k1?: number; k2?: number; arm: number; wa: number; back?: number; hair?: number; eyes?: 'open' | 'shut' | 'fierce'; crouch?: number }
function pose(i: number): Pose {
  if (i < 4) return { dy: [0, 0, 1, 1][i], arm: 0.9, wa: 1.95, hair: [0, 0, 1, 1][i], eyes: i === 3 ? 'open' : 'open' };
  if (i < 10) { const k = i - 4, s = Math.sin(k / 6 * Math.PI * 2), c = Math.cos(k / 6 * Math.PI * 2); return { dy: Math.abs(c) > 0.7 ? 0 : -1, lean: 2, l1: Math.round(s * 5), l2: Math.round(-s * 5), k1: c > 0.3 ? 2 : 0, k2: c < -0.3 ? 2 : 0, arm: 1.6 - s * 0.7, wa: 2.7, hair: 3 + (k % 2), back: 1.2 + s }; }
  if (i === 10) return { dy: -1, lean: 1, l1: 2, l2: -3, k1: 3, k2: 1, arm: -0.5, wa: -1.1, hair: 0, back: 2.4 };
  if (i === 11) return { l1: 3, l2: -3, k1: 1, k2: 2, arm: -0.3, wa: -0.6, hair: -3, back: 2.6 };
  if (i < 18) {
    const a: Pose[] = [
      { arm: -2.3, wa: -2.6, lean: -1, l1: 2, l2: -3 }, { arm: 0.4, wa: 0.55, lean: 3, l1: 5, l2: -4 },
      { arm: 1.9, wa: 2.3, lean: 0, l1: 2, l2: -3 }, { arm: -0.5, wa: -0.75, lean: 3, l1: 5, l2: -4 },
      { arm: -1.9, wa: -1.75, dy: -2, lean: -1, l1: 2, l2: -2 }, { arm: 0.7, wa: 0.95, lean: 4, l1: 6, l2: -4, crouch: 1 },
    ];
    return { ...a[i - 12], eyes: 'fierce', hair: 2, back: 2.6 };
  }
  if (i < 20) return { arm: i === 18 ? -1.5 : -1.1, wa: -1.57, dy: i === 18 ? 0 : -1, l1: 2, l2: -2, eyes: 'shut', hair: i - 18, back: -1.3 };
  if (i === 20) return { lean: 5, l1: 6, l2: -6, k1: 1, k2: 3, arm: 2.6, wa: 2.9, eyes: 'fierce', hair: 6, back: 2.9 };
  if (i < 23) return { l1: 2, l2: -2, arm: 1.1, wa: 1.9, hair: 4 + (i - 21), back: 2.4, lean: 1 };
  if (i === 23) return { lean: -3, l1: 3, l2: -1, arm: -0.9, wa: -0.4, eyes: 'shut', hair: -2, back: 2.8 };
  return { arm: 1, wa: 1.4, eyes: 'shut' };
}

export function heroStrip(o: HeroLook, armed = true): HTMLCanvasElement {
  let [mid, hi, lo] = ROBES[o.cls][o.robe], skin = '#f6d2b0', skinLo = '#d9a582', hair = '#2b2233', hairHi = '#4d3f5c', sash = o.cls === 'kiem' ? '#c8493f' : '#e0b24a', boot = '#3a2f3f', eye = '#201828';
  let blade = BLADE[o.weapon], glow = GLOW[o.weapon];
  if (o.shadow) { [mid, hi, lo] = ['#3a1522', '#6b2236', '#1f0a14']; skin = '#51283a'; skinLo = '#3a1a29'; hair = '#14080e'; hairHi = '#3a1522'; sash = '#ff3d5a'; boot = '#14080e'; eye = '#ff5a6e'; blade = '#ff3d5a'; glow = '#ffb0ba'; }
  return strip(HERO.w, HERO.h, N, (p, i) => {
    const q = pose(i);
    if (i === 24) { // nằm
      p.e(26, 38, 9, 3, mid).r(18, 37, 16, 2, hi).e(14, 37, 5, 5, skin).e(12, 36, 5, 5, hair).r(33, 38, 7, 3, boot).p(15, 38, eye);
      if (armed) p.l(28, 42, 44, 42, blade, 2);
      return;
    }
    const X = 26, Y = 43, dy = (q.dy ?? 0) + (q.crouch ?? 0), lean = q.lean ?? 0, bx = X + Math.round(lean * 0.5), hx = X + lean, top = Y - 20 + dy;
    const legs = (l: number, k: number, c: string) => { p.l(X - 1 + l * 0.25, Y - 8 + dy, X + l * 0.8, Y - 3 - k * 0.5, lo, 3); p.r(X + l * 0.8 - 2, Y - 3 - k, 4, 3, c); };
    const arm = (a: number, c: string, sx: number) => { const x = bx + sx, y = top + 5; const ex = x + Math.cos(a) * 6, ey = y + Math.sin(a) * 6; p.l(x, y, ex, ey, c, 3); p.r(ex - 1, ey - 1, 2, 2, skin); return [ex, ey] as const; };
    // tóc dài và dải lụa bay phía sau
    const hv = q.hair ?? 0;
    p.l(hx - 5, top - 6, hx - 7 - hv, top + 5 - Math.abs(hv) * 0.7, hair, 3).l(hx - 6, top - 9, hx - 10 - hv, top - 4 - (hv > 3 ? 3 : 0), sash, 1);
    if (q.back !== undefined) arm(q.back, lo, -2); else arm(1.7, lo, -3);
    legs(q.l2 ?? -2, q.k2 ?? 0, mix(boot, '#000000', 0.25)); legs(q.l1 ?? 2, q.k1 ?? 0, boot);
    // áo bào
    for (let y = 0; y < 13; y++) { const w = y < 6 ? 8 : 8 + (y - 5) * 0.75, off = Math.round((lean * 0.5) * (1 - y / 13)); p.r(X + off - w / 2, top + 1 + y, w, 1, mid); p.r(X + off - w / 2, top + 1 + y, 2, 1, lo); if (y < 12) p.r(X + off + w / 2 - 2, top + 1 + y, 1, 1, hi); }
    p.l(bx + 1, top + 1, bx - 1, top + 6, hi, 2).r(bx - 4, top + 7, 9, 2, sash).r(bx + 1, top + 9, 2, 4, sash);
    // đầu
    p.e(hx, top - 5, 6, 6, skin).r(hx - 5, top - 1, 9, 1, skinLo);
    p.e(hx - 1, top - 9, 6, 4, hair).r(hx - 7, top - 9, 4, 7, hair).r(hx + 3, top - 9, 2, 3, hair).r(hx - 1, top - 8, 3, 2, hair).r(hx - 3, top - 12, 5, 1, hairHi);
    p.e(hx - 2, top - 14, 2, 2, hair).r(hx - 4, top - 12, 5, 1, sash).p(hx - 1, top - 15, hairHi); // búi tóc
    if (q.eyes === 'shut') p.r(hx, top - 4, 2, 1, eye).r(hx + 4, top - 4, 2, 1, eye);
    else { p.r(hx, top - 5, 2, 3, eye).r(hx + 4, top - 5, 1, 3, eye); if (!o.shadow) p.p(hx, top - 5, '#ffffff'); if (q.eyes === 'fierce') p.r(hx - 1, top - 7, 3, 1, eye).r(hx + 4, top - 7, 2, 1, eye); }
    if (!o.shadow) p.p(hx + 1, top - 1, '#e08f7a').p(hx - 1, top - 2, '#f0b094');
    // vũ khí rồi tới tay trước
    const a = q.arm, hx2 = bx + 2 + Math.cos(a) * 6, hy2 = top + 5 + Math.sin(a) * 6;
    if (armed) {
      const w = q.wa, cx = Math.cos(w), sy = Math.sin(w);
      if (o.cls === 'kiem') { p.l(hx2 - cx * 3, hy2 - sy * 3, hx2, hy2, '#6b4a2f', 2).l(hx2 + cx * 2, hy2 + sy * 2, hx2 + cx * 17, hy2 + sy * 17, blade, 2).l(hx2 + cx * 4, hy2 + sy * 4 - 0.6, hx2 + cx * 15, hy2 + sy * 15 - 0.6, glow, 1); p.l(hx2 + cx * 2 - sy * 2, hy2 + sy * 2 + cx * 2, hx2 + cx * 2 + sy * 2, hy2 + sy * 2 - cx * 2, '#e0b24a', 1); }
      else { const v = i < 4 || i > 17 && i < 20 ? -1.45 : w; const c2 = Math.cos(v), s2 = Math.sin(v); p.l(hx2 - c2 * 9, hy2 - s2 * 9, hx2 + c2 * 11, hy2 + s2 * 11, '#7a5638', 2).e(hx2 + c2 * 13, hy2 + s2 * 13, 3, 3, blade).p(hx2 + c2 * 13 - 1, hy2 + s2 * 13 - 1, glow).p(hx2 + c2 * 13, hy2 + s2 * 13 - 1, glow); }
    }
    arm(a, mid, 2);
  });
}
