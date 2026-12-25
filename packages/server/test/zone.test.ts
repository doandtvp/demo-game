import { expect, test } from 'vitest';
import { Character, DUNGEON_TURNS, dungeonLeft, noInput, packInput, partyBonus, QUESTS, TILE } from '@ctl/shared';
import { Seat, Zone } from '../src/zone';
import { mk, Sim } from './sim';

const zone = (map: Character['map'] = 'linh_dien') => new Zone(map, { snap() {}, go() {} }, 3);
const put = (z: Zone, n: number, name: string, party = '', level = 3) => { const c = mk(name, 'kiem', n); c.map = z.map; c.level = level; const s = z.add('k' + n, n, c); s.g.party = party; return s; };
const beside = (z: Zone, ss: Seat[]) => { const m = z.world.mobs.find(q => q.def.ai === 'walk' && !q.rank)!; for (const s of ss) { s.g.me.x = m.b.x; s.g.me.y = m.b.y; } return m; };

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

const veteran = (z: Zone, n: number, name: string, party = '') => { const s = put(z, n, name, party, 15), c = s.g.c; c.realm = 1; c.doubleJump = c.canFly = true; c.quest = { i: QUESTS.length, state: 'offer', step: 0, count: 0, used: [] }; s.g.refresh(); c.hp = s.g.stats.hp; s.g.me.x = 61 * TILE; s.g.me.y = 32 * TILE; return s; };
test('bí cảnh: cùng tổ đội vào chung một lượt, đội khác có lượt riêng, ra cổng thì về tông môn', () => {
  const z = zone('tien_mon'), a = veteran(z, 1, 'A', 'p1'), b = veteran(z, 2, 'B', 'p1'), c = veteran(z, 3, 'C'); for (const s of [a, b, c]) z.command(s, 'dungeon', []);
  expect(a.g.world).toBe(b.g.world); expect(a.g.world).not.toBe(c.g.world); expect(a.g.map.id).toBe('bi_canh'); expect(a.g.world.players.length).toBe(2); expect(dungeonLeft(a.g.c)).toBe(DUNGEON_TURNS - 1);
  let now = 1000; const t0 = a.g.dun!.left; for (let i = 0; i < 300; i++) z.step(now += 1000 / 60); expect(t0 - a.g.dun!.left).toBeGreaterThan(4.5); expect(t0 - a.g.dun!.left).toBeLessThan(5.5); // hai người trong một thế giới vẫn chỉ chạy một nhịp
  const solo = c.g.mobs[0], duo = a.g.mobs[0]; expect(duo.st.hp).toBeGreaterThan(solo.st.hp * 1.5);
  b.g.leaveDungeon(); expect(b.g.map.id).toBe('tien_mon'); expect(b.g.world).toBe(z.world); expect(a.g.map.id).toBe('bi_canh'); z.remove('k1'); expect(a.g.c.map).toBe('tien_mon');
});
test('đánh xong phòng cuối thì cả đội đều có thưởng riêng', () => {
  const z = zone('tien_mon'), a = veteran(z, 1, 'A', 'p1'), b = veteran(z, 2, 'B', 'p1'); for (const s of [a, b]) z.command(s, 'dungeon', []); const D = a.g.world.dun!; let now = 1000;
  for (let k = 0; k < 600 && !D.over; k++) { for (const s of [a, b]) { s.g.c.hp = s.g.stats.hp; if (D.room < D.open) { const R = D.rooms[D.open]; s.g.me.x = R.at * TILE + 40; s.g.me.y = R.y * TILE; } } for (let i = 0; i < 20; i++) z.step(now += 1000 / 60); for (const m of [...a.g.mobs]) if (m.state !== 'dead') a.g.world.damageMob(m, 1e9, false, false, a.g); }
  expect(D.over).toBe(1); expect([a.g.c.clears, b.g.c.clears]).toEqual([1, 1]); expect(b.g.c.bag.length).toBeGreaterThanOrEqual(4);
});
test('chơi qua mạng: tới Lâm Tịch thì vào được bí cảnh và thấy quái ở cấp của mình', () => {
  const s = new Sim(40, 10), c = mk('Mạng', 'kiem', 3); c.level = 15; c.realm = 1; c.doubleJump = c.canFly = true; c.map = 'tien_mon'; c.x = 61; c.y = 32; c.quest = { i: QUESTS.findIndex(q => q.steps.some(k => k.type === 'dungeon')), state: 'active', step: 0, count: 0, used: [] }; c.quest.step = QUESTS[c.quest.i].steps.findIndex(k => k.type === 'dungeon');
  const b = s.add(c); expect(s.run(20, () => b.net.map.id === 'bi_canh' && b.net.mobs.length > 0)).toBe(true); expect(b.net.dun?.lives).toBe(3); expect(b.net.mobs[0].lvl).toBe(15); expect(b.dun).toContain('enter');
}, 30000);
test('bù trễ: quái vung tay lâu thêm đúng bằng độ trễ của người bị nhắm, khai gian cũng có trần', () => {
  const windup = (late: unknown) => {
    const z = zone(), s = put(z, 1, 'A'), m = beside(z, [s]); for (let i = 1; i <= 80; i++) s.push(i, packInput(noInput()), late); s.g.invul = 1e9; s.g.c.hp = 1e9;
    let most = 0; for (let t = 0; t < 600; t++) { s.g.me.x = m.b.x + 6; s.g.me.y = m.b.y; m.aggro = true; z.world.tick(1 / 60); if (m.state === 'wind') most = Math.max(most, m.t); } return [s.g.lag, most];
  };
  const [none, base] = windup(0), [mid, slow] = windup(12), [top, far] = windup(1e9), [junk] = windup('x'); expect([none, junk]).toEqual([0, 0]); expect(base).toBeGreaterThan(0.2);
  expect(mid).toBeCloseTo(0.2, 2); expect(slow - base).toBeCloseTo(0.2, 2); expect(top).toBeLessThanOrEqual(0.35); expect(far - base).toBeCloseTo(0.35, 2);
});
