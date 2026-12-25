import type { MobId } from '@ctl/shared';
import { Atlas, auto, bake, clamp01, dark, lerp, mixc, ramp, Ramp, Ras, rgb, smooth } from './ras';

/** Trạng thái liên tục của một con quái: w pha bước, a độ mạnh bước, b nhịp thở, còn lại là tiến độ 0..1 của từng động tác. */
interface M { w: number; a: number; b: number; wind: number; act: number; hurt: number; t: number; howl: number }
export type MobClip = 'idle' | 'walk' | 'wind' | 'act' | 'hurt' | 'die' | 'rush' | 'howl';
interface Def { w: number; h: number; walk: number; draw: (r: Ras, m: M, C: number, G: number) => void; glow?: string }
export interface MobSheet { atlas: Atlas; w: number; h: number; fx: number; fy: number; clip: Record<MobClip, { at: number; n: number; dur: number; loop: boolean }> }

const T2 = Math.PI * 2, S = (t: number) => Math.sin(t * T2), Co = (t: number) => Math.cos(t * T2), W = 0xffffffff, INK = rgb('#1a1420'), R = ramp;
/** Chi hai đốt: đầu gối lệch theo bend. */
function limb(r: Ras, x0: number, y0: number, x1: number, y1: number, bend: number, r0: number, r1: number, c: Ramp) { const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy) || 1, mx = (x0 + x1) / 2 - dy / l * bend, my = (y0 + y1) / 2 + dx / l * bend; r.part().cap(x0, y0, r0, mx, my, (r0 + r1) / 2, c).cap(mx, my, (r0 + r1) / 2, x1, y1, r1, c); }
/** Bước chân thú: trả về vị trí bàn chân theo pha. */
const step = (x: number, G: number, ph: number, stride: number, lift: number) => { ph -= Math.floor(ph); return ph < 0.5 ? [x + lerp(stride, -stride, ph * 2), G] : [x + lerp(-stride, stride, smooth(ph * 2 - 1)), G - Math.sin((ph * 2 - 1) * Math.PI) * lift]; };
/** Đuôi hoặc dây lượn sóng. */
function tail(r: Ras, x: number, y: number, a: number, n: number, len: number, r0: number, r1: number, c: Ramp, wave: (i: number) => number) { r.part(); let px = x, py = y; for (let i = 0; i < n; i++) { a += wave(i); const nx = px + Math.cos(a) * len, ny = py + Math.sin(a) * len; r.cap(px, py, lerp(r0, r1, i / n), nx, ny, lerp(r0, r1, (i + 1) / n), c); px = nx; py = ny; } return [px, py] as const; }
const bump = (k: number) => Math.sin(Math.PI * clamp01(k));

