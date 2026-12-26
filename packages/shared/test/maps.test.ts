import { describe, expect, it } from 'vitest';
import { AutoFarm, FARM_DEFAULT, Game, MapId, MAPS, Mob, noInput, SOLID, TILE, tileAt, TileMap } from '../src';
import { ready } from './hero';

const WILD: [MapId, number][] = [['linh_dien', 3], ['truc_lam', 7], ['hac_phong', 10], ['van_hai', 12], ['huyet_lam', 15], ['co_chien', 18]];
/** Thân con quái có lấn vào ô đặc không, chừa 3 px cho mép. */
const inWall = (T: TileMap, m: Mob) => { for (let y = m.b.y - m.b.h + 3; y < m.b.y - 2; y += 6) for (const x of [m.b.x - m.b.w / 2 + 3, m.b.x, m.b.x + m.b.w / 2 - 3]) if (tileAt(T, Math.floor(x / TILE), Math.floor(y / TILE)) === SOLID) return true; return false; };
const name = (m: Mob) => `${m.type} ổ ${m.x0 / TILE}@${m.homeY / TILE}, đang ở (${(m.b.x / TILE).toFixed(1)}, ${(m.b.y / TILE).toFixed(1)})`;

describe('bản đồ đông quái', () => {
  for (const [map, lv] of WILD) {
    const T = MAPS[map].tiles;
    it(`${MAPS[map].name}: không con nào kẹt trong tường, lúc hiện ra lẫn lúc giao chiến`, () => {
      const g = ready(lv % 2 ? 'kiem' : 'phap', lv, map, 3);
      for (let k = 0; k < 25; k++) { g.world.mobs = []; g.world.populate(); for (const m of g.mobs) expect(inWall(T, m), name(m)).toBe(false); }
      // người chơi đứng yên bên kia vách, trên cao, dưới thấp quanh mỗi ổ để dụ cả bầy đuổi theo
      for (const s of MAPS[map].mobs) for (const [x, y] of [[s.x0 - 5, s.y], [s.x1 + 5, s.y], [s.x0 - 3, s.y + 4], [s.x1 + 3, s.y - 4], [(s.x0 + s.x1) >> 1, s.y + 5]]) {
        g.world.mobs = []; g.world.populate(); const l = g.mobs.filter(m => m.type === s.mob && m.x0 === s.x0 * TILE && m.homeY === s.y * TILE); g.world.mobs = l;
        for (let t = 0; t < 5 * 60; t++) { g.me.x = x * TILE + 8; g.me.y = y * TILE; g.me.vy = 0; g.c.hp = g.stats.hp; for (const m of l) m.aggro = true; g.tick(noInput()); g.drain(); if (t % 6 === 0) for (const m of l) if (m.state !== 'dead' && inWall(T, m)) expect.fail(`${name(m)}, người ở (${x}, ${y})`); }
      }
    });
    it(`${MAPS[map].name}: không có khe hẹp giữa hai vách, và đủ quái so với bề dài`, () => {
      const wall = (x: number, y: number) => tileAt(T, x, y - 1) === SOLID && tileAt(T, x, y - 2) === SOLID, floor = (x: number, y: number) => tileAt(T, x, y) === SOLID && tileAt(T, x, y - 1) !== SOLID, pits: string[] = [];
      for (let y = 2; y < T.h; y++) for (let x = 1; x < T.w - 1; x++) if (floor(x, y) && wall(x - 1, y)) { let w = 0; while (w < 6 && x + w < T.w && floor(x + w, y)) w++; if (w < 5 && wall(x + w, y)) pits.push(`${x}-${x + w - 1}@${y}`); }
      expect(pits).toEqual([]); const n = MAPS[map].mobs.reduce((a, s) => a + s.n, 0); expect(n / T.w).toBeGreaterThan(0.15); expect(T.w).toBeLessThanOrEqual(256); // rộng hơn thì ảnh nền vượt cỡ card đồ họa yếu chịu được
    });
  }
});

describe('treo máy tới được mọi ổ quái', () => {
  for (const cls of ['kiem', 'phap'] as const) for (const [map, lv] of WILD) it(`${cls} ở ${MAPS[map].name}`, () => {
    for (const s of MAPS[map].mobs) { if (s.quest || s.lead) continue;
      const g = ready(cls, lv, map, 5), f = new AutoFarm(g, { ...FARM_DEFAULT }); g.world.mobs = g.mobs.filter(m => m.type === s.mob && m.homeY === s.y * TILE && m.x0 === s.x0 * TILE).slice(0, 1); const m = g.mobs[0]; let t = 0;
      for (; t < 60 * 60 && m.state !== 'dead'; t++) { g.tick(f.step(g)); g.c.hp = g.stats.hp; g.drain(); } expect(m.state, `${s.mob} cột ${s.x0}-${s.x1} hàng ${s.y}`).toBe('dead');
    }
  });
  it('mục tiêu vừa hồi đầy máu thì vẫn đánh tiếp, không bỏ đi', () => {
    const g: Game = ready('kiem', 10, 'hac_phong', 2), f = new AutoFarm(g, { ...FARM_DEFAULT, lead: true }), m = g.mobs.find(k => k.rank === 2)!; g.world.mobs = [m]; g.me.x = m.b.x - 30; g.me.y = m.homeY; let idle = 0, last = m.hp;
    for (let t = 0; t < 40 * 60; t++) { g.tick(f.step(g)); g.drain(); g.c.hp = g.stats.hp; if (m.hp < last) idle = 0; else idle++; if (m.hp < m.st.hp * 0.7) m.hp = m.st.hp; last = m.hp; expect(idle, `đứng im từ giây ${((t - idle) / 60).toFixed(0)}`).toBeLessThan(6 * 60); }
  });
});
