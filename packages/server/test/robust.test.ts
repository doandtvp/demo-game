import { noInput as idle } from '@ctl/shared';
import { expect, test } from 'vitest';
import { Player, sleep, until } from './client';
import { setup } from './setup';

const x = setup();

test('rớt mạng thì vào lại đúng chỗ, mở nơi khác thì nơi cũ bị ngắt', async () => {
  const p = await x.join('Cat Tuong'); p.idle = () => p.g.tick({ ...idle(), move: 1 }); await sleep(900); p.idle = () => p.g.tick(idle()); await sleep(400); const at = p.g.me.x, w = p.worlds; expect(at).toBeGreaterThan(100);
  p.link.cut(); await until(() => p.worlds > w && p.states.at(-1) === 'on', 8000, 'nối lại'); await sleep(300); expect(Math.abs(p.g.me.x - at)).toBeLessThan(3); expect(p.states).toContain('retry');
  const q = new Player(x.base, 'x'); q.api = p.api; q.id = p.id; x.all.push(q); await q.enter(); q.loop(false); await until(() => p.link.closed); expect(p.states.at(-1)).toContain('nơi khác'); await sleep(300); expect(Math.abs(q.g.me.x - at)).toBeLessThan(3); expect(x.s.hub.live.get(p.id)).toBeTruthy();
  // mở cùng lúc nhiều lần cũng chỉ có một bản nhân vật
  await Promise.allSettled([1, 2, 3].map(() => p.api.call('POST', '/enter', { id: p.id, v: 1 }))); expect([...x.s.hub.live.values()].filter(l => l.id === p.id).length).toBe(1);
}, 40000);

test('sửa máy khách cũng không tạo được đồ, tiền hay sát thương', async () => {
  const p = await x.join('Du Hiep'), l = x.s.hub.live.get(p.id)!, before = JSON.stringify([l.c.gold, l.c.stones, l.c.bag, l.c.level, l.c.pot]);
  Object.assign(p.g.c, { gold: 999999, stones: 9999, level: 12, free: 99 }); p.g.stats.atk = 99999;
  const bad: [string, unknown[]][] = [['buy', ['hpPot', 10]], ['enhance', [1]], ['sell', [-1]], ['sell', [1e12]], ['allocate', ['sat', -50]], ['allocate', ['__proto__', 1]], ['equip', ['1']], ['travel', ['van_hai']], ['travel', ['constructor']], ['tribulation', []], ['bounty', [0]], ['toString', []], ['giveExp', [9999]]];
  for (const [n, a] of bad) { const r = await p.link.cmd(n as never, ...a as never).then(v => v, () => 'từ chối'); expect(['từ chối', false, 0, 'Chưa từng đặt chân tới đây'], n).toContain(r); }
  // tự báo vị trí hay sát thương không có tác dụng vì máy chủ chỉ nhận phím bấm
  p.g.me.x += 800; await sleep(400); expect(Math.abs(p.g.me.x - x.s.hub.live.get(p.id)!.c.x * 16)).toBeLessThan(40);
  expect(JSON.stringify([l.c.gold, l.c.stones, l.c.bag, l.c.level, l.c.pot])).toBe(before);
  const room = (p.link as unknown as { room: { send(t: string, m: unknown): void } }).room; for (const m of [null, 5, [1], ['a', []], [1e9, [1, 2, 3]], [5, [99999, 0, 0, 0]], [5, [0, 500, 0, 0]]]) room.send('i', m); await sleep(200); expect(x.s.hub.live.has(p.id)).toBe(true);
}, 40000);
