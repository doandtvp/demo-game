import { expect, test } from 'vitest';
import type { Character } from '@ctl/shared';
import { sleep } from './helpers/socket-player';
import { useTestServer } from './helpers/test-server';

const server = useTestServer();
const REFUSED = 'từ chối';

const valuablesOf = ({ gold, stones, bag, level, attributes }: Character) =>
  JSON.stringify([gold, stones, bag, level, attributes]);

test('sửa máy khách cũng không tạo được đồ, tiền hay sát thương', async () => {
  const player = await server.join('Du Hiep');
  const { character } = server.sessionOf(player)!;
  const valuablesBefore = valuablesOf(character);
  Object.assign(player.game.character, { gold: 999999, stones: 9999, level: 12, attributePoints: 99 });
  player.game.stats.atk = 99999;

  const forgedCommands: [string, unknown[]][] = [
    ['buy', ['hpPotions', 10]],
    ['enhance', [1]],
    ['sell', [-1]],
    ['sell', [1e12]],
    ['allocate', ['sat', -50]],
    ['allocate', ['__proto__', 1]],
    ['equip', ['1']],
    ['travel', ['van_hai']],
    ['travel', ['constructor']],
    ['tribulation', []],
    ['bounty', [0]],
    ['toString', []],
    ['giveExp', [9999]],
  ];
  for (const [name, args] of forgedCommands) {
    const outcome = await player.link.runCommand(name as never, ...(args as never)).catch(() => REFUSED);
    expect([REFUSED, false, 0, 'Chưa từng đặt chân tới đây'], name).toContain(outcome);
  }

  // tự báo vị trí hay sát thương không có tác dụng vì máy chủ chỉ nhận phím bấm
  player.game.motion.x += 800;
  await sleep(400);
  expect(Math.abs(player.game.motion.x - character.x * 16)).toBeLessThan(40);
  expect(valuablesOf(character)).toBe(valuablesBefore);

  const { room } = player.link as unknown as { room: { send(type: string, message: unknown): void } };
  const malformedInputs = [null, 5, [1], ['a', []], [1e9, [1, 2, 3]], [5, [99999, 0, 0, 0]], [5, [0, 500, 0, 0]]];
  for (const message of malformedInputs) {
    room.send('i', message);
  }
  await sleep(200);
  expect(server.sessionOf(player)).toBeTruthy();
}, 40_000);
