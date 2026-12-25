import { EMPTY, MapDef, ONEWAY, SOLID, TILE, tileAt } from '@ctl/shared';
import { decorate, farScene, ground, isLand, LANDS } from './places';
import { mix, Px, rand } from './px';

type Theme = MapDef['theme'];
export interface Palette { sky: string[]; hills: string[]; sun?: string; top: string; topHi: string; dirt: string; dirtLo: string; dirtHi: string; plat: string; platHi: string; platLo: string; dust: string }
export const PAL: Record<Theme, Palette> = {
  ...LANDS,
  village: { sky: ['#8fc4d8', '#cfe6e0', '#fbe9c8'], hills: ['#a9ccd0', '#86b4b0', '#5f9486'], sun: '#fff4d0', top: '#6fae4e', topHi: '#a6d86a', dirt: '#8a6446', dirtLo: '#5f4231', dirtHi: '#a97e58', plat: '#9a6b42', platHi: '#d09c62', platLo: '#5f4231', dust: '#ffd0dc' },
  field: { sky: ['#7fc0e0', '#c8e8e4', '#fdf0c4'], hills: ['#a4d0d0', '#7cb8a0', '#5a9a72'], sun: '#fffbe0', top: '#7fb84a', topHi: '#c2e070', dirt: '#96693f', dirtLo: '#68452c', dirtHi: '#b98a56', plat: '#7f8a78', platHi: '#b9c4a4', platLo: '#525c50', dust: '#fff0a0' },
  bamboo: { sky: ['#2f5a5c', '#5f9280', '#b8d0a0'], hills: ['#5c8c80', '#41716a', '#2b5450'], sun: '#e6f4c8', top: '#4a8a4c', topHi: '#86c45c', dirt: '#5a5040', dirtLo: '#383228', dirtHi: '#776a52', plat: '#7fa648', platHi: '#c0da78', platLo: '#4a6a2e', dust: '#c8f088' },
  cave: { sky: ['#1c1836', '#352d60', '#5c4c8c'], hills: ['#4a4078', '#3e3566', '#322b56'], top: '#6e66a4', topHi: '#aea4e2', dirt: '#403a66', dirtLo: '#292446', dirtHi: '#5a5288', plat: '#7c74ae', platHi: '#c2b8f0', platLo: '#443e68', dust: '#8a7ac8' },
  storm: { sky: ['#1a1430', '#3a2850', '#7a4a68'], hills: ['#40305a', '#2f2446', '#201832'], top: '#5a5672', topHi: '#a49cc4', dirt: '#3a3650', dirtLo: '#242034', dirtHi: '#524c6e', plat: '#6a6488', platHi: '#b0a8d4', platLo: '#38344e', dust: '#c8b0ff' },
  clouds: { sky: ['#4a7fc8', '#9cc8ec', '#ffe6d0'], hills: ['#c4dcf0', '#d8e8f4', '#eef4f8'], sun: '#fffbe8', top: '#7cc090', topHi: '#c4ecb0', dirt: '#8890a8', dirtLo: '#5c6480', dirtHi: '#b4bccc', plat: '#d8c8a0', platHi: '#fff4d0', platLo: '#a08c64', dust: '#ffffff' },
};
const hex = (c: string, a: number) => { const n = parseInt(c.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; };

export function sky(t: Theme): HTMLCanvasElement {
  const p = new Px(64, 256), P = PAL[t], g = p.g.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, P.sky[0]); g.addColorStop(0.55, P.sky[1]); g.addColorStop(1, P.sky[2]);
  p.g.fillStyle = g; p.g.fillRect(0, 0, 64, 256); return p.c;
}
export function sun(col: string): HTMLCanvasElement {
  const p = new Px(160, 160), g = p.g.createRadialGradient(80, 80, 10, 80, 80, 80);
  g.addColorStop(0, hex(col, 0.95)); g.addColorStop(0.24, hex(col, 0.8)); g.addColorStop(0.27, hex(col, 0.28)); g.addColorStop(1, hex(col, 0));
  p.g.fillStyle = g; p.g.fillRect(0, 0, 160, 160); return p.c;
}
/** Dãy núi thủy mặc lặp vô tận theo chiều ngang, tan dần vào sương ở chân. */
export function hills(t: Theme, layer: number): HTMLCanvasElement {
  const W = 768, H = 220, p = new Px(W, H), r = rand(layer * 77 + t.length * 13), col = PAL[t].hills[layer], g = p.g;
  const waves = Array.from({ length: 6 }, (_, i) => ({ f: i + 1 + (i > 2 ? Math.floor(r() * 4) : 0), a: (t === 'cave' || t === 'crystal' ? 16 : t === 'ruin' || t === 'maple' ? 24 : 34) / (i * 0.8 + 1), o: r() * 6.28 }));
  const peak = (x: number) => { let y = 0; for (const w of waves) y += Math.abs(Math.sin(x / W * Math.PI * w.f + w.o)) * w.a - w.a * 0.4; return y; };
  const lift = t === 'clouds' ? 0.5 : 1, land = isLand(t), ridge: number[] = [], dim = t === 'cave' || t === 'storm' || t === 'ruin' || t === 'crystal';
  for (let x = 0; x < W; x += 1) {
    const e = Math.min(1, Math.min(x, W - x) / 60), yy = peak(x) * e + peak(0) * (1 - e), y = Math.round(H * 0.52 - yy * (1.5 - layer * 0.25) * lift);
    ridge.push(y); const gr = g.createLinearGradient(0, y, 0, H); gr.addColorStop(0, hex(mix(col, '#ffffff', dim ? 0.03 : 0.12), 1)); gr.addColorStop(0.35, hex(col, 0.95)); gr.addColorStop(1, hex(mix(col, PAL[t].sky[2], 0.6), layer === 2 ? 0.9 : 0.35));
    g.fillStyle = gr; g.fillRect(x, y, 1, H - y);
    if (t !== 'clouds' && t !== 'cave' && (!land || t === 'sect') && layer > 0 && r() < 0.25) { const h = 3 + r() * (4 + layer * 3); g.fillStyle = hex(mix(col, '#0a2020', 0.18), 0.9); g.fillRect(x, y - h * 0.5, 1, h); if (r() < 0.6) g.fillRect(x - 1, y - h * 0.2, 3, h * 0.6); }
    if ((t === 'cave' || t === 'crystal') && r() < 0.06) { const h = 8 + r() * 30; g.fillStyle = hex(col, 0.9); for (let k = 0; k < h; k++) g.fillRect(x - (h - k) * 0.09, k, (h - k) * 0.18 + 1, 1); }
  }
  if (land) farScene(t, layer, p, r, ridge, col);
  if (t === 'bamboo') for (let k = 0; k < 26 + layer * 10; k++) { // thân trúc xa
    const x = r() * W, w = 1 + layer; g.fillStyle = hex(mix(col, '#0a2a20', 0.2), 0.8); g.fillRect(x, 0, w, H);
    for (let y = r() * 20; y < H; y += 18 + r() * 8) { g.fillStyle = hex(mix(col, '#d8f0a0', 0.25), 0.7); g.fillRect(x, y, w, 1); }
  }
  return p.c;
}
export function mist(t: Theme): HTMLCanvasElement {
  const p = new Px(512, 90), r = rand(5), c = t === 'cave' ? '#4a3f78' : t === 'crystal' ? '#2a8090' : t === 'ruin' ? '#8a3a48' : t === 'maple' ? '#ffb088' : t === 'storm' ? '#7a6090' : t === 'bamboo' ? '#cfe8c8' : '#ffffff';
  for (let k = 0; k < 34; k++) { const x = r() * 512, y = 25 + r() * 45, w = 50 + r() * 110; for (const o of [-512, 0, 512]) { const g = p.g.createRadialGradient(x + o, y, 0, x + o, y, w); g.addColorStop(0, hex(c, 0.13)); g.addColorStop(1, hex(c, 0)); p.g.save(); p.g.setTransform(1, 0, 0, 0.32, 0, y * 0.68); p.g.fillStyle = g; p.g.fillRect(x + o - w, y - w, w * 2, w * 2); p.g.restore(); } }
  return p.c;
}

