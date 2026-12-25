import type { Element } from '@ctl/shared';
import { mix, Px, rand } from '../art/px';

/** Da giao diện: gỗ sơn, đồng, giấy dó và mực, vẽ từng điểm ảnh như phần còn lại của game rồi đưa vào CSS dưới dạng biến. */
const INK = '#1c0f0a', S = 2;
const up = (p: Px): string => { const c = document.createElement('canvas'); c.width = p.w * S; c.height = p.h * S; const g = c.getContext('2d')!; g.imageSmoothingEnabled = false; g.drawImage(p.c, 0, 0, c.width, c.height); return `url(${c.toDataURL()})`; };
const clear = (p: Px, x: number, y: number, w: number, h: number) => { p.g.clearRect(x, y, w, h); return p; };
/** Vẽ một góc rồi lật ra bốn góc. */
const corners = (p: Px, f: () => void) => { for (const [sx, sy] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) { p.g.save(); p.g.translate(sx < 0 ? p.w : 0, sy < 0 ? p.h : 0); p.g.scale(sx, sy); f(); p.g.restore(); } };
const nip = (p: Px, n = 1) => corners(p, () => { for (let i = 0; i < n; i++) p.g.clearRect(0, i, n - i, 1); });

/** Khung gỗ then bịt đồng bốn góc, ruột để trống cho lớp giấy phía sau. */
function frame() {
  const p = new Px(56, 56), r = rand(7); p.r(0, 0, 56, 56, INK).r(1, 1, 54, 54, '#6b3822').r(1, 1, 54, 1, '#b0713f').r(1, 2, 54, 1, '#8a5030').r(1, 1, 1, 54, '#8f5532').r(54, 1, 1, 54, '#4a2415').r(1, 54, 54, 1, '#43200f');
  for (let i = 0; i < 26; i++) { const a = 3 + r() * 46, b = 3 + Math.floor(r() * 4), l = 4 + r() * 9, c = r() < 0.5 ? '#5a2d1a' : '#7c4529'; p.r(a, b, l, 1, c).r(a, 55 - b, l, 1, c).r(b, a, 1, l, c).r(55 - b, a, 1, l, c); }
  p.r(7, 7, 42, 42, '#c08a45').r(8, 8, 40, 40, INK).r(9, 9, 38, 38, '#b8955a'); clear(p, 10, 10, 36, 36); p.r(10, 10, 36, 1, 'rgba(70,40,14,.32)').r(10, 11, 36, 1, 'rgba(70,40,14,.14)').r(10, 10, 1, 36, 'rgba(70,40,14,.2)');
  corners(p, () => { p.r(0, 0, 17, 8, INK).r(0, 0, 8, 17, INK).r(1, 1, 15, 6, '#c98f35').r(1, 1, 6, 15, '#c98f35').r(1, 1, 15, 1, '#ffe9a6').r(1, 1, 1, 15, '#ffe9a6').r(7, 6, 9, 1, '#85551a').r(6, 7, 1, 9, '#85551a').r(9, 3, 5, 2, '#85551a').r(3, 9, 2, 5, '#85551a').r(9, 3, 4, 1, '#ffd978').r(3, 9, 1, 4, '#ffd978').r(3, 3, 3, 3, '#85551a').r(3, 3, 2, 2, '#fff2c0'); });
  nip(p, 2); return p;
}
function paper() {
  const p = new Px(96, 96), r = rand(3); p.r(0, 0, 96, 96, '#ecdcb2');
  for (let i = 0; i < 150; i++) { const x = r() * 96, y = r() * 96, w = 2 + r() * 9, c = ['#e6d3a3', '#f1e4c0', '#e2cc98'][Math.floor(r() * 3)]; for (const dx of [0, -96]) p.r(x + dx, y, w, 1 + (r() < 0.3 ? 1 : 0), c); }
  for (let i = 0; i < 16; i++) { let x = r() * 96, y = r() * 96; const d = r() * 6.28, c = r() < 0.5 ? '#cdb27a' : '#d8c08c'; for (let k = 0; k < 4 + r() * 6; k++) { p.p((x + 96) % 96, (y + 96) % 96, c); x += Math.cos(d + k * 0.2); y += Math.sin(d + k * 0.2); } } return p;
}
function lacquer() { const p = new Px(64, 64), r = rand(5); p.r(0, 0, 64, 64, '#2b1811'); for (let i = 0; i < 70; i++) { const x = r() * 64, w = 6 + r() * 22, y = r() * 64, c = r() < 0.5 ? '#321d14' : '#25130d'; for (const d of [0, -64]) p.r(x + d, y, w, 1, c); } return p; }
/** Nút có gờ dưới; lip là độ dày gờ, bấm xuống thì gờ mất. */
function btn(face: string, edge: string, lip: number) {
  const p = new Px(22, 20), hi = mix(face, '#ffffff', 0.38), hi2 = mix(face, '#ffffff', 0.14), lo = mix(face, '#1c0f0a', 0.42), y = 3 - lip; if (y) clear(p, 0, 0, 22, y);
  p.r(0, y, 22, 20 - y, INK).r(1, y + 1, 20, 18 - y, lo).r(1, y + 1, 20, 18 - y - lip, face).r(1, y + 1, 20, 1, hi).r(1, y + 2, 20, 1, hi2).r(1, y + 1, 1, 17 - y - lip, hi2);
  const b = 18 - lip; p.r(3, y + 3, 16, 1, edge).r(3, b - 2, 16, 1, edge).r(3, y + 3, 1, b - 4 - y, edge).r(18, y + 3, 1, b - 4 - y, edge).r(4, y + 4, 14, b - 6 - y, mix(face, '#1c0f0a', 0.07));
  p.g.clearRect(0, y, 1, 1); p.g.clearRect(21, y, 1, 1); p.g.clearRect(0, 19, 1, 1); p.g.clearRect(21, 19, 1, 1); return p;
}
function slot(ring: string, well: string) { const p = new Px(26, 26), hi = mix(ring, '#ffffff', 0.45), lo = mix(ring, '#1c0f0a', 0.55); p.r(0, 0, 26, 26, INK).r(1, 1, 24, 24, ring).r(1, 1, 24, 1, hi).r(1, 1, 1, 24, hi).r(1, 24, 24, 1, lo).r(24, 1, 1, 24, lo).r(3, 3, 20, 20, INK).r(4, 4, 18, 18, well).r(4, 4, 18, 2, mix(well, '#000000', 0.45)).r(4, 4, 1, 18, mix(well, '#000000', 0.3)); corners(p, () => p.r(1, 1, 4, 1, hi).r(1, 1, 1, 4, hi).r(3, 3, 2, 2, ring)); nip(p, 2); return p; }
function bar() { const p = new Px(26, 12); p.r(1, 0, 24, 12, INK).r(0, 1, 26, 10, INK).r(2, 1, 22, 10, '#a8763a').r(1, 2, 24, 8, '#a8763a').r(2, 1, 22, 1, '#f0cd84').r(1, 2, 1, 7, '#dcae62').r(2, 10, 22, 1, '#5c3a18').r(3, 3, 20, 6, INK).r(3, 3, 20, 1, '#0c0604'); return p; }
/** Vệt bút lông: đầu đậm, đuôi xước. */
function brush(w: number, h: number, col: string, seed: number) {
  const p = new Px(w, h), r = rand(seed), a: number[] = [], b: number[] = []; for (let y = 0; y < h; y++) { const v = 1 - Math.abs((y + 0.5) / h * 2 - 1) ** 3; a.push((1 - v) * w * 0.12 + r() * w * 0.035); b.push(w - (1 - v) * w * 0.16 - r() * w * 0.09); }
  for (let y = 0; y < h; y++) { p.r(a[y], y, b[y] - a[y], 1, col); if (r() < 0.55) for (let k = 0; k < 3; k++) { const x = w * (0.6 + r() * 0.36); clear(p, Math.round(x), y, Math.round(3 + r() * w * 0.09), 1); } if (r() < 0.25) clear(p, Math.round(w * r() * 0.12), y, Math.round(3 + r() * 6), 1); } return p;
}
/** Đũa cuốn hai đầu cuộn giấy. */
function rod() { const p = new Px(48, 14); p.r(8, 1, 32, 12, INK).r(8, 2, 32, 10, '#7a3a24').r(8, 3, 32, 2, '#b46a42').r(8, 9, 32, 3, '#4e2314'); for (const x of [0, 40]) p.r(x, 2, 8, 10, INK).r(x + 1, 1, 6, 12, INK).r(x + 1, 3, 6, 8, '#d9a441').r(x + 2, 2, 4, 10, '#d9a441').r(x + 1, 3, 6, 2, '#ffe9a6').r(x + 1, 9, 6, 2, '#8a5a1c').r(x === 0 ? 6 : 41, 2, 1, 10, '#8a5a1c'); return p; }
/** Dải lụa treo tên bảng. */
function ribbon(c: string) { const p = new Px(56, 24), hi = mix(c, '#ffffff', 0.28), lo = mix(c, INK, 0.5); for (const s of [0, 1]) { const X = (x: number, w: number) => (s ? 56 - x - w : x); for (let y = 0; y < 18; y++) { const cut = Math.round(5 - Math.abs(y - 9) * 0.55), x = Math.max(0, cut); p.r(X(x, 14 - x), y + 5, 14 - x, 1, y === 0 || y === 17 ? INK : y > 14 ? mix(lo, INK, 0.3) : lo); p.r(X(x, 1), y + 5, 1, 1, INK); } p.tri(X(9, 1), 18, X(13, 1), 18, X(13, 1), 23, INK); } p.r(8, 0, 40, 20, INK).r(9, 1, 38, 18, c).r(9, 1, 38, 1, hi).r(9, 3, 38, 1, '#e8bf62').r(9, 16, 38, 1, '#e8bf62').r(9, 18, 38, 1, lo); return p; }
function ring() { const p = new Px(42, 42), g = p.g; const disc = (R: number, c: string) => p.e(20.5, 20.5, R, R, c); disc(20, INK); disc(19, '#a8763a'); for (let a = 0; a < 200; a++) { const k = a / 200 * 6.283, c = Math.cos(k), s = Math.sin(k), l = -c * 0.6 - s; p.p(20.5 + c * 18.4, 20.5 + s * 18.4, l > 0.5 ? '#ffe3a0' : l > -0.2 ? '#cf9c50' : '#6e4720'); } for (let a = 0; a < 8; a++) p.r(20 + Math.cos(a * 0.785) * 17, 20 + Math.sin(a * 0.785) * 17, 2, 2, a % 2 ? '#6e4720' : '#ffe9a6'); disc(16, INK); g.globalCompositeOperation = 'destination-out'; disc(15, '#000'); g.globalCompositeOperation = 'source-over'; return p; }
/** Bảng gỗ treo dây ở màn mở đầu. */
function plaque(c: string) { const p = new Px(64, 34), r = rand(c.length + c.charCodeAt(2)); for (const x of [13, 49]) p.r(x, 0, 2, 9, '#3a2414').r(x, 0, 1, 9, '#a07a48').r(x, 3, 1, 1, '#3a2414').r(x, 6, 1, 1, '#3a2414'); p.r(1, 7, 62, 26, INK).r(0, 9, 64, 22, INK).r(2, 8, 60, 24, c).r(1, 10, 62, 20, c).r(2, 8, 60, 1, mix(c, '#ffffff', 0.4)).r(2, 9, 60, 1, mix(c, '#ffffff', 0.16)).r(2, 30, 60, 2, mix(c, INK, 0.5)); for (let i = 0; i < 16; i++) p.r(3 + r() * 46, 11 + r() * 18, 5 + r() * 10, 1, r() < 0.6 ? mix(c, INK, 0.18) : mix(c, '#ffffff', 0.1)); for (const x of [12, 48]) p.r(x, 9, 4, 4, INK).r(x + 1, 10, 2, 2, '#ffe9a6'); return p; }
/** Ấn triện hai chữ Cửu Thiên. */
function seal() { const p = new Px(26, 40), r = rand(12), c = '#b8291e', f = '#f8e6cc'; p.r(1, 0, 24, 40, c).r(0, 1, 26, 38, c).r(3, 3, 20, 1, f).r(3, 36, 20, 1, f).r(3, 3, 1, 34, f).r(22, 3, 1, 34, f);
  p.l(11, 6, 10, 12, f, 2).l(10, 12, 6, 18, f, 2).r(6, 9, 11, 2, f).r(16, 9, 2, 8, f).r(16, 17, 4, 2, f).r(19, 15, 1, 3, f); p.r(7, 22, 12, 2, f).r(5, 26, 16, 2, f).r(12, 22, 2, 6, f).l(12, 28, 6, 34, f, 2).l(13, 28, 19, 34, f, 2);
  for (let i = 0; i < 26; i++) clear(p, Math.floor(r() * 26), Math.floor(r() * 40), 1 + (r() < 0.3 ? 1 : 0), 1); return p; }
