import { afterEach, describe, expect, it } from 'vitest';
import { clock, computeStats, createCharacter, DUNGEON_LIVES, DUNGEON_TURNS, dungeonLeft, Game, GameEvent, LEAD_RESPAWN, leadOf, MAPS, MobId, noInput, QUESTS, questIndex, Rng, TILE, upgrade } from '../src';

const mk = (level = 15, cls: 'kiem' | 'phap' = 'kiem') => { const c = createCharacter('T', cls, 'hoa', new Rng(2)); c.level = level; c.realm = level > 10 ? 1 : 0; c.doubleJump = c.canFly = true; c.quest = { i: QUESTS.length, state: 'offer', step: 0, count: 0, used: [] }; c.seen = Object.keys(MAPS) as never; return c; };
const at = (map: keyof typeof MAPS, x: number, y: number, level = 15) => { const c = mk(level); Object.assign(c, { map, x, y }); const g = new Game(c, 3); c.hp = g.stats.hp; g.drain(); return g; };
const wait = (g: Game, sec: number, f?: () => void) => { const out: GameEvent[] = []; for (let i = 0; i < sec * 60; i++) { g.tick(noInput()); f?.(); out.push(...g.drain()); } return out; };
const lead = (g: Game) => g.mobs.find(m => m.rank === 2)!;
const real = clock.now; afterEach(() => { clock.now = real; });

describe('thủ lĩnh', () => {
  it('hạ được thì mỗi người có phần, và ba phút sau mới hiện lại', () => {
    const g = at('linh_dien', leadOf('linh_dien')!.x0, 25), m = lead(g); g.me.x = m.b.x; g.world.damageMob(m, 1e9, false, false, g); const ev = g.drain();
    expect(ev.some(e => e.t === 'die' && e.rank === 2)).toBe(true); expect(g.c.leads).toBe(1); expect(g.drops.filter(d => d.kind === 'item').length).toBe(2); expect(g.drops.some(d => d.kind === 'stone')).toBe(true);
    expect(wait(g, LEAD_RESPAWN - 5).some(e => e.t === 'spawnLead')).toBe(false); expect(wait(g, 8).some(e => e.t === 'spawnLead')).toBe(true); expect(lead(g).state).not.toBe('dead');
  });
  it('ra vào bản đồ không làm thủ lĩnh vừa hạ hiện lại sớm', () => {
    const g = at('linh_dien', leadOf('linh_dien')!.x0, 25); g.world.damageMob(lead(g), 1e9, false, false, g); g.enter('thanh_van', 20, 22); wait(g, 10); g.enter('linh_dien', 4, 25); expect(lead(g).state).toBe('dead'); expect(lead(g).dead).toBeGreaterThan(LEAD_RESPAWN - 12);
  });
  it('mọi thủ lĩnh ra đủ các chiêu mà không rời ổ, bỏ đi thì hồi máu từ từ', () => {
    for (const [map, mob] of [['linh_dien', 'son_tru'], ['truc_lam', 'truc_yeu'], ['hac_phong', 'hac_bien'], ['van_hai', 'thach_linh'], ['huyet_lam', 'hong_ho'], ['co_chien', 'am_binh']] as [keyof typeof MAPS, MobId][]) {
      const s = MAPS[map].mobs.find(k => k.lead)!, g = at(map, s.x0 + 2, s.y, 20), m = lead(g); expect(m.type).toBe(mob); g.me.x = m.b.x + 20; m.hp = m.st.hp * 0.5; let seen = 0, far = 0; const hp0 = m.hp;
      const ev = wait(g, 40, () => { g.invul = 1; if (g.hazards.length || g.shots.length) seen++; far = Math.max(far, Math.max(m.x0 - m.b.x, m.b.x - m.x1)); });
      expect(ev.some(e => e.t === 'fx' && e.k === 'omen'), mob).toBe(true); expect(seen, mob).toBeGreaterThan(20); expect(far, mob).toBeLessThan(150); expect(m.hp, mob + ' không tự hồi khi đang đánh').toBeLessThan(hp0 * 1.35);
      g.me.x = m.b.x > m.x0 + 400 ? m.b.x - 600 : m.b.x + 600; const h = m.hp; wait(g, 0.5, () => { g.invul = 1; g.me.x = Math.max(40, m.x0 - 700); g.me.y = 60; }); expect(m.hp - h, mob).toBeLessThan(m.st.hp * 0.15);
    }
  }, 30000);
});

