import type { ClassId } from '@ctl/shared';
import { Atlas, cell } from '../art/ras';
import { CLIP, ClipName, heroReel } from '../art/hero';
import { h } from './dom';

/** Nhân vật cử động ngay trên giao diện. Mọi hình dùng chung một vòng lặp và tự gỡ khi rời màn hình. */
interface Reel { cls: ClassId; c: HTMLCanvasElement; g: CanvasRenderingContext2D; list: [ClipName, number][]; i: number; t: number; f: number; get: (k: ClipName) => Atlas; off: number }
const live = new Set<Reel>(), cache = new Map<string, Atlas>(); let raf = 0, last = 0;
const still = matchMedia('(prefers-reduced-motion:reduce)').matches;
function paint(r: Reel) { const k = r.list[r.i][0], a = r.get(k), s = CLIP[r.cls][k], f = Math.min(a.n - 1, Math.floor((s.loop ? r.t % s.dur : r.t) / s.dur * a.n)), id = r.i * 1000 + f; if (id === r.f) return; r.f = id; const c = cell(a, f); r.g.clearRect(0, 0, 60, 58); r.g.drawImage(a.c, c.x + 14, c.y + 10, 60, 58, 0, 0, 60, 58); }
function loop(now: number) {
  const dt = Math.min(0.1, (now - last) / 1000); last = now;
  for (const r of live) { if (!r.c.isConnected) { if ((r.off += dt) > 1) live.delete(r); continue; } r.off = 0; r.t += dt; if (r.list.length > 1 && r.t >= (r.list[r.i][1] || CLIP[r.cls][r.list[r.i][0]].dur)) { r.t = 0; r.i = (r.i + 1) % r.list.length; } paint(r); }
  raf = live.size ? requestAnimationFrame(loop) : 0;
}
/** list: các đoạn nối tiếp nhau kèm thời lượng (0 là đúng một lượt), chỉ một đoạn thì lặp mãi. */
export function reel(cls: ClassId, robe: number, weapon: number, list: [ClipName, number][] = [['idle', 0]]): HTMLCanvasElement {
  const c = h<HTMLCanvasElement>('canvas.reel', { width: 60, height: 58, 'aria-hidden': 'true' }), get = (k: ClipName) => { const q = `${cls}${robe}${weapon}${k}`; let a = cache.get(q); if (!a) { if (cache.size > 40) cache.delete(cache.keys().next().value!); cache.set(q, a = heroReel({ cls, robe, weapon }, k)); } return a; };
  const r: Reel = { cls, c, g: c.getContext('2d')!, list, i: 0, t: Math.random() * (list.length > 1 ? 0 : 1), f: -1, get, off: 0 }; paint(r); if (still) return c; live.add(r); if (!raf) { last = performance.now(); raf = requestAnimationFrame(loop); } return c;
}
/** Màn chào của mỗi phái: đứng, đánh ba nhịp, tung chiêu. */
export const SHOW: [ClipName, number][] = [['idle', 2.6], ['atk0', 0], ['atk1', 0], ['atk2', 0], ['idle', 1.3], ['cast2', 0]];
