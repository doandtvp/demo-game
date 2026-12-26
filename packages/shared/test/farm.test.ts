import { describe, expect, it } from 'vitest';
import { AutoFarm, BAG_SIZE, CLASSES, FARM_DEFAULT, FARM_RANGE, farmOptions, MapId, MAPS, Rng, rollItem } from '../src';
import { ready, run } from './hero';

describe('tự treo máy', () => {
  for (const cls of ['kiem', 'phap'] as const) for (const [map, lv] of [['linh_dien', 3], ['truc_lam', 7], ['hac_phong', 10], ['van_hai', 12], ['huyet_lam', 15], ['co_chien', 18]] as [MapId, number][])
    it(`${CLASSES[cls].name} cày ổn ở ${MAPS[map].name}`, () => { const g = ready(cls, lv, map, 11), f = run(g, 240); expect(f.stop).toBe(''); expect(f.kills).toBeGreaterThan(24); expect(f.exp).toBeGreaterThan(0); expect(f.gold).toBeGreaterThan(0); expect(f.deaths).toBeLessThan(2); });
  it('chọn đứng quanh một chỗ thì không đi lạc', () => {
    const g = ready('kiem', 7, 'linh_dien', 5), m = g.mobs.find(k => g.active(k))!; g.me.x = m.b.x; g.me.y = m.homeY; const x = g.me.x; let far = 0; const f = run(g, 120, { stay: true }, () => { far = Math.max(far, Math.abs(g.me.x - x)); });
    expect(f.kills).toBeGreaterThan(5); expect(far).toBeLessThan(FARM_RANGE + 280);
  });
  it('tắt chiêu nào thì không dùng chiêu đó, tắt uống đan thì không uống', () => {
    const g = ready('phap', 9, 'truc_lam', 3), pots = g.c.hpPot + g.c.mpPot, used = new Set<number>(), f = new AutoFarm(g, { ...FARM_DEFAULT, skills: [true, false, false, false, false, false], hp: 0, mp: 0, loot: false });
    for (let i = 0; i < 90 * 60; i++) { const inp = f.step(g); if (inp.skill >= 0) used.add(inp.skill); expect(inp.hpPot || inp.mpPot).toBe(false); g.tick(inp); g.drain(); } expect([...used]).toEqual([0]); expect(g.c.hpPot + g.c.mpPot).toBeGreaterThanOrEqual(pots);
  });
  it('từ chối nơi an toàn và tự dừng khi gục ba lần', () => {
    expect(AutoFarm.refuse(ready('kiem', 2, 'thanh_van', 1))).toBeTruthy(); const g = ready('kiem', 1, 'hac_phong', 2); g.c.hpPot = 0; const f = run(g, 400); expect(f.stop).toContain('ba lần'); expect(f.deaths).toBe(3);
  });
  it('túi gần đầy thì báo dọn đồ thừa', () => { const g = ready('kiem', 7, 'linh_dien', 4), r = new Rng(1); while (g.c.bag.length < BAG_SIZE - 1) g.c.bag.push(rollItem(r, g.c.nextUid++, 'nhan', 0, 0, 'kiem')); const f = new AutoFarm(g, { ...FARM_DEFAULT, equip: false }); for (let i = 0; i < 90; i++) f.step(g); expect(f.chore(g)).toBe('junk'); expect(f.chore(g)).toBe(null); });
  it('đọc tùy chọn hỏng vẫn ra giá trị dùng được', () => { expect(farmOptions(null)).toEqual(FARM_DEFAULT); expect(farmOptions({ hp: 999, mp: 40, who: 'x', stay: true, skills: [false] })).toEqual({ ...FARM_DEFAULT, mp: 40, stay: true, skills: [false, true, true, true, true, true] }); });
});
