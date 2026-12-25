import type { ClassId, Item, Slot } from '@ctl/shared';
import { mix, Px } from './px';
import { paintSkill } from './skillart';

const MET = [['#a88058', '#d8b080', '#6b4a30'], ['#6fa858', '#b0dc88', '#406a34'], ['#5f5aa0', '#a8a0e8', '#342f60'], ['#a8c8e8', '#ffffff', '#6080b0'], ['#e0603c', '#ffc070', '#8c2430'], ['#4cc0b0', '#e0fff0', '#1f5a78']];
const cache = new Map<string, string>();
const once = (k: string, f: () => HTMLCanvasElement) => { let v = cache.get(k); if (!v) cache.set(k, v = f().toDataURL()); return v; };
export function itemIcon(i: Pick<Item, 'slot' | 'tier' | 'cls'>): string {
  return once(`i${i.slot}${i.tier}${i.cls}`, () => {
    const p = new Px(24, 24), [m, h, l] = MET[i.tier];
    const d: Record<Slot, () => unknown> = {
      vu_khi: () => i.cls === 'phap' ? p.l(4, 21, 15, 9, '#7a5638', 3).e(17, 6, 4, 4, m).e(16, 5, 2, 2, h) : p.l(9, 15, 19, 4, m, 3).l(9, 14, 18, 4, h, 1).l(6, 12, 12, 18, '#e0b24a', 2).l(4, 20, 8, 16, '#6b4a2f', 2),
      mu: () => p.e(12, 10, 7, 6, m).r(4, 12, 17, 4, l).r(4, 12, 17, 1, h).e(12, 4, 2, 2, h).r(11, 13, 3, 3, '#ffd070'),
      ao: () => p.r(7, 4, 11, 16, m).tri(7, 4, 2, 12, 8, 12, m).tri(17, 4, 22, 12, 16, 12, m).l(13, 4, 11, 12, h, 2).r(7, 13, 11, 2, '#c8493f').r(7, 4, 2, 16, l),
      quan: () => p.r(6, 4, 13, 5, m).r(6, 8, 5, 13, m).r(14, 8, 5, 13, m).r(6, 4, 13, 2, '#c8493f').r(6, 6, 2, 15, l).r(17, 6, 1, 15, h),
      giay: () => p.r(4, 5, 5, 11, m).r(4, 14, 9, 5, m).r(13, 8, 4, 9, l).r(13, 14, 8, 5, m).r(4, 18, 9, 2, l).r(13, 18, 8, 2, l).r(4, 5, 5, 2, h),
      nhan: () => { for (let a = 0; a < 60; a++) { const k = a / 60 * 6.283; p.r(12 + Math.cos(k) * 6, 14 + Math.sin(k) * 6, 2, 2, a < 30 ? l : m); } p.tri(8, 7, 16, 7, 12, 1, h).tri(8, 7, 16, 7, 12, 11, m); },
      ngoc: () => { p.l(12, 1, 12, 6, '#c8493f', 1).e(12, 12, 6, 6, m).e(12, 12, 2, 2, '#1c1826').p(9, 9, h).p(10, 8, h).l(12, 18, 12, 22, '#c8493f', 3); },
      phap_bao: () => p.e(12, 16, 6, 5, m).e(12, 8, 4, 4, m).r(11, 2, 3, 3, '#6b4a2f').r(8, 11, 9, 2, '#c8493f').p(9, 14, h).p(9, 15, h).p(10, 7, h),
    };
    d[i.slot](); return p.outline().c;
  });
}
export const skillIcon = (cls: ClassId, i: number): string => once(`s${cls}${i}`, () => paintSkill(cls, i));
export const miscIcon = (k: 'gold' | 'stone' | 'hp' | 'mp' | 'dash' | 'fly' | 'attack' | 'jump'): string => once('m' + k, () => {
  const p = new Px(24, 24);
  if (k === 'gold') p.e(12, 12, 8, 8, '#ffc840').r(9, 9, 7, 7, '#b87820').r(11, 11, 3, 3, '#ffe890').p(7, 7, '#ffffff');
  if (k === 'stone') p.tri(3, 11, 12, 2, 21, 11, '#8ae0ff').tri(3, 11, 21, 11, 12, 22, '#3a90d8').tri(8, 11, 12, 3, 13, 11, '#e0f8ff');
  if (k === 'hp' || k === 'mp') { const c = k === 'hp' ? ['#e0404a', '#ffb0b0'] : ['#3a78e8', '#b8d8ff']; p.r(9, 2, 6, 5, '#c89a60').r(8, 6, 8, 2, '#8a6240').e(12, 15, 7, 7, c[0]).e(9, 12, 2, 2, c[1]); }
  if (k === 'dash') p.tri(9, 4, 9, 20, 21, 12, '#ffffff').r(2, 7, 6, 2, '#9fd0ff').r(0, 11, 7, 2, '#9fd0ff').r(2, 15, 6, 2, '#9fd0ff');
  if (k === 'fly') p.l(2, 17, 21, 11, '#bfe8ff', 3).l(2, 16, 20, 11, '#ffffff', 1).l(5, 12, 8, 19, '#ffd070', 2).tri(9, 11, 14, 2, 17, 9, '#ffffff');
  if (k === 'attack') p.l(5, 19, 19, 5, '#e4f4ff', 4).l(6, 17, 18, 5, '#ffffff', 1).l(4, 14, 10, 20, '#ffd070', 2);
  if (k === 'jump') p.tri(4, 12, 20, 12, 12, 3, '#ffffff').r(9, 12, 7, 8, '#ffffff');
  return p.outline().c;
});
export { mix };
