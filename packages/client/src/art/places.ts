import { EMPTY, MapDef, SOLID, tileAt } from '@ctl/shared';
import type { Palette } from './env';
import { mix, Px, rand } from './px';

// ---------- Cảnh bốn vùng đất từ cấp 12: tiên môn, rừng phong máu, cổ chiến trường, hang kiếm trủng ----------
type Rnd = () => number;
export type Land = 'sect' | 'maple' | 'ruin' | 'crystal';
export const LANDS: Record<Land, Palette> = {
  sect: { sky: ['#4f9cd6', '#b4e0ec', '#ffecd0'], hills: ['#bcd6e4', '#8fb6c8', '#5f90a0'], sun: '#fff6dc', top: '#a9b09c', topHi: '#eef0dc', dirt: '#8b949a', dirtLo: '#5b636e', dirtHi: '#b2bac0', plat: '#a8443a', platHi: '#f0b860', platLo: '#5c2228', dust: '#ffd4e2' },
  maple: { sky: ['#4c2246', '#b04c4a', '#ffb468'], hills: ['#a4504e', '#7a3040', '#4e1c30'], sun: '#ffdca0', top: '#b0402f', topHi: '#f58a48', dirt: '#5c3a32', dirtLo: '#382224', dirtHi: '#815442', plat: '#8a5238', platHi: '#d8925a', platLo: '#482a24', dust: '#ff8648' },
  ruin: { sky: ['#120f24', '#3c1e38', '#86383e'], hills: ['#4a2e44', '#33202f', '#1f1421'], sun: '#ff5a5a', top: '#6c6259', topHi: '#b0a28c', dirt: '#463d40', dirtLo: '#29232a', dirtHi: '#625757', plat: '#6e6258', platHi: '#b4a68e', platLo: '#38302f', dust: '#ff7a5c' },
  crystal: { sky: ['#06141f', '#0c2c42', '#1c6070'], hills: ['#17495a', '#103645', '#0a2433'], top: '#3a7f8a', topHi: '#96ece6', dirt: '#25424f', dirtLo: '#132631', dirtHi: '#3a6072', plat: '#41707f', platHi: '#a6ecee', platLo: '#1b3947', dust: '#8af0ff' },
};
export const isLand = (t: string): t is Land => t in LANDS;
const rgba = (c: string, a: number) => { const n = parseInt(c.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; };

/** Trăng máu treo trên cổ chiến trường. */
export function bloodMoon(): HTMLCanvasElement {
  const p = new Px(200, 200), g = p.g.createRadialGradient(100, 100, 30, 100, 100, 100); g.addColorStop(0, 'rgba(255,70,70,.55)'); g.addColorStop(0.5, 'rgba(255,60,70,.16)'); g.addColorStop(1, 'rgba(255,60,70,0)'); p.g.fillStyle = g; p.g.fillRect(0, 0, 200, 200);
  p.e(100, 100, 42, 42, '#c8324a').e(98, 97, 39, 39, '#e8505a').e(93, 91, 31, 31, '#f87a70').e(88, 85, 20, 20, '#ffa08a');
  for (const [x, y, a, b] of [[112, 90, 8, 6], [92, 112, 10, 7], [120, 112, 5, 4], [84, 90, 5, 4], [104, 74, 6, 3], [108, 126, 6, 3], [76, 104, 4, 5]]) p.e(x, y, a, b, 'rgba(150,28,56,.42)').e(x + 1, y + 1, a - 1, b - 1, 'rgba(120,20,48,.3)');
  return p.c;
}

/** Bóng tháp nhiều tầng mái cong. */
function tower(p: Px, x: number, base: number, floors: number, w: number, c: string, lit?: string) {
  let y = base; for (let i = 0; i < floors; i++) { const k = w * (1 - i * 0.14), h = Math.max(5, k * 0.42); p.r(x - k * 0.36, y - h, k * 0.72, h + 1, c); if (lit) p.r(x - 1, y - h * 0.6, 2, h * 0.4, lit); y -= h; for (let j = 0; j < 4; j++) p.r(x - k * (0.62 - j * 0.12), y - j, k * (1.24 - j * 0.24), 1, c); p.r(x - k * 0.66, y - 2, 2, 2, c).r(x + k * 0.66 - 2, y - 2, 2, 2, c); y -= 4; }
  p.r(x - 1, y - w * 0.3, 2, w * 0.3 + 1, c);
}
/** Cảnh xa dựng trên dãy núi: tháp tiên môn, rừng phong, thành đổ, vách pha lê. */
export function farScene(t: Land, layer: number, p: Px, r: Rnd, ridge: number[], col: string) {
  const W = p.w, H = p.h, at = (x: number) => ridge[Math.max(0, Math.min(W - 1, Math.round(x)))];
  if (t === 'sect') {
    const c = mix(col, '#26465c', 0.16), n = [3, 4, 3][layer];
    for (let k = 0; k < n; k++) { const x = 70 + k * (W - 120) / n + r() * 60; tower(p, x, at(x) + 3, 2 + Math.floor(r() * 3), 16 + layer * 9 + r() * 8, rgba(c, 0.95), layer === 2 ? 'rgba(255,226,150,.8)' : undefined); if (r() < 0.6) { p.r(x - 30, at(x - 30) - 4, 16, 6, rgba(c, 0.95)); tower(p, x + 34, at(x + 34) + 3, 1, 13 + layer * 6, rgba(c, 0.95)); } }
    if (layer === 0) for (let k = 0; k < 3; k++) { const x = 120 + k * 230 + r() * 60, y = 34 + r() * 30, w = 26 + r() * 16; for (let i = -w; i < w; i++) { const q = 1 - Math.abs(i) / w, h = Math.pow(q, 0.7) * w * 0.55 + Math.abs(Math.sin(i * 0.5 + k)) * 5 * q; p.r(x + i, y - Math.sqrt(q) * 4, 1, h + Math.sqrt(q) * 4, rgba(mix(col, '#ffffff', 0.2), 0.95)); if (i % 3 === 0) p.r(x + i, y + h * 0.3, 1, h * 0.6, rgba(c, 0.25)); } tower(p, x - 4, y - 3, 2, 15, rgba(c, 0.9)); p.e(x + w * 0.55, y - 5, 6, 4, rgba(c, 0.8)); for (let j = 0; j < 52; j++) p.r(x + w * 0.72, y + j, 2, 1, `rgba(255,255,255,${0.6 * (1 - j / 52)})`); }
    if (layer === 1) for (let k = 0; k < 4; k++) { const x = 60 + k * 190 + r() * 50; for (let j = 0; j < 70; j++) p.r(x + Math.sin(j * 0.2) * 0.7, at(x) + 8 + j, 3 + j * 0.03, 1, `rgba(255,255,255,${0.55 * (1 - j / 70)})`); }
  }
  if (t === 'maple') for (let k = 0; k < 60 + layer * 24; k++) { const x = r() * W, y = at(x) + 3 - r() * 7, s = 5 + r() * (5 + layer * 5), c = mix(col, k % 3 ? '#e8603a' : '#2a0c1c', 0.12 + r() * 0.12); p.r(x - 1, y, 2, s, rgba(mix(col, '#1a0814', 0.3), 0.9)); p.e(x, y - s * 0.3, s, s * 0.62, rgba(c, 0.96)); if (r() < 0.5) p.e(x - s * 0.3, y - s * 0.6, s * 0.5, s * 0.26, rgba(mix(c, '#ffb070', 0.22), 0.9)); }
  if (t === 'ruin') for (let k = 0; k < 9 + layer * 3; k++) { // tường thành đổ, giáo gãy và cờ rách
    const x = r() * W, y = at(x) + 4, c = rgba(mix(col, '#0a0610', 0.25), 0.96), q = r();
    if (q < 0.34) { const w = 16 + r() * 22, h = 16 + r() * 22; for (let i = 0; i < w; i++) p.r(x + i, y - h * (0.55 + 0.45 * Math.abs(Math.sin(i * 0.4 + k))) + (i > w * 0.6 ? (i - w * 0.6) * 1.4 : 0), 1, h * 1.4, c); p.r(x + w * 0.24, y - h * 0.4, 4, 7, rgba('#c8404a', 0.22)); }
    else if (q < 0.7) { const h = 22 + r() * 26, l = (r() - 0.5) * 12; p.l(x, y, x + l, y - h, c, 1 + (layer > 1 ? 1 : 0)); if (r() < 0.6) p.tri(x + l, y - h, x + l + 12, y - h + 4 + r() * 4, x + l * 0.8, y - h + 10, c); else p.tri(x + l - 2, y - h, x + l + 2, y - h, x + l * 1.1, y - h - 7, c); }
    else { const h = 24 + r() * 20; p.r(x, y - h, 5, h, c).r(x - 3, y - h + 5, 11, 2, c).tri(x, y - h, x + 5, y - h, x + 2, y - h - 5, c); }
  }
  if (t === 'crystal') for (let k = 0; k < 16; k++) { const x = r() * W, up = r() < 0.55, y = up ? at(x) + 4 : 0, h = (12 + r() * 30) * (up ? -1 : 1), w = 3 + r() * 4, l = (r() - 0.5) * 10, c = mix(col, '#7af0f0', 0.18 + layer * 0.07); p.tri(x - w, y, x + w, y, x + l, y + h, rgba(c, 0.85)).tri(x, y, x + w, y, x + l, y + h, rgba(mix(c, '#d8ffff', 0.3), 0.5)); }
  void H;
}

// ---------- Đồ dựng trên mặt đất ----------
/** Lá cờ tông môn: kiem xanh, phap tím; rách thì dùng cho chiến trường. */
function flag(p: Px, x: number, y: number, h: number, a: string, b: string, torn = false) {
  p.r(x, y - h, 3, h, '#4a3428').r(x, y - h, 1, h, '#8a6444').e(x + 1, y - h - 2, 2, 2, '#e8bc54').r(x - 3, y - h + 3, 22, 2, '#6b4a34'); const w = 14, l = h * 0.55;
  for (let i = 0; i < w; i++) { const e = torn ? Math.abs(Math.sin(i * 1.9 + x)) * l * 0.5 : Math.abs(i - w / 2) * -0.8 + 5; p.r(x + 4 + i, y - h + 5, 1, l - e, i < 2 || i > w - 3 ? b : a); if (i % 5 === 2) p.r(x + 4 + i, y - h + 5, 1, l - e, mix(a, '#000000', 0.18)); } return p;
}
/** Kiếm khổng lồ cắm xuống đất. */
export function greatSword(h: number, seed: number, glow = false): Px {
  const r = rand(seed), w = Math.round(h * 0.16) + 4, p = new Px(w * 3 + 10, h + 8), l = (r() - 0.5) * h * 0.2, cx = p.w / 2, st = glow ? ['#3a8aa0', '#8adce8', '#e8ffff'] : ['#4a4c5a', '#7c8090', '#b8bcc8'], gy = 4 + h * 0.24;
  for (let y = 0; y < h; y++) { const k = y / h, x = cx + l * (1 - k); if (y < h * 0.2) p.r(x - 2, y + 4, 4, 1, y % 5 < 2 ? '#8a5a40' : '#5a382c'); else if (y > h * 0.26) { p.r(x - w / 2, y + 4, w, 1, st[1]).r(x - w / 2, y + 4, w * 0.3, 1, st[0]).r(x + w * 0.2, y + 4, w * 0.3, 1, st[2]).r(x - 0.5, y + 4, 1, 1, st[0]); if (!glow && r() < 0.16) p.r(x - w / 2 + r() * w * 0.7, y + 4, 2 + r() * 3, 1, '#7a4a38'); } }
  const gx = cx + l * 0.77; p.r(gx - w, gy, w * 2, 5, '#9c7434').r(gx - w, gy, w * 2, 1, '#e8c070').e(gx, gy + 2, 3, 3, glow ? '#8af0ff' : '#a83848').e(cx + l, 5, 3, 3, '#c89a48'); return p.outline();
}
/** Bộ xương thú khổng lồ nằm nửa chìm. */
function skeleton(): Px {
  const p = new Px(190, 84), a = '#b8a888', b = '#e4d8bc', d = '#8a7a64'; for (let i = 0; i < 9; i++) { const x = 60 + i * 13, h = 44 * Math.sin((i + 1.6) / 11 * Math.PI) + 12; for (let k = 0; k < 20; k++) { const q = k / 19, X = x + Math.sin(q * 2.7) * 12, Y = 82 - h * Math.sin(q * 1.62 + 0.0); p.r(X, Y, 3, 3, k > 13 ? b : a).r(X, Y + 2, 3, 1, d); } }
  for (let i = 0; i < 26; i++) p.r(54 + i * 5, 40 - Math.sin(i / 26 * Math.PI) * 18 + 8, 5, 5, b).r(55 + i * 5, 36 - Math.sin(i / 26 * Math.PI) * 18 + 8, 3, 4, a);
  p.e(30, 62, 22, 15, b).e(12, 70, 12, 8, b).e(28, 58, 5, 5, '#2a2028').e(9, 66, 2, 2, '#2a2028').r(2, 76, 26, 5, a); for (let k = 0; k < 6; k++) p.tri(4 + k * 5, 74, 8 + k * 5, 74, 6 + k * 5, 80, '#ffffff'); p.tri(36, 50, 46, 52, 58, 26, a).tri(28, 48, 34, 48, 40, 28, b); return p.outline();
}
/** Mảng tường hoặc cột đổ. */
function rubble(seed: number): Px {
  const r = rand(seed * 31 + 5), wall = seed % 2 === 0, p = new Px(wall ? 74 : 26, wall ? 66 : 84);
  if (wall) for (let y = 0; y < 8; y++) for (let x = 0; x < 6; x++) { const top = 5 - Math.abs(Math.sin(x * 1.2 + seed)) * 5; if (y < top) continue; const X = 2 + x * 11 + (y % 2 ? 4 : 0), Y = 2 + y * 8, c = mix('#5c5254', '#7c7068', r()); p.r(X, Y, 11, 8, c).r(X, Y, 11, 1, mix(c, '#ffffff', 0.2)).r(X, Y + 7, 11, 1, '#342c30').r(X, Y, 1, 8, '#3c3236'); if (r() < 0.14) p.r(X + 3, Y + 2, 4, 2, '#5a6a4a'); }
  else { for (let y = 10 + r() * 8; y < 82; y++) { p.r(5, y, 16, 1, '#6e645e').r(5, y, 3, 1, '#4c4346').r(16, y, 3, 1, '#9a8c80'); if (y % 6 < 1) p.r(5, y, 16, 1, '#5a5052'); } p.r(2, 76, 22, 7, '#7c7068').r(2, 76, 22, 1, '#b0a28c').l(8, 30, 15, 52, '#8a2434', 2); } return p.outline();
}
/** Đèn đá trước tiên môn. */
function lampPost(): Px { const p = new Px(22, 46); p.r(8, 22, 6, 18, '#98a0a4').r(8, 22, 2, 18, '#c8ced0').r(3, 40, 16, 5, '#7c868c').r(3, 40, 16, 1, '#c8ced0').r(5, 12, 12, 11, '#868f94').r(7, 14, 8, 7, '#ffdf90').r(9, 15, 4, 5, '#fffbe0').tri(1, 12, 20, 12, 11, 3, '#6c767c').r(1, 11, 20, 2, '#a4acb0').e(11, 3, 2, 2, '#c8ced0'); return p.outline(); }
/** Lư hương ba chân giữa sân. */
function censer(): Px { const p = new Px(56, 54); p.tri(12, 38, 18, 38, 13, 52, '#7a5a30').tri(38, 38, 44, 38, 43, 52, '#7a5a30').r(26, 38, 5, 14, '#6a4c28').e(28, 30, 21, 13, '#a67c3c').e(25, 27, 15, 7, '#caa054').r(7, 18, 42, 5, '#c89c4c').r(7, 18, 42, 1, '#ffe6a0').r(7, 22, 42, 1, '#7a5a30'); for (const x of [6, 46]) p.r(x, 8, 4, 12, '#a67c3c').r(x, 8, 4, 1, '#ffe6a0'); for (let k = 0; k < 5; k++) p.r(16 + k * 5, 6 + (k % 2) * 4, 1, 12, '#a83c34').p(16 + k * 5, 5 + (k % 2) * 4, '#ffd070'); for (let k = 0; k < 4; k++) p.r(14 + k * 8, 28, 5, 1, '#7a5a30').r(14 + k * 8, 32, 5, 1, '#7a5a30').r(14 + k * 8, 28, 1, 5, '#7a5a30'); return p.outline(); }
/** Cổng sơn môn hai tầng mái, biển vàng. */
function mountainGate(): Px {
  const p = new Px(150, 132), roof = '#3f7f8c', rh = '#8ad0cc', rl = '#1f4a58';
  for (const x of [22, 50, 92, 120]) p.r(x, 40, 9, 90, '#a83e36').r(x, 40, 2, 90, '#d8685a').r(x + 7, 40, 2, 90, '#6c2228').r(x - 3, 118, 15, 12, '#98a0a4').r(x - 3, 118, 15, 2, '#d8dcd8');
  p.r(16, 50, 118, 6, '#7a2c2c').r(16, 50, 118, 1, '#e08a5a').r(46, 62, 58, 5, '#7a2c2c'); for (let k = 0; k < 14; k++) p.r(18 + k * 8.4, 44, 4, 6, k % 2 ? '#e8bc54' : '#3f7f8c');
  const R = (cx: number, y: number, w: number, h: number) => { for (let j = 0; j < h; j++) { const q = j / h, s = w * (0.52 + 0.48 * Math.pow(q, 1.6)); p.r(cx - s, y + j, s * 2, 1, j % 4 === 0 ? rl : j % 4 === 1 ? rh : roof); } p.r(cx - w, y + h, w * 2, 2, '#e8bc54').tri(cx - w - 6, y + h - 7, cx - w, y + h + 2, cx - w + 7, y + h, roof).tri(cx + w + 6, y + h - 7, cx + w, y + h + 2, cx + w - 7, y + h, roof).r(cx - w * 0.52, y - 3, w * 1.04, 4, rl).r(cx - w * 0.52, y - 3, w * 1.04, 1, rh); for (const s of [-1, 1]) p.e(cx + s * w * 0.52, y - 4, 3, 4, rl).p(cx + s * w * 0.52, y - 7, '#e8bc54'); };
  R(34, 28, 28, 14); R(116, 28, 28, 14); R(75, 6, 40, 20); p.r(53, 30, 44, 17, '#6a4a20').r(55, 32, 40, 13, '#1f3a4a').r(55, 32, 40, 1, '#e8bc54').r(55, 44, 40, 1, '#e8bc54'); for (const x of [61, 72, 83]) p.r(x, 35, 7, 1, '#ffe08a').r(x + 3, 35, 1, 8, '#ffe08a').r(x + 1, 38, 5, 1, '#ffe08a').r(x, 42, 7, 1, '#ffe08a'); return p.outline();
}
/** Kiếm Cốt Đường (3) và Vạn Pháp Điện (4): hai tầng, mái dưới ngang tầm bục gỗ, nóc trên đi lại được. */
const GLYPH: Record<string, string> = {
  hoi: '....#....|..##.##..|##.###.##|.#######.|.#.#.#.#.|.#######.|..#...#..|..#####..|..#...#..|..#####..', tien: '..#...#..|.##...#..|.#....#..|##.#..#.#|.#.#..#.#|.#.#..#.#|.#.#..#.#|.#.#..#.#|.#.######|.#......#',
  phong: '..#...#..|..#..####|#.#.#..#.|#.#...##.|#.#.##..#|#.#...#..|####.####|..#...#..|..#..####|..#...#..', mon: '####.####|#..#.#..#|####.####|#..#.#..#|####.####|#.......#|#.......#|#.......#|#.......#|#......##',
};
/** Chữ đề trên biển, mỗi ô 9×10 điểm. */
const glyph = (p: Px, k: string, x: number, y: number, c: string) => GLYPH[k].split('|').forEach((row, j) => [...row].forEach((v, i) => v === '#' && p.p(x + i, y + j, c)));
export function hall(kind: number, w: number): Px {
  const K = kind === 3, W = w * 16 + 40, H = 178, p = new Px(W, H), cx = W / 2, G = H - 2, [ro, rh, rl] = K ? ['#3a6488', '#8cc0dc', '#1c3650'] : ['#6a4a94', '#b89ae0', '#36225a'], wl = K ? '#e4ddcc' : '#ece0e0';
  const roof = (y: number, a: number, b: number, h: number) => { for (let j = 0; j < h; j++) { const q = j / h, s = a + (b - a) * Math.pow(q, 1.7); p.r(cx - s, y + j, s * 2, 1, ro); } for (let x = -b; x < b; x += 5) for (let j = 2; j < h; j++) { const q = j / h, s = a + (b - a) * Math.pow(q, 1.7), X = x * (s / b); p.p(cx + X, y + j, rl).p(cx + X + 1, y + j, j % 5 ? ro : rh); } for (let x = -b; x < b; x += 5) p.r(cx + x, y + h - 1, 4, 3, rl).r(cx + x + 1, y + h - 1, 2, 2, '#e8bc54'); for (const s of [-1, 1]) { p.tri(cx + s * (b + 9), y + h - 11, cx + s * b, y + h + 2, cx + s * (b - 12), y + h - 1, ro).l(cx + s * (b + 9), y + h - 11, cx + s * (b - 12), y + h - 3, rh); p.r(cx + s * (b + 7) - 1, y + h - 4, 1, 5, '#8a6a34').e(cx + s * (b + 7), y + h + 3, 2, 2, '#e8bc54'); } };
  p.r(8, G - 10, W - 16, 10, '#98a0a4').r(8, G - 10, W - 16, 2, '#dce0dc').r(14, G - 14, W - 28, 5, '#aab2b4').r(14, G - 14, W - 28, 1, '#eef0ec'); // bệ đá
  p.r(24, 74, W - 48, G - 88, wl).r(24, 74, W - 48, 10, mix(wl, '#6a5a6a', 0.35)); const n = 7, step = (W - 56) / n;
  for (let i = 0; i <= n; i++) { const x = 25 + i * step; p.r(x, 72, 7, G - 86, '#a03a34').r(x, 72, 2, G - 86, '#d8685a').r(x + 5, 72, 2, G - 86, '#662026').r(x - 1, G - 18, 9, 4, '#c8ced0'); }
  for (let i = 0; i < n; i++) { const x = 32 + i * step, m = i === 3, ww = step - 7; if (m) { p.r(x, 92, ww, G - 106, '#2c1a1c').r(x + 2, 94, ww / 2 - 3, G - 108, '#6e3a2a').r(x + ww / 2 + 1, 94, ww / 2 - 3, G - 108, '#6e3a2a'); for (let k = 0; k < 5; k++) for (const o of [5, ww / 2 + 4]) p.r(x + o, 98 + k * 9, ww / 2 - 9, 2, '#e8bc54').r(x + o + 4, 98 + k * 9, 2, 9, '#a87c3c'); } else if (K || i % 2) { p.r(x + 2, 96, ww - 4, 34, '#5a3028').r(x + 4, 98, ww - 8, 30, '#ffe0a0'); for (let k = 0; k < 4; k++) p.r(x + 4, 104 + k * 7, ww - 8, 1, '#7a4a34'); for (let k = 1; k < 4; k++) p.r(x + 4 + k * (ww - 8) / 4, 98, 1, 30, '#7a4a34'); } else { p.e(x + ww / 2, 113, 13, 15, '#5a3028').e(x + ww / 2, 113, 11, 13, '#ffd8f0').r(x + ww / 2, 100, 1, 26, '#7a4a64').r(x + ww / 2 - 10, 113, 21, 1, '#7a4a64').e(x + ww / 2, 113, 5, 6, '#c89af0'); } }
  roof(54, W * 0.36, W * 0.5 - 12, 24); // mái dưới
  const u = W * 0.3; p.r(cx - u, 26, u * 2, 32, wl); for (let i = 0; i < 6; i++) { const x = cx - u + i * (u * 2 - 6) / 5; p.r(x, 24, 6, 34, '#a03a34').r(x, 24, 2, 34, '#d8685a'); } for (let i = 0; i < 5; i++) if (i !== 2) { const x = cx - u + 8 + i * (u * 2 - 6) / 5; p.r(x, 33, u * 0.27, 14, '#5a3028').r(x + 2, 35, u * 0.27 - 4, 10, '#ffe0a0').r(x + u * 0.13, 35, 1, 10, '#7a4a34'); }
  p.r(cx - 24, 29, 48, 19, '#6a4a20').r(cx - 22, 31, 44, 15, K ? '#16304a' : '#321a50').r(cx - 22, 31, 44, 1, '#e8bc54').r(cx - 22, 45, 44, 1, '#e8bc54'); (K ? ['hoi', 'tien', 'phong'] : ['tien', 'mon']).forEach((k, i, L) => glyph(p, k, Math.round(cx) + (i - L.length / 2) * 13 + 2, 34, '#ffe08a'));
  roof(4, W * 0.22, W * 0.37, 22); p.r(cx - W * 0.22, 0, W * 0.44, 5, rl).r(cx - W * 0.22, 0, W * 0.44, 1, rh); p.outline();
  for (const x of [cx - 44, cx + 40]) p.r(x + 2, 84, 1, 7, '#3a2a20').e(x + 2, 96, 5, 6, '#e0503c').r(x - 2, 90, 9, 1, '#ffd070').r(x - 2, 102, 9, 1, '#ffd070').e(x + 2, 96, 1, 4, '#ffb060').r(x + 2, 103, 1, 5, '#e8bc54'); return p;
}
/** Cụm pha lê sáng. */
export function crystals(seed: number, h: number): Px {
  const r = rand(seed * 71 + 9), p = new Px(h * 1.3 + 12, h + 6), cx = p.w / 2, n = 5; for (let i = 0; i < n; i++) { const a = (i - (n - 1) / 2) * 0.34 + (r() - 0.5) * 0.12, l = h * (0.55 + 0.45 * Math.cos(a * 1.4)) * (0.75 + r() * 0.25), w = 3 + h * 0.05 + r() * 2, X = cx + Math.sin(a) * l, Y = h + 4 - Math.cos(a) * l, bx = cx + (i - (n - 1) / 2) * 3.4, c = seed % 3 === 1 ? ['#5a3a9c', '#9a7ae8', '#e8dcff'] : ['#1c6a88', '#4cc8dc', '#e0ffff']; p.tri(bx - w, h + 4, bx + w, h + 4, X, Y, c[1]).tri(bx - w, h + 4, bx, h + 4, X, Y, c[0]).l(bx + w * 0.4, h, X + 0.4, Y + 3, c[2]); } return p.outline();
}

/** Bày cảnh cho bốn vùng đất: thứ xa nằm trong back, thứ gần nằm trong front, cây thì trả về để đung đưa. */
export function decorate(m: MapDef, back: Px, front: Px, r: Rnd, col: (x: number) => number, tree: (k: 'pine' | 'peach' | 'maple' | 'ginkgo' | 'dead', seed: number, x: number, y: number) => void, busy: (x: number, d: number) => boolean) {
  const T = m.tiles, put = (q: Px, o: Px, x: number, y: number, dy = 2) => q.g.drawImage(o.c, Math.round(x - o.w / 2), Math.round(y - o.h + dy)), g = (x: number) => col(x) * 16;
  if (m.theme === 'sect') {
    put(front, mountainGate(), 5.6 * 16, 34 * 16); for (const h of m.houses ?? []) if (h.kind > 2) put(front, hall(h.kind, h.w), (h.x + h.w / 2) * 16, h.y * 16);
    put(front, censer(), 57.5 * 16, 32 * 16); for (const x of [40.5, 53, 71, 83.5]) put(front, lampPost(), x * 16 + 8, g(Math.floor(x))); for (const [x, a, b] of [[15, '#4a86c0', '#e8f4ff'], [35, '#4a86c0', '#e8f4ff'], [87, '#8a5ac0', '#f4e4ff'], [107, '#8a5ac0', '#f4e4ff']] as const) { const p = new Px(26, 74); flag(p, 3, 73, 66, a, b); put(front, p.outline(), x * 16 + 8, 29 * 16); }
    put(front, greatSword(92, 3, true), 37.2 * 16, 29 * 16 + 10, 4); for (const [x, k] of [[22, 'pine'], [42, 'ginkgo'], [51, 'peach'], [73, 'ginkgo'], [82, 'peach'], [111, 'ginkgo'], [116, 'pine']] as const) tree(k, x * 5, x * 16, g(x));
  }
  if (m.theme === 'maple') {
    for (let x = 2; x < T.w; x += 4 + r() * 5) { const X = x * 16, y = g(Math.floor(x)), w = 9 + r() * 12, c = mix('#4c1c30', '#2c1020', r()); for (let j = 0; j < y; j += 2) { const k = j / y, q = w * (0.7 + 0.3 * k) + Math.max(0, k - 0.94) * 260; back.r(X - q / 2 + Math.sin(j * 0.012 + x) * 7, j, q, 2, rgba(c, 0.72)); back.r(X - q / 2 + Math.sin(j * 0.012 + x) * 7, j, 2, 2, rgba('#c8604c', 0.22)); } for (let k = 0; k < 3; k++) { const by = 60 + r() * y * 0.6, d = r() < 0.5 ? -1 : 1; back.l(X, by, X + d * (24 + r() * 30), by - 16 - r() * 20, rgba(c, 0.72), 4); } }
    for (let k = 0; k < 9; k++) { const x = 62 + r() * 96, y = 20 + r() * 18; web(back, x * 16, y * 16, 26 + r() * 26, r); }
    for (let x = 5; x < T.w - 3; x += 6 + Math.floor(r() * 5)) if (!busy(x, 2) && g(x) > 0) tree(r() < 0.82 ? 'maple' : 'dead', x, x * 16 + r() * 8, g(x));
    for (let x = 9; x < T.w; x += 11 + Math.floor(r() * 9)) if (!busy(x, 2)) { const p = new Px(34, 20), s = 8 + r() * 7; p.e(17, 20, s, s * 0.8, '#6a5458').e(15, 17, s * 0.7, s * 0.5, '#8e7474').r(9, 20 - s * 0.7, 12, 2, '#d8603a'); put(front, p.outline(), x * 16, g(x) + 1); }
  }
  if (m.theme === 'ruin') {
    const bones = [212, 141]; for (const x of bones) put(front, skeleton(), x * 16, 44 * 16, x > 200 ? 4 : 8); // hai chỗ đất phẳng đủ dài
    for (let x = 12, i = 0; x < T.w - 4; x += 5 + Math.floor(r() * 5), i++) { if (busy(x, 2) || bones.some(q => Math.abs(q - x) < 7)) continue; const q = r(), y = g(x), boss = x > (m.arena?.x0 ?? 999); if (q < 0.3) put(front, greatSword(42 + r() * (boss ? 60 : 38), i), x * 16, y, 6); else if (q < 0.52) put(front, rubble(i), x * 16, y, 3); else if (q < 0.72) { const p = new Px(26, 62); flag(p, 4, 61, 50 + r() * 6, '#8a2434', '#3a141e', true); put(front, p.outline(), x * 16, y); } else tree('dead', i, x * 16, y); }
    for (let k = 0; k < 46; k++) { const x = Math.floor(r() * T.w), y = g(x); if (y <= 0) continue; const X = x * 16 + r() * 10, l = 9 + r() * 12, a = -1.57 + (r() - 0.5) * 1.1; front.l(X, y, X + Math.cos(a) * l, y + Math.sin(a) * l, '#2a2028', 3).l(X, y, X + Math.cos(a) * l, y + Math.sin(a) * l, r() < 0.5 ? '#8c8e9c' : '#7a5a44', 1); }
  }
  if (m.theme === 'crystal') {
    for (let y = 0; y < T.h; y++) for (let x = 0; x < T.w; x++) if (tileAt(T, x, y) !== SOLID) { back.r(x * 16, y * 16, 16, 16, 'rgba(8,34,50,.5)'); if (r() < 0.14) back.r(x * 16 + r() * 8, y * 16 + r() * 10, 5 + r() * 6, 2, 'rgba(90,190,206,.22)').r(x * 16 + r() * 8, y * 16 + 3 + r() * 10, 4, 1, 'rgba(4,16,26,.5)'); }
    for (const q of m.rooms ?? []) { const w = q.x1 - q.x0; for (let k = 0; k < w / 3; k++) { const x = (q.x0 + (k + 0.15 + r() * 0.7) * 3) * 16, s = greatSword(40 + r() * 54, k + q.x0, r() < 0.3); back.g.globalAlpha = 0.62; put(back, s, x, q.y * 16, 8); back.g.globalAlpha = 1; } } // vạn kiếm cắm trên vách
    for (let x = 5; x < T.w - 3; x += 4 + Math.floor(r() * 5)) { if (busy(x, 2)) continue; let y = -1; for (let j = 2; j < T.h; j++) if (tileAt(T, x, j) === SOLID && tileAt(T, x, j - 1) === EMPTY) { y = j; break; } if (y > 0) put(r() < 0.5 ? front : back, crystals(x, 14 + r() * 26), x * 16, y * 16, 3); for (let j = 1; j < T.h - 1; j++) if (tileAt(T, x, j) === SOLID && tileAt(T, x, j + 1) === EMPTY) { if (r() < 0.5) for (let k = 0; k < 6 + r() * 16; k++) front.r(x * 16 + (k % 2), (j + 1) * 16 + k * 4, 2, 3, k % 2 ? '#3a5260' : '#5e8290'); break; } }
  }
}
function web(p: Px, x: number, y: number, s: number, r: Rnd) { const n = 7, a0 = r() * 3; for (let i = 0; i < n; i++) { const a = a0 + i / n * 6.283; p.l(x, y, x + Math.cos(a) * s * 1.5, y + Math.sin(a) * s * 1.5, 'rgba(255,232,232,.3)'); for (let k = 1; k < 5; k++) { const b = a + 6.283 / n, d = s * k / 4.4; p.l(x + Math.cos(a) * d, y + Math.sin(a) * d, x + Math.cos(b) * d, y + Math.sin(b) * d, 'rgba(255,232,232,.26)'); } } }

/** Vân đất riêng từng vùng, phủ lên ô đất đã tô nền. */
export function ground(t: Land, p: Px, X: number, Y: number, x: number, y: number, deep: number, up: boolean, r: Rnd) {
  const P = LANDS[t], f = Math.max(0, 1 - deep / 5);
  if (t === 'sect') { const o = y % 2 ? 0 : 8; p.r(X, Y, 16, 1, rgba('#4a5460', 0.5 * f + 0.12)).r(X + o, Y, 1, 16, rgba('#4a5460', 0.5 * f + 0.12)).r(X, Y + 1, 16, 1, rgba('#dfe6e6', 0.32 * f)).r(X + o + 1, Y + 1, 1, 14, rgba('#dfe6e6', 0.2 * f)); if (up) { p.r(X, Y, 16, 6, '#c6ccc2').r(X, Y, 16, 2, '#f4f6ea').r(X, Y + 5, 16, 1, '#7c868c'); if (x % 3 === 0) p.r(X, Y + 1, 1, 4, '#98a0a0'); if (r() < 0.22) p.r(X + r() * 10, Y, 5, 1, '#8ab86a').r(X + r() * 12, Y - 2, 1, 2, '#8ab86a'); } }
  if (t === 'maple') { if (up) for (let i = 0; i < 5; i++) p.r(X + r() * 14, Y + r() * 3, 2, 1, ['#ffb45a', '#ff7a3c', '#d8402c', '#8c2028'][Math.floor(r() * 4)]); else if (r() < 0.2) p.l(X, Y + r() * 14, X + 15, Y + r() * 14, rgba('#2a1618', 0.6), 2); }
  if (t === 'ruin') { if (up) { p.r(X, Y, 16, 1, P.topHi); if (r() < 0.3) p.r(X + r() * 10, Y + 3, 5, 1, '#3a3230'); } else if (r() < 0.07) p.e(X + 7, Y + 7, 4, 3, '#a89a84').p(X + 5, Y + 7, '#2a2228').p(X + 9, Y + 7, '#2a2228').r(X + 5, Y + 10, 5, 2, '#8a7c6a'); else if (r() < 0.08) p.l(X + 2, Y + 5, X + 13, Y + 10, '#9c8e78', 2); if (deep < 2 && r() < 0.05) p.r(X + 4, Y + (up ? 0 : 2), 7, 2, '#7a1c2c'); }
  if (t === 'crystal') { if (r() < 0.12) { p.l(X + 1, Y + r() * 14, X + 14, Y + r() * 14, rgba('#5ae0e8', 0.35 * f + 0.1)); } if (deep > 0 && r() < 0.06) p.r(X + 3, Y + 8, 5, 2, '#2f7f92').r(X + 6, Y + 6, 4, 2, '#4cc8dc').p(X + 8, Y + 6, '#d0ffff').r(X + 9, Y + 4, 3, 2, '#2f7f92'); }
}
