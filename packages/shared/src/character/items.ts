/** Chỉ số, cường hóa, giá trị và cách tạo ra một món đồ. */
import { QUALITIES, SLOT_INFO, TIER_LEVEL } from '../content/items';
import type { Rng } from '../core/rng';
import type { ClassId, Item, Rank, SlotId, StatId } from '../core/types';

const BONUS_STAT_BASE: Record<StatId, number> = { atk: 3, hp: 16, mp: 9, def: 3, crit: 7, acc: 7, eva: 5 };

const BONUS_STAT_TIER_MULTIPLIER = [1, 2.1, 3.4, 5, 6.9, 9.2, 12.2, 16.2];

export function itemStats(item: Item): [StatId, number][] {
  const multiplier = QUALITIES[item.quality].statMultiplier * (1 + 0.1 * item.enhanceLevel);
  const out: [StatId, number][] = SLOT_INFO[item.slot].main.map(([stat, valuesByTier]) => [
    stat,
    Math.round(valuesByTier[item.tier] * multiplier),
  ]);
  return out;
}

/** Dòng ẩn thức tỉnh ở các mốc cường hóa. */
export const AWAKENED_STATS: Record<SlotId, [number, StatId, number][]> = {
  vu_khi: [
    [4, 'crit', 40],
    [8, 'atk', 16],
    [12, 'atk', 40],
  ],
  mu: [
    [4, 'hp', 50],
    [8, 'def', 14],
    [12, 'hp', 180],
  ],
  ao: [
    [4, 'def', 10],
    [8, 'hp', 110],
    [12, 'def', 34],
  ],
  quan: [
    [4, 'hp', 40],
    [8, 'def', 12],
    [12, 'hp', 160],
  ],
  giay: [
    [4, 'eva', 14],
    [8, 'acc', 30],
    [12, 'eva', 30],
  ],
  nhan: [
    [4, 'atk', 7],
    [8, 'crit', 36],
    [12, 'atk', 26],
  ],
  ngoc: [
    [4, 'hp', 60],
    [8, 'mp', 50],
    [12, 'hp', 220],
  ],
  phap_bao: [
    [4, 'mp', 24],
    [8, 'atk', 14],
    [12, 'crit', 60],
  ],
};

export const MAX_ENHANCE_LEVEL = 12;

const ENHANCE_RATES = [100, 95, 90, 85, 75, 65, 55, 45, 40, 35, 30, 25];

const SAFE_ENHANCE_LEVELS = [4, 8];

/** Số lần đã hỏng ở đúng cấp này mà chưa ép qua. */
export const luckOf = (item: Item) => item.luck?.[item.enhanceLevel] ?? 0;

export const enhanceRate = (item: Item) =>
  Math.min(1, (ENHANCE_RATES[item.enhanceLevel] / 100) * (1 + 0.2 * luckOf(item)));

/** Giá ép ở từng cấp. Từ +9 giá nhảy hẳn lên: đó là chặng dành cho người đã theo game lâu. */
const ENHANCE_STONES = [1, 1, 2, 2, 3, 4, 5, 6, 15, 20, 26, 34];
const ENHANCE_GOLD_STEPS = [1, 2, 3, 4, 5, 6, 7, 8, 17, 22, 28, 33];
const ENHANCE_GOLD_BY_TIER = [15, 30, 45, 60, 80, 105, 135, 170];

export const enhanceCost = ({ enhanceLevel, tier }: Item) => ({
  stones: ENHANCE_STONES[enhanceLevel],
  gold: ENHANCE_GOLD_STEPS[enhanceLevel] * ENHANCE_GOLD_BY_TIER[tier],
});

/** Chuyển cấp rẻ hơn ép lại: chỉ trả ngần này phần linh tệ, không tốn tinh thạch và không sợ hỏng. */
const TRANSFER_GOLD_SHARE = 0.5;

