import { expect, test } from 'vitest';
import { Character, noInput, packInput, partyBonus, TILE } from '@ctl/shared';
import { Seat, Zone } from '../src/zone';
import { mk, Sim } from './sim';

const zone = (map: Character['map'] = 'linh_dien') => new Zone(map, { snap() {}, go() {} }, 3);
const put = (z: Zone, n: number, name: string, party = '', level = 3) => { const c = mk(name, 'kiem', n); c.map = z.map; c.level = level; const s = z.add('k' + n, n, c); s.g.party = party; return s; };
const beside = (z: Zone, ss: Seat[]) => { const m = z.world.mobs.find(q => q.def.ai === 'walk' && !q.elite)!; for (const s of ss) { s.g.me.x = m.b.x; s.g.me.y = m.b.y; } return m; };

test('chung tổ đội: chia exp và cùng được tính nhiệm vụ, người ngoài thì không', () => {
  const z = zone(), a = put(z, 1, 'A', 'p1'), b = put(z, 2, 'B', 'p1'), c = put(z, 3, 'C'), m = beside(z, [a, b, c]), solo = m.st.exp;
  z.world.damageMob(m, 1e6, false, false, a.g); const exp = [a, b, c].map(s => s.g.drain().filter(e => e.t === 'exp').reduce((n, e) => n + (e as { n: number }).n, 0));
  expect([a, b, c].map(s => s.g.c.kills)).toEqual([1, 1, 0]); expect(exp[2]).toBe(0); expect(exp[0]).toBe(exp[1]); expect(exp[0]).toBeLessThanOrEqual(Math.ceil(solo * partyBonus(2)));
  expect(z.world.mobs.filter(q => q.state === 'dead').length).toBe(1);
});
test('không cùng đội: exp chia theo sát thương, góp quá ít thì không được tính', () => {
  const z = zone(), a = put(z, 1, 'A'), b = put(z, 2, 'B'), m = beside(z, [a, b]); z.world.damageMob(m, Math.max(1, Math.floor(m.st.hp * 0.1)), false, false, b.g); z.world.damageMob(m, 1e6, false, false, a.g);
  expect([a.g.c.kills, b.g.c.kills]).toEqual([1, 0]);
});
test('đồng đội ở xa không hưởng ké', () => {
  const z = zone(), a = put(z, 1, 'A', 'p1'), b = put(z, 2, 'B', 'p1'), m = beside(z, [a]); b.g.me.x = m.b.x + 700; z.world.damageMob(m, 1e6, false, false, a.g); expect(b.g.c.kills).toBe(0);
});
test('gửi phím nhanh gấp 10 lần không chạy nhanh hơn', () => {
  const run = (rate: number) => { const z = zone('thanh_van'), s = put(z, 1, 'A'); s.g.me.x = 20 * TILE; const x0 = s.g.me.x; let seq = 1; for (let t = 0; t < 180; t++) { for (let k = 0; k < rate; k++) s.push(seq++, packInput({ ...noInput(), move: 1 })); z.step(1000 + t * 1000 / 60); } return s.g.me.x - x0; };
  const fair = run(1), cheat = run(10); expect(fair).toBeGreaterThan(200); expect(cheat).toBeLessThan(fair * 1.2);
});
test('máy chủ khựng lại thì hàng đợi phím vẫn rút về ngắn', () => {
  const z = zone('thanh_van'), s = put(z, 1, 'A'); let seq = 1, now = 1000; for (let t = 0; t < 600; t++) { s.push(seq++, packInput({ ...noInput(), move: 0 })); now += 1000 / 60; if (t < 200 || t > 230) z.step(now); } expect(seq - 1 - s.ack).toBeLessThan(8);
});
test('thoát giữa thiên kiếp vẫn chịu phạt như thua', () => {
  const z = zone('truc_lam'), s = put(z, 1, 'A'); s.g.trib = { t: 5, wave: 1, next: 1, over: 0, won: false }; s.g.c.exp = 1000; z.remove('k1'); expect(s.g.c.exp).toBe(900); expect(s.g.c.tribWait).toBeGreaterThan(0); expect(s.g.c.map).toBe('truc_lam'); expect(s.g.c.hp).toBeGreaterThan(0);
});
test('trễ 150 ms có dao động: nhân vật không bị giật lại, vẫn làm được nhiệm vụ', () => {
  const s = new Sim(75, 20), b = s.add(mk('Trễ', 'kiem', 1)), d = s.add(mk('Trễ hai', 'phap', 2)); s.run(150); for (const q of [b, d]) { expect(q.net.fixes).toBe(0); expect(q.net.c.quest.i).toBeGreaterThanOrEqual(3); }
}, 60000);
