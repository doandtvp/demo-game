import type { MapId } from '@ctl/shared';
import { Px, rand } from '../art/px';

/** Bản đồ vẽ tay trên giấy: năm vùng đất nối nhau bằng một con đường mực. */
export const SPOT: Partial<Record<MapId, [number, number]>> = { thanh_van: [42, 106], linh_dien: [104, 118], truc_lam: [166, 98], hac_phong: [232, 114], van_hai: [276, 44] };
const cache = new Map<string, string>();
export function chart(seen: readonly MapId[]): string {
  const key = seen.join(), old = cache.get(key); if (old) return old; const p = new Px(320, 156), r = rand(21), ink = '#4a3018', wash = '#b9a06c';
  const hill = (x: number, y: number, w: number, h: number, c: string, s: string) => { p.tri(x - w - 1, y, x + w + 1, y, x, y - h - 2, ink).tri(x - w, y, x + w, y, x, y - h, c).tri(x, y, x + w, y, x, y - h, s); for (let i = 0; i < h / 4; i++) p.l(x + 1 + i, y - h + 5 + i * 4, x + 3 + i * 1.6, y - h + 9 + i * 4, ink); };
  for (const [x, y, w, h] of [[18, 52, 20, 26], [44, 48, 26, 36], [76, 52, 20, 24], [128, 46, 24, 30], [158, 50, 20, 22], [204, 48, 22, 28]]) hill(x, y, w, h, '#d8c594', '#c4ad76');
  // sông từ núi chảy xuống
  for (let i = 0; i < 130; i++) { const x = 92 - i * 0.12 + Math.sin(i * 0.09) * 9, y = 40 + i * 0.95; p.r(x - 1, y, 8, 1, '#5f7f8c').r(x, y, 6, 1, '#9cc0c4'); if (i % 9 < 4) p.r(x + 2, y, 2, 1, '#d8ecea'); }
  const S = SPOT as Record<string, [number, number]>, way = ['thanh_van', 'linh_dien', 'truc_lam', 'hac_phong', 'van_hai'].map(k => S[k]);
  for (let i = 0; i < 4; i++) { const [a, b] = [way[i], way[i + 1]], n = Math.hypot(b[0] - a[0], b[1] - a[1]) / 6; for (let k = 2; k < n - 1; k++) { const t = k / n; p.r(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + 8 + Math.sin(t * 3.14) * 6, 3, 2, '#8c3a24'); } }
  const house = (x: number, y: number, c: string) => p.r(x - 7, y - 7, 15, 9, ink).r(x - 6, y - 6, 13, 7, '#efe2c0').r(x - 1, y - 4, 4, 5, '#6b4022').tri(x - 11, y - 6, x + 12, y - 6, x, y - 15, ink).tri(x - 9, y - 7, x + 10, y - 7, x, y - 14, c);
  house(30, 98, '#4f6a86'); house(56, 100, '#8a4a3a'); house(43, 110, '#4a7a66');
  for (let y = 0; y < 5; y++) for (let x = 0; x < 11; x++) p.r(84 + x * 4 + y, 106 + y * 5, 1, 3, '#7a8a3a').r(84 + x * 4 + y, 105 + y * 5, 2, 1, '#c8a83a'); p.r(122, 104, 2, 10, ink).e(122, 100, 7, 6, ink).e(122, 100, 6, 5, '#d888a0').e(120, 98, 3, 2, '#f0b8c4');
  for (let i = 0; i < 17; i++) { const x = 144 + i * 2.7 + r() * 2, y = 70 + r() * 9, b = 98 + r() * 14, c = i % 3 ? '#5f8f4a' : '#3f6b3a'; p.r(x, y, 2, b - y, c); for (let k = y + 5; k < b; k += 7) p.r(x, k, 2, 1, '#2f4f2a'); p.l(x + 1, y + 2, x + 5, y - 1, c).l(x, y + 8, x - 4, y + 5, c); }
  hill(222, 116, 20, 34, '#6b5a72', '#4f4058'); hill(243, 118, 18, 26, '#5f4f68', '#453850'); p.e(230, 113, 7, 7, '#1a1018').r(226, 111, 2, 1, '#ff4a3a').r(231, 111, 2, 1, '#ff4a3a').tri(214, 119, 218, 119, 216, 112, '#2f2438');
  p.tri(252, 46, 300, 46, 278, 74, ink).tri(254, 46, 298, 46, 278, 71, '#8a8f9c').tri(278, 46, 298, 46, 278, 71, '#6b7080').r(251, 42, 50, 5, ink).r(252, 42, 48, 3, '#7fae5a').r(268, 28, 2, 15, ink).e(269, 26, 7, 3, '#3f7a58').e(268, 32, 9, 3, '#4f8a60').r(286, 32, 2, 11, '#b0402f').r(294, 32, 2, 11, '#b0402f').r(283, 31, 16, 2, '#8a2f22');
  const puff = (x: number, y: number, s: number, c = '#f4ead0') => p.e(x, y, 9 * s, 4 * s, wash).e(x - 5 * s, y - 2 * s, 5 * s, 4 * s, wash).e(x + 4 * s, y - 3 * s, 6 * s, 5 * s, wash).e(x, y - 1, 9 * s - 1, 4 * s - 1, c).e(x - 5 * s, y - 2 * s - 1, 5 * s - 1, 4 * s - 1, c).e(x + 4 * s, y - 3 * s - 1, 6 * s - 1, 5 * s - 1, c);
  puff(252, 66, 1); puff(306, 58, 0.9); puff(20, 20, 0.8); puff(180, 18, 0.9);
  for (const [id, [x, y]] of Object.entries(S)) if (!seen.includes(id as MapId)) for (let i = 0; i < 13; i++) { const a = r() * 6.28, d = r() * 20; puff(x + Math.cos(a) * d * 1.4, y - 8 + Math.sin(a) * d, 0.9 + r() * 0.5, '#e8d9b2'); }
  // hoa gió
  p.e(296, 134, 10, 10, wash).e(296, 134, 9, 9, '#efe2bf').tri(294, 134, 299, 134, 296, 121, '#b0382a').tri(294, 134, 299, 134, 296, 147, ink).tri(296, 132, 296, 137, 284, 134, ink).tri(296, 132, 296, 137, 309, 134, ink);
  const v = p.c.toDataURL(); cache.set(key, v); return v;
}
