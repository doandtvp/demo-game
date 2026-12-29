import { expect, test, vi } from 'vitest';
import { noInput, PROTOCOL_VERSION } from '@ctl/shared';
import { sleep, SocketPlayer, waitFor } from './helpers/socket-player';
import type { ZoneRoom } from '../src/zone/zone-room';
import { useTestServer } from './helpers/test-server';

const server = useTestServer();

test('rớt mạng thì vào lại đúng chỗ, mở nơi khác thì nơi cũ bị ngắt', async () => {
  const player = await server.join('Cat Tuong');
  player.onIdle = () => player.game.tick({ ...noInput(), move: 1 });
  await sleep(900);
  player.onIdle = () => player.game.tick(noInput());
  await sleep(400);
  const { x } = player.game.motion;
  expect(x).toBeGreaterThan(100);

  const worldCount = player.worldCount;
  player.link.dropConnection();
  await waitFor(() => player.worldCount > worldCount && player.linkStates.at(-1) === 'on', 8000, 'nối lại');
  await sleep(300);
  expect(Math.abs(player.game.motion.x - x)).toBeLessThan(3);
  expect(player.linkStates).toContain('retry');

  const secondTab = new SocketPlayer(server.baseUrl, 'x');
  secondTab.api = player.api;
  secondTab.characterId = player.characterId;
  server.players.push(secondTab);
  await secondTab.enter();
  secondTab.startLoop(false);
  await waitFor(() => player.link.closed);
  expect(player.linkStates.at(-1)).toContain('nơi khác');
  await sleep(300);
  expect(Math.abs(secondTab.game.motion.x - x)).toBeLessThan(3);
  expect(server.sessionOf(player)).toBeTruthy();

  // mở cùng lúc nhiều lần cũng chỉ có một bản nhân vật
  const enterRequest = { characterId: player.characterId, protocolVersion: PROTOCOL_VERSION };
  await Promise.allSettled([1, 2, 3].map(() => player.api.call('POST', '/enter', enterRequest)));
  const sessions = [...server.running.hub.sessions.values()];
  expect(sessions.filter(session => session.characterId === player.characterId).length).toBe(1);
}, 40_000);

test('khu ném lỗi mỗi nhịp thì việc mỗi giây vẫn chạy: tự lưu và dọn người rớt mạng nằm ở đó', async () => {
  const player = await server.join('Bao Ngoc');
  const room = server.sessionOf(player)!.room as unknown as ZoneRoom;
  const logError = vi.spyOn(console, 'error').mockImplementation(() => {});
  room.zone.step = () => {
    throw new Error('lỗi giả lập');
  };
  room.averageStepMs = -1;
  await waitFor(() => room.averageStepMs >= 0, 5000, 'việc mỗi giây');
  expect(logError).toHaveBeenCalled();
  logError.mockRestore();
}, 20_000);