function tick() { const p = new Px(10, 10); p.l(2, 5, 4, 7, '#2f6b3c', 2).l(4, 7, 8, 2, '#2f6b3c', 2); return p; }
function dash() { const p = new Px(12, 2); p.r(1, 0, 6, 1, '#b99a63').r(2, 1, 4, 1, '#d2b780').r(9, 0, 1, 1, '#c8aa72'); return p; }
function cursor() { const p = new Px(16, 16); p.l(2, 8, 11, 8, '#e4f4ff', 3).tri(10, 5, 10, 11, 15, 8, '#ffffff').r(3, 4, 2, 9, '#ffd070'); return p.outline(); }

export function applySkin() {
  const v: Record<string, Px> = { frame: frame(), paper: paper(), lacquer: lacquer(), btn: btn('#8a5a34', '#b58450', 3), btnD: btn('#754a2a', '#a07040', 0), red: btn('#b23a2b', '#f0c060', 3), redD: btn('#992e22', '#d9a848', 0), jade: btn('#3f7d5a', '#8fd0a0', 3), slot: slot('#8f6a3c', '#33211a'), slotOn: slot('#f3c14e', '#4a3018'), slotP: slot('#a98452', '#cdb482'), bar: bar(), ink: brush(240, 30, 'rgba(24,14,10,.82)', 4), inkS: brush(120, 16, 'rgba(24,14,10,.78)', 9), rod: rod(), ribbon: ribbon('#a5322a'), ribbonB: ribbon('#3b4f6b'), ring: ring(), plaque: plaque('#8a5a34'), plaqueR: plaque('#a53a2a'), seal: seal(), tick: tick(), dash: dash(), cursor: cursor() };
  for (const [k, p] of Object.entries(v)) document.documentElement.style.setProperty('--s-' + k, up(p));
}

