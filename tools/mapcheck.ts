/** node tools/run.mjs mapcheck: tìm quái kẹt trong tường và khe hẹp khó đi, trên mọi bản đồ. */
import { AutoFarm, FARM_DEFAULT, Game, MapId, MAPS, Mob, SOLID, TILE, tileAt, TileMap } from '../packages/shared/src';
import { ready } from './farm';
/** Thân con quái có lấn vào ô đặc không, chừa 3 px cho mép. */
export const inWall = (T: TileMap, m: Mob) => { for (let y = m.b.y - m.b.h + 3; y < m.b.y - 2; y += 6) for (const x of [m.b.x - m.b.w / 2 + 3, m.b.x, m.b.x + m.b.w / 2 - 3]) if (tileAt(T, Math.floor(x / TILE), Math.floor(y / TILE)) === SOLID) return true; return false; };
export function play() {
  for (const [id, lv] of [['linh_dien', 3], ['truc_lam', 7], ['hac_phong', 10], ['van_hai', 12], ['huyet_lam', 15], ['co_chien', 19]] as [MapId, number][]) {
    const T = MAPS[id].tiles, bad = new Map<string, number>(), pit: string[] = [];
    // khe hẹp: rãnh rộng dưới 5 ô, hai bên là vách cao từ 2 ô
    for (let y = 2; y < T.h; y++) for (let x = 1; x < T.w - 1; x++) if (tileAt(T, x, y) === SOLID && tileAt(T, x, y - 1) !== SOLID && tileAt(T, x - 1, y - 1) === SOLID && tileAt(T, x - 1, y - 2) === SOLID) { let w = 0; while (w < 6 && x + w < T.w && tileAt(T, x + w, y - 1) !== SOLID && tileAt(T, x + w, y) === SOLID) w++; if (w < 5 && tileAt(T, x + w, y - 1) === SOLID && tileAt(T, x + w, y - 2) === SOLID) pit.push(`${x}-${x + w - 1}@${y}`); }
    for (const seed of [1, 2]) {
      const g: Game = ready(seed % 2 ? 'kiem' : 'phap', lv, id, seed), f = new AutoFarm(g, { ...FARM_DEFAULT, lead: true });
      for (let k = 0; k < 40; k++) { g.world.mobs = []; g.world.populate(); for (const m of g.mobs) if (inWall(T, m)) { const n = `lúc hiện ${m.type}${m.rank === 2 ? '*' : ''} ${m.x0 / 16}@${m.homeY / 16}`; bad.set(n, (bad.get(n) ?? 0) + 1); } }
      for (let t = 0; t < 4 * 3600; t++) { g.tick(f.step(g)); g.drain(); g.c.hp = Math.max(g.c.hp, g.stats.hp * 0.6); if (t % 20 === 0) for (const m of g.mobs) if (m.state !== 'dead' && inWall(T, m)) { const n = `lúc chạy ${m.type}${m.rank === 2 ? '*' : ''} ${m.x0 / 16}@${m.homeY / 16} tại ${Math.floor(m.b.x / 16)}`; bad.set(n, (bad.get(n) ?? 0) + 1); } }
    }
    console.log(`${id}: khe hẹp ${pit.join(' ') || 'không'}`); for (const [k, n] of [...bad].sort((a, b) => b[1] - a[1]).slice(0, 14)) console.log(`   ${n}× ${k}`);
  }
}
