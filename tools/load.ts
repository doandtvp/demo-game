/** node tools/run.mjs load [số bot] [giây] [độ trễ khứ hồi ms]: máy chủ ở tiến trình này, bot nối qua socket thật từ tiến trình khác. */
import { spawn } from 'node:child_process';
import { monitorEventLoopDelay } from 'node:perf_hooks';
import { start } from '../packages/server/src/index';
export async function play(a = '30', sec = 60) {
  const n = +a, lag = process.argv[5] ?? '150', port = 27900, s = await start({ port, relaxed: true }), lines: string[] = [];
  const kid = spawn(process.execPath, ['tools/run.mjs', 'loadbots', a, String(sec), lag, String(port)], { stdio: ['ignore', 'pipe', 'inherit'] }); kid.stdout.on('data', d => lines.push(String(d)));
  const done = new Promise(r => kid.on('exit', r)), out = () => { let b = 0; for (const c of (s.server.transport as any).wss.clients) b += c._socket?.bytesWritten ?? 0; return b; };
  while (s.hub.online < n) await new Promise(r => setTimeout(r, 200)); await new Promise(r => setTimeout(r, 3000));
  const el = monitorEventLoopDelay({ resolution: 10 }), cpu = process.cpuUsage(), t0 = performance.now(); el.enable(); const seen: string[] = []; let bytes = 0, prev = out(), max = 0, span = 0;
  while (performance.now() - t0 < (sec - 12) * 1000) {
    await new Promise(r => setTimeout(r, 1000)); const b = out(); if (b > prev) { bytes += b - prev; span++; } prev = b;
    const rs = [...s.hub.rooms.values()].flatMap(m => [...m.values()]) as any[]; for (const r of rs) max = Math.max(max, r.count()); seen.push(rs.filter(r => r.count()).map(r => `${r.map}${r.no}:${r.count()} ${r.load.toFixed(2)}ms`).join(' | '));
  }
  const u = process.cpuUsage(cpu), w = performance.now() - t0; el.disable();
  for (let i = 0; i < seen.length; i += Math.ceil(seen.length / 6)) console.log(`giây ${i}: ${seen[i]}`);
  console.log(`${n} bot, trễ ${lag}ms | CPU máy chủ ${((u.user + u.system) / 10 / w).toFixed(0)}% một nhân | trễ vòng lặp p50 ${(el.percentile(50) / 1e6).toFixed(1)} p99 ${(el.percentile(99) / 1e6).toFixed(1)}ms | đông nhất ${max} người một khu | ${(bytes / span / n / 1024).toFixed(1)} KB/giây mỗi người | nhớ ${Math.round(process.memoryUsage().rss / 1048576)}MB`);
  await done; console.log(lines.join('').trim()); await s.stop();
}
