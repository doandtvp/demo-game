import { CLASSES, ELEMENTS, MOBS, POTS, QUALITIES, SLOT_INFO } from './content/defs';
import type { Rng } from './rng';
import type { Character, Element, Item, MobId, PotKey, Rank, Slot, StatKey } from './types';
import { SLOTS } from './types';

export const LEVEL_CAP = 20;
export const REALMS = ['Luyện Khí', 'Trúc Cơ'];
export function realmName(level: number): string {
  return level <= 10 ? `Luyện Khí tầng ${level}` : `Trúc Cơ tầng ${level - 10}`;
}

export const mobExp = (l: number) => Math.round(9 + 4 * l + 0.6 * l * l);
/** Số quái cùng cấp cần hạ để lên cấp nếu không làm nhiệm vụ. */
export const killsPerLevel = (l: number) => 18 * Math.pow(1.19, l - 1);
/** Những cấp đầu lên nhanh cho đỡ nản, từ cấp 3 trở đi phải cày thật. */
const GRIND = (l: number) => 1 + 0.45 * Math.min(1, Math.max(0, (l - 1) / 4));
export const expNeed = (l: number) => Math.round(mobExp(l) * killsPerLevel(l) * GRIND(l));
/** Đánh quái thấp cấp hơn nhiều thì exp giảm dần, để người chơi tiến sang vùng mới. */
export function expScale(player: number, mob: number): number {
  const d = player - mob;
  return d <= 2 ? 1 : d === 3 ? 0.7 : d === 4 ? 0.4 : 0.12;
}

export interface MobStats { hp: number; atk: number; def: number; acc: number; eva: number; exp: number }
/** Quái cứng và đau dần lên trong bảy cấp đầu, để người mới còn kịp làm quen. */
const TOUGH = (l: number, k: number) => 1 + k * Math.min(1, (l - 1) / 7);
const RANKS = [{ hp: 1, atk: 1, def: 1, exp: 1 }, { hp: 4.4, atk: 1.45, def: 1, exp: 5 }, { hp: 20, atk: 1.6, def: 1.2, exp: 18 }];
/** Thủ lĩnh con nào cũng phải ra dáng thủ lĩnh: kéo chỉ số của loài mỏng và loài dày lại gần nhau. Vùng đầu đánh nhẹ tay hơn. */
const even = (v: number, k: number) => 1.1 + (v - 1) * k, SOFT = (l: number) => 0.68 + 0.32 * Math.min(1, l / 10);
/** level: bí cảnh nâng quái theo cấp người vào. scale: thêm máu khi đi đông. */
export function mobStats(id: MobId, rank: Rank = 0, level = MOBS[id].level, scale = 1): MobStats {
  const o = MOBS[id], l = level, e = RANKS[rank], d = rank === 2 ? { ...o, hp: even(o.hp, 0.4), def: even(o.def, 0.4), atk: SOFT(l) * (1 + (o.atk - 1) * 0.5) } : o;
  return {
    hp: Math.round((52 + 40 * l + 5.2 * l * l) * TOUGH(l, 0.38) * d.hp * e.hp * scale),
    atk: (9 + 7 * l + 0.45 * l * l) * TOUGH(l, 0.22) * d.atk * e.atk,
    def: (4 + 5 * l) * d.def * e.def,
    acc: 60 + 9 * l, eva: 4 + l,
    exp: Math.round(mobExp(l) * e.exp * (d.boss ? 22 : id === 'moc_nhan' ? 0.25 : 1)),
  };
}

export type Stats = Record<StatKey, number>;
const SUB_BASE: Record<StatKey, number> = { atk: 3, hp: 16, mp: 9, def: 3, crit: 7, acc: 7, eva: 5 };
const TIER_MUL = [1, 2.1, 3.4, 5, 6.9, 9.2];

export function itemStats(i: Item): [StatKey, number][] {
  const mul = QUALITIES[i.quality].mul * (1 + 0.1 * i.plus);
  const out: [StatKey, number][] = SLOT_INFO[i.slot].main.map(([k, v]) => [k, Math.round(v[i.tier] * mul)]);
  return out;
}
/** Dòng ẩn thức tỉnh ở các mốc cường hóa. */
export const HIDDEN: Record<Slot, [number, StatKey, number][]> = {
  vu_khi: [[4, 'crit', 40], [8, 'atk', 16], [12, 'atk', 40]], mu: [[4, 'hp', 50], [8, 'def', 14], [12, 'hp', 180]], ao: [[4, 'def', 10], [8, 'hp', 110], [12, 'def', 34]],
  quan: [[4, 'hp', 40], [8, 'def', 12], [12, 'hp', 160]], giay: [[4, 'eva', 14], [8, 'acc', 30], [12, 'eva', 30]], nhan: [[4, 'atk', 7], [8, 'crit', 36], [12, 'atk', 26]],
  ngoc: [[4, 'hp', 60], [8, 'mp', 50], [12, 'hp', 220]], phap_bao: [[4, 'mp', 24], [8, 'atk', 14], [12, 'crit', 60]],
};
export function computeStats(c: Character): Stats {
  const p = c.pot, main = CLASSES[c.cls].main;
  const s: Stats = {
    atk: 6 + 2 * p[main], hp: 110 + 15 * (c.level - 1) + 9 * p.the + (c.realm ? 80 : 0), mp: 58 + 5 * (c.level - 1) + 4 * p.linh,
    def: 2 * c.level, crit: 12 + 1.2 * p.than, acc: 60 + 7 * c.level + 2.5 * p.than, eva: 4 + 1.6 * p.than,
  };
  for (const slot of SLOTS) {
    const i = c.equip[slot];
    if (!i) continue;
    for (const [k, v] of itemStats(i)) s[k] += v;
    for (const [k, v] of i.subs) s[k] += v;
    for (const [at, k, v] of HIDDEN[slot]) if (i.plus >= at) s[k] += v;
  }
  // tâm pháp bị động nhân lên sau cùng
  CLASSES[c.cls].skills.forEach((d, i) => { const lv = c.skills[i]; if (d.pas && lv) for (const [k, [flat, pct]] of Object.entries(d.pas) as [StatKey, [number, number]][]) s[k] = (s[k] + flat * lv) * (1 + pct * lv); });
  for (const k of Object.keys(s) as StatKey[]) s[k] = Math.round(s[k]);
  return s;
}

