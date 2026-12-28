import {
  buyPotion,
  dismantleItem,
  dismantleJunk,
  sellItem,
  setItemLock,
  storeItem,
  takeOutItem,
} from '../character/inventory';
import { ATTRIBUTE_IDS } from '../character/stats';
import { SKILL_SLOT_COUNT } from '../content/classes/class-types';
import { CLASSES } from '../content/classes/classes';
import { DUNGEON_IDS, DUNGEONS } from '../content/dungeons';
import { MAPS } from '../content/maps/maps';
import { NPC_IDS, SMITHS } from '../content/npcs/npcs';
import { TILE } from '../core/physics';
import { SLOTS } from '../core/types';
import type { AttributeId, DungeonId, MapId, NpcId, SlotId } from '../core/types';
import { bountyOffers } from '../quests/bounties';
import { potionSellers, visibleNpcs } from '../quests/quest-progress';
import {
  acceptBounty,
  allocate,
  confirmTalk,
  enhance,
  equip,
  equipBest,
  learn,
  resetPoints,
  transfer,
  unequip,
} from './character-actions';
import type { Game } from './game';
import { openDungeon, travel } from './travel';
import { startTribulation } from './tribulation';

export type EnhanceResult = { ok: boolean; dropped: boolean } | string;
/** Mọi thao tác trên bảng giao diện. Chơi một mình gọi thẳng, chơi mạng thì gửi lên máy chủ. */
export interface Commands {
  talk: [[npc: NpcId], { action: 'accept' | 'turnin' | 'talk' | null }];
  bounty: [[index: number], boolean];
  allocate: [[attribute: AttributeId, points: number], boolean];
  autoAllocate: [[], boolean];
  learn: [[skill: number], boolean];
  resetPoints: [[kind: 'attributes' | 'skills'], boolean];
  equip: [[uid: number], boolean];
  unequip: [[slot: SlotId], boolean];
  equipBest: [[], number];
  enhance: [[uid: number], EnhanceResult];
  /** Chuyển cấp cường hóa sang món mới cùng ô. Trả về lý do nếu chưa được. */
  transfer: [[fromUid: number, toUid: number], string | null];
  lock: [[uid: number, isLocked: boolean], boolean];
  dismantle: [[uid: number], number];
  junk: [[includeRare: boolean], { count: number; stones: number }];
  sell: [[uid: number], number];
  store: [[uid: number], boolean];
  takeOut: [[uid: number], boolean];
  buy: [[potion: 'hpPotions' | 'mpPotions', count: number], boolean];
  travel: [[map: MapId], string | null];
  tribulation: [[], string | null];
  dungeon: [[map: DungeonId], string | null];
}
export type CommandName = keyof Commands;
export class InvalidCommandError extends Error {}

const requireInteger = (value: unknown, min: number, max: number): number => {
  const isValid = Number.isInteger(value) && (value as number) >= min && (value as number) <= max;
  if (!isValid) throw new InvalidCommandError('số không hợp lệ');
  return value as number;
};
const requireOneOf = <T extends string>(value: unknown, allowed: readonly T[]): T => {
  if (!allowed.includes(value as T)) throw new InvalidCommandError('giá trị không hợp lệ');
  return value as T;
};
const MAX_ITEM_UID = 1e9;
const requireItemUid = (value: unknown) => requireInteger(value, 1, MAX_ITEM_UID);

// Chơi một mình thì giao diện đã tự kiểm tra khoảng cách; máy chủ phải kiểm lại.
const isBeside = (game: Game, x: number, y: number) =>
  Math.abs(game.motion.x - x * TILE - 8) < 90 && Math.abs(game.motion.y - y * TILE) < 60;
function requireNpcNearby(game: Game, ...ids: NpcId[]) {
  if (!game.host) return;
  const isNear = visibleNpcs(game.character, game.map).some(
    npc => ids.includes(npc.id) && isBeside(game, npc.x, npc.y),
  );
  if (!isNear) throw new InvalidCommandError('ở quá xa');
}
function requirePropNearby(game: Game, kind: string) {
  if (!game.host) return;
  const isNear = game.map.props.some(prop => prop.kind === kind && isBeside(game, prop.x, prop.y));
  if (!isNear) throw new InvalidCommandError('ở quá xa');
}

