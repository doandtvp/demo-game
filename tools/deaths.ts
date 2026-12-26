/** node tools/run.mjs deaths phap 2: bot chơi chính tuyến, in chỗ ngã, cấp và những con đang bám theo. */
import { Bot } from '../packages/shared/test/bot';
import { ClassId, mobName, QUESTS } from '../packages/shared/src';
export function play(cls: ClassId, seed: number) {
  const b = new Bot(cls, seed); let was = 0; const by = new Map<string, number>();
  b.run(3 * 3600, () => { const g = b.g, c = g.c; if (c.deaths > was) { was = c.deaths; const near = g.mobs.filter(m => m.aggro && m.state !== 'dead' && Math.abs(m.b.x - g.me.x) < 260 && Math.abs(m.b.y - g.me.y) < 160).map(m => mobName(m.type, m.rank)); const k = `${QUESTS[c.quest.i].id} ${c.map} cấp ${c.level} đan ${c.hpPot} vàng ${c.gold > 260 ? '>' : '<'}260: ${near.sort().join(', ')}`; by.set(k, (by.get(k) ?? 0) + 1); } return false; });
  { const c = b.g.c, s = Math.floor(c.playTime); console.log(`${cls}${seed} ${b.done ? 'XONG' : 'KHÔNG XONG'} ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')} cấp ${c.level} ngã ${c.deaths} hạ ${c.kills} ${b.log.join(' ').slice(0, 300)}`); }
  for (const [k, n] of by) console.log(`${cls}${seed} ${n}× ${k}`);
}