export const reduction = (def: number, attackerLevel: number) => Math.min(0.75, def / (def + 100 + 20 * attackerLevel));
export const critRate = (crit: number) => Math.min(0.6, crit / (crit + 300));
export const dodgeRate = (eva: number, acc: number) => Math.min(0.4, eva / (eva + acc + 100));
export const elementMul = (a: Element, d: Element) => (ELEMENTS[a].beats === d ? 1.15 : 1);

/** Chiến lực: chỉ để người chơi thấy mình mạnh lên, không dùng trong tính toán. */
export function power(c: Character): number {
  const s = computeStats(c);
  return Math.round(s.atk * 6 * (1 + critRate(s.crit) * 0.5) + s.hp * 0.8 + s.def * 5 + s.mp * 0.4 + s.eva * 1.5 + s.acc * 0.5
    + c.skills.reduce((a, b) => a + b * 25, 0));
}

// ---------- Cường hóa ----------
export const MAX_PLUS = 12;
const RATES = [100, 95, 90, 85, 75, 65, 55, 45, 40, 35, 30, 25];
const SAFE = [4, 8];
/** Số lần đã hỏng ở đúng cấp này mà chưa ép qua. */
export const luckOf = (i: Item) => i.luck?.[i.plus] ?? 0;
export const enhanceRate = (i: Item) => Math.min(1, (RATES[i.plus] / 100) * (1 + 0.2 * luckOf(i)));
export const enhanceCost = (i: Item) => ({ stones: [1, 1, 2, 2, 3, 4, 5, 6, 8, 10, 12, 15][i.plus], gold: (i.plus + 1) * [15, 30, 45, 60, 80, 105][i.tier] });
export function enhance(i: Item, rng: Rng): { ok: boolean; dropped: boolean } {
  const ok = rng.chance(enhanceRate(i));
  i.spent += enhanceCost(i).stones;
  if (ok) { if (i.luck) { delete i.luck[i.plus]; if (!Object.keys(i.luck).length) delete i.luck; } i.plus++; return { ok, dropped: false }; }
  (i.luck ??= {})[i.plus] = luckOf(i) + 1;
  const dropped = i.plus > 4 && !SAFE.includes(i.plus);
  if (dropped) i.plus--; // may mắn của cấp vừa hỏng vẫn được nhớ, leo lại tới đó là dùng tiếp
  return { ok, dropped };
}
export const dismantleValue = (i: Item) => 1 + i.tier + i.quality * 2 + Math.floor(i.spent / 2);
export const sellValue = (i: Item) => Math.round([12, 30, 60, 100, 150, 220][i.tier] * (1 + i.quality * 0.8));

export function rollItem(rng: Rng, uid: number, slot: Slot, tier: number, quality: number, cls: Character['cls']): Item {
  const keys: StatKey[] = ['atk', 'hp', 'def', 'crit', 'acc', 'eva', 'mp'];
  const subs: [StatKey, number][] = [];
  for (let k = 0; k < QUALITIES[quality].subs; k++) {
    const key = keys.splice(rng.int(0, keys.length - 1), 1)[0];
    subs.push([key, Math.max(1, Math.round(SUB_BASE[key] * TIER_MUL[tier] * rng.range(0.75, 1.25)))]);
  }
  return { uid, slot, tier, quality, plus: 0, subs, spent: 0, ...(slot === 'vu_khi' ? { cls } : {}) };
}
export function rollQuality(rng: Rng, rank: Rank, boss: boolean): number {
  if ((boss || rank === 2) && rng.chance(0.012)) return 4;
  const r = rng.next() * (boss ? 0.3 : [1, 0.6, 0.38][rank]);
  return r < 0.012 ? 3 : r < 0.09 ? 2 : r < 0.36 ? 1 : 0;
}
/** Bậc đồ rơi theo cấp quái. */
export const tierOf = (l: number) => (l >= 17 ? 5 : l >= 13 ? 4 : l >= 10 ? 3 : l >= 7 ? 2 : l >= 4 ? 1 : 0);
/** Điểm ước lượng để so sánh hai món đồ. */
export function itemScore(i: Item): number {
  const w: Record<StatKey, number> = { atk: 6, hp: 0.8, mp: 0.4, def: 5, crit: 1.6, acc: 0.5, eva: 1.5 };
  let t = 0;
  for (const [k, v] of [...itemStats(i), ...i.subs]) t += w[k] * v;
  for (const [at, k, v] of HIDDEN[i.slot]) if (i.plus >= at) t += w[k] * v;
  return Math.round(t);
}
export const potKeys = Object.keys(POTS) as PotKey[];