// ---------- Vật trang trí ----------
export type TreeKind = 'pine' | 'peach' | 'old' | 'willow' | 'maple' | 'ginkgo' | 'dead';
export const SWAY = 14;
/** Dải khung cây đung đưa: xô lệch từng lát ngang, càng lên cao càng nhiều. */
export function treeSway(kind: TreeKind, seed: number): { c: HTMLCanvasElement; w: number; h: number } {
  const p = tree(kind, seed), pad = 8, w = p.w + pad * 2, o = new Px(w * SWAY, p.h), amp = { pine: 1.6, peach: 2, old: 2.2, willow: 2.6, maple: 2.2, ginkgo: 2, dead: 0.8 }[kind];
  for (let i = 0; i < SWAY; i++) for (let y = 0; y < p.h; y += 2) { const k = 1 - y / p.h, a = i / SWAY * Math.PI * 2, d = Math.round((Math.sin(a - (1 - k) * 1.6) * amp + Math.sin(a * 2 + y * 0.09) * 0.7) * Math.pow(k, 1.3)); o.g.drawImage(p.c, 0, y, p.w, 2, i * w + pad + d, y, p.w, 2); }
  return { c: o.c, w, h: p.h };
}
/** Mây trôi. */
export function cloud(seed: number): HTMLCanvasElement {
  const p = new Px(150, 46), r = rand(seed * 17 + 3); for (const [c, o] of [['rgba(255,255,255,.42)', 3], ['rgba(255,255,255,.8)', 0]] as const) { const q = rand(seed); for (let k = 0; k < 12; k++) { const t = (k + q()) / 12, x = 24 + t * 100, s = 3 + (6 + q() * 9) * Math.sin(t * 2.8 + 0.17); p.e(x, 32 - s * 0.6 + o, Math.abs(s) * 1.5, Math.abs(s), c); } } p.g.clearRect(0, 33 + Math.floor(r() * 2), 150, 20); return p.c;
}
export function tree(kind: TreeKind, seed: number): Px {
  const r = rand(seed), big = kind === 'old' || kind === 'maple', w = kind === 'old' ? 150 : kind === 'maple' ? 122 : kind === 'ginkgo' ? 96 : 78, h = kind === 'old' ? 190 : kind === 'maple' ? 158 : kind === 'ginkgo' ? 124 : 104, p = new Px(w, h), cx = w / 2;
  const leaf = { pine: ['#2f6a52', '#478a62', '#6fb078'], peach: ['#d87a98', '#f0a4b8', '#ffd4dc'], old: ['#3f7a44', '#5f9e50', '#94c868'], willow: ['#5a8f48', '#84b85a', '#b8dc80'], maple: seed % 3 === 1 ? ['#a83a24', '#e06a30', '#ffb060'] : ['#8c1f2c', '#c8382e', '#ff7a48'], ginkgo: ['#c08428', '#eab440', '#fff0a0'], dead: ['#5a2430', '#8a3440', '#c85a58'] }[kind], bark = kind === 'dead' ? ['#2c2028', '#54404a'] : kind === 'maple' ? ['#46262a', '#704440'] : ['#5b3f2c', '#7a5840'];
  if (kind === 'dead') { const br = (x: number, y: number, a: number, l: number, t: number) => { const X = x + Math.cos(a) * l, Y = y + Math.sin(a) * l; p.l(x, y, X, Y, bark[0], t); if (t > 2) p.l(x - 1, y, X - 1, Y, bark[1], 1); if (l > 9) { br(X, Y, a - 0.35 - r() * 0.4, l * (0.62 + r() * 0.14), t * 0.66); br(X, Y, a + 0.3 + r() * 0.45, l * (0.58 + r() * 0.16), t * 0.6); } else if (r() < 0.3) p.r(X, Y, 2, 2, leaf[2]); }; br(cx, h - 2, -1.57 + (r() - 0.5) * 0.3, h * 0.33, 7); p.tri(cx - 7, h - 1, cx + 7, h - 1, cx, h - 14, bark[0]); return p.outline('#170f18'); }
  if (kind === 'pine') {
    p.l(cx, h - 2, cx - 3, h * 0.5, '#5b3f2c', 5).l(cx - 3, h * 0.5, cx + 6, 16, '#6e4e36', 3);
    for (const [y, rx, ox] of [[h * 0.62, 26, -8], [h * 0.45, 24, 12], [h * 0.3, 20, -4], [h * 0.15, 14, 8]]) { p.e(cx + ox, y, rx, 6, leaf[0]).e(cx + ox, y - 2, rx - 3, 4, leaf[1]); for (let k = 0; k < 9; k++) p.r(cx + ox - rx + 5 + r() * (rx * 2 - 10), y - 4 + r() * 3, 3, 1, leaf[2]); }
  } else {
    const by = h - 2, t = kind === 'old' ? 14 : big ? 9 : 5, tx = cx + (big ? 6 : 3);
    p.l(cx, by, tx, h * 0.45, bark[0], t).l(cx - t / 3, by, tx - t / 3, h * 0.45, bark[1], Math.max(1, t / 4)); p.tri(cx - t, by, cx + t, by, cx, by - t * 1.4, bark[0]);
    p.l(tx, h * 0.55, w * 0.2, h * 0.34, bark[0], t * 0.4).l(tx, h * 0.5, w * 0.82, h * 0.3, bark[0], t * 0.4);
    const n = big ? 34 : 20;
    for (let k = 0; k < n; k++) { const a = r() * 6.28, d = Math.sqrt(r()), x = cx + Math.cos(a) * d * w * 0.36, y = h * 0.32 + Math.sin(a) * d * h * 0.2, s = (big ? 13 : 9) * (0.7 + r() * 0.6); p.e(x, y + 3, s, s * 0.72, leaf[0]); }
    for (let k = 0; k < n; k++) { const a = r() * 6.28, d = Math.sqrt(r()), x = cx + Math.cos(a) * d * w * 0.33, y = h * 0.28 + Math.sin(a) * d * h * 0.17, s = (big ? 10 : 7) * (0.6 + r() * 0.6); p.e(x, y, s, s * 0.65, leaf[1]); }
    for (let k = 0; k < n * 3; k++) { const a = r() * 6.28, d = Math.sqrt(r()); p.r(cx + Math.cos(a) * d * w * 0.33, h * 0.27 + Math.sin(a) * d * h * 0.15, 2, 1, leaf[2]); }
    if (kind === 'willow') for (let k = 0; k < 16; k++) { const x = w * 0.14 + r() * w * 0.72, l = 16 + r() * 26; p.l(x, h * 0.36, x + r() * 4 - 2, h * 0.36 + l, leaf[k % 3]); }
  }
  return p.outline('#1f2a24');
}
function bambooStalk(p: Px, x: number, y0: number, y1: number, r: () => number, dark: boolean) {
  const [a, b, c] = dark ? ['#2f5a3c', '#3f704a', '#5a8f58'] : ['#4f8a46', '#6fae52', '#a8d870'];
  p.r(x, y0, 5, y1 - y0, b).r(x, y0, 1, y1 - y0, a).r(x + 3, y0, 1, y1 - y0, c);
  for (let y = y1 - 12; y > y0; y -= 20 + Math.floor(r() * 5)) { p.r(x - 1, y, 7, 2, a).r(x - 1, y - 1, 7, 1, c); if (r() < 0.5) { const d = r() < 0.5 ? -1 : 1; p.l(x + 2, y, x + 2 + d * 10, y - 7, a); for (let k = 0; k < 4; k++) p.tri(x + 2 + d * (5 + k * 3), y - 4 - k, x + 2 + d * (13 + k * 4), y + 2 - k * 4, x + 2 + d * (6 + k * 3), y - 6 - k, k % 2 ? b : c); } }
}
export function house(w: number, kind: number): Px {
  const W = w * TILE + 28, H = 104, p = new Px(W, H), x0 = 14, x1 = W - 14, roof = ['#4f6a86', '#4a7a66', '#8a4a3a'][kind % 3], rh = mix(roof, '#ffffff', 0.25), rl = mix(roof, '#000000', 0.35);
  p.r(x0 + 4, 48, x1 - x0 - 8, 54, '#e8dcc0').r(x0 + 4, 48, x1 - x0 - 8, 6, '#c4b08c').r(x0 + 4, 90, x1 - x0 - 8, 12, '#a89878');
  for (let x = x0 + 4; x <= x1 - 8; x += (x1 - x0 - 12) / 3) p.r(x, 46, 4, 56, '#7a4a34').r(x, 46, 1, 56, '#a06a4a');
  const dx = W / 2 - 11; p.r(dx, 62, 22, 40, '#5f3a2a').r(dx + 2, 64, 8, 38, '#8a5a3c').r(dx + 12, 64, 8, 38, '#8a5a3c').p(dx + 8, 84, '#e0b24a').p(dx + 13, 84, '#e0b24a');
  for (const wx of [x0 + 14, x1 - 32]) { p.r(wx, 62, 18, 16, '#7a4a34').r(wx + 2, 64, 14, 12, '#ffe6a4').r(wx + 8, 64, 1, 12, '#7a4a34').r(wx + 2, 69, 14, 1, '#7a4a34'); }
  for (let y = 0; y < 34; y++) { const k = y / 34, inset = (1 - Math.pow(k, 0.75)) * 26; p.r(x0 - 10 + inset, 16 + y, x1 - x0 + 20 - inset * 2, 1, y % 5 === 0 ? rl : y % 5 === 1 ? rh : roof); }
  for (let x = x0; x < x1; x += 6) p.r(x, 44, 3, 5, rl); // diềm ngói
  p.tri(0, 40, 14, 50, 14, 42, roof).tri(W, 40, W - 14, 50, W - 14, 42, roof).r(x0 + 12, 12, x1 - x0 - 24, 5, rl).r(x0 + 12, 12, x1 - x0 - 24, 1, rh).e(x0 + 12, 12, 3, 4, rl).e(x1 - 12, 12, 3, 4, rl);
  p.outline(); for (const lx of [dx - 8, dx + 28]) p.r(lx + 1, 50, 1, 6, '#3a2a20').e(lx + 1, 60, 4, 5, '#e0503c').r(lx - 1, 55, 5, 1, '#ffd070').r(lx - 1, 65, 5, 1, '#ffd070').e(lx + 1, 60, 1, 3, '#ffb060');
  return p;
}

