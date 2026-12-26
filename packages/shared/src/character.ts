import { CLASSES, MAX_SKILL, TIER_LEVEL } from './content/defs';
import { LEVEL_CAP, computeStats, dismantleValue, enhance, enhanceCost, expNeed, itemScore, MAX_PLUS, rollItem, sellValue } from './formulas';
import type { Rng } from './rng';
import type { Character, ClassId, Element, Item, PotKey, Slot } from './types';
import { SLOTS } from './types';

export const BAG_SIZE = 40;
export const PRICE = { hpPot: 25, mpPot: 20 };
export const POTION_CAP = 30;
/** Đồng hồ thực, tách riêng để kiểm thử thay được. */
export const clock = { now: () => Date.now() };
/** Ngày tính theo giờ Việt Nam, đổi lúc nửa đêm. */
export const today = () => Math.floor((clock.now() + 7 * 3600e3) / 864e5);
export const DUNGEON_TURNS = 2;
export const dungeonLeft = (c: Character) => (c.daily.day === today() ? Math.max(0, DUNGEON_TURNS - c.daily.dungeon) : DUNGEON_TURNS);
export function useDungeonTurn(c: Character) { const d = today(); if (c.daily.day !== d) c.daily = { day: d, dungeon: 0 }; c.daily.dungeon++; }

/** Bổ sung những trường mới cho nhân vật lưu từ bản cũ. */
export function upgrade(c: Character): Character {
  const n = CLASSES[c.cls].skills.length; while (c.skills.length < n) c.skills.push(0);
  for (const i of [...c.bag, ...SLOTS.map(s => c.equip[s])]) if (i && 'fails' in i) { const n = i.fails as number; delete i.fails; if (n > 0) i.luck ??= { [i.plus]: n }; } // bản cũ chỉ nhớ một con số chung
  c.daily ??= { day: 0, dungeon: 0 }; c.clears ??= 0; c.leads ??= 0;
  return c;
}

export function createCharacter(name: string, cls: ClassId, root: Element, rng: Rng): Character {
  const c: Character = {
    v: 1, name, cls, root, level: 1, exp: 0, hp: 1, mp: 1,
    pot: { can: 5, linh: 5, the: 5, than: 5 }, free: 0, skillPts: 0, skills: CLASSES[cls].skills.map(() => 0),
    gold: 0, stones: 0, hpPot: 3, mpPot: 2, equip: {}, bag: [], nextUid: 1,
    quest: { i: 0, state: 'offer', step: 0, count: 0, used: [] },
    doubleJump: false, canFly: false, realm: 0, secrets: [], seen: ['thanh_van'], bounty: null, bounties: 0, tribWait: 0, daily: { day: 0, dungeon: 0 }, clears: 0, leads: 0,
    map: 'thanh_van', x: 8, y: 22, playTime: 0, kills: 0, deaths: 0,
  };
  c.bag.push(rollItem(rng, c.nextUid++, 'vu_khi', 0, 0, cls), rollItem(rng, c.nextUid++, 'ao', 0, 0, cls));
  const s = computeStats(c); c.hp = s.hp; c.mp = s.mp;
  return c;
}

/** Đang chờ đột phá: không tích thêm exp cho tới khi vượt thiên kiếp. */
export const atBarrier = (c: Character) => c.level === 10 && c.realm === 0;
export const isPerfect = (c: Character) => atBarrier(c) && c.exp >= expNeed(10);

/** Trả về số cấp vừa lên. */
export function gainExp(c: Character, n: number): number {
  let ups = 0;
  c.exp += Math.round(n);
  while (c.exp >= expNeed(c.level)) {
    if (atBarrier(c) || c.level >= LEVEL_CAP) { c.exp = expNeed(c.level); break; }
    c.exp -= expNeed(c.level); levelUp(c); ups++;
  }
  return ups;
}
export function levelUp(c: Character) {
  c.level++; c.free += 10; c.skillPts++;
  const s = computeStats(c); c.hp = s.hp; c.mp = s.mp;
}
export function breakthrough(c: Character) {
  c.realm = 1; c.exp = 0; levelUp(c);
  const s = computeStats(c); c.hp = s.hp; c.mp = s.mp;
}

