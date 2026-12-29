import { DUNGEON_IDS, DUNGEONS } from '../content/dungeons';
import { SMITHS } from '../content/npcs/npcs';
import type { Character, DungeonId, NpcId } from '../core/types';
import { currentStep, potionSellers, progressAtLeast } from '../quests/quest-progress';

export type NpcService = { kind: 'forge' } | { kind: 'shop' } | { kind: 'dungeon'; id: DungeonId };

/** Đang ở đoạn truyện mà cửa này mở. */
export function isDungeonOpen(character: Character, id: DungeonId): boolean {
  const { opensAt, closesAt } = DUNGEONS[id];
  return progressAtLeast(character, opensAt) && !(closesAt && progressAtLeast(character, closesAt));
}

/**
 * Những việc một người làm giúp được khi không có lời nhiệm vụ. Một người có thể giữ nhiều việc:
 * Lò Tám vừa rèn vừa chở ra mép bão, nên phải đưa ra đủ. Nơi nhiệm vụ đang cần thì đứng đầu.
 */
export function npcServices(character: Character, npc: NpcId): NpcService[] {
  const step = currentStep(character);
  const isNeededNow = (id: DungeonId) => step?.type === 'dungeon' && step.map === id;
  const dungeons = DUNGEON_IDS.filter(id => DUNGEONS[id].gatekeeper === npc && isDungeonOpen(character, id));
  const asServices = (ids: DungeonId[]) => ids.map(id => ({ kind: 'dungeon', id }) as const);
  return [
    ...asServices(dungeons.filter(isNeededNow)),
    ...(SMITHS.includes(npc) ? [{ kind: 'forge' } as const] : []),
    ...(potionSellers(character).includes(npc) ? [{ kind: 'shop' } as const] : []),
    ...asServices(dungeons.filter(id => !isNeededNow(id))),
  ];
}