/** Nướng toàn bộ địa hình và trang trí tĩnh của bản đồ vào hai tấm ảnh: sau và trước nhân vật. */
export interface TreeAt { kind: TreeKind; seed: number; x: number; y: number }
export function bakeMap(m: MapDef): { back: HTMLCanvasElement; front: HTMLCanvasElement; trees: TreeAt[] } {
  const T = m.tiles, P = PAL[m.theme], back = new Px(T.w * TILE, T.h * TILE), front = new Px(T.w * TILE, T.h * TILE), r = rand(m.id.length * 991 + T.w), t = (x: number, y: number) => tileAt(T, x, y);
  const nature = m.theme === 'village' || m.theme === 'field' || m.theme === 'bamboo' || m.theme === 'clouds' || m.theme === 'maple', land = isLand(m.theme) ? m.theme : null;
  const busy = (x: number, d: number) => [...m.npcs, ...m.portals, ...m.props].some(k => Math.abs(k.x - x) < d);
  // hang động: nền đá phía sau chỗ trống
  if (m.theme === 'cave') for (let y = 0; y < T.h; y++) for (let x = 0; x < T.w; x++) if (t(x, y) !== SOLID) { const n = r(); front.r(x * 16, y * 16, 16, 16, 'rgba(12,10,22,0)'); back.r(x * 16, y * 16, 16, 16, 'rgba(40,34,72,.42)'); if (n < 0.16) back.r(x * 16 + r() * 8, y * 16 + r() * 10, 5 + r() * 6, 2, 'rgba(112,98,168,.35)').r(x * 16 + r() * 8, y * 16 + 3 + r() * 10, 4, 1, 'rgba(24,20,48,.5)'); }
  // cây và nhà
  const col = (x: number) => { for (let y = 1; y < T.h; y++) if (t(x, y) === SOLID) return y; return -1; };
  const trees: TreeAt[] = [], tree = (kind: TreeKind, seed: number, x: number, y: number) => trees.push({ kind, seed: Math.floor(seed) % 3, x: Math.round(x), y: Math.round(y) + 2 }), put = (o: Px, x: number, y: number) => front.g.drawImage(o.c, Math.round(x - o.w / 2), Math.round(y - o.h + 2));
  if (m.theme === 'village') { tree('old', 9, 33 * 16, 22 * 16); for (const [x, k] of [[4, 'pine'], [11.5, 'peach'], [58, 'peach'], [70, 'willow'], [83, 'pine'], [88, 'peach']] as const) tree(k, x * 7, x * 16, 22 * 16); }
  if (land) decorate(m, back, front, r, col, tree, busy);
  for (const h of m.houses ?? []) if (h.kind < 3) put(house(h.w, h.kind), (h.x + h.w / 2) * 16, h.y * 16);
  if (m.theme === 'field') for (let x = 6; x < T.w - 4; x += 7 + Math.floor(r() * 6)) if (!busy(x, 2) && !(x > 95 && x < 102)) tree(r() < 0.5 ? 'willow' : r() < 0.5 ? 'peach' : 'pine', x, x * 16, col(x) * 16);
  if (m.theme === 'bamboo') for (let x = 0; x < T.w; x += 1) if (r() < 0.42) { const y = col(x); if (y > 0) bambooStalk(back, x * 16 + r() * 10, Math.max(0, r() * 260), y * 16, r, r() < 0.62); }
  if (m.theme === 'clouds') for (let x = 4; x < T.w; x += 9) { const y = col(x); if (y > 0 && !busy(x, 3) && r() < 0.6) tree(r() < 0.6 ? 'pine' : 'peach', x, x * 16, y * 16); }
  if (m.id === 'do_kiep') for (const x of [6, 13, 32, 39]) { back.r(x * 16, 8 * 16, 14, 13 * 16, '#4a4666').r(x * 16 + 2, 8 * 16, 3, 13 * 16, '#6e688e').r(x * 16 - 3, 8 * 16, 20, 5, '#6e688e').r(x * 16 - 3, 21 * 16 - 6, 20, 6, '#6e688e'); for (let k = 0; k < 5; k++) back.r(x * 16 + 6, 9 * 16 + 14 + k * 34, 4, 12, '#b89ae8'); }
  // địa hình
  for (let y = 0; y < T.h; y++) for (let x = 0; x < T.w; x++) {
    const k = t(x, y), X = x * 16, Y = y * 16; if (k === EMPTY) continue;
    if (k === ONEWAY) {
      const L = t(x - 1, y) !== ONEWAY, R = t(x + 1, y) !== ONEWAY;
      if (m.theme === 'bamboo') { for (let j = 0; j < 2; j++) front.r(X, Y + j * 4, 16, 4, j ? P.plat : mix(P.plat, P.platHi, 0.5)).r(X, Y + j * 4, 16, 1, P.platHi).r(X + ((x * 7 + j * 5) % 13), Y + j * 4, 1, 4, P.platLo); front.r(X, Y + 8, 16, 1, P.platLo); if (L || R) front.r(X + (L ? 3 : 10), Y - 1, 2, 10, '#d8c090'); }
      else if (m.theme === 'sect') { front.r(X, Y, 16, 7, P.plat).r(X, Y, 16, 1, P.platHi).r(X, Y + 1, 16, 1, '#d8685a').r(X, Y + 6, 16, 1, P.platLo).r(X + 6, Y + 3, 4, 2, P.platHi); if (L || R) front.r(X + (L ? 0 : 13), Y - 1, 3, 10, '#e8bc54').r(X + (L ? 0 : 13), Y - 1, 1, 10, '#fff0b8'); }
      else if (m.theme === 'crystal') { front.r(X, Y, 16, 6, P.plat).r(X, Y, 16, 1, P.platHi).r(X, Y + 5, 16, 2, P.platLo).tri(X + (x * 5) % 9, Y + 7, X + (x * 5) % 9 + 6, Y + 7, X + (x * 5) % 9 + 3, Y + 11 + (x * 3) % 6, P.plat); }
      else if (nature && m.theme !== 'village') { front.r(X, Y, 16, 8, P.plat).r(X, Y + 7, 16, 2, P.platLo).r(X, Y, 16, 3, P.top).r(X, Y, 16, 1, P.topHi).r(X + (x * 5) % 11, Y + 3, 3, 2, P.top); if (r() < 0.5) front.r(X + r() * 12, Y + 9, 1, 3 + r() * 6, P.top); }
      else front.r(X, Y, 16, 6, P.plat).r(X, Y, 16, 1, P.platHi).r(X, Y + 5, 16, 1, P.platLo).r(X + (x * 5) % 14, Y + 2, 2, 1, P.platLo);
      if (L) front.r(X, Y, 1, 8, P.platLo); if (R) front.r(X + 15, Y, 1, 8, P.platLo);
      continue;
    }
    const up = t(x, y - 1) !== SOLID, dn = y + 1 < T.h && t(x, y + 1) !== SOLID, L = x > 0 && t(x - 1, y) !== SOLID, R = x < T.w - 1 && t(x + 1, y) !== SOLID;
    let deep = 0; while (deep < 5 && t(x, y - 1 - deep) === SOLID) deep++;
    front.r(X, Y, 16, 16, mix(P.dirt, P.dirtLo, Math.min(1, deep / 5)));
    for (let k2 = 0; k2 < 3; k2++) { const c = r() < 0.5 ? P.dirtHi : P.dirtLo; front.r(X + r() * 12, Y + r() * 13, 2 + r() * 3, 1 + r() * 2, mix(c, P.dirtLo, Math.min(0.8, deep / 5))); }
    if (L) front.r(X, Y, 2, 16, P.dirtLo).r(X + 2, Y, 1, 16, P.dirtHi); if (R) front.r(X + 14, Y, 2, 16, P.dirtLo); if (dn) front.r(X, Y + 13, 16, 3, P.dirtLo);
    if (land) ground(land, front, X, Y, x, y, deep, up, r);
    if (up && land !== 'sect') {
      front.r(X, Y, 16, 5, P.top).r(X, Y, 16, 2, P.topHi); for (let i = 0; i < 16; i += 3) front.r(X + i, Y + 5, 2, r() * 4, P.top);
      if (nature) { for (let i = 0; i < 4; i++) if (r() < 0.6) { const gx = X + r() * 15, gh = 2 + r() * 4; front.r(gx, Y - gh, 1, gh, r() < 0.5 ? P.top : P.topHi); } if (r() < 0.12) { const fx = X + r() * 14, c = ['#fff', '#ffd24a', '#ff9cb4', '#b8a4ff'][Math.floor(r() * 4)]; front.r(fx, Y - 5, 1, 5, P.top).r(fx - 1, Y - 6, 3, 1, c).r(fx, Y - 7, 1, 3, c); } }
      else if (r() < 0.16) { const h = 4 + r() * 8; front.tri(X + 3, Y, X + 11, Y, X + 6, Y - h, P.dirtHi); if ((m.theme === 'cave' || land === 'crystal') && r() < 0.5) front.tri(X + 8, Y, X + 13, Y, X + 11, Y - h * 1.2, '#6a8ae0').r(X + 11, Y - h * 0.8, 1, h * 0.5, '#c8dcff'); }
    }
    if (dn && (m.theme === 'cave' || land === 'crystal') && r() < 0.35) { const h = 6 + r() * 14; front.tri(X + 3, Y + 15, X + 12, Y + 15, X + 7, Y + 15 + h, P.dirtLo); }
    if (dn && m.theme === 'clouds') { for (let i = 0; i < 2; i++) { const h = 8 + r() * 24; front.tri(X + i * 6, Y + 15, X + 8 + i * 5, Y + 15, X + 4 + i * 6, Y + 15 + h, P.dirtLo); } }
  }
  return { back: back.c, front: front.c, trees };
}

