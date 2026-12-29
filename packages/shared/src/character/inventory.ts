/** Túi đồ: mặc, tháo, rèn, phân giải, mua bán. */
import { TIER_LEVEL } from '../content/items';
import type { Rng } from '../core/rng';
import { SLOTS } from '../core/types';
import type { Character, Item, SlotId } from '../core/types';
import {
  dismantleValue,
  enhanceCost,
  isPrecious,
  itemScore,
  MAX_ENHANCE_LEVEL,
  PRECIOUS_QUALITY,
  rollEnhancement,
  sellValue,
  transferCost,
} from './items';
import { clampVitals } from './stats';

export const BAG_SIZE = 40;
export const STORAGE_SIZE = 40;
/** Thưởng nhiệm vụ vẫn vào túi đã đầy, nên có lúc trong túi nhiều hơn số ô. */
export const isBagFull = ({ bag }: Pick<Character, 'bag'>) => bag.length >= BAG_SIZE;

export const POTION_PRICE = { hpPotions: 25, mpPotions: 20 };

export const POTION_CAP = 30;

export const canWear = (character: Character, item: Item) =>
  character.level >= TIER_LEVEL[item.tier] && (!item.classId || item.classId === character.classId);

export function equipItem(character: Character, uid: number): boolean {
  const bagIndex = character.bag.findIndex(item => item.uid === uid);
  const chosen = character.bag[bagIndex];
  if (!chosen || !canWear(character, chosen)) return false;
  const old = character.equipment[chosen.slot];
  character.equipment[chosen.slot] = chosen;
  if (old) {
    character.bag[bagIndex] = old;
  } else {
    character.bag.splice(bagIndex, 1);
  }
  clampVitals(character);
  return true;
}

export function unequipItem(character: Character, slot: SlotId): boolean {
  const item = character.equipment[slot];
  if (!item || isBagFull(character)) return false;
  delete character.equipment[slot];
  character.bag.push(item);
  clampVitals(character);
  return true;
}

export const isBetter = (character: Character, item: Item) =>
  canWear(character, item) &&
  (!character.equipment[item.slot] || itemScore(item) > itemScore(character.equipment[item.slot]!));

export function equipBestItems(character: Character): number {
  let changed = 0;
  for (const slot of SLOTS) {
    const best = character.bag
      .filter(item => item.slot === slot && isBetter(character, item))
      .sort((a, b) => itemScore(b) - itemScore(a))[0];
    if (best && equipItem(character, best.uid)) {
      changed++;
    }
  }
  return changed;
}

export function findItem(character: Character, uid: number): Item | undefined {
  return (
    character.bag.find(item => item.uid === uid) ??
    SLOTS.map(slot => character.equipment[slot]).find(item => item?.uid === uid)
  );
}

export function enhanceItem(character: Character, uid: number, rng: Rng): { ok: boolean; dropped: boolean } | string {
  const item = findItem(character, uid);
  if (!item) return 'Không tìm thấy vật phẩm';
  if (item.enhanceLevel >= MAX_ENHANCE_LEVEL) return 'Đã đạt cấp tối đa';
  const cost = enhanceCost(item);
  if (character.stones < cost.stones) return 'Thiếu tinh thạch';
  if (character.gold < cost.gold) return 'Thiếu linh tệ';
  character.stones -= cost.stones;
  character.gold -= cost.gold;
  const outcome = rollEnhancement(item, rng);
  clampVitals(character);
  return outcome;
}

/** Món cũ này trao cấp cho món mới kia được không: cùng ô, cao cấp hơn, và món mới không kém bậc. */
const canTransfer = (from: Item, to: Item) =>
  from.uid !== to.uid && from.slot === to.slot && from.enhanceLevel > to.enhanceLevel && to.tier >= from.tier;

/** Món đáng lấy cấp nhất để trao cho `to`, trong đồ đang mặc và trong túi. */
export function transferSource({ equipment, bag }: Character, to: Item): Item | undefined {
  const worn = equipment[to.slot];
  return [...(worn ? [worn] : []), ...bag]
    .filter(item => canTransfer(item, to))
    .sort((a, b) => b.enhanceLevel - a.enhanceLevel)[0];
}

