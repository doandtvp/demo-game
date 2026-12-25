import type { MobId, NpcId } from '@ctl/shared';
import { Px, strip } from './px';

export interface Sheet { c: HTMLCanvasElement; w: number; h: number; fx: number; fy: number; n: number }
/** Khung 0-3: di chuyển, 4: lấy đà, 5: ra đòn. */
const S = (w: number, h: number, draw: (p: Px, i: number, s: number, wind: boolean, act: boolean) => void): Sheet =>
  ({ c: strip(w, h, 6, (p, i) => draw(p, i, i < 4 ? Math.sin(i / 4 * Math.PI * 2) : 0, i === 4, i === 5)), w, h, fx: w / 2, fy: h - 2, n: 6 });

export const MOB_ART: Record<Exclude<MobId, 'tam_ma'>, () => Sheet> = {
  moc_nhan: () => S(30, 38, (p, i) => { const k = i === 5 ? 2 : i === 4 ? -1 : 0; p.r(13, 24, 4, 12, '#7a5638').r(8, 34, 14, 2, '#5b3f29').e(15 + k, 20, 6, 8, '#b98a58').r(10 + k, 17, 11, 1, '#8a6240').r(10 + k, 22, 11, 1, '#8a6240').l(4 + k, 17, 26 + k, 17, '#8a6240', 3).e(15 + k, 8, 5, 5, '#c99c68').r(12 + k, 7, 2, 2, '#4a3020').r(17 + k, 7, 2, 2, '#4a3020').r(13 + k, 11, 5, 1, '#4a3020').r(10 + k, 13, 10, 2, '#c8493f'); }),
  linh_thu: () => S(30, 22, (p, i, s, w, a) => {
    const x = a ? 3 : w ? -2 : 0, y = Math.abs(s) > 0.5 ? -1 : 0;
    p.l(6 + x, 15, 1, 10 + s * 2, '#d99a8c', 1).e(13 + x, 14 + y, 8, 5, '#8f7f9c').e(12 + x, 16 + y, 6, 3, '#c9bcd0').e(21 + x, 12 + y, 4, 4, '#8f7f9c').e(18 + x, 7 + y, 2, 3, '#d99a8c').e(22 + x, 7 + y, 2, 2, '#a898b4').p(22 + x, 11 + y, '#1a1420').p(22 + x, 10 + y, '#ffffff').r(25 + x, 13 + y, 2, 1, '#f0b0a8');
    p.r(9 + x + s * 2, 18, 3, 2, '#6b5d78').r(16 + x - s * 2, 18, 3, 2, '#6b5d78').p(14 + x, 9 + y, '#bfe8ff').p(12 + x, 10 + y, '#bfe8ff');
  }),
  son_tru: () => S(50, 32, (p, _i, s, w, a) => {
    const x = a ? 4 : w ? -3 : 0, y = w ? 1 : Math.abs(s) > 0.5 ? -1 : 0;
    for (const [lx, k] of [[12, s], [17, -s], [26, s], [31, -s]]) p.r(lx + x + k * 2, 23, 4, 7, '#4a3228').r(lx + x + k * 2, 28, 4, 2, '#241812');
    p.e(20 + x, 17 + y, 13, 8, '#6b4a38').e(20 + x, 20 + y, 10, 5, '#85604a');
    for (let k = 0; k < 6; k++) p.tri(9 + x + k * 4, 11 + y, 12 + x + k * 4, 5 + y - (k % 2) + (w ? -2 : 0), 14 + x + k * 4, 12 + y, '#38261e');
    p.e(33 + x, 17 + y, 7, 6, '#6b4a38').r(37 + x, 16 + y, 5, 6, '#b5806c').p(40 + x, 18 + y, '#4a2c24').p(40 + x, 20 + y, '#4a2c24').tri(28 + x, 12 + y, 29 + x, 6 + y, 33 + x, 11 + y, '#4a3228');
    p.r(34 + x, 14 + y, 2, 2, '#ff5040').l(36 + x, 22 + y, 40 + x, 17 + y, '#f4ead2', 2).l(3, 14, 7 + x, 16 + y, '#4a3228', 1);
  }),
  truc_yeu: () => S(44, 42, (p, _i, s, w, a) => {
    const x = a ? 3 : w ? -2 : 0, y = Math.round(s);
    p.r(14 + x, 30, 4, 10, '#4f7a3c').r(21 + x, 30, 4, 10, '#4f7a3c').r(12 + x + s, 38, 6, 2, '#33552a').r(21 + x - s, 38, 6, 2, '#33552a');
    p.r(13 + x, 13 + y, 13, 19, '#7fb85c').r(13 + x, 13 + y, 3, 19, '#5c9142').r(23 + x, 13 + y, 2, 19, '#b2dd86').r(12 + x, 20 + y, 15, 2, '#4f7a3c').r(12 + x, 28 + y, 15, 2, '#4f7a3c').r(12 + x, 12 + y, 15, 2, '#a5d47c');
    p.r(16 + x, 15 + y, 3, 3, '#1c2a16').r(22 + x, 15 + y, 3, 3, '#1c2a16').p(17 + x, 16 + y, '#ffe070').p(23 + x, 16 + y, '#ffe070').l(17 + x, 25 + y, 24 + x, 24 + y, '#1c2a16', 1);
    const ay = w ? -12 : a ? 2 : 3 + s * 2; p.l(26 + x, 19 + y, 34 + x + (a ? 3 : 0), 19 + ay, '#5c9142', 2).tri(33 + x, 16 + ay, 37 + x, 20 + ay, 31 + x, 22 + ay, '#a5d47c').l(13 + x, 20 + y, 5 + x, 24 - s * 2, '#5c9142', 2);
    for (const [lx, ly, d] of [[14, 6, -5], [19, 3, 0], [24, 6, 5]]) p.tri(18 + x, 12 + y, 21 + x, 12 + y, lx + x + d, ly + y, '#6fbf57');
  }),
  thanh_xa: () => S(48, 28, (p, _i, s, w, a) => {
    const x = a ? 4 : w ? -2 : 0, up = w ? -3 : 0;
    p.l(2, 24, 9, 25 + s, '#2f7d6b', 2).e(13, 23, 7, 3, '#3da287').e(20, 21, 7, 4, '#3da287').e(14, 24, 5, 1, '#c8efc0').e(20, 24, 6, 1, '#c8efc0');
    p.l(23, 20, 27 + x, 11 + up, '#3da287', 5).l(25, 19, 29 + x, 12 + up, '#c8efc0', 2).e(29 + x, 8 + up, 6, 4, '#4dbb9a').tri(24 + x, 6 + up, 22 + x, 14 + up, 29 + x, 10 + up, '#2f7d6b');
    p.r(30 + x, 6 + up, 2, 2, '#ffe070').p(31 + x, 7 + up, '#1a1420').l(35 + x, 9 + up, 38 + x, 9 + up + s, '#ff5a5a', 1); for (let k = 0; k < 4; k++) p.p(10 + k * 4, 21 - (k % 2), '#1f5a4c');
    if (w) p.e(35 + x, 9 + up, 2, 2, '#c6ff5a');
  }),
  hac_bien: () => S(44, 34, (p, i, _s, w, a) => {
    const f = a ? -8 : w ? -11 : [-9, -3, 6, 0][i % 4], y = 16;
    for (const d of [-1, 1]) { p.tri(22 + d * 4, y - 2, 22 + d * 19, y + f, 22 + d * 5, y + 6, '#544482').tri(22 + d * 9, y + f * 0.4 + 1, 22 + d * 19, y + f, 22 + d * 13, y + 5 + f * 0.4, '#7260a6').l(22 + d * 3, y - 1, 22 + d * 19, y + f, '#9a86cc', 1); }
    p.e(22, y + 1, 5, 6, '#5e4c90').e(22, y + 4, 3, 3, '#9a86cc').tri(17, y - 3, 18, y - 11, 21, y - 4, '#5e4c90').tri(27, y - 3, 26, y - 11, 23, y - 4, '#5e4c90').r(19, y - 1, 2, 2, '#ff5a70').r(24, y - 1, 2, 2, '#ff5a70').p(21, y + 4, '#ffffff').p(24, y + 4, '#ffffff');
  }),
  hac_lang: () => S(58, 34, (p, _i, s, w, a) => {
    const x = a ? 3 : w ? -4 : 0, y = w ? 3 : a ? -2 : Math.abs(s) > 0.5 ? -1 : 0, st = a ? 7 : s * 4;
    for (const [lx, k] of [[13, st], [17, -st], [29, st], [33, -st]]) p.l(lx + x, 21 + y, lx + x + k, 30, '#4a4768', 3).r(lx + x + k - 1, 30, 4, 2, '#2c2942');
    p.l(11 + x, 16 + y, 2, 10 + s * 2, '#4a4768', 4).l(8, 13, 2, 9 + s * 2, '#9c98c4', 2).e(22 + x, 18 + y, 12, 6, '#656190').e(22 + x, 21 + y, 9, 3, '#9c98c4').e(32 + x, 15 + y, 6, 6, '#656190');
    for (let k = 0; k < 5; k++) p.tri(18 + x + k * 4, 14 + y, 17 + x + k * 4, 7 + y, 22 + x + k * 4, 13 + y, '#4a4768');
    p.e(38 + x, 12 + y, 5, 5, '#656190').r(41 + x, 12 + y, 7, 4, '#7e7aac').r(42 + x, 16 + y, 5, a ? 3 : 1, a ? '#a02c3c' : '#4a4768').p(47 + x, 12 + y, '#0c0a12').tri(34 + x, 9 + y, 34 + x, 1 + y, 38 + x, 7 + y, '#4a4768').tri(38 + x, 8 + y, 40 + x, 2 + y, 42 + x, 8 + y, '#656190').r(40 + x, 10 + y, 2, 2, '#ffd050').p(44 + x, 16 + y, '#ffffff').p(46 + x, 16 + y, '#ffffff');
  }),
  lang_vuong: () => S(100, 66, (p, _i, s, w, a) => {
    const x = a ? 5 : w ? -6 : 0, y = w ? 5 : a ? -4 : Math.abs(s) > 0.5 ? -1 : 0, st = a ? 11 : s * 6, A = '#3a3658', B = '#57527e', C = '#8a84b8', R = '#ff4058';
    for (const [lx, k] of [[24, st], [31, -st], [54, st], [61, -st]]) p.l(lx + x, 40 + y, lx + x + k, 60, A, 6).r(lx + x + k - 3, 59, 9, 4, '#262238').p(lx + x + k + 6, 62, '#d8d4e8').p(lx + x + k + 3, 62, '#d8d4e8');
    p.l(20 + x, 30 + y, 4, 18 + s * 4, A, 8).l(16, 27, 4, 16 + s * 4, C, 3).l(9, 20, 3, 13 + s * 4, R, 1);
    p.e(42 + x, 34 + y, 23, 12, B).e(42 + x, 40 + y, 17, 6, C).e(60 + x, 28 + y, 12, 13, B).e(62 + x, 34 + y, 8, 8, C);
    for (let k = 0; k < 9; k++) p.tri(26 + x + k * 5, 26 + y, 23 + x + k * 5, 10 + y + (k % 2) * 4 - (w ? 4 : 0), 33 + x + k * 5, 24 + y, k % 3 === 1 ? '#b03048' : A);
    p.e(72 + x, 21 + y, 9, 9, B).r(76 + x, 20 + y, 14, 8, C).r(77 + x, 28 + y, 11, a || w ? 6 : 3, a || w ? '#8a2032' : A).r(87 + x, 20 + y, 3, 3, '#0c0a12');
    p.tri(64 + x, 16 + y, 62 + x, 0 + y, 71 + x, 12 + y, A).tri(71 + x, 13 + y, 75 + x, 1 + y, 79 + x, 14 + y, B).tri(66 + x, 13 + y, 65 + x, 5 + y, 69 + x, 12 + y, '#b03048');
    p.r(75 + x, 17 + y, 4, 3, R).p(77 + x, 18 + y, '#ffe0a0').l(73 + x, 14 + y, 80 + x, 16 + y, A, 2); for (const k of [79, 83, 86]) p.tri(k + x, 28 + y, k + 2 + x, 28 + y, k + 1 + x, 31 + y, '#ffffff');
    p.e(56 + x, 34 + y, 3, 3, '#58e6d8').p(55 + x, 33 + y, '#ffffff').l(48 + x, 30 + y, 52 + x, 38 + y, R, 1).l(38 + x, 28 + y, 41 + x, 37 + y, R, 1);
  }),
  van_hac: () => S(48, 40, (p, i, _s, w, a) => {
    const f = a ? 2 : w ? -13 : [-11, -4, 7, 0][i % 4], x = a ? 3 : 0;
    p.l(17, 26, 9, 33, '#c0584a', 1).l(19, 27, 12, 35, '#c0584a', 1).tri(10, 22, 3, 25, 12, 27, '#2c3040').e(20 + x, 22, 9, 5, '#eef4fa').e(20 + x, 24, 7, 3, '#c3d2e4');
    p.l(28 + x, 20, 34 + x, 11, '#eef4fa', 3).e(36 + x, 9, 3, 3, '#eef4fa').r(34 + x, 5, 4, 2, '#e04848').l(39 + x, 10, 45 + x, 12, '#d8a24a', 2).p(37 + x, 9, '#b01e30');
    p.tri(14 + x, 20, 26 + x, 20, 10 + x, 20 + f, '#dfe9f4').tri(14 + x, 20, 20 + x, 20, 7 + x, 20 + f, '#2c3040').l(25 + x, 19, 11 + x, 19 + f, '#ffffff', 1);
  }),
  thach_linh: () => S(46, 46, (p, _i, s, w, a) => {
    const x = a ? 3 : w ? -2 : 0, y = Math.round(s), D = '#5c6674', M = '#8792a2', L = '#b9c4d2', G = '#ff5a48';
    p.r(13 + s * 2, 34, 8, 10, D).r(26 - s * 2, 34, 8, 10, D).e(23 + x, 24 + y, 13, 12, M).tri(11 + x, 18 + y, 20 + x, 11 + y, 22 + x, 22 + y, L).r(14 + x, 28 + y, 8, 3, D).l(24 + x, 14 + y, 29 + x, 24 + y, D, 1).l(29 + x, 24 + y, 26 + x, 32 + y, G, 1).l(20 + x, 24 + y, 24 + x, 30 + y, G, 1);
    p.e(27 + x, 10 + y, 7, 6, M).r(22 + x, 5 + y, 8, 2, L).r(26 + x, 9 + y, 3, 2, G).r(31 + x, 9 + y, 2, 2, G); const ay = w ? -14 : a ? 8 : s * 2;
    p.l(34 + x, 20 + y, 39 + x + (a ? 2 : 0), 26 + ay, D, 5).e(40 + x + (a ? 2 : 0), 28 + ay, 4, 4, M).l(12 + x, 21 + y, 6 + x, 29 - s * 2, D, 5).e(6 + x, 31 - s * 2, 4, 4, M).e(14 + x, 13 + y, 4, 2, '#6f9a58').e(20 + x, 14 + y, 2, 1, '#8fc070');
  }),
};

