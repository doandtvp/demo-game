/** Phần thưởng khi hạ quái: exp, tiến độ, đồ rơi và việc nhặt đồ. */
import { gainExp } from '../character/character';
import { isBagFull, POTION_CAP } from '../character/inventory';
import { dropTierOf, rollItem, rollQuality } from '../character/items';
import { expScale } from '../character/progression';
import { makeBody, moveBody } from '../core/physics';
import { SLOTS } from '../core/types';
import type { Character, Item } from '../core/types';
import type { Drop, Mob } from '../world/entities';
import { isWithin } from '../world/terrain';
import type { Game } from './game';

/** Phần của người chơi khi một con quái ngã: expShare là tỉ lệ exp, credited là có được tính tiến độ hay không. */
export function onKill(player: Game, mob: Mob, expShare: number, credited: boolean) {
  const { character } = player;
  if (credited && mob.type !== 'moc_nhan') {
    character.kills++;
    character.leaderKills += mob.rank === 2 ? 1 : 0;
  }
  giveExp(player, mob.stats.exp * expShare * expScale(character.level, mob.level));
  if (!credited) return;
  player.advanceQuest({ type: 'kill', mob: mob.type, rank: mob.rank });
  advanceBounty(player, mob);
}

function advanceBounty(player: Game, mob: Mob) {
  const { character } = player;
  const { bounty } = character;
  if (!bounty || bounty.mob !== mob.type || (bounty.leader && mob.rank !== 2)) return;
  bounty.killed++;
  if (bounty.killed < bounty.count) return;
  character.bounty = null;
  character.bountiesDone++;
  character.gold += bounty.gold;
  character.stones += bounty.stones;
  player.emit({ type: 'bounty', bounty });
  giveExp(player, bounty.exp);
}

export function giveExp(player: Game, amount: number) {
  amount = Math.round(amount);
  if (amount <= 0) return;
  const levelUps = gainExp(player.character, amount);
  player.emit({ type: 'exp', amount });
  if (levelUps) {
    player.refreshStats();
    player.emit({ type: 'level', level: player.character.level });
  }
  player.advanceQuest({ type: 'check' });
}

/**
 * Quái thường rơi theo may rủi, tinh anh, thủ lĩnh và trùm thì chắc chắn có tiền, tinh thạch và đồ.
 * scale: phần thưởng còn lại khi đã hạ con này nhiều lần trong ngày.
 */
export function dropLoot(player: Game, mob: Mob, scale = 1) {
  const { rng, character } = player;
  const { level, rank } = mob;
  const boss = !!mob.def.boss;
  const guaranteed = boss || rank > 0;
  const drop = (kind: Drop['kind'], amount: number, item?: Item) => {
    const body = makeBody(mob.body.x, mob.body.y - 8, 6, 6);
    body.vx = rng.range(-70, 70);
    body.vy = rng.range(-220, -140);
    player.drops.push({ id: player.nextDropId++, kind, amount, item, body, age: 0 });
  };
  if (guaranteed || rng.chance(0.7)) {
    const multiplier = boss ? 15 : [1, 5, 10][rank];
    drop('gold', Math.round((10 + 1.6 * level) * rng.range(0.8, 1.3) * multiplier * scale));
  }
  if (guaranteed || rng.chance(0.06)) {
    const amount = boss ? 10 + Math.floor(level / 5) : [1, 2 + Math.floor(level / 9), 6 + Math.floor(level / 3)][rank];
    drop('stone', Math.max(1, Math.round(amount * scale)));
  }
  if (rng.chance(rank ? 0.6 : 0.06)) {
    drop('hp', rank === 2 ? 3 : 1);
  }
  if (rng.chance(rank ? 0.5 : 0.045)) {
    drop('mp', rank === 2 ? 3 : 1);
  }
  const tier = lootTier(mob);
  const itemCount = boss ? 3 : rank === 2 ? 2 : 1;
  for (let i = 0; i < itemCount; i++) {
    if (guaranteed ? scale === 1 || rng.chance(scale) : rng.chance(0.08)) {
      const uid = character.nextUid++;
      const slot = rng.pick(SLOTS);
      drop('item', 1, rollItem(rng, uid, slot, tier, rollQuality(rng, rank, boss), character.classId));
    }
  }
}

function lootTier(mob: Mob) {
  if (mob.type === 'lang_vuong') return 2;
  return dropTierOf(mob.def.boss || mob.rank < 2 ? mob.level : mob.def.level);
}

/** Đồ rơi ra phải nằm đất một lát rồi mới bị hút về phía người chơi. */
const PICKUP_DELAY = 0.45;
const PICKUP_RANGE = 60;
/** Báo túi đầy từ xa hơn tầm hút một chút, để thấy trước khi đi qua mất. */
const LEFT_LOOT_RANGE = 120;
const DROP_LIFETIME = 60;

const hasRoomFor = (character: Character, { kind }: Drop) => kind !== 'item' || !isBagFull(character);

/** Có món đồ ngay trong tầm hút mà túi hết chỗ, để lâu nó sẽ biến mất. */
export const isLeavingLoot = ({ character, drops, motion }: Game) =>
  drops.some(drop => !hasRoomFor(character, drop) && isWithin(drop.body, motion, LEFT_LOOT_RANGE, LEFT_LOOT_RANGE));

export function tickDrops(player: Game, dt: number) {
  const { motion, character } = player;
  if (!player.drops.length) return;
  player.drops = player.drops.filter(drop => {
    drop.age += dt;
    const canPickUp =
      drop.age > PICKUP_DELAY &&
      player.deadTimer <= 0 &&
      isWithin(drop.body, motion, PICKUP_RANGE, PICKUP_RANGE) &&
      hasRoomFor(character, drop);
    if (canPickUp) {
      if (pullToward(drop, motion.x, motion.y - 12, dt)) {
        collect(player, drop);
        return false;
      }
    } else {
      drop.body.vy = Math.min(300, drop.body.vy + 700 * dt);
      if (drop.body.onGround) {
        drop.body.vx = 0;
      }
      moveBody(player.map.tiles, drop.body, dt);
    }
    return drop.age < DROP_LIFETIME;
  });
}

/** Hút món đồ về một điểm. Trả về true khi đã tới nơi. */
function pullToward({ body }: Drop, x: number, y: number, dt: number): boolean {
  const dx = x - body.x;
  const dy = y - body.y;
  const distance = Math.hypot(dx, dy) || 1;
  const step = Math.min(distance / dt, 260) * dt;
  body.x += (dx / distance) * step;
  body.y += (dy / distance) * step;
  return distance < 12;
}

function collect(player: Game, { kind, amount, item }: Drop) {
  const { character } = player;
  switch (kind) {
    case 'gold':
      character.gold += amount;
      break;
    case 'stone':
      character.stones += amount;
      break;
    case 'hp':
      character.hpPotions = Math.min(POTION_CAP, character.hpPotions + amount);
      break;
    case 'mp':
      character.mpPotions = Math.min(POTION_CAP, character.mpPotions + amount);
      break;
    case 'item':
      character.bag.push(item!);
  }
  player.emit({ type: 'loot', kind, amount, item });
}
