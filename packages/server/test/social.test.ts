import { expect, test } from 'vitest';
import { sleep, until } from './client';
import { setup } from './setup';

const x = setup();

test('hai người thấy nhau, trò chuyện, lập tổ đội, chuyển khu', async () => {
  const a = await x.join('An Nhien'), b = await x.join('Binh Yen');
  await until(() => a.g.others.size && b.g.others.size, 5000, 'thấy nhau'); expect([...a.g.others.values()][0].name).toBe('Binh Yen');
  expect(await a.link.chat('khu', '  xin   chào\u202e đạo hữu ')).toBe(''); await until(() => b.chats.length); expect(b.chats[0]).toMatchObject({ ch: 'khu', name: 'An Nhien', text: 'xin chào đạo hữu' });
  expect(await a.link.chat('nhom', 'x')).toContain('chưa có tổ đội');
  const spam = []; for (let i = 0; i < 8; i++) spam.push(await a.link.chat('khu', 'spam ' + i)); expect(spam.filter(Boolean).length).toBeGreaterThan(3);
  expect(await a.link.partyDo('invite', b.id)).toContain('Đã mời'); await until(() => b.invites.length); expect(await b.link.partyDo('accept', a.id)).toBe('Đã vào tổ đội');
  await until(() => a.link.party?.members.length === 2 && b.link.party?.members.length === 2); expect(b.link.party!.leader).toBe(a.id);
  await until(() => [...a.g.others.values()][0]?.party !== '');
  expect(await b.link.partyDo('kick', a.id)).not.toBe('');
  expect(await b.link.chat('nhom', 'cùng đi nhé')).toBe(''); await until(() => a.chats.some(c => c.ch === 'nhom'));
  await sleep(300); expect(await a.link.switchTo(2)).toBe(''); await until(() => a.link.no === 2 && !a.link.moving); await until(() => b.g.others.size === 0);
  expect((await b.link.zones()).map(z => [z.no, z.n])).toEqual([[1, 1], [2, 1]]); expect(await a.link.switchTo(1)).toContain('Chờ');
  await until(() => b.link.party!.members.find(m => m.id === a.id)?.no === 2); expect(await b.link.partyDo('leave')).toBe(''); await until(() => a.link.party === null && b.link.party === null);
}, 40000);