export function allocate(c: Character, k: PotKey, n: number): boolean {
  n = Math.min(n, c.free);
  if (n <= 0) return false;
  c.pot[k] += n; c.free -= n;
  return true;
}
export const allocated = (c: Character) => c.pot.can + c.pot.linh + c.pot.the + c.pot.than - 20;

export function canLearn(c: Character, i: number): string | null {
  const d = CLASSES[c.cls].skills[i]; if (!d) return 'Chưa có chiêu này';
  if (c.level < d.level) return `Mở ở cấp ${d.level}`;
  if (c.skills[i] >= MAX_SKILL) return 'Đã viên mãn';
  if (c.skillPts <= 0) return 'Thiếu điểm kỹ năng';
  return null;
}
export function learn(c: Character, i: number): boolean {
  if (canLearn(c, i)) return false;
  c.skills[i]++; c.skillPts--;
  return true;
}

export const canWear = (c: Character, i: Item) => c.level >= TIER_LEVEL[i.tier] && (!i.cls || i.cls === c.cls);
export function equip(c: Character, uid: number): boolean {
  const k = c.bag.findIndex(i => i.uid === uid), it = c.bag[k];
  if (!it || !canWear(c, it)) return false;
  const old = c.equip[it.slot];
  c.equip[it.slot] = it;
  if (old) c.bag[k] = old; else c.bag.splice(k, 1);
  clampVitals(c);
  return true;
}
export function unequip(c: Character, slot: Slot): boolean {
  const it = c.equip[slot];
  if (!it || c.bag.length >= BAG_SIZE) return false;
  delete c.equip[slot]; c.bag.push(it); clampVitals(c);
  return true;
}
function clampVitals(c: Character) { const s = computeStats(c); c.hp = Math.min(c.hp, s.hp); c.mp = Math.min(c.mp, s.mp); }
export const isBetter = (c: Character, i: Item) => canWear(c, i) && (!c.equip[i.slot] || itemScore(i) > itemScore(c.equip[i.slot]!));
export function equipBest(c: Character): number {
  let n = 0;
  for (const slot of SLOTS) {
    const best = c.bag.filter(i => i.slot === slot && isBetter(c, i)).sort((a, b) => itemScore(b) - itemScore(a))[0];
    if (best && equip(c, best.uid)) n++;
  }
  return n;
}

export function findItem(c: Character, uid: number): Item | undefined {
  return c.bag.find(i => i.uid === uid) ?? SLOTS.map(s => c.equip[s]).find(i => i?.uid === uid);
}
export function tryEnhance(c: Character, uid: number, rng: Rng): { ok: boolean; dropped: boolean } | string {
  const i = findItem(c, uid);
  if (!i) return 'Không tìm thấy vật phẩm';
  if (i.plus >= MAX_PLUS) return 'Đã đạt cấp tối đa';
  const cost = enhanceCost(i);
  if (c.stones < cost.stones) return 'Thiếu linh tinh';
  if (c.gold < cost.gold) return 'Thiếu linh tệ';
  c.stones -= cost.stones; c.gold -= cost.gold;
  const r = enhance(i, rng);
  clampVitals(c);
  return r;
}
function removeBag(c: Character, uid: number): Item | null {
  const k = c.bag.findIndex(i => i.uid === uid);
  return k < 0 ? null : c.bag.splice(k, 1)[0];
}
export function dismantle(c: Character, uid: number): number {
  const i = removeBag(c, uid); if (!i) return 0;
  const v = dismantleValue(i); c.stones += v; return v;
}
export function sell(c: Character, uid: number): number {
  const i = removeBag(c, uid); if (!i) return 0;
  const v = sellValue(i); c.gold += v; return v;
}
/** Phân giải mọi đồ Phàm và Linh kém hơn đồ đang mặc. */
export function dismantleJunk(c: Character): { n: number; stones: number } {
  let n = 0, stones = 0;
  for (const i of [...c.bag]) {
    if (i.quality > 1 || i.plus > 0 || !c.equip[i.slot] || itemScore(i) > itemScore(c.equip[i.slot]!)) continue;
    stones += dismantle(c, i.uid); n++;
  }
  return { n, stones };
}
export function buyPotion(c: Character, k: 'hpPot' | 'mpPot', n: number): boolean {
  n = Math.min(n, POTION_CAP - c[k], Math.floor(c.gold / PRICE[k]));
  if (n <= 0) return false;
  c.gold -= PRICE[k] * n; c[k] += n;
  return true;
}