/** Giá chuyển cấp từ món cũ sang món mới, tính theo bậc của món mới. */
export const transferCost = ({ enhanceLevel }: Pick<Item, 'enhanceLevel'>, { tier }: Pick<Item, 'tier'>) =>
  Math.round(
    ENHANCE_GOLD_STEPS.slice(0, enhanceLevel).reduce((sum, step) => sum + step, 0) *
      ENHANCE_GOLD_BY_TIER[tier] *
      TRANSFER_GOLD_SHARE,
  );

export function rollEnhancement(item: Item, rng: Rng): { ok: boolean; dropped: boolean } {
  const ok = rng.chance(enhanceRate(item));
  item.stonesSpent += enhanceCost(item).stones;
  if (ok) {
    if (item.luck) {
      delete item.luck[item.enhanceLevel];
      if (!Object.keys(item.luck).length) {
        delete item.luck;
      }
    }
    item.enhanceLevel++;
    return { ok, dropped: false };
  }
  (item.luck ??= {})[item.enhanceLevel] = luckOf(item) + 1;
  const dropped = item.enhanceLevel > 4 && !SAFE_ENHANCE_LEVELS.includes(item.enhanceLevel);
  if (dropped) {
    item.enhanceLevel--;
  } // may mắn của cấp vừa hỏng vẫn được nhớ, leo lại tới đó là dùng tiếp
  return { ok, dropped };
}

export const dismantleValue = (item: Item) =>
  1 + Math.floor(item.tier / 2) + item.quality * 2 + Math.floor(item.stonesSpent / 2);

/** Từ phẩm này trở lên là đồ quý: không dọn chung với đồ thừa, bỏ đi thì phải hỏi lại. */
export const PRECIOUS_QUALITY = 2;

export const isPrecious = (item: Item) => item.quality >= PRECIOUS_QUALITY || item.enhanceLevel > 0;

const SELL_VALUE_BY_TIER = [12, 30, 60, 100, 150, 220, 300, 400];

export const sellValue = (item: Item) => Math.round(SELL_VALUE_BY_TIER[item.tier] * (1 + item.quality * 0.8));

export function rollItem(rng: Rng, uid: number, slot: SlotId, tier: number, quality: number, classId: ClassId): Item {
  const keys: StatId[] = ['atk', 'hp', 'def', 'crit', 'acc', 'eva', 'mp'];
  const bonusStats: [StatId, number][] = [];
  for (let roll = 0; roll < QUALITIES[quality].bonusStatCount; roll++) {
    const key = keys.splice(rng.int(0, keys.length - 1), 1)[0];
    bonusStats.push([
      key,
      Math.max(1, Math.round(BONUS_STAT_BASE[key] * BONUS_STAT_TIER_MULTIPLIER[tier] * rng.range(0.75, 1.25))),
    ]);
  }
  return {
    uid,
    slot,
    tier,
    quality,
    enhanceLevel: 0,
    bonusStats,
    stonesSpent: 0,
    ...(slot === 'vu_khi' ? { classId } : {}),
  };
}

export function rollQuality(rng: Rng, rank: Rank, boss: boolean): number {
  if ((boss || rank === 2) && rng.chance(0.012)) return 4;
  const luck = rng.next() * (boss ? 0.3 : [1, 0.6, 0.38][rank]);
  return luck < 0.012 ? 3 : luck < 0.09 ? 2 : luck < 0.36 ? 1 : 0;
}

/** Bậc đồ rơi theo cấp quái. */
export const dropTierOf = (level: number) => TIER_LEVEL.filter(from => level >= from).length - 1;

/** Điểm ước lượng để so sánh hai món đồ. */
export function itemScore(item: Item): number {
  const weights: Record<StatId, number> = { atk: 6, hp: 0.8, mp: 0.4, def: 5, crit: 1.6, acc: 0.5, eva: 1.5 };
  let score = 0;
  for (const [stat, value] of [...itemStats(item), ...item.bonusStats]) {
    score += weights[stat] * value;
  }
  for (const [at, stat, value] of AWAKENED_STATS[item.slot]) {
    if (item.enhanceLevel >= at) {
      score += weights[stat] * value;
    }
  }
  return Math.round(score);
}
