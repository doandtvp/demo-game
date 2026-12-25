/** node tools/run.mjs netdeaths [độ trễ một chiều ms] [phút] [kiem|phap]: chơi qua mạng giả lập, in từng lần ngã: lúc nào, nhiệm vụ gì, còn bao nhiêu đan, con nào ở gần. */
import { mk, Sim } from '../packages/server/test/sim';
import { mobName } from '../packages/shared/src';
export function play(a = '75', min = 6, _v = true, cls = (process.argv[5] ?? 'kiem') as 'kiem' | 'phap') {
  const s = new Sim(+a, +a / 5), b = s.add(mk('Bot', cls, 1)), t0 = performance.now(); let was = 0;
  for (let k = 0; k < min * 60 && performance.now() - t0 < 55000; k++) s.run(1, () => { const g = s.players[0].seat.g, c = g.c; if (c.deaths <= was) return false; was = c.deaths; const near = g.mobs.filter(m => m.aggro && m.state !== 'dead' && Math.abs(m.b.x - g.me.x) < 260 && Math.abs(m.b.y - g.me.y) < 120).map(m => mobName(m.type, m.rank)); console.log(`${(s.t / 3600).toFixed(1)}′ q${c.quest.i} cấp ${c.level} ${g.map.id} đan ${c.hpPot} máu ${g.stats.hp} công ${g.stats.atk} thủ ${g.stats.def} | ${near.join(', ')}`); return false; });
  const c = b.net.c; console.log(`${cls} trễ ${a}: ${(s.t / 3600).toFixed(1)} phút, nhiệm vụ ${c.quest.i}, cấp ${c.level}, ngã ${c.deaths}`);
}