// ---------- Đồ vật tương tác ----------
export function propArt(): Record<string, HTMLCanvasElement> {
  const o: Record<string, HTMLCanvasElement> = {}, mk = (k: string, w: number, h: number, f: (p: Px) => void, ol = true) => { const p = new Px(w, h); f(p); if (ol) p.outline(); o[k] = p.c; };
  mk('herb', 20, 18, p => p.l(10, 16, 10, 8, '#4f8a46', 2).tri(9, 13, 2, 8, 8, 10, '#6fd05a').tri(11, 13, 18, 8, 12, 10, '#6fd05a').e(10, 6, 3, 3, '#9fe8ff').p(10, 5, '#ffffff'));
  mk('herb_done', 20, 18, p => p.l(10, 16, 10, 13, '#4f8a46', 2));
  mk('bell', 18, 26, p => p.r(8, 0, 1, 8, '#e8e0c8').e(9, 12, 5, 5, '#e0b24a').r(4, 13, 11, 3, '#c08c30').r(7, 9, 2, 3, '#fff0b0').r(9, 16, 1, 5, '#c8493f').r(7, 20, 5, 5, '#f4ead2'));
  mk('lamp', 22, 36, p => p.r(9, 20, 4, 12, '#5a5478').r(5, 31, 12, 3, '#7a72a8').r(5, 8, 12, 12, '#3a3558').r(7, 10, 8, 8, '#221e36').tri(3, 8, 19, 8, 11, 1, '#7a72a8'));
  mk('lamp_on', 22, 36, p => p.r(9, 20, 4, 12, '#5a5478').r(5, 31, 12, 3, '#7a72a8').r(5, 8, 12, 12, '#6a5a48').r(7, 10, 8, 8, '#ffd070').r(9, 11, 4, 6, '#fff8d8').tri(3, 8, 19, 8, 11, 1, '#b8a0e8'));
  mk('stele', 28, 38, p => { p.r(5, 6, 18, 28, '#8a929c').e(14, 7, 8, 5, '#8a929c').r(5, 8, 3, 26, '#aab2bc').r(2, 33, 24, 4, '#6a727c'); for (let k = 0; k < 4; k++) p.r(11, 10 + k * 5, 2, 3, '#4a525c').r(16, 10 + k * 5, 2, 3, '#4a525c'); p.e(7, 31, 3, 2, '#6f9a58'); });
  mk('stele_ma', 28, 38, p => { p.r(5, 6, 18, 28, '#3a2a34').e(14, 7, 8, 5, '#3a2a34').r(2, 33, 24, 4, '#2a1c26'); p.l(9, 12, 18, 16, '#ff4058').l(18, 16, 10, 21, '#ff4058').l(10, 21, 18, 27, '#ff4058').e(14, 9, 2, 2, '#ff9aa8'); });
  mk('chest', 26, 20, p => p.r(3, 8, 20, 10, '#8a5a34').r(3, 8, 20, 1, '#b98050').r(3, 3, 20, 6, '#a06a3e').r(5, 2, 16, 2, '#b98050').r(3, 8, 20, 2, '#e0b24a').r(11, 7, 4, 5, '#ffd870').r(3, 3, 2, 15, '#c08c30').r(21, 3, 2, 15, '#c08c30'));
  mk('chest_done', 26, 20, p => p.r(3, 10, 20, 8, '#6a4a30').r(3, 1, 20, 5, '#7a5638').r(5, 7, 16, 3, '#2a1c14').r(3, 10, 20, 1, '#9a7a3a'));
  mk('board', 40, 40, p => { p.r(5, 8, 3, 30, '#6b4a2f').r(32, 8, 3, 30, '#6b4a2f').r(3, 10, 34, 20, '#8a6240').r(3, 10, 34, 2, '#b98a58').tri(1, 9, 39, 9, 20, 1, '#5f4231').r(7, 14, 9, 12, '#f4ead2').r(18, 13, 8, 10, '#ecdcb4').r(28, 15, 7, 11, '#f4ead2'); for (let k = 0; k < 3; k++) p.r(9, 16 + k * 3, 5, 1, '#8a7050').r(20, 15 + k * 3, 4, 1, '#8a7050'); p.r(30, 18, 3, 3, '#c8493f').r(11, 13, 1, 2, '#c8493f'); });
  mk('cocoon', 30, 40, p => { p.l(15, 0, 15, 8, '#e8dce0', 1).l(4, 0, 12, 10, '#c8b8c0').l(26, 0, 18, 10, '#c8b8c0').e(15, 22, 10, 15, '#b8a0a8').e(14, 20, 8, 12, '#e4d4d8').e(12, 16, 4, 6, '#ffffff'); for (let k = 0; k < 6; k++) p.l(6, 12 + k * 4, 24, 9 + k * 4, k % 2 ? '#a83848' : '#c8b0b8'); p.e(17, 25, 3, 4, '#c8283c').e(17, 24, 1, 2, '#ff8a90').r(14, 37, 2, 3, '#c8283c'); });
  mk('cocoon_done', 30, 40, p => { p.l(15, 0, 15, 8, '#e8dce0', 1).e(15, 14, 7, 6, '#b8a0a8').tri(8, 14, 22, 14, 11, 26, '#c8b4bc').tri(12, 14, 22, 14, 20, 30, '#a08890').e(15, 15, 4, 3, '#3a2028'); });
  mk('altar', 64, 46, p => { p.r(4, 38, 56, 7, '#7a72a0').r(10, 32, 44, 6, '#948cb8').r(18, 27, 28, 5, '#b4acd4').r(4, 38, 56, 1, '#b4acd4'); for (const x of [8, 52]) p.r(x, 10, 5, 28, '#8a82b0').r(x - 1, 8, 7, 3, '#c8c0e4').e(x + 2, 5, 2, 3, '#a8e8ff'); p.e(32, 20, 6, 6, '#6ad0ff').e(32, 20, 3, 3, '#ffffff'); });
  mk('jade', 16, 18, p => p.tri(3, 8, 8, 1, 12, 7, '#58e6d8').tri(3, 8, 12, 7, 9, 16, '#2faea4').l(7, 4, 6, 9, '#e8fffc'));
  mk('ring', 44, 44, p => { for (let a = 0; a < 64; a++) { const k = a / 64 * 6.283; p.r(22 + Math.cos(k) * 18, 22 + Math.sin(k) * 18, 3, 3, a % 8 < 4 ? '#ffe6a0' : '#8ae0ff').p(22 + Math.cos(k) * 14, 22 + Math.sin(k) * 14, '#ffffff'); } }, false);
  mk('ring_done', 44, 44, p => { for (let a = 0; a < 40; a++) { const k = a / 40 * 6.283; p.p(22 + Math.cos(k) * 18, 22 + Math.sin(k) * 18, 'rgba(255,255,255,.35)'); } }, false);
  mk('gold', 10, 10, p => p.e(5, 5, 3, 3, '#ffc840').r(4, 4, 3, 3, '#b87820').p(5, 5, '#ffe890').p(3, 3, '#fff4c0')); mk('stone', 12, 12, p => p.tri(2, 6, 6, 1, 10, 6, '#7ad8ff').tri(2, 6, 10, 6, 6, 11, '#3a90d8').p(5, 4, '#ffffff'));
  mk('hp', 12, 13, p => p.r(4, 1, 4, 3, '#c89a60').e(6, 8, 4, 4, '#ff5a5a').p(4, 6, '#ffd0d0')); mk('mp', 12, 13, p => p.r(4, 1, 4, 3, '#c89a60').e(6, 8, 4, 4, '#4a90ff').p(4, 6, '#d0e4ff')); mk('item', 14, 12, p => p.e(7, 7, 5, 4, '#b98a58').r(5, 1, 4, 3, '#8a6240').r(4, 4, 6, 1, '#c8493f'));
  return o;
}