type CommandHandlers = { [K in CommandName]: (game: Game, args: readonly unknown[]) => Commands[K][1] };
/** Thêm thao tác mới: khai kiểu trong Commands rồi thêm một dòng ở đây. */
const HANDLERS: CommandHandlers = {
  talk: (game, [npcId]) => {
    const npc = requireOneOf(npcId, NPC_IDS);
    requireNpcNearby(game, npc);
    return { action: confirmTalk(game, npc).talk.action };
  },
  bounty: (game, [index]) => {
    requirePropNearby(game, 'board');
    return chooseBounty(game, requireInteger(index, -1, 3));
  },
  allocate: (game, [attribute, points]) =>
    allocate(game, requireOneOf(attribute, ATTRIBUTE_IDS as AttributeId[]), requireInteger(points, 1, 999)),
  autoAllocate: game => autoAllocate(game),
  learn: (game, [skill]) => learn(game, requireInteger(skill, 0, SKILL_SLOT_COUNT - 1)),
  resetPoints: (game, [kind]) => resetPoints(game, requireOneOf(kind, ['attributes', 'skills'] as const)),
  equip: (game, [uid]) => equip(game, requireItemUid(uid)),
  unequip: (game, [slot]) => unequip(game, requireOneOf(slot, SLOTS)),
  equipBest: game => equipBest(game),
  enhance: (game, [uid]) => {
    requireNpcNearby(game, ...SMITHS);
    return enhance(game, requireItemUid(uid));
  },
  transfer: (game, [fromUid, toUid]) => {
    requireNpcNearby(game, ...SMITHS);
    return transfer(game, requireItemUid(fromUid), requireItemUid(toUid));
  },
  lock: (game, [uid, isLocked]) => setItemLock(game.character, requireItemUid(uid), isLocked === true),
  dismantle: (game, [uid]) => dismantleItem(game.character, requireItemUid(uid)),
  junk: (game, [includeRare]) => dismantleJunk(game.character, includeRare === true),
  sell: (game, [uid]) => sellItem(game.character, requireItemUid(uid)),
  store: (game, [uid]) => !!game.map.safe && storeItem(game.character, requireItemUid(uid)),
  takeOut: (game, [uid]) => !!game.map.safe && takeOutItem(game.character, requireItemUid(uid)),
  buy: (game, [potion, count]) => {
    requireNpcNearby(game, ...potionSellers(game.character));
    const kind = requireOneOf(potion, ['hpPotions', 'mpPotions'] as const);
    return buyPotion(game.character, kind, requireInteger(count, 1, 30));
  },
  travel: (game, [map]) => travel(game, requireOneOf(map, Object.keys(MAPS) as MapId[])),
  tribulation: game => {
    requirePropNearby(game, 'altar');
    return startTribulation(game);
  },
  dungeon: (game, [map]) => {
    const id = requireOneOf(map, DUNGEON_IDS);
    requireNpcNearby(game, DUNGEONS[id].gatekeeper);
    return openDungeon(game, id);
  },
};

/** Nhận lệnh treo thưởng thứ `index`, -1 là bỏ lệnh đang nhận. */
function chooseBounty(game: Game, index: number): boolean {
  const { character } = game;
  if (index < 0) {
    character.bounty = null;
    return true;
  }
  const offer = bountyOffers(character, character.bountiesDone)[index];
  if (!offer || character.bounty) return false;
  acceptBounty(game, offer);
  return true;
}

/** Chia điểm tiềm năng theo gợi ý của phái: nửa cho thuộc tính chính, còn lại cho sức sống. */
function autoAllocate(game: Game): boolean {
  const { character } = game;
  const points = character.attributePoints;
  if (!points) return false;
  allocate(game, CLASSES[character.classId].mainAttribute, Math.round(points * 0.5));
  allocate(game, 'the', Math.round(points * 0.35));
  allocate(game, 'than', character.attributePoints);
  return true;
}

/** Máy chủ dùng chính hàm này nên phải coi mọi tham số là không đáng tin. */
export function runCommand(game: Game, name: string, args: readonly unknown[]): unknown {
  if (game.leaving) throw new InvalidCommandError('đang chuyển khu');
  if (game.deadTimer > 0) throw new InvalidCommandError('đang trọng thương');
  if (!Object.hasOwn(HANDLERS, name)) throw new InvalidCommandError('lệnh lạ');
  return HANDLERS[name as CommandName](game, args);
}