const DEFS: Record<Exclude<MobId, 'tam_ma'>, Def> = {
  moc_nhan: { w: 52, h: 48, walk: 1, draw: (r, m, C, G) => {
    const k = m.hurt ? Math.sin(m.hurt * 11) * (1 - m.hurt) * 0.42 : m.b * 0.012, wd = R('#7d5836', '#b58654', '#dcb27c'), dk = R('#4c3422', '#7a5638', '#a07a50'), P = (x: number, y: number): [number, number] => [C + x * Math.cos(k) - y * Math.sin(k), G + x * Math.sin(k) + y * Math.cos(k)];
    r.part().cap(C - 8, G - 1, 1.6, C + 8, G - 1, 1.6, dk).cap(C, G - 2, 1.8, ...P(0, -14), 1.8, dk); r.part().cap(...P(-13, -20), 1.6, ...P(13, -20), 1.6, dk); for (const x of [-13, 13]) r.part().ell(...P(x, -20), 2.6, 2.6, wd);
    r.part().ell(...P(0, -17), 6.6, 8.4, wd); for (const y of [-21, -17, -13]) r.line(...P(-5, y), ...P(5, y), dk[1]); r.line(...P(-3, -23), ...P(4, -11), rgb('#d8c8a0'), 1); r.part().cap(...P(-4, -26), 1.4, ...P(4, -26), 1.4, R('#8f2f2c', '#cf4a40', '#f0806c'));
    r.line(...P(-4, -26), P(-4, -26)[0] - 6, P(-4, -26)[1] + 4 + m.b, rgb('#cf4a40'), 1); r.part().ell(...P(0, -32), 6, 5.8, wd); r.line(...P(-3, -33), ...P(-1, -31), INK).line(...P(-1, -33), ...P(-3, -31), INK).line(...P(2, -33), ...P(4, -31), INK).line(...P(4, -33), ...P(2, -31), INK).line(...P(-1, -29), ...P(2, -29), INK);
  } },
  linh_thu: { w: 48, h: 34, walk: 0.42, glow: '#8ae8ff', draw: (r, m, C, G) => {
    const fur = R('#665a74', '#93849f', '#bcb0c6'), bel = R('#a89cb0', '#d2c6d8', '#ece4f0'), pk = R('#b87868', '#e0a494', '#f4c8bc'), hop = m.a * Math.max(0, S(m.w)) * 4, x = C - 2 - m.wind * 4 + bump(m.act * 1.3) * 8 - m.hurt * 3, y = G - 7 - hop + m.wind * 1.5 + m.b * 0.4, st = m.a * S(m.w + 0.1) * 4;
    tail(r, x - 7, y + 2, Math.PI + 0.25 - m.wind * 0.6, 7, 2, 1, 0.55, pk, i => S(m.t + i * 0.1 + m.w) * 0.24 - 0.12);
    r.part().ell(x - 4 - st * 0.7, G - 1 - hop * 0.7, 3, 1.4, pk).part().ell(x + 5 + st * 0.6, G - 1 - hop * 0.4, 2.2, 1.2, pk);
    r.part().ell(x - 1, y, 8.6, 6 - m.wind * 0.6, fur, -0.12 - hop * 0.03).ell(x + 0.5, y + 2.6, 6, 3, bel);
    r.part().cap(x - 4, y - 5, 1.1, x - 6, y - 9.5, 0.4, R('#4aa8d8', '#8ae8ff', '#ffffff')).cap(x - 1, y - 5.6, 1.2, x - 1, y - 11 - m.wind, 0.4, R('#4aa8d8', '#8ae8ff', '#ffffff'));
    const hx = x + 7.5 + m.wind * 0.5, hy = y - 2.5 + m.b * 0.3 + m.wind, e = m.t > 0.4 && m.t < 0.5 ? 1 : 0; r.part().ell(hx - 3, hy - 5 - e, 2.4, 3.2, fur, -0.3).ell(hx - 3, hy - 4.6 - e, 1.3, 2, pk, -0.3); r.part().ell(hx, hy, 5.2, 4.4, fur, 0.15).ell(hx + 2.6, hy + 1.5, 3, 2.2, bel); r.part().ell(hx + 0.6, hy - 5, 2.2, 3, fur, 0.15).ell(hx + 0.7, hy - 4.6, 1.1, 1.8, pk, 0.15);
    if (m.hurt) r.line(hx + 1, hy - 1, hx + 3, hy + 1, INK).line(hx + 3, hy - 1, hx + 1, hy + 1, INK); else r.box(hx + 1, hy - 1.6, 2, 3, INK).dot(hx + 1, hy - 1.6, W); r.dot(hx + 5.4, hy + 0.6, rgb('#e07a78')); if (m.act > 0.1 && m.act < 0.7) r.box(hx + 3, hy + 3, 2, 1, W); if (m.wind) r.line(hx, hy - 3.4, hx + 3, hy - 2.4, INK);
  } },
  son_tru: { w: 64, h: 44, walk: 0.62, draw: (r, m, C, G) => {
    const fur = R('#4a3128', '#71503e', '#987258'), dk = R('#281a16', '#40291f', '#5c4032'), sn = R('#94604e', '#c08a74', '#dcac96'), bone = R('#cbb894', '#f4ead2', '#ffffff'), g = m.a, bob = g * S(m.w * 2) * 1.1, x = C - 3 - m.wind * 4 + m.act * 2 - m.hurt * 3, y = G - 14 + bob + m.b * 0.5 + m.wind * 1.5, paw = m.wind ? Math.max(0, Math.sin(m.wind * 14)) * 4 : 0;
    const L = (hx: number, ph: number, c: Ramp, up = 0) => { const [fx, fy] = step(x + hx, G - 1, m.w + ph, g * 5.5, 5); limb(r, x + hx, y + 4, fx - up, fy - up * 0.8, 1.6, 3.2, 1.9, c); r.part().cap(fx - up, fy - up * 0.8, 1.8, fx + 1.2 - up, fy + 0.3 - up * 0.8, 1.3, dk); };
    L(-8, 0.5, dark(fur)); L(9, 0.05, dark(fur)); tail(r, x - 13, y - 2, Math.PI + 0.7, 4, 2, 1, 0.6, dk, i => S(m.t * 2 + i * 0.15) * 0.4);
    r.part().ell(x - 2, y, 13.5, 8.6, fur, 0.04).ell(x - 3, y + 4, 10, 4, R('#5a3e32', '#85624e', '#a07c64')); L(-10, 0, fur); L(7, 0.55, fur, paw);
    const hd = m.wind * 3 - m.act * 1, hx = x + 13, hy = y + 0.5 + hd + g * S(m.w * 2 + 0.2) * 0.8; r.part(); for (let k = 0; k < 8; k++) { const q = k / 7, bx = x - 11 + q * 19, h2 = 4.5 + (k % 2) * 1.6 + m.wind * 2.6 + m.act * 1.5; r.poly([bx - 1.8, y - 5.8 - Math.sin(q * 3) * 2.2, bx + 2.6, y - 6 - Math.sin(q * 3) * 2.2, bx - 1.6 - m.a * 1.4, y - 6 - Math.sin(q * 3) * 2.4 - h2], dk, 0.8); }
    r.part().ell(hx, hy, 7.6, 6.8, fur, 0.2 + m.wind * 0.3); r.part().poly([hx - 4, hy - 5, hx - 3.6, hy - 11 + m.act * 2, hx + 1, hy - 6], dk); r.part().cap(hx + 4, hy + 1.6, 3.6, hx + 8, hy + 2.4, 3, sn).dot(hx + 10, hy + 1.6, INK).dot(hx + 10, hy + 3.4, INK);
    r.part().cap(hx + 4, hy + 5, 1.2, hx + 8, hy + 3.4, 1, bone).cap(hx + 8, hy + 3.4, 1, hx + 9, hy - 1.4, 0.5, bone); const ey = rgb(m.wind || m.act ? '#ff4030' : '#ffb84a'); r.box(hx + 1, hy - 2.4, 2, 2, ey).line(hx - 0.4, hy - 4, hx + 3.6, hy - 2.8, dk[0]); if (m.wind > 0.3) r.dot(hx + 12, hy + 1 - m.wind * 2, rgb('#ffffff', 0.7)).dot(hx + 13.5, hy - m.wind * 3, rgb('#ffffff', 0.5));
  } },
  truc_yeu: { w: 64, h: 56, walk: 0.6, glow: '#c8ff8a', draw: (r, m, C, G) => {
    const bam = R('#4f8a3c', '#7cb858', '#b8e088'), jt = R('#33602a', '#4f8240', '#7cae5c'), lf = R('#3f8a38', '#68b84e', '#a8e078'), x = C - m.wind * 3 + bump(m.act * 1.2) * 5 - m.hurt * 3, sw = m.b * 0.02 + m.a * S(m.w) * 0.05 - m.wind * 0.18 + bump(m.act) * 0.24 - m.hurt * 0.25, y0 = G - 10 - m.a * Math.abs(S(m.w)) * 1.4;
    for (const [o, c] of [[0.5, dark(bam)], [0, bam]] as const) { const [fx, fy] = step(x + (o ? 3 : -3), G - 1, m.w + o, m.a * 5, 4); limb(r, x + (o ? 2.5 : -2.5), y0, fx, fy, -1, 1.9, 1.6, c); for (const d of [-2.4, 0, 2.6]) r.line(fx, fy, fx + d, fy + 1, jt[1]); }
    const P = (d: number, n = 0): [number, number] => { const a = -Math.PI / 2 + sw * (0.4 + d / 26); return [x + Math.cos(a) * d - Math.sin(a) * n, y0 + Math.sin(a) * d + Math.cos(a) * n]; };
    const arm = (n: number, ang: number, c: Ramp, big: boolean) => { const s = P(15, n), e: [number, number] = [s[0] + Math.cos(ang) * 7, s[1] + Math.sin(ang) * 7], a2 = ang + (big ? 0.35 : 0.5), h: [number, number] = [e[0] + Math.cos(a2) * 7, e[1] + Math.sin(a2) * 7]; r.part().cap(...s, 1.7, ...e, 1.5, c).cap(...e, 1.5, ...h, 1.2, c); r.part(); for (const d of [-0.55, 0, 0.55]) r.poly([h[0] - Math.sin(a2 + d), h[1] + Math.cos(a2 + d), h[0] + Math.sin(a2 + d), h[1] - Math.cos(a2 + d), h[0] + Math.cos(a2 + d) * 6, h[1] + Math.sin(a2 + d) * 6], lf, 0.6); };
    arm(-4, 2.3 + m.a * S(m.w) * 0.5 + m.b * 0.08, dark(bam), false);
    r.part(); for (let k = 0; k < 3; k++) { r.cap(...P(k * 7.4), 4.9, ...P(k * 7.4 + 6), 4.9, bam); } for (let k = 0; k < 4; k++) r.cap(...P(k * 7.3 - 0.6, -5.4), 1, ...P(k * 7.3 - 0.6, 5.6), 1, R('#2c5426', '#3f6e36', '#c8f098')); r.line(...P(2, -3), ...P(5, -3), bam[2]).line(...P(17, -3.6), ...P(20, -3.6), bam[2]);
    r.part(); for (let k = 0; k < 6; k++) { const a = -Math.PI / 2 - 1.15 + k * 0.45 + S(m.t + k * 0.13) * 0.09 + sw * 2, b = P(21, (k - 2.5) * 1.6), l = 9 + (k % 2) * 4; r.poly([b[0] - 1.6, b[1], b[0] + 1.6, b[1], b[0] + Math.cos(a) * l, b[1] + Math.sin(a) * l], lf, 0.8); }
    const e1 = P(12.5, 0), e2 = P(12.5, 4), ey = rgb(m.wind || m.act ? '#ff6a40' : '#ffe870'); r.box(e1[0] - 1, e1[1] - 1.5, 3, 3, INK).dot(e1[0], e1[1], ey).dot(e1[0] + 1, e1[1], ey).box(e2[0] - 0.5, e2[1] - 1.5, 2, 3, INK).dot(e2[0], e2[1], ey); const mo = P(7, 2.4); if (m.wind || m.act) r.ell(mo[0], mo[1], 2.2, 1.8, [INK, INK, INK]); else r.line(...P(7, 0), ...P(7.6, 4), INK);
    arm(3.4, m.act ? lerp(-1.7, 0.75, smooth(m.act * 3)) + clamp01(m.act * 2 - 1) * 0.6 : lerp(1.15 - m.a * S(m.w) * 0.6 + m.b * 0.08, -1.95, smooth(m.wind)), bam, true);
  } },
  thanh_xa: { w: 66, h: 46, walk: 0.7, glow: '#c6ff5a', draw: (r, m, C, G) => {
    const sk = R('#24705e', '#3da58a', '#7ed8b4'), bl = R('#98c89c', '#cdf0c4', '#f0ffe4'), N = 13, pts: [number, number][] = [], str = bump(m.act * 1.4), x0 = C - 24 + m.wind * 5; r.part();
    for (let i = 0; i <= N; i++) { const q = i / N; pts.push([x0 + q * (30 - m.wind * 8), G - 3.4 - Math.max(0, S(q * 1.25 - m.w - m.t * (1 - m.a))) * (2.2 + m.a * 1.6) * Math.sin(q * Math.PI) - (m.wind * 2)]); }
    for (let i = 1; i <= N; i++) r.cap(...pts[i - 1], lerp(0.6, 3.6, Math.min(1, (i - 1) / 6)), ...pts[i], lerp(0.6, 3.6, Math.min(1, i / 6)), sk); for (let i = 3; i < N; i += 2) r.box(pts[i][0] - 1, pts[i][1] - 3, 2, 1, rgb('#1b5648'));
    const [bx, by] = pts[N], hx = bx + 5 - m.wind * 7 + str * 14 + m.b * 0.6 - m.hurt * 5, hy = G - 19 + m.b * 0.8 - m.wind * 4 + str * 8 + m.hurt * 2, mx = bx + 5 - m.wind * 2 + str * 3, my = (by + hy) / 2;
    r.part(); let px = bx, py = by; for (let i = 1; i <= 7; i++) { const q = i / 7, nx = (1 - q) ** 2 * bx + 2 * q * (1 - q) * (mx + 4) + q * q * hx, ny = (1 - q) ** 2 * by + 2 * q * (1 - q) * my + q * q * hy; r.cap(px, py, lerp(3.6, 2.8, q), nx, ny, lerp(3.6, 2.8, q), sk); r.line(px + 1.6, py + 0.8, nx + 1.6, ny + 0.8, bl[1], 2); px = nx; py = ny; }
    const hood = 3.4 + m.wind * 3; r.part().poly([hx - 2, hy + 7, hx - hood - 1.4, hy, hx - 2, hy - 4.4, hx + 2, hy + 1], sk); r.part().ell(hx + 1.4, hy - 1, 5.6, 3.9, sk, -0.05 + m.wind * -0.35); r.part().poly([hx - 1, hy - 4, hx + 1, hy - 9 - m.wind, hx + 2.6, hy - 4], R('#b8402c', '#e86848', '#ffa888'));
    if (m.act > 0.05 && m.act < 0.75) { r.part().poly([hx + 2, hy + 1, hx + 8, hy + 5, hx + 2, hy + 4], sk).poly([hx + 2, hy, hx + 7, hy - 1, hx + 7, hy + 3], R('#8a2438', '#c04058', '#e07080')); r.line(hx + 6, hy, hx + 6, hy + 2.4, W); } else if (m.t % 0.5 > 0.32 && !m.wind) r.line(hx + 6, hy + 0.6, hx + 10, hy + 0.6 + S(m.t * 6), rgb('#ff5a6a')).dot(hx + 11, hy - 0.4, rgb('#ff5a6a'));
    if (m.wind) r.ell(hx + 5.6, hy + 1.6, 1 + m.wind * 2.2, 1 + m.wind * 2, R('#7ac83a', '#b8f05a', '#f0ffb0')); r.box(hx + 1.6, hy - 2.6, 2, 2, rgb('#ffe870')).dot(hx + 2.6, hy - 2, INK).line(hx + 0.6, hy - 4, hx + 4, hy - 3, sk[0]);
  } },
  hac_bien: { w: 64, h: 50, walk: 0.42, draw: (r, m, C, G) => {
    const bd = R('#3a2e60', '#5c4a90', '#8a76bc'), mb = R('#33285a', '#4c3d7c', '#6e5ca4'), bn = rgb('#a08ccc'), fl = m.wind ? -0.85 + S(m.t * 3) * 0.12 : m.act ? 0.55 : Co(m.w), y = G - 14 - Co(m.w + 0.08) * (m.wind || m.act ? 0 : 1.6) - m.wind * 2 + m.hurt * 2, x = C;
    for (const d of [-1, 1]) { const sh: [number, number] = [x + d * 3.5, y - 2], el: [number, number] = [x + d * 11, y - 5 + fl * 6 - 2], tip: [number, number] = [x + d * (22 - Math.abs(fl) * 3), y - 1 + fl * 13], t2: [number, number] = [x + d * 15, y + 6 + fl * 7], t3: [number, number] = [x + d * 8, y + 7 + fl * 2.4], c = d < 0 ? dark(mb, 0.86) : mb; r.part().poly([...sh, ...el, ...tip, lerp(tip[0], t2[0], 0.6), lerp(tip[1], t2[1], 0.6) - 2.4, ...t2, lerp(t2[0], t3[0], 0.5), lerp(t2[1], t3[1], 0.5) - 2, ...t3, x + d * 3, y + 4], c, 0.6); r.line(...sh, ...el, bn).line(...el, ...tip, bn).line(...el, ...t2, mb[2]).line(...el, ...t3, mb[2]).dot(el[0], el[1] - 1, W); }
    r.part().ell(x, y + 1, 5.4, 6.2, bd).ell(x, y + 3.4, 3.4, 3.2, R('#6e5ca4', '#947fc4', '#b8a6de')); for (const d of [-1, 1]) { r.part().poly([x + d * 1, y - 3.4, x + d * 5, y - 2, x + d * (4.6 + m.b * 0.3), y - 9.5 + m.act * 2], bd).line(x + d * 3.4, y - 4, x + d * 4, y - 7, rgb('#d08aa8')); r.line(x + d * 2, y + 7, x + d * 2.4, y + 9 + m.act * 2, bn); }
    const e = rgb(m.wind || m.act ? '#ffd040' : '#ff5a78'); r.box(x - 3, y - 1.4, 2, 2, e).box(x + 2, y - 1.4, 2, 2, e).dot(x - 3, y - 1.4, W).dot(x + 2, y - 1.4, W); if (m.wind || m.act) r.box(x - 1, y + 2, 3, 2 + m.act, rgb('#7a1c38')).dot(x - 1, y + 2, W).dot(x + 1, y + 2, W); else r.dot(x - 1, y + 2.4, W).dot(x + 1, y + 2.4, W);
  } },
  hac_lang: { w: 76, h: 48, walk: 0.46, draw: (r, m, C, G) => wolf(r, m, C - 2, G, 1, R('#34315a', '#565284', '#8580b4'), R('#242142', '#3a3762', '#565284'), R('#7672a4', '#aaa6d0', '#d4d0ec'), rgb('#ffd050')) },
  lang_vuong: { w: 148, h: 100, walk: 0.72, glow: '#ff5068', draw: (r, m, C, G) => {
    wolf(r, m, C - 6, G, 2, R('#2c2848', '#4a4472', '#7a74a8'), R('#1a172e', '#302b50', '#4a4472'), R('#625c8e', '#958eC0', '#c4bee4'), rgb(m.wind || m.act || m.howl ? '#ffe070' : '#ff4058'));
  } },
  van_hac: { w: 72, h: 62, walk: 0.7, glow: '#d8f0ff', draw: (r, m, C, G) => {
    const wh = R('#b4c4da', '#eaf1f8', '#ffffff'), bk = R('#1c2030', '#343a50', '#565e78'), lg = R('#94402f', '#cc6450', '#e88c74'), f = m.wind ? -0.9 + S(m.t * 3) * 0.08 : m.act ? 0.35 : Co(m.w), x = C - 4 + m.act * 3 - m.hurt * 2, y = G - 17 - Co(m.w + 0.1) * (m.wind || m.act ? 0 : 2) - m.wind * 3;
    const wing = (d: number, c: Ramp) => { const s: [number, number] = [x + d, y - 2], e: [number, number] = [x - 5 + d, y - 5 + f * 10], t: [number, number] = [x - 17 + d, y - 3 + f * 21]; r.part(); for (let k = 0; k < 5; k++) { const q = k / 4, a: [number, number] = [lerp(e[0], t[0], q), lerp(e[1], t[1], q)]; r.poly([a[0] + 3, a[1], a[0] - 2, a[1] - 0.6 * Math.sign(f || 1), a[0] - 8 + q * 3, a[1] + 7 - q * 3 + f * 2.4], bk, 0.6); } r.part().poly([s[0] + 6, s[1], ...e, ...t, t[0] + 1, t[1] + 3, e[0] - 1, e[1] + 7, s[0] - 6, s[1] + 4], c, 0.8).line(...s, ...e, W).line(...e, ...t, W); };
    wing(3, dark(wh, 0.86)); r.part(); for (const o of [0, 2.6]) { const a = 2.6 - m.act * 1.2 + S(m.w + o * 0.1) * 0.08; r.cap(x - 6 + o, y + 3, 0.7, x - 6 + o + Math.cos(a) * 13, y + 3 + Math.sin(a) * 13, 0.55, lg); } r.part().poly([x - 7, y - 2, x - 18, y + 1 + f, x - 16, y + 4 + f, x - 7, y + 3], bk);
    r.part().ell(x - 1, y, 9, 5, wh, -0.12); const hx = x + 14 + m.act * 8 - m.wind * 6, hy = y - 11 + m.act * 13 - m.wind * 3 + m.b * 0.5; r.part(); let px = x + 6, py = y - 1; for (let i = 1; i <= 6; i++) { const q = i / 6, nx = (1 - q) ** 2 * (x + 6) + 2 * q * (1 - q) * (x + 14 - m.wind * 3) + q * q * hx, ny = (1 - q) ** 2 * (y - 1) + 2 * q * (1 - q) * (y - 1 + m.wind * 3) + q * q * hy; r.cap(px, py, lerp(3, 1.5, q), nx, ny, lerp(3, 1.5, q), i > 4 ? bk : wh); px = nx; py = ny; }
    r.part().ell(hx + 0.6, hy, 3.2, 2.8, wh); r.box(hx - 1, hy - 3.4, 4, 2, rgb('#e04848')); const op = m.act > 0.05 ? 1 : 0; r.part().cap(hx + 3, hy + 0.4 - op, 1, hx + 10, hy + 1.4 - op * 1.6, 0.4, R('#a87a30', '#deae54', '#ffe09a')); if (op) r.cap(hx + 3, hy + 1.6, 0.8, hx + 9, hy + 3.6, 0.4, R('#a87a30', '#deae54', '#ffe09a')); r.box(hx + 1, hy - 0.6, 1, 2, rgb(m.wind || m.act ? '#ff3040' : '#a01c30')); wing(-1, wh);
  } },
  thach_linh: { w: 72, h: 60, walk: 0.95, glow: '#ff7a58', draw: (r, m, C, G) => {
    const M1 = R('#5a6474', '#8893a4', '#bcc6d4'), D = R('#3c4452', '#5f6a7a', '#8893a4'), ho = rgb(m.wind || m.act ? '#ffd070' : '#ff6a50'), ms = R('#4a7040', '#70a05c', '#9cc880'), x = C - m.wind * 2 + bump(m.act) * 3 - m.hurt * 2, bob = m.a * Math.abs(S(m.w)) * 1.6, y = G - 21 - bob + m.b * 0.7 + bump(m.act) * 2, fl = m.b * 0.6;
    for (const [o, c] of [[0.5, D], [0, M1]] as const) { const [fx, fy] = step(x + (o ? 6 : -6), G - 3, m.w + o, m.a * 5, 5); r.part().cap(x + (o ? 5 : -5), y + 11, 3, fx, fy - 4, 3.2, D); r.part().ell(fx + 1, fy, 5, 3.6, c); }
    const arm = (d: number, ang: number, c: Ramp) => { const sx = x + d * 13, sy = y - 3, ex = sx + Math.cos(ang) * 8, ey = sy + Math.sin(ang) * 8, a2 = ang + (d > 0 ? 0.25 : 0.2), hx = ex + Math.cos(a2) * 8, hy = ey + Math.sin(a2) * 8; r.part().ell(sx, sy, 4.6, 4.4, c); r.part().cap(ex - Math.cos(ang) * 2, ey - Math.sin(ang) * 2, 3, ex + Math.cos(a2) * 2, ey + Math.sin(a2) * 2, 3.2, D); r.part().ell(hx, hy, 5.8, 5.2, c, a2).dot(hx - 2, hy - 2, c[2]).line(hx - 1, hy + 2, hx + 2, hy - 1, ho); };
    arm(-1, 2.0 - m.a * S(m.w) * 0.35 + m.b * 0.05, D);
    r.part().poly([x - 13, y - 7, x - 6, y - 13, x + 7, y - 13, x + 14, y - 6, x + 12, y + 7, x + 6, y + 13, x - 7, y + 13, x - 12, y + 6], M1, 3); r.part().poly([x - 11, y - 6, x - 5, y - 11, x + 2, y - 10, x - 3, y - 2, x - 9, y + 1], R('#7a8596', '#a8b3c2', '#d0d8e2'), 1); r.line(x + 2, y - 10, x + 5, y - 3, D[0]).line(x + 5, y - 3, x + 1, y + 2, ho).line(x + 1, y + 2, x + 5, y + 8, ho).line(x - 3, y - 2, x + 1, y + 2, ho).line(x + 5, y - 3, x + 10, y - 1, D[0]); r.ell(x + 1.5, y + 1.6, 2 + m.wind * 1.2, 2 + m.wind * 1.2, R('#e0503c', '#ff9a60', '#fff0c0'));
    r.part().ell(x - 7, y - 11, 5, 2, ms).ell(x - 11, y - 8, 3, 1.8, ms); const hy = y - 18 + fl - m.wind * 1.5, hx = x + 4 + m.act; r.part().poly([hx - 7, hy + 4, hx - 7.5, hy - 2, hx - 3, hy - 6.5, hx + 4, hy - 6, hx + 7.5, hy - 1, hx + 6, hy + 4.6], M1, 2); r.box(hx - 2, hy - 1.4, 10, 3, D[0]).box(hx, hy - 0.8, 2, 2, ho).box(hx + 5, hy - 0.8, 2, 2, ho).ell(hx - 3, hy - 5.6, 3, 1.4, ms);
    arm(1, m.act ? lerp(-1.6, 1.25, smooth(m.act * 3.2)) : lerp(1.1 + m.a * S(m.w) * 0.35 - m.b * 0.05, -1.75, smooth(m.wind)), M1); if (m.act > 0.3 && m.act < 0.8) for (const d of [-7, 0, 7]) r.box(x + 24 + d, G - 2 - bump(m.act) * (5 + d % 3), 2, 2, D[2]);
  } },
};
/** Sói: dùng chung cho Hắc Lang và Lang Vương, k là cỡ. */
function wolf(r: Ras, m: M, C: number, G: number, k: number, F: Ramp, D: Ramp, L: Ramp, eye: number) {
  const B = k > 1, g = m.a, leap = bump(m.act), rise = B ? leap * 3 : leap * 2, x = C - m.wind * 5 * k + leap * 4 * k - m.hurt * 3 * k, arch = S(m.w) * g, y = G - 15 * k + m.wind * 4 * k - rise + m.b * 0.5 * k - Math.abs(arch) * 1.2 * k - m.howl * 1.5 * k, pit = -arch * 0.09 + m.wind * 0.1 - leap * 0.16 - m.howl * 0.12;
  const P = (px: number, py: number): [number, number] => [x + (px * Math.cos(pit) - py * Math.sin(pit)) * k, y + (px * Math.sin(pit) + py * Math.cos(pit)) * k];
  const leg = (hx: number, ph: number, c: Ramp, hind: boolean) => { const [sx, sy] = P(hx, 2), q = leap > 0.05 ? [sx + (hind ? -7 : 7) * k * leap, sy + lerp(G - 1 - sy, 7 * k, leap)] : step(sx, G - 1, m.w + ph, g * 6.5 * k, 5 * k), [fx, fy] = q; limb(r, sx, sy, fx - (hind ? 1 : 0) * k, fy - 1.5 * k, (hind ? 2.4 : -1.2) * k, (hind ? 3.4 : 2.7) * k, 1.5 * k, c); r.part().cap(fx - 0.6 * k, fy - 0.6 * k, 1.4 * k, fx + 1.6 * k, fy - 0.3 * k, 1.1 * k, D); if (B) for (const d of [2, 4]) r.line(fx + d * k * 0.9, fy - 1, fx + d * k * 0.9 + 1, fy, W); };
  const [tx, ty] = P(-12, -2); const te = tail(r, tx, ty, Math.PI + 0.35 - m.wind * 0.5 - leap * 0.2 + m.howl * 0.4, 6, 2.6 * k, 2.4 * k, 1 * k, D, i => S(m.t + m.w - i * 0.12) * 0.13 + (B ? 0.06 : 0.02)); r.part().cap(te[0], te[1], 1.6 * k, te[0] - 2 * k, te[1] + 0.4 * k, 0.6 * k, L);
  leg(-9, 0.18, dark(F, 0.7), true); leg(8, 0.62, dark(F, 0.7), false);
  r.part().cap(...P(-9, -1), 5 * k, ...P(7, -1.4), 6.2 * k, F); r.part().cap(...P(-7, 3), 2.2 * k, ...P(7, 3.4), 2.8 * k, L); leg(-10, 0, F, true); leg(7, 0.45, F, false);
  const spk = B ? 9 : 6; r.part(); for (let i = 0; i < spk; i++) { const q = i / (spk - 1), a = P(-8 + q * 17, -5.4 - Math.sin(q * 3) * 1.2), h = (4 + Math.sin(q * 3.1) * 2.6 + (i % 2) * 1.2 + m.wind * 2.4 + m.howl * 2) * k; r.poly([a[0] - 1.6 * k, a[1] + 1, a[0] + 2.2 * k, a[1] + 1, a[0] - (2.6 + g + leap * 2) * k, a[1] - h], B && i % 3 === 1 ? R('#7a1c30', '#c03850', '#ff7088') : D, 0.8); }
  const [nx, ny] = P(10, -3), hx = nx + (3.5 - m.howl * 1.6) * k, hy = ny - (3.2 - m.wind * 3.4 + m.howl * 4.6) * k + S(m.w + 0.2) * g * k, ha = m.howl ? -1 * m.howl : m.wind * 0.18, H = (a: number, b: number): [number, number] => [hx + (a * Math.cos(ha) - b * Math.sin(ha)) * k, hy + (a * Math.sin(ha) + b * Math.cos(ha)) * k], jaw = m.act > 0.02 ? 3.4 * (1 - m.act * 0.7) : m.howl ? 2.4 * m.howl : m.wind * 1.6 + (B ? 0.6 : 0);
  r.part().cap(...P(6, -2), 5.4 * k, hx - 1 * k, hy + 1 * k, 4.4 * k, F).cap(...P(8, 2), 3 * k, hx, hy + 4 * k, 2 * k, L);
  r.part().poly([...H(-4.4, -2.5), ...H(-5.4, -10.5), ...H(-0.4, -4)], D); r.part().ell(hx, hy, 4.9 * k, 4.5 * k, F, ha); r.part().cap(...H(3, 3 + jaw * 0.6), 1.3 * k, ...H(8, 3 + jaw), 0.9 * k, D); if (jaw > 0.8) r.poly([...H(3, 1.4), ...H(8.4, 2), ...H(7, 2.4 + jaw * 0.8), ...H(3, 2.4 + jaw * 0.6)], R('#7a1c30', '#b03048', '#d05068')); r.part().cap(...H(2.6, 0.4), 2.5 * k, ...H(8.6, 1), 1.6 * k, L); r.box(...H(9.4, -0.4), k * 1.3, k * 1.3, INK);
  for (const a of [5, 7.6]) { const t = H(a, 2.6); r.line(t[0], t[1], t[0], t[1] + (B ? 2 : 1), W); } r.part().poly([...H(-1.6, -3.4), ...H(-0.8, -10.4), ...H(3, -3.6)], F).line(...H(0.2, -5), ...H(0, -8), D[0]);
  const e = H(2.2, -1.2); r.box(e[0] - k * 0.3, e[1] - k * 0.5, 2 * k - (B ? 1 : 0), 1.4 * k, eye).line(...H(0, -2.8), ...H(4, -1.6), D[0], B ? 2 : 1); if (B) { r.dot(e[0] + 1, e[1], W); r.line(...H(-1, 0), ...H(1.4, 3.4), rgb('#ff4058')); const s = P(2, -2), s2 = P(-4, 0); r.line(s[0], s[1], s[0] + 5, s[1] + 9, rgb('#ff4058')).line(s2[0], s2[1], s2[0] + 4, s2[1] + 8, rgb('#ff4058')); const g2 = P(9, 3.4); r.part().ell(g2[0], g2[1], 3.4, 3.4, R('#2aa89c', '#58e6d8', '#d8fffa')); }
  if (m.wind > 0.2 && B) for (let i = 0; i < 4; i++) { const s = H(9 + i * 1.6, 3 + i); r.dot(s[0], s[1] - m.wind * 3, rgb('#ff8a9a', 0.7)); }
}

