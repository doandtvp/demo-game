/** Phần bot của measure/server-load, chạy ở tiến trình riêng để không tính vào tải của máy chủ. */
import { CLASS_IDS } from '@ctl/shared';
import { sleep, SocketPlayer } from '../../packages/server/test/helpers/socket-player';

const JOINS_AT_ONCE = 6;

async function join(baseUrl: string, index: number, lagMs: number): Promise<SocketPlayer> {
  const player = new SocketPlayer(baseUrl, 'Bot ' + index);
  await player.signUp(CLASS_IDS[index % CLASS_IDS.length]);
  await player.enter(lagMs);
  return player.startLoop();
}

export default async function runLoadBots(countText: string, secondsText: string, lagText: string, port: string) {
  const count = Number(countText);
  const players: SocketPlayer[] = [];
  for (let first = 0; first < count; first += JOINS_AT_ONCE) {
    const size = Math.min(JOINS_AT_ONCE, count - first);
    const joins = Array.from({ length: size }, (_, i) => join(`http://localhost:${port}`, first + i, Number(lagText)));
    players.push(...(await Promise.all(joins)));
  }
  await sleep(Number(secondsText) * 1000);
  const quests = players.map(({ game }) => game.character.quest.index);
  const corrections = players.map(({ game }) => game.corrections).sort((a, b) => a - b);
  console.log(
    `bot: nhiệm vụ ${Math.min(...quests)}-${Math.max(...quests)}, số lần giật lại ${corrections.join(',')}, ` +
      `rớt mạng ${players.filter(player => player.linkStates.includes('retry')).length}, ` +
      `hỏng ${players.filter(player => player.link.closed).length}`,
  );
  await Promise.all(players.map(player => player.quit()));
}