describe('bí cảnh', () => {
  const enter = () => { const g = at('tien_mon', 64, 32); expect(g.openDungeon()).toBeNull(); return g; };
  const clear = (g: Game) => { for (let k = 0; k < 400 && !g.world.dun!.over; k++) { const D = g.world.dun!, R = MAPS.bi_canh.rooms![Math.min(3, D.open)]; if (D.room < D.open) { g.me.x = R.at * TILE + 60; g.me.y = R.y * TILE; } wait(g, 0.5, () => { g.c.hp = g.stats.hp; }); for (const m of [...g.mobs]) if (m.state !== 'dead') g.world.damageMob(m, 1e9, false, false, g); } };
  it('mỗi ngày hai lượt, qua nửa đêm giờ Việt Nam thì có lại', () => {
    const noon = Date.UTC(2026, 5, 1, 5); clock.now = () => noon; const g = enter(); expect(dungeonLeft(g.c)).toBe(DUNGEON_TURNS - 1); g.leaveDungeon(); expect(g.map.id).toBe('tien_mon'); expect(g.openDungeon()).toBeNull(); g.leaveDungeon();
    expect(g.openDungeon()).toContain('hết lượt'); clock.now = () => Date.UTC(2026, 5, 1, 16, 59); expect(dungeonLeft(g.c)).toBe(0); clock.now = () => Date.UTC(2026, 5, 1, 17, 1); expect(dungeonLeft(g.c)).toBe(DUNGEON_TURNS);
  });
  it('cửa phòng sau khóa tới khi dọn sạch, dọn hết thì có thưởng', () => {
    const g = enter(); expect(g.dun!.open).toBe(0); const p = MAPS.bi_canh.portals.find(q => q.room === 1)!; expect(g.gate(p)).toBeTruthy(); const bag = g.c.bag.length, st = g.c.stones; clear(g); expect(g.dun!.over).toBe(1); expect(g.gate(p)).toBeNull(); expect(g.c.clears).toBe(1); expect(g.c.bag.length).toBeGreaterThanOrEqual(bag + 2); expect(g.c.stones).toBeGreaterThan(st); g.leaveDungeon(); expect(g.map.id).toBe('tien_mon');
  });
  it('ngã ba lần hoặc hết giờ thì bị đưa ra ngoài', () => {
    const g = enter(); for (let k = 0; k < DUNGEON_LIVES; k++) { expect(g.map.id).toBe('bi_canh'); g.invul = 0; g.hurtPlayer(1e9, true, 99, 9999); wait(g, 4); } expect(g.map.id).toBe('tien_mon'); expect(g.c.hp).toBeGreaterThan(0);
    const h = enter(); h.world.dun!.left = 1; const ev = wait(h, 8, () => { h.c.hp = h.stats.hp; }); expect(ev.some(e => e.t === 'dun' && e.k === 'late')).toBe(true); expect(h.map.id).toBe('tien_mon');
  });
  it('chưa tới nhiệm vụ thì chưa vào được, bước nhiệm vụ thì không tốn lượt', () => {
    const g = at('tien_mon', 64, 32); g.c.quest = { i: questIndex('q24'), state: 'active', step: 0, count: 0, used: [] }; expect(g.openDungeon()).toBeTruthy(); const i = QUESTS.findIndex(q => q.steps.some(s => s.type === 'dungeon')); g.c.quest = { i, state: 'active', step: QUESTS[i].steps.findIndex(s => s.type === 'dungeon'), count: 0, used: [] }; const n = dungeonLeft(g.c); expect(g.openDungeon()).toBeNull(); expect(dungeonLeft(g.c)).toBe(n);
  });
  it('tải lại trang giữa bí cảnh thì đứng ở tông môn', () => { const g = enter(), h = new Game(JSON.parse(JSON.stringify(g.c)), 1); expect(h.map.id).toBe('tien_mon'); });
});

describe('kỹ năng mới', () => {
  it('nhân vật lưu từ bản cũ được thêm ô kỹ năng, không mất gì', () => { const c = mk(12) as never as Record<string, unknown>; c.skills = [3, 2, 1]; delete c.daily; delete c.clears; delete c.leads; const u = upgrade(c as never); expect(u.skills).toEqual([3, 2, 1, 0, 0, 0, 0, 0]); expect(dungeonLeft(u)).toBe(DUNGEON_TURNS); new Game(u, 1); });
  it('tâm pháp bị động cộng thẳng vào chỉ số', () => { for (const cls of ['kiem', 'phap'] as const) for (const i of [6, 7]) { const c = mk(20, cls), a = computeStats(c); c.skills[i] = 5; const b = computeStats(c); expect(Object.keys(a).some(k => b[k as 'atk'] > a[k as 'atk'])).toBe(true); expect(Object.keys(a).every(k => b[k as 'atk'] >= a[k as 'atk'])).toBe(true); } });
  it('chiêu nào cũng tung được, trừ đúng linh lực và gây sát thương hoặc đổi trạng thái', () => {
    for (const cls of ['kiem', 'phap'] as const) for (let k = 0; k < 6; k++) {
      const c = mk(20, cls); c.skills = [5, 5, 5, 5, 5, 5, 0, 0]; Object.assign(c, { map: 'linh_dien', x: 80, y: 25 }); const g = new Game(c, 4); c.hp = g.stats.hp; c.mp = g.stats.mp; const m = g.mobs.find(q => q.type === 'son_tru' && !q.rank)!; g.me.x = m.b.x - 50; g.me.y = m.homeY; g.me.face = 1; m.hp = m.st.hp = 1e7; const mp = c.mp, x = g.me.x;
      g.tick({ ...noInput(), skill: k, pick: m.id }); expect(c.mp, cls + k).toBeLessThan(mp); expect(g.cds[k], cls + k).toBeGreaterThan(0); wait(g, 2.5); expect(m.hp < 1e7 || g.shield > 0 || Math.abs(g.me.x - x) > 30, cls + k).toBe(true);
    }
  });
});
