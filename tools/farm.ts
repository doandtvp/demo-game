/**
 * Đo chế độ treo máy.
 * node tools/run.mjs farm kiem 0 : từng ổ quái, chỉ để lại một con rồi xem treo máy bao lâu thì đánh trúng và hạ được nó.
 * node tools/run.mjs farm kiem 5 : treo 5 phút ở từng bản đồ, in số quái hạ mỗi phút, thời gian đi đường và số lần ngã.
 */
import { AutoFarm, ClassId, FARM_DEFAULT, Game, MapId, MAPS, MOBS, QUESTS } from '../packages/shared/src';
import { Bot } from '../packages/shared/test/bot';
import { geared } from './dun';
const LV: [MapId, number][] = [['linh_dien', 3], ['truc_lam', 7], ['hac_phong', 10], ['van_hai', 12], ['huyet_lam', 15], ['co_chien', 18]];
export function ready(cls: ClassId, level: number, map: MapId, seed: number, x = MAPS[map].spawn.x, y = MAPS[map].spawn.y): Game {
  const b = new Bot(cls, seed); b.g = geared(cls, level, seed); const c = b.g.c; Object.assign(c, { map, x, y, seen: ['thanh_van', map] }); c.quest = { i: QUESTS.length, state: 'offer', step: 0, count: 0, used: [] };
  b.g = new Game(c, seed); (b as any).build(); b.g.refresh(); c.hp = b.g.stats.hp; c.mp = b.g.stats.mp; return b.g;
}
export function play(cls: ClassId, min: number) {
  const only = process.argv[5] as MapId | undefined;
  for (const [map, lv] of LV) {
    if (only && only !== map) continue; const t0 = Date.now(), S = MAPS[map].mobs.filter(s => !s.quest);
    if (!min) for (const s of S) {
      const hit: number[] = [], kill: number[] = []; let lost = 0;
      for (let seed = 1; seed <= 6; seed++) {
        const g = ready(cls, lv, map, seed), f = new AutoFarm(g, { ...FARM_DEFAULT, elite: true, lead: true }); g.world.mobs = g.mobs.filter(m => m.type === s.mob && m.homeY === s.y * 16 && m.x0 === s.x0 * 16).slice(0, 1); const m = g.mobs[0]; let a = 0, t = 0;
        for (; t < 90 * 60 && m.state !== 'dead'; t++) { g.tick(f.step(g)); g.c.hp = g.stats.hp; g.drain(); if (!a && m.hp < m.st.hp) a = t / 60; }
        if (a) hit.push(a); if (m.state === 'dead') kill.push(t / 60); else lost++;
      }
      const av = (l: number[]) => (l.length ? (l.reduce((p, q) => p + q, 0) / l.length).toFixed(0) + 's' : '-');
      console.log(`${cls} ${map.padEnd(9)} ${MOBS[s.mob].name.padEnd(18)} cột ${s.x0}-${s.x1} hàng ${s.y}: trúng sau ${av(hit)}, hạ sau ${av(kill)}${lost ? `  KHÔNG HẠ ĐƯỢC ${lost}/6` : ''}`);
    } else {
      let kills = 0, deaths = 0, go = 0, wait = 0, exp = 0, gold = 0, stones = 0, items = 0, stop = '', T = 0; const by = new Map<string, number>();
      for (let seed = 1; seed <= 3; seed++) {
        const g = ready(cls, lv, map, seed), f = new AutoFarm(g, { ...FARM_DEFAULT });
        for (let t = 0; t < min * 3600 && !f.stop; t++, T++) { g.tick(f.step(g)); g.c.hpPot = Math.max(g.c.hpPot, 3); g.c.mpPot = Math.max(g.c.mpPot, 3); const e = g.drain(); f.note(e); if (f.doing === 'go') go++; if (f.doing === 'wait') wait++; f.chore(g); if (g.c.bag.length > 20) g.c.bag.length = 0;
          for (const q of e) if (q.t === 'die') { const m = g.mobs.find(k => k.id === q.mob); if (m) { const k = `${m.x0 / 16}@${m.homeY / 16}`; by.set(k, (by.get(k) ?? 0) + 1); } } }
        kills += f.kills; deaths += f.deaths; exp += f.exp; gold += f.gold; stones += f.stones; items += f.items; stop ||= f.stop;
      }
      const M = T / 3600; console.log(`${cls} ${map.padEnd(9)} cấp ${lv}: ${(kills / M).toFixed(1)} con/phút, đi đường ${(go / T * 100).toFixed(0)}%, chờ ${(wait / T * 100).toFixed(0)}%, ngã ${deaths}, mỗi giờ ${Math.round(exp / M * 60)} exp ${Math.round(gold / M * 60)} vàng ${Math.round(stones / M * 60)} đá ${Math.round(items / M * 60)} đồ ${stop} | ${S.map(s => `${s.x0}@${s.y}:${by.get(`${s.x0}@${s.y}`) ?? 0}`).join(' ')} (${Date.now() - t0}ms)`);
    }
  }
}
