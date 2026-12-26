/** node tools/run.mjs ascii truc_lam: vẽ bản đồ bằng chữ. # đất, = bục, chữ thường là ổ quái, @ cổng, ! đồ vật, dấu ? là sàn nhảy hai lần vẫn không tới được. */
import { buildNav, MapId, MAPS, reachable, standable, tileAt } from '../packages/shared/src';
export function play(id: MapId) {
  const m = MAPS[id], T = m.tiles, r = reachable(buildNav(T, true), m.spawn.y * T.w + m.spawn.x), g = Array.from({ length: T.h }, (_, y) => Array.from({ length: T.w }, (_, x) => ' #='[tileAt(T, x, y)]));
  for (let y = 2; y < T.h; y++) for (let x = 0; x < T.w; x++) if (standable(T, x, y) && !r.has(y * T.w + x)) g[y][x] = '?';
  m.mobs.forEach(s => { for (let x = s.x0; x <= s.x1; x++) g[s.y - 1][x] = s.lead ? 'L' : s.mob[0]; }); for (const p of m.props) g[p.y - 1][p.x] = '!'; for (const p of m.portals) g[p.y - 1][p.x] = '@';
  const n = m.mobs.reduce((a, s) => a + s.n, 0); console.log(`${m.name}: ${T.w}×${T.h}, ${n} quái, một con mỗi ${(T.w / n).toFixed(1)} ô`); console.log('   ' + Array.from({ length: T.w }, (_, x) => (x % 10 ? ' ' : String(x / 10 % 10 | 0))).join('')); g.forEach((l, y) => console.log(String(y).padStart(2) + ' ' + l.join('').trimEnd()));
}
