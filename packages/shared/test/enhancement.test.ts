import { describe, expect, it } from 'vitest';
import { enhanceItem, enhanceRate, itemName, itemStats, Rng, rollEnhancement, rollItem } from '../src';
import type { ClassId, Item, SlotId } from '../src';
import { newCharacter } from './helpers/test-games';

const ALWAYS_FAIL = { chance: () => false } as unknown as Rng;
const ALWAYS_SUCCEED = { chance: () => true } as unknown as Rng;
const newWeapon = (rng: Rng): Item => rollItem(rng, 1, 'vu_khi', 0, 0, 'kiem');
const newRobe = (tier: number): Item => rollItem(new Rng(1), 1, 'ao', tier, 1, 'kiem');

/** Ép đồ mới tới cấp đích nhiều lần. Trả về số lần ép của từng món, xếp tăng dần. */
function countAttempts(targetLevel: number, itemCount: number, seed: number): number[] {
  const rng = new Rng(seed);
  const attemptsPerItem = Array.from({ length: itemCount }, () => {
    const item = newWeapon(rng);
    let attempts = 0;
    while (item.enhanceLevel < targetLevel) {
      rollEnhancement(item, rng);
      attempts++;
    }
    return attempts;
  });
  return attemptsPerItem.sort((a, b) => a - b);
}
const average = (numbers: number[]) => numbers.reduce((sum, value) => sum + value, 0) / numbers.length;

describe('tên món đồ', () => {
  it('vũ khí mang tên theo đạo tu, giáp trụ thì chung', () => {
    const nameOf = (slot: SlotId, classId: ClassId) => itemName(rollItem(new Rng(1), 1, slot, 1, 0, classId));
    expect(nameOf('vu_khi', 'kiem')).toBe('Thanh Trúc Kiếm');
    expect(nameOf('vu_khi', 'phap')).toBe('Trúc Linh Trượng');
    expect(nameOf('ao', 'phap')).toBe(nameOf('ao', 'kiem'));
  });
});

describe('cường hóa', () => {
  it('qua mốc +4 rồi thì không tụt dưới mốc', () => {
    const rng = new Rng(3);
    const item = newWeapon(rng);
    let hasPassedMilestone = false;
    for (let attempt = 0; attempt < 4000 && item.enhanceLevel < 8; attempt++) {
      rollEnhancement(item, rng);
      hasPassedMilestone ||= item.enhanceLevel >= 4;
      if (hasPassedMilestone) {
        expect(item.enhanceLevel).toBeGreaterThanOrEqual(4);
      }
    }
    expect(item.enhanceLevel).toBe(8);
  });
  it('mỗi lần hụt thì lần sau dễ hơn', () => {
    const item = newWeapon(new Rng(3));
    item.enhanceLevel = 7;
    const rateWithoutLuck = enhanceRate(item);
    item.luck = { 7: 2 };
    expect(enhanceRate(item)).toBeCloseTo(rateWithoutLuck * 1.4);
  });
  it('số lần ép trung bình tới +8 khoảng 15 lần như trong kế hoạch', () => {
    const averageAttempts = average(countAttempts(8, 3000, 9));
    expect(averageAttempts).toBeGreaterThan(12);
    expect(averageAttempts).toBeLessThan(18);
  });
  it('số lần ép tới +12 khớp con số đã chọn trong kế hoạch: trung bình 59, 10% xui nhất 102', () => {
    const attempts = countAttempts(12, 6000, 12);
    const unluckyTenth = attempts[attempts.length * 0.9];
    expect(average(attempts)).toBeGreaterThan(55);
    expect(average(attempts)).toBeLessThan(63);
    expect(unluckyTenth).toBeGreaterThan(94);
    expect(unluckyTenth).toBeLessThan(110);
  });
  it('tụt cấp rồi leo lại thì may mắn cũ vẫn còn, ép qua được mới hết', () => {
    const item = newRobe(1);
    item.enhanceLevel = 10;
    const rateWithoutLuck = enhanceRate(item);
    expect(rollEnhancement(item, ALWAYS_FAIL).dropped).toBe(true);
    expect(item.enhanceLevel).toBe(9);
    expect(enhanceRate(item)).toBeCloseTo(0.35);
    rollEnhancement(item, ALWAYS_SUCCEED);
    expect(item.enhanceLevel).toBe(10);
    expect(enhanceRate(item)).toBeCloseTo(rateWithoutLuck * 1.2);
    rollEnhancement(item, ALWAYS_SUCCEED);
    expect(item.enhanceLevel).toBe(11);
    expect(item.luck).toBeUndefined();
  });
  it('thiếu nguyên liệu thì không mất gì', () => {
    const character = newCharacter();
    const [item] = character.bag;
    expect(enhanceItem(character, item.uid, new Rng(1))).toBe('Thiếu tinh thạch');
    expect(item.enhanceLevel).toBe(0);
  });
  it('cường hóa làm chỉ số tăng', () => {
    const item = newRobe(2);
    const mainStat = () => itemStats(item)[0][1];
    const statBefore = mainStat();
    item.enhanceLevel = 5;
    expect(mainStat()).toBeGreaterThan(statBefore);
  });
});
