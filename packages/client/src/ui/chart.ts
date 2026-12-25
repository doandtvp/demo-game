import type { MapId } from '@ctl/shared';
import { Px, rand } from '../art/px';

/** Bản đồ vẽ tay trên giấy: tám vùng đất nối nhau bằng một con đường mực, đi từ thôn ra rìa phải rồi vòng lên tiên môn. */
export const SPOT: Partial<Record<MapId, [number, number]>> = { thanh_van: [40, 110], linh_dien: [92, 128], truc_lam: [152, 112], hac_phong: [212, 128], van_hai: [274, 94], tien_mon: [262, 34], huyet_lam: [184, 50], co_chien: [104, 36] };
const cache = new Map<string, string>();
export function chart(seen: readonly MapId[]): string {
  const key = seen.join(), old = cache.get(key); if (old) return old; const p = new Px(320, 156), r = rand(21), ink = '#4a3018', wash = '#b9a06c';
  const hill = (x: number, y: number, w: number, h: number, c: string, s: string) => { p.tri(x - w - 1, y, x + w + 1, y, x, y - h - 2, ink).tri(x - w, y, x + w, y, x, y - h, c).tri(x, y, x + w, y, x, y - h, s); for (let i = 0; i < h / 4; i++) p.l(x + 1 + i, y - h + 5 + i * 4, x + 3 + i * 1.6, y - h + 9 + i * 4, ink); };
  for (const [x, y, w, h] of [[12, 60, 18, 24], [34, 54, 24, 34], [58, 62, 18, 20], [14, 30, 14, 16]]) hill(x, y, w, h, '#d8c594', '#c4ad76');
  // sông từ núi chảy xuống, luồn giữa thôn và ruộng
  for (let i = 0; i < 100; i++) { const x = 64 - i * 0.02 + Math.sin(i * 0.09) * 7, y = 60 + i; p.r(x - 1, y, 8, 1, '#5f7f8c').r(x, y, 6, 1, '#9cc0c4'); if (i % 9 < 4) p.r(x + 2, y, 2, 1, '#d8ecea'); }
  const S = SPOT as Record<string, [number, number]>, way = ['thanh_van', 'linh_dien', 'truc_lam', 'hac_phong', 'van_hai', 'tien_mon', 'huyet_lam', 'co_chien'].map(k => S[k]);
  for (let i = 0; i < way.length - 1; i++) { const [a, b] = [way[i], way[i + 1]], n = Math.hypot(b[0] - a[0], b[1] - a[1]) / 6, up = i === 4 ? 0 : 6; for (let k = 2; k < n - 1; k++) { const t = k / n; p.r(a[0] + (b[0] - a[0]) * t + (i === 4 ? Math.sin(t * 3.14) * 22 : 0), a[1] + (b[1] - a[1]) * t + (i === 4 ? 0 : 8) + Math.sin(t * 3.14) * up, 3, 2, '#8c3a24'); } }
  const house = (x: number, y: number, c: string) => p.r(x - 7, y - 7, 15, 9, ink).r(x - 6, y - 6, 13, 7, '#efe2c0').r(x - 1, y - 4, 4, 5, '#6b4022').tri(x - 11, y - 6, x + 12, y - 6, x, y - 15, ink).tri(x - 9, y - 7, x + 10, y - 7, x, y - 14, c);
  house(22, 108, '#4f6a86'); house(46, 109, '#8a4a3a'); house(34, 119, '#4a7a66');
  for (let y = 0; y < 4; y++) for (let x = 0; x < 11; x++) p.r(74 + x * 4 + y, 112 + y * 5, 1, 3, '#7a8a3a').r(74 + x * 4 + y, 111 + y * 5, 2, 1, '#c8a83a'); p.r(112, 106, 2, 12, ink).e(112, 102, 7, 6, ink).e(112, 102, 6, 5, '#d888a0').e(110, 100, 3, 2, '#f0b8c4');
  for (let i = 0; i < 17; i++) { const x = 130 + i * 2.7 + r() * 2, y = 84 + r() * 9, b = 110 + r() * 14, c = i % 3 ? '#5f8f4a' : '#3f6b3a'; p.r(x, y, 2, b - y, c); for (let k = y + 5; k < b; k += 7) p.r(x, k, 2, 1, '#2f4f2a'); p.l(x + 1, y + 2, x + 5, y - 1, c).l(x, y + 8, x - 4, y + 5, c); }
  hill(202, 124, 20, 34, '#6b5a72', '#4f4058'); hill(223, 126, 17, 25, '#5f4f68', '#453850'); p.e(210, 121, 7, 7, '#1a1018').r(206, 119, 2, 1, '#ff4a3a').r(211, 119, 2, 1, '#ff4a3a').tri(194, 127, 198, 127, 196, 120, '#2f2438');
  // Vân Hải Nhai: vách đá lơ lửng
  p.tri(252, 90, 298, 90, 276, 116, ink).tri(254, 90, 296, 90, 276, 113, '#8a8f9c').tri(276, 90, 296, 90, 276, 113, '#6b7080').r(251, 86, 48, 5, ink).r(252, 86, 46, 3, '#7fae5a').r(266, 74, 2, 13, ink).e(267, 72, 6, 3, '#3f7a58').e(266, 77, 8, 3, '#4f8a60');
  // Hội Tiên Phong: ngọn núi có điện thờ và cổng đá
  hill(244, 48, 16, 24, '#b8c0b4', '#8f9a94'); hill(284, 50, 18, 28, '#b8c0b4', '#8f9a94'); hill(263, 52, 24, 40, '#cfd4c4', '#a0aaa2');
  for (const [x, y, w] of [[263, 24, 11], [246, 44, 8], [281, 44, 8]]) { p.r(x - w * 0.6, y - 5, w * 1.2, 8, ink).r(x - w * 0.6 + 1, y - 4, w * 1.2 - 2, 6, '#efe2c0').r(x - 1, y - 2, 3, 4, '#8a2f22').tri(x - w, y - 4, x + w, y - 4, x, y - 11, ink).tri(x - w + 2, y - 5, x + w - 2, y - 5, x, y - 10, '#3f6a8a'); } p.r(256, 43, 2, 9, '#b0402f').r(268, 43, 2, 9, '#b0402f').r(253, 42, 20, 2, '#8a2f22').l(263, 30, 263, 41, '#8f7a4a', 2);
  // Huyết Phong Lâm: rừng phong đỏ
  for (let i = 0; i < 15; i++) { const x = 162 + (i % 8) * 6 + r() * 3, y = (i < 8 ? 40 : 50) + r() * 5, c = ['#b8402c', '#d8683a', '#8f2c28'][i % 3]; p.r(x, y - 5, 2, 9, ink).e(x + 1, y - 10, 6, 7, ink).e(x + 1, y - 10, 5, 6, c).e(x - 1, y - 13, 2, 2, '#f0a060'); }
  // Cổ Chiến Trường: thành đổ dưới trăng máu
  p.e(118, 18, 9, 9, '#8a2430').e(118, 18, 8, 8, '#c84048').e(115, 15, 3, 3, '#e87a70'); for (const [x, y, w, k] of [[82, 52, 12, 20], [98, 52, 9, 12], [111, 52, 9, 15], [124, 52, 10, 24]]) { p.r(x - w / 2 - 1, y - k - 1, w + 2, k + 2, ink).r(x - w / 2, y - k, w, k, '#8f8272').r(x + w / 2 - 3, y - k, 3, k, '#6c6054'); for (let j = 0; j < w; j += 4) p.r(x - w / 2 + j, y - k - 3, 2, 3, '#8f8272'); p.r(x - 1, y - k + 4, 2, 4, ink); }
  p.r(74, 52, 60, 3, ink).l(90, 50, 96, 38, '#5a4a3a', 2).l(104, 51, 101, 40, '#5a4a3a', 2).l(98, 41, 104, 41, '#5a4a3a'); p.l(118, 50, 121, 34, ink).tri(121, 34, 121, 42, 131, 38, '#a02a30');
  const puff = (x: number, y: number, s: number, c = '#f4ead0') => p.e(x, y, 9 * s, 4 * s, wash).e(x - 5 * s, y - 2 * s, 5 * s, 4 * s, wash).e(x + 4 * s, y - 3 * s, 6 * s, 5 * s, wash).e(x, y - 1, 9 * s - 1, 4 * s - 1, c).e(x - 5 * s, y - 2 * s - 1, 5 * s - 1, 4 * s - 1, c).e(x + 4 * s, y - 3 * s - 1, 6 * s - 1, 5 * s - 1, c);
  puff(250, 108, 1); puff(302, 100, 0.9); puff(300, 24, 0.8); puff(226, 22, 0.8); puff(152, 70, 0.9); puff(140, 16, 0.7);
  for (const [id, [x, y]] of Object.entries(S)) if (!seen.includes(id as MapId)) for (let i = 0; i < 13; i++) { const a = r() * 6.28, d = r() * 20; puff(x + Math.cos(a) * d * 1.4, y - 8 + Math.sin(a) * d, 0.9 + r() * 0.5, '#e8d9b2'); }
  // hoa gió
  p.e(302, 138, 10, 10, wash).e(302, 138, 9, 9, '#efe2bf').tri(300, 138, 305, 138, 302, 125, '#b0382a').tri(300, 138, 305, 138, 302, 151, ink).tri(302, 136, 302, 141, 290, 138, ink).tri(302, 136, 302, 141, 315, 138, ink);
  const v = p.c.toDataURL(); cache.set(key, v); return v;
}