interface NpcLook { robe: [string, string, string]; hair: string; skin?: string; sash: string; extra: (p: Px, y: number, i: number) => void; wide?: number }
const NPC: Record<NpcId, NpcLook> = {
  moc_lao: { robe: ['#6b5a42', '#94805e', '#4a3d2c'], hair: '#e8e6e0', sash: '#3f6b52', extra: (p, y) => { p.tri(21, y - 3, 29, y - 3, 26, y + 9, '#f2f0ea').l(34, y - 3, 34, 41, '#7a5638', 2).e(34, y - 5, 3, 2, '#8f6a44').r(22, y - 7, 3, 1, '#f2f0ea').r(27, y - 7, 2, 1, '#f2f0ea'); } },
  to_linh: { robe: ['#5fae94', '#a4e0c8', '#3a7a66'], hair: '#3a2a34', sash: '#f0c8d4', extra: (p, y) => { p.r(14, y + 7, 7, 7, '#a87a4a').r(14, y + 6, 7, 1, '#7a5638').e(17, y + 5, 3, 2, '#6fd05a').l(17, y - 9, 14, y + 12, '#3a2a34', 3).e(29, y - 12, 2, 2, '#ff9cb4').p(29, y - 12, '#ffe8a0'); } },
  dai_nguu: { robe: ['#8a4a36', '#b8694c', '#5c2e22'], hair: '#33241e', skin: '#d99a70', sash: '#3a2f2a', wide: 3, extra: (p, y) => { p.r(21, y + 5, 9, 9, '#5a4a40').l(35, y + 9, 35, y + 18, '#7a5638', 2).r(31, y + 3, 9, 6, '#7d8896').r(31, y + 3, 9, 2, '#b4c0cc').r(21, y - 3, 10, 5, '#33241e').r(24, y - 2, 4, 1, '#d99a70').r(19, y - 11, 13, 2, '#c8493f'); } },
  truc_ong: { robe: ['#5f7a48', '#8eac6a', '#41562f'], hair: '#d8d4c8', sash: '#c9b27a', extra: (p, y) => { p.tri(13, y - 8, 38, y - 8, 26, y - 18, '#c9a868').r(13, y - 8, 26, 1, '#8f7444').l(20, y - 11, 26, y - 17, '#e6cd94', 1).tri(23, y - 2, 28, y - 2, 26, y + 6, '#eceae0').l(15, y - 12, 15, 41, '#7fb85c', 2).r(14, y, 3, 1, '#4f7a3c').r(14, y + 9, 3, 1, '#4f7a3c'); } },
  lang_van: { robe: ['#dfe8f6', '#ffffff', '#93a8cc'], hair: '#22263a', sash: '#4f7fd0', extra: (p, y, i) => { p.l(12, y + 14, 34, y - 12, '#5b6ea0', 2).l(33, y - 11, 36, y - 15, '#e0b24a', 2).l(19, y - 6, 15 - i, y + 11, '#22263a', 3).r(23, y - 14, 5, 2, '#9fd0ff').p(26, y - 8, '#4f7fd0').tri(18, y + 2, 20, y + 2, 13 - i, y + 12, '#c6d6ee'); } },
};
export function npcSheet(id: NpcId): Sheet {
  const o = NPC[id], sk = o.skin ?? '#f2cda8', W = o.wide ?? 0;
  const c = strip(52, 46, 4, (p, i) => {
    const dy = i > 1 ? 1 : 0, y = 23 + dy, [m, h, l] = o.robe;
    p.r(20, 39, 5, 4, '#3a2f3f').r(27, 39, 5, 4, '#3a2f3f');
    for (let k = 0; k < 17 - dy; k++) { const w = 9 + W + k * 0.42; p.r(26 - w / 2, y + 1 + k, w, 1, m).r(26 - w / 2, y + 1 + k, 2, 1, l).r(26 + w / 2 - 2, y + 1 + k, 1, 1, h); }
    p.l(27, y + 1, 25, y + 7, h, 2).r(21 - W / 2, y + 8, 10 + W, 2, o.sash).l(20 - W, y + 4, 19 - W, y + 10, l, 3).l(31 + W, y + 4, 32 + W, y + 9, m, 3).r(31 + W, y + 10, 2, 2, sk);
    p.e(26, y - 5, 6, 6, sk).e(25, y - 9, 6, 4, o.hair).r(19, y - 9, 4, 6, o.hair).e(24, y - 14, 2, 2, o.hair);
    if (i === 3) p.r(26, y - 4, 2, 1, '#201828').r(30, y - 4, 2, 1, '#201828'); else p.r(26, y - 5, 2, 3, '#201828').r(30, y - 5, 1, 3, '#201828').p(26, y - 5, '#ffffff');
    p.p(28, y - 1, '#d08070'); o.extra(p, y, i);
  });
  return { c, w: 52, h: 46, fx: 26, fy: 43, n: 4 };
}
/** Chân dung phóng to cho khung thoại, cắt từ hình đứng. */
export function portrait(src: HTMLCanvasElement, sx: number, sy: number, s: number): string {
  const p = new Px(s, s); p.g.drawImage(src, sx, sy, s, s, 0, 0, s, s); return p.c.toDataURL();
}
