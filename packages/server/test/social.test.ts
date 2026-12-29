import { expect, test, vi } from 'vitest';
import { Zone } from '../src/zone/zone';
import { sleep, waitFor } from './helpers/socket-player';
import type { SocketPlayer } from './helpers/socket-player';
import { useTestServer } from './helpers/test-server';

const server = useTestServer();
/** Máy khựng lại một nhịp thì nhiều gói dồn vào một lần đọc. */
function stall(ms: number) {
  const until = performance.now() + ms;
  while (performance.now() < until);
}
const originalAddSeat = Zone.prototype.addSeat;
const seenBy = ({ game }: SocketPlayer) => [...game.remotePlayers.values()];

test('hai người thấy nhau, trò chuyện, lập tổ đội, chuyển khu', async () => {
  const leader = await server.join('An Nhien');
  const friend = await server.join('Binh Yen');
  await waitFor(() => seenBy(leader).length && seenBy(friend).length, 5000, 'thấy nhau');
  expect(seenBy(leader)[0].name).toBe('Binh Yen');

  // trò chuyện
  expect(await leader.link.chat('khu', '  xin   chào\u202e đạo hữu ')).toBe('');
  await waitFor(() => friend.chats.length);
  expect(friend.chats[0]).toMatchObject({ channel: 'khu', name: 'An Nhien', text: 'xin chào đạo hữu' });
  expect(await leader.link.chat('nhom', 'x')).toContain('chưa có tổ đội');
  const spamReplies = [];
  for (let i = 0; i < 8; i++) {
    spamReplies.push(await leader.link.chat('khu', 'spam ' + i));
  }
  expect(spamReplies.filter(Boolean).length).toBeGreaterThan(3);

  // lập tổ đội
  expect(await leader.link.partyAction('invite', friend.characterId)).toContain('Đã mời');
  await waitFor(() => friend.invites.length);
  expect(await friend.link.partyAction('accept', leader.characterId)).toBe('Đã vào tổ đội');
  await waitFor(() => leader.link.party?.members.length === 2 && friend.link.party?.members.length === 2);
  expect(friend.link.party!.leader).toBe(leader.characterId);
  await waitFor(() => seenBy(leader)[0]?.partyId !== '');
  expect(await friend.link.partyAction('kick', leader.characterId)).not.toBe('');
  expect(await friend.link.chat('nhom', 'cùng đi nhé')).toBe('');
  await waitFor(() => leader.chats.some(chat => chat.channel === 'nhom'));
  await sleep(300);

  // danh sách người đang chơi: không kể mình, biết ai đã có đội
  expect(await friend.link.listOnline()).toEqual([
    expect.objectContaining({ id: leader.characterId, name: 'An Nhien', mapId: 'thanh_van', hasParty: true }),
  ]);

  // chuyển khu
  expect(await leader.link.switchZone(2)).toBe('');
  await waitFor(() => leader.link.zoneNumber === 2 && !leader.link.moving);
  await waitFor(() => seenBy(friend).length === 0);
  expect(await friend.link.listZones()).toEqual([
    { zoneNumber: 1, players: 1 },
    { zoneNumber: 2, players: 1 },
  ]);
  expect(await leader.link.switchZone(1)).toContain('Chờ');
  await waitFor(() => {
    const leaderSeenByFriend = friend.link.party!.members.find(member => member.id === leader.characterId);
    return leaderSeenByFriend?.zoneNumber === 2;
  });

  // rời tổ đội
  expect(await friend.link.partyAction('leave')).toBe('');
  await waitFor(() => leader.link.party === null && friend.link.party === null);
}, 40_000);

test('mời vào đội được người đứng ở khu khác', async () => {
  const host = await server.join('Chu Doi');
  const guest = await server.join('Khach Xa');
  expect(await guest.link.switchZone(2)).toBe('');
  await waitFor(() => guest.link.zoneNumber === 2 && !guest.link.moving);
  await waitFor(() => seenBy(host).every(player => player.name !== 'Khach Xa'));
  const found = (await host.link.listOnline()).find(player => player.name === 'Khach Xa')!;
  expect(found).toMatchObject({ id: guest.characterId, zoneNumber: 2, hasParty: false });
  expect(await host.link.partyAction('invite', found.id)).toBe('Đã mời Khach Xa');
  await waitFor(() => guest.invites.length);
  expect(await guest.link.partyAction('accept', host.characterId)).toBe('Đã vào tổ đội');
  await waitFor(() => host.link.party?.members.length === 2);
}, 40_000);

test('gói đầu tiên tới cùng lúc với lời chào thì vẫn thấy người đứng sẵn trong khu', async () => {
  const resident = await server.join('Co Nhan');
  const addSeat = vi.spyOn(Zone.prototype, 'addSeat').mockImplementation(function (this: Zone, ...args) {
    setImmediate(() => stall(80));
    return originalAddSeat.apply(this, args);
  });
  for (const name of ['Khach Mot', 'Khach Hai', 'Khach Ba']) {
    const visitor = await server.join(name);
    await waitFor(
      () => seenBy(visitor).some(player => player.name === resident.name),
      3000,
      name + ' thấy người trong khu',
    );
    await visitor.quit();
  }
  addSeat.mockRestore();
}, 40_000);
