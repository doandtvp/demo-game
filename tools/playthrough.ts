/** npx vite-node/tsx không cần: chạy bằng `node tools/run.mjs`. In tiến độ bot chơi hết chính tuyến. */
import { Bot } from '../packages/shared/test/bot';
import type { ClassId } from '../packages/shared/src';
export function play(cls: ClassId, seed: number, verbose = false) {
  const t0 = Date.now(), b = new Bot(cls, seed), ok = b.run(3 * 3600), c = b.g.c;
  const mm = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  if (verbose) for (const r of b.rows) console.log(`${r.quest.padEnd(4)} ${mm(r.at).padStart(6)}  cấp ${String(r.level).padStart(2)}  chết ${r.deaths}  hạ ${r.kills}`);
  console.log(`${cls} #${seed}: ${ok ? 'XONG' : 'KHÔNG XONG'} ${mm(c.playTime)} cấp ${c.level} chết ${c.deaths} hạ ${c.kills} kiếp ${b.tribs} lệnh ${b.bountyDone} | ${Date.now() - t0}ms ${b.log.join(' ')}`);
  return ok;
}