// ---------- Biểu tượng ----------
const cache = new Map<string, string>();
const once = (k: string, f: () => Px) => { let v = cache.get(k); if (!v) cache.set(k, v = f().c.toDataURL()); return v; };
export type MenuIcon = 'bag' | 'stats' | 'skills' | 'quests' | 'map' | 'friends' | 'chat' | 'settings' | 'farm' | 'guide' | 'close';
export const menuIcon = (k: MenuIcon): string => once('u' + k, () => {
  const p = new Px(26, 26);
  if (k === 'bag') { // tay nải vải, dây buộc và miếng vá
    p.e(13, 16, 9, 7, '#8f5a30').e(12, 15, 8, 6, '#b87a42').e(10, 13, 5, 3, '#d9a062').r(6, 21, 14, 1, '#6b4022').tri(8, 9, 18, 9, 13, 14, '#8f5a30').r(9, 7, 8, 2, '#c8402f').r(9, 7, 8, 1, '#f0806c').tri(4, 2, 11, 6, 9, 9, '#b87a42').tri(21, 2, 14, 6, 17, 9, '#a56a38').l(5, 3, 9, 7, '#d9a062').r(16, 16, 4, 4, '#5f8a6a').p(15, 17, '#f0e0b0').p(20, 18, '#f0e0b0').p(17, 15, '#f0e0b0');
  }
  if (k === 'stats') { // lệnh bài ngọc
    p.l(13, 1, 13, 5, '#c8402f', 2).r(8, 4, 11, 16, '#3f9a78').r(7, 6, 13, 12, '#3f9a78').r(8, 4, 11, 2, '#a8f0cc').r(7, 6, 2, 12, '#7fd8b0').r(18, 6, 2, 12, '#25694e').r(8, 18, 11, 2, '#25694e').e(13, 9, 2, 2, '#e8fff2').tri(9, 16, 17, 16, 13, 11, '#e8fff2').r(11, 20, 1, 5, '#c8402f').r(13, 20, 1, 6, '#e85a44').r(15, 20, 1, 5, '#c8402f');
  }
  if (k === 'skills') { // bí kíp có ánh lửa
    p.r(4, 5, 15, 18, '#233f7a').r(4, 5, 15, 2, '#5f88d0').r(4, 5, 3, 18, '#17295a').r(7, 21, 12, 2, '#f0e4c0').r(9, 9, 6, 9, '#f0e4c0').r(11, 11, 2, 5, '#b8291e').r(4, 9, 3, 1, '#e8c060').r(4, 14, 3, 1, '#e8c060').r(4, 19, 3, 1, '#e8c060').tri(14, 9, 24, 9, 19, 0, '#ff8a2a').e(19, 9, 4, 3, '#ff8a2a').tri(16, 9, 22, 9, 19, 4, '#ffd24a').e(19, 9, 2, 1, '#fff6c8');
  }
  if (k === 'quests') p.r(6, 5, 14, 16, '#ecd9a8').r(6, 5, 14, 2, '#cdb27a').r(4, 2, 18, 4, '#a5522e').r(4, 2, 18, 1, '#dc8a58').r(2, 3, 3, 2, '#e0b24a').r(21, 3, 3, 2, '#e0b24a').r(4, 20, 18, 4, '#8a4226').r(4, 20, 18, 1, '#dc8a58').r(2, 21, 3, 2, '#e0b24a').r(21, 21, 3, 2, '#e0b24a').r(9, 9, 8, 1, '#5a3c22').r(9, 12, 8, 1, '#5a3c22').r(9, 15, 4, 1, '#5a3c22').r(14, 14, 4, 4, '#c8302a').p(15, 15, '#ffd8c0').p(16, 16, '#ffd8c0');
  if (k === 'map') { for (let i = 0; i < 3; i++) { const x = 2 + i * 7, y = i % 2 ? 5 : 3; p.r(x, y, 7, 18, ['#e4cf98', '#cfb678', '#ecdaa8'][i]).r(x, y, 7, 1, '#fff2cc').r(x, y + 17, 7, 1, '#a88a50'); } p.tri(3, 16, 9, 17, 6, 9, '#6f9a5c').tri(6, 17, 14, 19, 11, 11, '#4f7a48').e(18, 8, 2, 1, '#6aa8d0').r(16, 11, 5, 1, '#6aa8d0').l(9, 20, 15, 16, '#b8382a').l(15, 16, 19, 18, '#b8382a').e(20, 14, 3, 3, '#e04030').tri(17, 15, 23, 15, 20, 20, '#e04030').p(20, 14, '#ffffff').p(19, 13, '#ffd0c0'); }
  if (k === 'friends') p.tri(1, 24, 17, 24, 9, 11, '#3f6aa8').r(8, 14, 3, 10, '#dce8f8').e(9, 9, 4, 4, '#f8d8b8').r(5, 3, 9, 4, '#241c2c').r(5, 6, 2, 4, '#241c2c').r(8, 1, 3, 3, '#c8402f').tri(11, 25, 25, 25, 18, 14, '#b0508a').r(17, 17, 3, 8, '#f8dcec').e(18, 12, 3, 3, '#ffe4cc').r(15, 7, 7, 3, '#4a2a20').r(14, 9, 2, 5, '#4a2a20').r(21, 9, 1, 5, '#4a2a20').p(21, 8, '#ffd24a');
  if (k === 'chat') p.e(13, 11, 10, 7, '#f0e4c0').tri(6, 15, 13, 17, 5, 24, '#f0e4c0').r(5, 6, 15, 1, '#fffbe8').r(7, 9, 11, 1, '#6b4a2a').r(7, 12, 8, 1, '#6b4a2a').r(5, 16, 16, 1, '#cdb27a');
  if (k === 'settings') { for (let a = 0; a < 8; a++) p.e(12.5 + Math.cos(a * 0.785 + 0.39) * 9, 12.5 + Math.sin(a * 0.785 + 0.39) * 9, 2, 2, '#b07c36'); p.e(12.5, 12.5, 8, 8, '#8a5c24').e(12, 12, 7, 7, '#cf9a48').e(11, 10, 4, 3, '#f0cc80').e(12.5, 12.5, 4, 4, '#6e4720'); p.g.globalCompositeOperation = 'destination-out'; p.e(12.5, 12.5, 2, 2, '#000'); p.g.globalCompositeOperation = 'source-over'; }
  if (k === 'farm') { // hồ lô có vòng xoay: để đó tự cày
    for (let a = 0; a < 90; a++) { const t = a / 90 * 5 - 0.35; p.r(12 + Math.cos(t) * 10, 13 + Math.sin(t) * 10, 2, 2, a > 45 ? '#ffd24a' : '#e09a2a'); } p.tri(17, 2, 25, 6, 19, 11, '#ffd24a').l(8, 19, 17, 8, '#e8f4ff', 3).l(8, 18, 16, 8, '#ffffff', 1).l(7, 15, 12, 20, '#c8402f', 2).l(6, 21, 8, 19, '#6b4022', 2);
  }
  if (k === 'guide') { p.e(12.5, 12.5, 10, 10, '#8a5c24').e(12.5, 12.5, 9, 9, '#cf9a48').e(12.5, 12.5, 7, 7, '#f0e4c0').tri(9, 14, 16, 12, 17, 5, '#c8302a').tri(9, 14, 16, 12, 8, 21, '#3a4a66').e(12.5, 12.5, 1, 1, '#ffe9a6'); }
  if (k === 'close') { p.l(6, 6, 18, 18, '#ffe9c8', 4).l(18, 6, 6, 18, '#ffe9c8', 4); }
  return p.outline(INK);
});
export const elementIcon = (k: Element): string => once('e' + k, () => {
  const p = new Px(26, 26), [c, h, l] = { kim: ['#d8c070', '#fff4c0', '#8a7030'], moc: ['#5fae50', '#c0f0a0', '#2f6a30'], thuy: ['#4a9ae0', '#c8ecff', '#1f5aa0'], hoa: ['#e8562e', '#ffd070', '#a02a18'], tho: ['#b07c48', '#ecc890', '#6e4720'] }[k] as string[];
  p.e(12.5, 12.5, 11, 11, l).e(12.5, 12.5, 10, 10, '#2a1a14').e(12.5, 12.5, 9, 9, mix(l, '#140a08', 0.35));
  if (k === 'kim') p.l(8, 18, 17, 8, c, 3).l(8, 17, 16, 8, h, 1).l(7, 14, 12, 19, '#c8402f', 2); if (k === 'moc') { p.e(13, 11, 4, 6, c).tri(9, 11, 17, 11, 13, 4, c).l(13, 7, 13, 20, l).l(13, 13, 16, 10, l).l(13, 15, 10, 12, l).l(11, 7, 10, 11, h); }
  if (k === 'thuy') p.e(12.5, 15, 5, 4, c).tri(8, 14, 17, 14, 12.5, 4, c).e(11, 15, 1, 2, h); if (k === 'hoa') p.e(12.5, 15, 5, 4, c).tri(8, 15, 15, 15, 14, 3, c).tri(12, 15, 18, 15, 17, 8, c).e(12.5, 16, 3, 2, h).tri(10, 16, 15, 16, 13, 9, h); if (k === 'tho') p.tri(4, 19, 16, 19, 10, 7, c).tri(11, 19, 21, 19, 16, 11, mix(c, '#000000', 0.25)).tri(8, 11, 12, 11, 10, 7, h);
  return p.outline(INK);
});
