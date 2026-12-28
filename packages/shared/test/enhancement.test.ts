import { describe, expect, it } from 'vitest';
import {
  dismantleValue,
  dropTierOf,
  enhanceCost,
  enhanceItem,
  enhanceRate,
  itemName,
  itemStats,
  MAX_ENHANCE_LEVEL,
  Rng,
  rollEnhancement,
  rollItem,
  SLOTS,
  transferCost,
  transferEnhancement,
  transferSource,
} from '../src';
import type { ClassId, Item, SlotId } from '../src';
import { dropLoot } from '../src/game/rewards';
import { newCharacter, startVeteranAt } from './helpers/test-games';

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
  // treo máy thật thì lâu hơn chừng một phần mười, vì tốn đan và có đồ không kịp nhặt: xem measure/farm
  it('ép cả bộ cấp 18 lên +12 cần 13 tới 18 giờ vàng rơi', () => {
    const KILLS_PER_HOUR = 28 * 60;
    const ELITE_CHANCE = 0.05;
    const rng = new Rng(5);
    const SETS = 60;
    let cost = 0;
    for (let i = 0; i < SETS * SLOTS.length; i++) {
      const item = rollItem(rng, 1, SLOTS[i % SLOTS.length], dropTierOf(18), 1, 'kiem');
      while (item.enhanceLevel < MAX_ENHANCE_LEVEL) {
        cost += enhanceCost(item).gold;
        rollEnhancement(item, rng);
      }
    }
    const game = startVeteranAt('co_chien', 60, 44, 18);
    const mob = { ...game.mobs.find(({ type }) => type === 'am_binh')!, level: 18 };
    const hours = 4;
    for (let kill = 0; kill < KILLS_PER_HOUR * hours; kill++) {
      dropLoot(game, { ...mob, rank: rng.chance(ELITE_CHANCE) ? 1 : 0 });
    }
    const gold = game.drops.reduce((sum, { kind, amount }) => sum + (kind === 'gold' ? amount : 0), 0);
    expect(cost / SETS / (gold / hours)).toBeGreaterThan(13);
    expect(cost / SETS / (gold / hours)).toBeLessThan(18);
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

describe('chuyển cấp cường hóa', () => {
  /** Nhân vật có vũ khí cũ +8 trên người và một món mới cao hơn hai bậc trong túi. */
  function withOldAndNewWeapon() {
    const character = newCharacter('kiem', 20);
    const rng = new Rng(4);
    const old = { ...rollItem(rng, 901, 'vu_khi', 3, 1, 'kiem'), enhanceLevel: 8, stonesSpent: 40, luck: { 8: 2 } };
    const fresh = rollItem(rng, 902, 'vu_khi', 5, 1, 'kiem');
    character.equipment.vu_khi = old;
    character.bag = [fresh];
    character.gold = 100_000;
    return { character, old, fresh };
  }
  it('món mới nhận đủ cấp, may mắn và tinh thạch, món cũ về +0', () => {
    const { character, old, fresh } = withOldAndNewWeapon();
    const price = transferCost(old, fresh);
    expect(transferSource(character, fresh)?.uid).toBe(old.uid);
    expect(transferEnhancement(character, old.uid, fresh.uid)).toBeNull();
    expect(fresh).toMatchObject({ enhanceLevel: 8, stonesSpent: 40, luck: { 8: 2 } });
    expect(old).toMatchObject({ enhanceLevel: 0, stonesSpent: 0 });
    expect(old.luck).toBeUndefined();
    expect(character.gold).toBe(100_000 - price);
  });
  it('rẻ hơn hẳn ép lại từ đầu, và không đẻ thêm tinh thạch khi phân giải', () => {
    const { character, old, fresh } = withOldAndNewWeapon();
    const rebuilt = Array.from({ length: 8 }, (_, enhanceLevel) => enhanceCost({ ...fresh, enhanceLevel }).gold);
    expect(transferCost(old, fresh)).toBeLessThan(rebuilt.reduce((sum, gold) => sum + gold, 0) * 0.6);
    const before = dismantleValue(old) + dismantleValue(fresh);
    transferEnhancement(character, old.uid, fresh.uid);
    expect(dismantleValue(old) + dismantleValue(fresh)).toBeLessThanOrEqual(before);
  });
  it('không chuyển được sang ô khác, sang món kém bậc, hay khi thiếu tiền', () => {
    const { character, old, fresh } = withOldAndNewWeapon();
    const robe = { ...newRobe(5), uid: 903 };
    const worse = { ...newWeapon(new Rng(5)), uid: 904 };
    character.bag.push(robe, worse);
    expect(transferEnhancement(character, old.uid, robe.uid)).toBeTypeOf('string');
    expect(transferEnhancement(character, old.uid, worse.uid)).toBeTypeOf('string');
    expect(transferEnhancement(character, fresh.uid, old.uid)).toBeTypeOf('string');
    character.gold = 10;
    expect(transferEnhancement(character, old.uid, fresh.uid)).toBe('Thiếu linh tệ');
    expect(old.enhanceLevel).toBe(8);
  });
});