/** Dời cả cấp, may mắn và tinh thạch đã đổ vào món cũ sang món mới. Trả về lý do nếu chưa được. */
export function transferEnhancement(character: Character, fromUid: number, toUid: number): string | null {
  const from = findItem(character, fromUid);
  const to = findItem(character, toUid);
  if (!from || !to) return 'Không tìm thấy vật phẩm';
  if (!canTransfer(from, to)) return 'Hai món này không chuyển cấp cho nhau được';
  const gold = transferCost(from, to);
  if (character.gold < gold) return 'Thiếu linh tệ';
  character.gold -= gold;
  to.enhanceLevel = from.enhanceLevel;
  to.stonesSpent += from.stonesSpent;
  from.enhanceLevel = 0;
  from.stonesSpent = 0;
  if (from.luck) {
    to.luck = from.luck;
    delete from.luck;
  }
  clampVitals(character);
  return null;
}

/** Khóa hoặc mở khóa một món, đang mặc hay trong túi đều được. */
export function setItemLock(character: Character, uid: number, isLocked: boolean): boolean {
  const item = findItem(character, uid);
  if (!item) return false;
  if (isLocked) {
    item.locked = true;
  } else {
    delete item.locked;
  }
  return true;
}

function moveItem(from: Item[], to: Item[], capacity: number, uid: number): boolean {
  const index = from.findIndex(item => item.uid === uid);
  if (index < 0 || to.length >= capacity) return false;
  to.push(...from.splice(index, 1));
  return true;
}
/** Cất một món từ túi vào kho. Đồ trong kho không bị dọn, bán hay mặc. */
export const storeItem = ({ bag, storage }: Character, uid: number) => moveItem(bag, storage, STORAGE_SIZE, uid);
export const takeOutItem = ({ bag, storage }: Character, uid: number) => moveItem(storage, bag, BAG_SIZE, uid);

/** Lấy hẳn một món ra khỏi túi để bán hoặc phân giải. Đồ đã khóa thì không lấy được. */
function takeFromBag(character: Character, uid: number): Item | null {
  const bagIndex = character.bag.findIndex(item => item.uid === uid && !item.locked);
  return bagIndex < 0 ? null : character.bag.splice(bagIndex, 1)[0];
}

export function dismantleItem(character: Character, uid: number): number {
  const item = takeFromBag(character, uid);
  if (!item) return 0;
  const stones = dismantleValue(item);
  character.stones += stones;
  return stones;
}

export function sellItem(character: Character, uid: number): number {
  const item = takeFromBag(character, uid);
  if (!item) return 0;
  const price = sellValue(item);
  character.gold += price;
  return price;
}

/** Đồ thừa trong túi: không khóa, chưa cường hóa, kém hơn món đang mặc, phẩm Phàm hoặc Linh. */
export const junkItems = (character: Character) =>
  character.bag.filter(item => !isPrecious(item) && isOutclassed(character, item));
/** Như đồ thừa nhưng phẩm Huyền. Chỉ dọn khi người chơi bảo. */
export const rareJunkItems = (character: Character) =>
  character.bag.filter(
    item => item.quality === PRECIOUS_QUALITY && !item.enhanceLevel && isOutclassed(character, item),
  );
function isOutclassed({ equipment }: Character, item: Item) {
  const worn = equipment[item.slot];
  return !item.locked && !!worn && itemScore(item) <= itemScore(worn);
}

export function dismantleJunk(character: Character, includeRare = false): { count: number; stones: number } {
  const items = [...junkItems(character), ...(includeRare ? rareJunkItems(character) : [])];
  const stones = items.reduce((total, { uid }) => total + dismantleItem(character, uid), 0);
  return { count: items.length, stones };
}

export function buyPotion(character: Character, potion: 'hpPotions' | 'mpPotions', count: number): boolean {
  count = Math.min(count, POTION_CAP - character[potion], Math.floor(character.gold / POTION_PRICE[potion]));
  if (count <= 0) return false;
  character.gold -= POTION_PRICE[potion] * count;
  character[potion] += count;
  return true;
}
