/** Phần bot của tools/load.ts. */
import { Player, sleep } from '../packages/server/test/client';
export async function play(a: string, sec: number) {
  const n = +a, lag = +process.argv[5], base = `http://localhost:${process.argv[6]}`, ps: Player[] = [];
  for (let i = 0; i < n; i += 6) await Promise.all(Array.from({ length: Math.min(6, n - i) }, async (_, k) => { const p = await new Player(base, 'Bot ' + (i + k)).sign((i + k) % 2 ? 'phap' : 'kiem'); await p.enter(lag); ps.push(p.loop()); }));
  await sleep(sec * 1000); const q = ps.map(p => p.g.c.quest.i), f = ps.map(p => p.g.fixes);
  console.log(`bot: nhiệm vụ ${Math.min(...q)}-${Math.max(...q)}, số lần sửa vị trí ${f.sort((x, y) => x - y).join(',')}, rớt ${ps.filter(p => p.states.includes('retry')).length}, hỏng ${ps.filter(p => p.link.closed).length}`);
  await Promise.all(ps.map(p => p.quit()));
}
