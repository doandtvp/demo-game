/**
 * Đo tải máy chủ: máy chủ chạy ở tiến trình này, bot nối qua socket thật từ tiến trình khác.
 * Tham số: [số bot] [số giây] [độ trễ khứ hồi ms]
 * Ví dụ: measure/server-load 30 60 150
 */
import { spawn } from 'node:child_process';
import { monitorEventLoopDelay } from 'node:perf_hooks';
import { setTimeout as sleep } from 'node:timers/promises';
import { startServer } from '../../packages/server/src/server';
import type { RunningServer } from '../../packages/server/src/server';
import type { ZoneRoom } from '../../packages/server/src/zone/zone-room';
import { average, formatPercent } from '../lib/format';

const PORT = 27900;
const WARM_UP_MS = 3000;
/** Dừng đo trước khi bot thoát ngần này giây. */
const TAIL_SECONDS = 12;
const SHOWN_SAMPLES = 6;

/** Tổng số byte đã gửi qua các kết nối còn mở. */
function totalBytesSent({ server }: RunningServer): number {
  const { clients } = (server.transport as unknown as { wss: { clients: Set<{ _socket?: { bytesWritten: number } }> } })
    .wss;
  return [...clients].reduce((sum, client) => sum + (client._socket?.bytesWritten ?? 0), 0);
}
const activeRooms = ({ hub }: RunningServer) =>
  [...hub.zones.rooms.values()]
    .flatMap(rooms => [...rooms.values()] as ZoneRoom[])
    .filter(room => room.playerCount() > 0);

export default async function measureServerLoad(botText = '30', secondsText = '60', lagText = '150') {
  const botCount = Number(botText);
  const seconds = Number(secondsText);
  const server = await startServer({ port: PORT, relaxedLimits: true });
  const botArgs = ['tools/run.mjs', 'lib/load-bots', botText, secondsText, lagText, String(PORT)];
  const bots = spawn(process.execPath, botArgs, { stdio: 'inherit' });
  const botsDone = new Promise(resolve => bots.on('exit', resolve));
  while (server.hub.online < botCount) {
    await sleep(200);
  }
  await sleep(WARM_UP_MS);

  const loopDelay = monitorEventLoopDelay({ resolution: 10 });
  loopDelay.enable();
  const cpuBefore = process.cpuUsage();
  const startedAt = performance.now();
  const samples: string[] = [];
  const bytesPerSecond: number[] = [];
  let bytesBefore = totalBytesSent(server);
  let mostPlayers = 0;
  while (performance.now() - startedAt < (seconds - TAIL_SECONDS) * 1000) {
    await sleep(1000);
    const bytesNow = totalBytesSent(server);
    if (bytesNow > bytesBefore) {
      bytesPerSecond.push(bytesNow - bytesBefore);
    }
    bytesBefore = bytesNow;
    const rooms = activeRooms(server);
    mostPlayers = Math.max(mostPlayers, ...rooms.map(room => room.playerCount()));
    samples.push(
      rooms
        .map(room => `${room.mapId} ${room.zoneNumber}: ${room.playerCount()} người ${room.averageStepMs.toFixed(2)}ms`)
        .join(' | '),
    );
  }
  const elapsedMs = performance.now() - startedAt;
  const { user, system } = process.cpuUsage(cpuBefore);
  loopDelay.disable();

  const sampleGap = Math.ceil(samples.length / SHOWN_SAMPLES);
  for (let second = 0; second < samples.length; second += sampleGap) {
    console.log(`giây ${second}: ${samples[second]}`);
  }
  const loopDelayMs = (percentile: number) => (loopDelay.percentile(percentile) / 1e6).toFixed(1);
  console.log(
    `${botCount} bot, trễ ${lagText}ms | CPU máy chủ ${formatPercent((user + system) / 1000, elapsedMs)} một nhân | ` +
      `trễ vòng lặp p50 ${loopDelayMs(50)} p99 ${loopDelayMs(99)}ms | đông nhất ${mostPlayers} người một khu | ` +
      `${(average(bytesPerSecond) / botCount / 1024).toFixed(1)} KB/giây mỗi người | ` +
      `nhớ ${Math.round(process.memoryUsage().rss / 1048576)}MB`,
  );
  await botsDone;
  await server.stop();
}
