/** node tools/run.mjs lead kiem 0: bot mặc đồ đúng cấp săn từng thủ lĩnh và trùm, in thời gian hạ và số lần chết. Số thứ hai là chênh cấp so với quái. */
import { Bot } from '../packages/shared/test/bot';
import { ClassId, Game, LEADERS, leadOf, MAP_ORDER, MAPS, MobId, MOBS, QUESTS } from '../packages/shared/src';
import { geared } from './dun';
export function play(cls: ClassId, up: number) {
  const list: [MobId, 0 | 2, keyof typeof MAPS, number, number][] = MAP_ORDER.map(id => ({ id, s: leadOf(id) })).filter(o => o.s).map(o => [o.s!.mob, 2, o.id, o.s!.x0 - 5, o.s!.y]); list.push(['lang_vuong', 0, 'hac_phong', MAPS.hac_phong.arena!.x0 - 2, 40], ['huyet_phap', 0, 'co_chien', MAPS.co_chien.arena!.x0 - 4, 44]);
  for (const [mob, rank, map, x, y] of list) {
    const r: string[] = []; for (let seed = 1; seed <= 6; seed++) {
      const lv = Math.min(20, Math.max(1, MOBS[mob].level + up)), b = new Bot(cls, seed); b.g = geared(cls, lv, seed); const c = b.g.c; Object.assign(c, { map, x, y, seen: ['thanh_van', map] }); c.quest = { i: QUESTS.length, state: 'offer', step: 0, count: 0, used: [] }; b.g = new Game(c, seed); (b as any).build(); b.g.refresh(); c.hp = b.g.stats.hp; c.mp = b.g.stats.mp;
      b.only = { mob, rank }; const g = b.g, p = c.hpPot; let t = 0, dead = false, back = false; const m0 = () => g.mobs.find(m => m.type === mob && m.rank === rank);
      for (; t < 300 * 60 && !dead; t++) { const m = m0(); g.tick((b as any).think(t)); g.drain(); if (g.deadT > 0) back = true; else if (back) { back = false; Object.assign(c, { map, x, y }); g.enter(map, x, y); } dead = !m || m0()?.state === 'dead'; }
      r.push(dead ? `${(t / 60).toFixed(0)}s/${c.deaths}†/${p - c.hpPot}đan` : `KHÔNG(${Math.round((m0()?.hp ?? 0) / (m0()?.st.hp ?? 1) * 100)}% ${c.deaths}†)`);
    }
    console.log(`${cls} ${(rank ? LEADERS[mob]!.name : MOBS[mob].name).padEnd(22)} ${r.join('  ')}`);
  }
}
