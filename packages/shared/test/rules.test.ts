import { describe, expect, it } from 'vitest';
import {
  allocate, bountyOffers, breakthrough, createCharacter, critRate, dodgeRate, elementMul, enhance, enhanceRate, expNeed, gainExp, Game, isPerfect, itemStats, learn, LEVEL_CAP, noInput, reduction, rollItem, Rng, tryEnhance, type Item,
} from '../src';
const mk = (seed = 1) => createCharacter('T', 'kiem', 'hoa', new Rng(seed));

describe('công thức', () => {
  it('mọi chỉ số đều có trần', () => {
    expect(reduction(1e9, 1)).toBe(0.75); expect(critRate(1e9)).toBe(0.6); expect(dodgeRate(1e9, 0)).toBe(0.4);
    expect(critRate(300)).toBe(0.5); expect(elementMul('hoa', 'kim')).toBe(1.15); expect(elementMul('kim', 'hoa')).toBe(1);
  });
  it('mỗi cấp cho 10 điểm tiềm năng và 1 điểm kỹ năng', () => {
    const c = mk(); expect(gainExp(c, expNeed(1))).toBe(1); expect([c.level, c.free, c.skillPts, c.exp]).toEqual([2, 10, 1, 0]);
  });
  it('dừng ở Luyện Khí viên mãn cho tới khi độ kiếp', () => {
    const c = mk(); gainExp(c, 1e9); expect(c.level).toBe(10); expect(isPerfect(c)).toBe(true);
    breakthrough(c); expect([c.level, c.realm, c.exp]).toEqual([11, 1, 0]); gainExp(c, 1e9); expect(c.level).toBe(LEVEL_CAP);
  });
  it('không cộng quá điểm đang có', () => { const c = mk(); c.free = 3; allocate(c, 'can', 10); expect([c.pot.can, c.free]).toEqual([8, 0]); expect(allocate(c, 'can', 1)).toBe(false); });
  it('kỹ năng cần đúng cấp', () => { const c = mk(); c.skillPts = 5; expect(learn(c, 0)).toBe(false); c.level = 2; expect(learn(c, 0)).toBe(true); expect(learn(c, 2)).toBe(false); });
});

describe('cường hóa', () => {
  it('không tụt dưới mốc +4 và may mắn tăng dần', () => {
    const r = new Rng(3), i = rollItem(r, 1, 'vu_khi', 1, 1, 'kiem'); let reached = false;
    for (let k = 0; k < 4000 && i.plus < 8; k++) { enhance(i, r); if (i.plus >= 4) reached = true; if (reached) expect(i.plus).toBeGreaterThanOrEqual(4); }
    expect(i.plus).toBe(8); i.plus = 7; i.luck = {}; const p = enhanceRate(i); i.luck = { 7: 2 }; expect(enhanceRate(i)).toBeCloseTo(p * 1.4);
  });
  it('số lần ép trung bình tới +8 khoảng 15 lần như trong kế hoạch', () => {
    const r = new Rng(9); let n = 0; for (let t = 0; t < 3000; t++) { const i = rollItem(r, 1, 'vu_khi', 0, 0, 'kiem'); while (i.plus < 8) { enhance(i, r); n++; } }
    expect(n / 3000).toBeGreaterThan(12); expect(n / 3000).toBeLessThan(18);
  });
  it('số lần ép tới +12 khớp con số đã chọn trong kế hoạch: trung bình 59, 10% xui nhất 102', () => {
    const r = new Rng(12), l: number[] = []; for (let t = 0; t < 6000; t++) { const i = rollItem(r, 1, 'vu_khi', 0, 0, 'kiem'); let n = 0; while (i.plus < 12) { enhance(i, r); n++; } l.push(n); }
    l.sort((a, b) => a - b); const m = l.reduce((a, b) => a + b, 0) / l.length; expect(m).toBeGreaterThan(55); expect(m).toBeLessThan(63); expect(l[l.length * 0.9]).toBeGreaterThan(94); expect(l[l.length * 0.9]).toBeLessThan(110);
  });
  it('tụt cấp rồi leo lại thì may mắn cũ vẫn còn, ép qua được mới hết', () => {
    const i = rollItem(new Rng(1), 1, 'ao', 1, 1, 'kiem'), no = { chance: () => false } as unknown as Rng, yes = { chance: () => true } as unknown as Rng; i.plus = 10; const p = enhanceRate(i);
    expect(enhance(i, no).dropped).toBe(true); expect(i.plus).toBe(9); expect(enhanceRate(i)).toBeCloseTo(0.35); enhance(i, yes); expect(i.plus).toBe(10); expect(enhanceRate(i)).toBeCloseTo(p * 1.2); enhance(i, yes); expect(i.plus).toBe(11); expect(i.luck).toBeUndefined();
  });
  it('nhân vật lưu từ bản cũ giữ nguyên may mắn đang có', () => {
    const c = mk(), i = c.bag[0] as Item & { fails?: number }; i.plus = 6; i.fails = 3; const g = new Game(JSON.parse(JSON.stringify(c)), 1), k = g.c.bag[0]; expect('fails' in k).toBe(false); expect(k.luck).toEqual({ 6: 3 });
  });
  it('thiếu nguyên liệu thì không mất gì', () => { const c = mk(); const u = c.bag[0].uid; expect(tryEnhance(c, u, new Rng(1))).toBe('Thiếu linh tinh'); expect(c.bag[0].plus).toBe(0); });
  it('cường hóa làm chỉ số tăng', () => { const i = rollItem(new Rng(1), 1, 'ao', 2, 1, 'kiem'), a = itemStats(i)[0][1]; i.plus = 5; expect(itemStats(i)[0][1]).toBeGreaterThan(a); });
});

describe('phiên chơi', () => {
  it('lưu rồi tải lại giữ nguyên nhân vật', () => {
    const g = new Game(mk(), 5); g.equip(g.c.bag[0].uid); for (let i = 0; i < 300; i++) g.tick({ ...noInput(), move: 1 });
    const h = new Game(JSON.parse(JSON.stringify(g.c)), 5); expect(h.c).toEqual(g.c); expect(h.stats).toEqual(g.stats); expect(Math.abs(h.me.x - g.me.x)).toBeLessThan(17);
  });
  it('lệnh treo thưởng chỉ chọn quái ở vùng đã tới, gần cấp người chơi', () => {
    const c = mk(); c.seen = ['thanh_van', 'linh_dien']; c.level = 3; const o = bountyOffers(c, 0); expect(o[0].mob).toBe('son_tru'); expect(o.every(b => ['son_tru', 'linh_thu'].includes(b.mob))).toBe(true);
  });
});
