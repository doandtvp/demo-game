/** node tools/run.mjs netsim [độ trễ một chiều ms] [phút] [số bot]: chơi qua mạng giả lập trong một tiến trình. */
import { mk, Sim } from '../packages/server/test/sim';
export function play(a = '75', min = 6, _v = true, n = +(process.argv[5] ?? 1)) {
  const s = new Sim(+a, +a / 5), bots = Array.from({ length: n }, (_, i) => s.add(mk('Bot ' + i, i % 2 ? 'phap' : 'kiem', i + 1))), t0 = performance.now(); let done = 0;
  for (let k = 0; k < min; k++) { const rows0 = bots[0].rows.length; if (performance.now() - t0 > 50000) break; s.run(60); done++; const g = bots[0].net; console.log(`phút ${k + 1}: ${bots[0].rows.slice(rows0).map(r => r.quest).join(' ')} | ${g.map.id} cấp ${g.c.level} q${g.c.quest.i} chết ${g.c.deaths} sửa ${g.fixes}/${g.snaps} lớn nhất ${g.maxFix.toFixed(1)}px chờ ${g.ahead}`); }
  const z = [...s.zones.values()]; console.log(`${done} phút, ${n} bot, ${Math.round(performance.now() - t0)}ms; nhiệm vụ ${bots.map(b => b.net.c.quest.i)}; khu ${z.map(q => q.map + ':' + q.seats.size)}`);
}