// ---------- Hiệu ứng ----------
export function fxArt(): Record<string, HTMLCanvasElement> {
  const o: Record<string, HTMLCanvasElement> = {}, glow = (k: string, s: number, c: string, a = 1) => { const p = new Px(s, s), g = p.g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); g.addColorStop(0, hex(c, a)); g.addColorStop(0.35, hex(c, a * 0.45)); g.addColorStop(1, hex(c, 0)); p.g.fillStyle = g; p.g.fillRect(0, 0, s, s); o[k] = p.c; };
  glow('glow', 64, '#ffffff'); glow('glowGold', 64, '#ffd070'); glow('glowBlue', 64, '#70c0ff');
  const mk = (k: string, w: number, h: number, f: (p: Px) => void, ol = false) => { const p = new Px(w, h); f(p); if (ol) p.outline(); o[k] = p.c; };
  mk('mote', 9, 9, p => p.e(4, 4, 4, 4, 'rgba(150,100,255,.35)').e(4, 4, 2, 2, '#c8a8ff').r(4, 3, 1, 3, '#ffffff').r(3, 4, 3, 1, '#ffffff'));
  mk('spark', 5, 5, p => p.r(2, 0, 1, 5, '#ffffff').r(0, 2, 5, 1, '#ffffff')); mk('dot', 3, 3, p => p.r(0, 0, 3, 3, '#ffffff')); mk('petal', 5, 4, p => p.e(2, 2, 2, 1, '#ffffff')); mk('leaf', 7, 4, p => p.tri(0, 2, 3, 0, 6, 2, '#ffffff').tri(0, 2, 3, 3, 6, 2, '#ffffff'));
  mk('mark', 12, 18, p => p.r(4, 1, 4, 10, '#ffd24a').r(4, 1, 1, 10, '#fff4b0').r(4, 13, 4, 4, '#ffd24a'), true); mk('markDone', 14, 18, p => p.r(3, 1, 8, 3, '#7dffb0').r(9, 3, 3, 5, '#7dffb0').r(6, 7, 4, 4, '#7dffb0').r(6, 13, 4, 4, '#7dffb0').r(2, 3, 3, 2, '#7dffb0'), true);
  mk('arrow', 16, 14, p => p.tri(1, 2, 14, 2, 8, 12, '#ffd24a').tri(4, 3, 11, 3, 8, 8, '#fff4b0'), true);
  mk('flysword', 48, 10, p => p.r(2, 4, 9, 2, '#6b4a2f').r(11, 1, 2, 8, '#ffd070').r(13, 3, 28, 4, '#bfe8ff').r(13, 4, 28, 1, '#ffffff').tri(41, 2, 41, 7, 47, 5, '#bfe8ff'), true);
  { const p = new Px(8, 128), g = p.g.createLinearGradient(0, 0, 0, 128); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(255,255,255,.9)'); p.g.fillStyle = g; p.g.fillRect(0, 0, 8, 128); o.beam = p.c; }
  { const p = new Px(256, 256), g = p.g.createRadialGradient(128, 128, 26, 128, 128, 128); g.addColorStop(0, 'rgba(6,4,14,0)'); g.addColorStop(0.55, 'rgba(8,5,20,.22)'); g.addColorStop(1, 'rgba(8,5,20,.6)'); p.g.fillStyle = g; p.g.fillRect(0, 0, 256, 256); o.dark_v = p.c; }
  { const p = new Px(24, 7); p.e(12, 3, 11, 3, 'rgba(12,8,24,.55)').e(12, 3, 7, 2, 'rgba(12,8,24,.6)'); o.shadow = p.c; }
  { const p = new Px(64, 200), g = p.g.createLinearGradient(0, 0, 64, 0); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, 'rgba(255,255,255,.8)'); g.addColorStop(1, 'rgba(255,255,255,0)'); p.g.fillStyle = g; p.g.fillRect(0, 0, 64, 200); p.g.globalCompositeOperation = 'destination-in'; const v = p.g.createLinearGradient(0, 0, 0, 200); v.addColorStop(0, '#fff'); v.addColorStop(1, 'rgba(255,255,255,0)'); p.g.fillStyle = v; p.g.fillRect(0, 0, 64, 200); o.ray = p.c; }
  return o;
}
