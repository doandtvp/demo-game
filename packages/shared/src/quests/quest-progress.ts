/** Tiến độ nhiệm vụ chính: đang ở bước nào, sự kiện nào làm nó tiến lên. */
import { attributePointsSpent, isReadyForTribulation } from '../character/character';
import { CLASSES } from '../content/classes/classes';
import type { MapDef } from '../content/maps/map-types';
import { MAPS } from '../content/maps/maps';
import { npcInfo } from '../content/npcs/npcs';
import { SECTS } from '../content/sects';
import { questIndex, QUESTS } from '../content/quests/quests';
import type { Rng } from '../core/rng';
import type { Character, DungeonId, MapId, MobId, NpcId, Objective, Quest, Rank } from '../core/types';

export const currentQuest = (character: Character): Quest | null => QUESTS[character.quest.index] ?? null;

export function currentStep(character: Character): Objective | null {
  const quest = currentQuest(character);
  return quest && character.quest.state === 'active' ? (quest.steps[character.quest.step] ?? null) : null;
}

export const stepGoal = (step: Objective): number => ('count' in step ? step.count : 1);

export function stepCount(character: Character, step: Objective): number {
  if (step.type === 'allocate') return Math.min(step.count, attributePointsSpent(character));
  if (step.type === 'equip') return Math.min(step.count, Object.keys(character.equipment).length);
  return character.quest.count;
}

/** 'q18' = từ lúc mở ra, 'q18+' = từ lúc đã nhận. */
export function progressAtLeast(character: Character, mark: string): boolean {
  const plus = mark.endsWith('+');
  const i = questIndex(plus ? mark.slice(0, -1) : mark);
  return character.quest.index > i || (character.quest.index === i && (!plus || character.quest.state !== 'offer'));
}

export const visibleNpcs = (character: Character, map: MapDef) =>
  map.npcs.filter(
    npc =>
      (!npc.sect || npc.sect === CLASSES[character.classId].sect) &&
      (!npc.from || progressAtLeast(character, npc.from)) &&
      (!npc.until || !progressAtLeast(character, npc.until)),
  );

export function findNpc(character: Character, id: NpcId): { map: MapId; x: number; y: number } | null {
  for (const mapId of Object.keys(MAPS) as MapId[]) {
    const npc = visibleNpcs(character, MAPS[mapId]).find(candidate => candidate.id === id);
    if (npc) return { map: mapId, x: npc.x, y: npc.y };
  }
  return null;
}

/** Ai đang bán đan dược. Thầy thuốc đi đâu cũng gửi tủ thuốc lại cho người ở đó: Tô Linh cho Mộc Lão, Thẩm Sương cho Cả Lộc. */
export function potionSellers(character: Character): NpcId[] {
  if (!progressAtLeast(character, 'q24')) return ['to_linh'];
  const isIsleHealed = progressAtLeast(character, 'q56');
  return ['to_linh', 'moc_lao', 'hai_ba', 'tham_suong', ...(isIsleHealed ? (['ca_loc'] as const) : [])];
}

export function portalLock(character: Character, portal: MapDef['portals'][number]): string | null {
  if (portal.requiredQuest && !progressAtLeast(character, portal.requiredQuest)) {
    return portal.lockedText ?? 'Chưa thể đi qua';
  }
  if (portal.requiredRealm && character.realm < portal.requiredRealm) return portal.lockedText ?? 'Cảnh giới chưa đủ';
  return null;
}

export type QuestEvent =
  | { type: 'kill'; mob: MobId; rank: Rank }
  | { type: 'use'; prop: string }
  | { type: 'talk'; npc: NpcId }
  | { type: 'enhance'; slot: string; level: number }
  | { type: 'fly' }
  | { type: 'tribulation' }
  | { type: 'dungeon'; map: DungeonId }
  | { type: 'check' };

export type QuestNote = { kind: 'progress' | 'step' | 'ready'; text: string };

/** Sự kiện này có tính vào bước đang làm không. */
function countsToward(character: Character, step: Objective, event: QuestEvent, rng: Rng): boolean {
  switch (event.type) {
    case 'kill': {
      if (!('mob' in step) || step.mob !== event.mob) return false;
      if (step.type === 'leader') return event.rank === 2;
      return step.type === 'kill' || event.rank === 2 || rng.chance(step.chance);
    }
    case 'use':
      return step.type === 'use' && step.props.includes(event.prop) && !character.quest.used.includes(event.prop);
    case 'talk':
      return step.type === 'talk' && event.npc === step.npc;
    case 'fly':
    case 'tribulation':
      return step.type === event.type;
    case 'dungeon':
      return step.type === 'dungeon' && step.map === event.map;
    default:
      return false;
  }
}

function isStepDone(character: Character, step: Objective): boolean {
  switch (step.type) {
    case 'learn':
      return character.skills[step.skill] > 0;
    case 'enhance':
      return (character.equipment[step.slot]?.enhanceLevel ?? 0) >= step.level;
    case 'perfect':
      return character.realm > step.realm || (character.realm === step.realm && isReadyForTribulation(character));
    case 'tribulation':
      return character.realm > step.realm;
    default:
      return stepCount(character, step) >= stepGoal(step);
  }
}

function progressText(character: Character, step: Objective) {
  const label = step.type === 'collect' ? step.item : fillNames(character, step.text);
  return `${label} ${character.quest.count}/${stepGoal(step)}`;
}

/** Cập nhật nhiệm vụ hiện tại theo một sự kiện. Trả về thông báo cho giao diện. */
export function advanceQuest(character: Character, event: QuestEvent, rng: Rng): QuestNote[] {
  const quest = currentQuest(character);
  const notes: QuestNote[] = [];
  const progress = character.quest;
  if (!quest || progress.state !== 'active') return notes;
  const counted = countsToward(character, quest.steps[progress.step], event, rng);
  if (counted) {
    progress.count++;
    if (event.type === 'use') {
      progress.used.push(event.prop);
    }
  }
  if (!isStepDone(character, quest.steps[progress.step])) {
    if (counted) {
      notes.push({ kind: 'progress', text: progressText(character, quest.steps[progress.step]) });
    }
    return notes;
  }
  // bước kế tiếp có thể đã xong từ trước (ví dụ đã học chiêu), nên đi tiếp tới bước còn dang dở
  do {
    progress.step++;
    progress.count = 0;
    progress.used = [];
    if (progress.step >= quest.steps.length) {
      progress.state = 'ready';
      notes.push({ kind: 'ready', text: quest.title });
      return notes;
    }
    notes.push({ kind: 'step', text: fillNames(character, quest.steps[progress.step].text) });
  } while (isStepDone(character, quest.steps[progress.step]));
  return notes;
}

/** Điền tên người chơi, tông môn và sư tôn vào lời văn. */
export const fillNames = (character: Character, text: string) =>
  text.includes('{')
    ? text
        .replaceAll('{ten}', character.name)
        .replaceAll('{tong}', SECTS[CLASSES[character.classId].sect].name)
        .replaceAll('{su}', npcInfo('su_ton', character.classId).name)
    : text;