const N = { idle: 14, walk: 14, wind: 8, act: 10, hurt: 5, die: 14, rush: 8, howl: 10 } as const;
const cache = new Map<string, MobSheet>();
export function mobSheet(id: Exclude<MobId, 'tam_ma'>): MobSheet {
  let s = cache.get(id); if (s) return s; const d = DEFS[id], clip = {} as MobSheet['clip'], jobs: ((r: Ras) => void)[] = [], C = d.w / 2, G = d.h - 3, zero: M = { w: 0, a: 0, b: 0, wind: 0, act: 0, hurt: 0, t: 0, howl: 0 };
  const add = (k: MobClip, dur: number, loop: boolean, f: (t: number) => Partial<M>, post?: (r: Ras, t: number) => void) => { const n = N[k]; clip[k] = { at: jobs.length, n, dur, loop }; for (let i = 0; i < n; i++) { const t = loop ? i / n : i / (n - 1); jobs.push(r => { d.draw(r, { ...zero, ...f(t) }, C, G); r.outline(); post?.(r, t); }); } };
  const fly = id === 'hac_bien' || id === 'van_hac';
  add('idle', fly ? d.walk * 1.25 : 1.7, true, t => ({ b: S(t), t, w: fly ? t : 0 })); add('walk', d.walk, true, t => ({ w: t, a: 1, t, b: S(t) * 0.4 }));
  add('wind', 0.34, false, t => ({ wind: smooth(t * 1.15), t })); add('act', 0.5, false, t => ({ act: Math.max(0.03, t * 0.96), t })); add('hurt', id === 'moc_nhan' ? 0.4 : 0.2, false, t => ({ hurt: id === 'moc_nhan' ? Math.max(0.05, t) : 1 - t * 0.7, t }));
  if (id === 'son_tru' || id === 'hac_lang') add('rush', id === 'son_tru' ? 0.26 : 0.3, true, t => ({ w: t, a: 1.5, act: 0.35, t })); if (id === 'lang_vuong') add('howl', 0.45, false, t => ({ howl: smooth(t * 1.4), t }));
  add('die', 0.62, false, t => ({ hurt: smooth(t * 3), t }), (r, t) => dissolve(r, t, rgb(d.glow ?? '#c8b0ff')));
  const atlas = bake(d.w, d.h, jobs.length, (r, i) => jobs[i](r), false); cache.set(id, s = { atlas, w: d.w, h: d.h, fx: C, fy: G + 0.5, clip }); return s;
}
const hash = (x: number, y: number) => { let h = Math.imul(x * 374761393 + y * 668265263, 1274126177); h ^= h >>> 13; return ((h >>> 0) % 1000) / 1000; };
/** Tan thành linh khí: điểm ảnh rã dần từ dưới lên, mép rã phát sáng. */
export function dissolve(r: Ras, t: number, glow: number) {
  const { d, w, h } = r, k = t * 1.7 - 0.12, src = d.slice(); d.fill(0);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const c = src[y * w + x]; if (!(c >>> 24)) continue; const v = k - (hash(x, y) * 0.55 + hash(x >> 2, y >> 2) * 0.25 + (1 - y / h) * 0.55); const up = v > 0 ? Math.round(v * 26) : 0; if (v > 0.32) continue; const j = (y - up) * w + x; if (j < 0) continue; d[j] = v > 0 ? mixc(glow, W, 0.35) : v > -0.12 ? mixc(c, glow, 0.7) : t < 0.12 ? mixc(c, W, 0.75) : c; }
}
export { auto };
