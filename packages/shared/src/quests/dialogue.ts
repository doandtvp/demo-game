/** Nói chuyện với nhân vật: nhận, báo và trả nhiệm vụ. */
import { gainExp } from '../character/character';
import { POTION_CAP } from '../character/inventory';
import { rollItem } from '../character/items';
import { expToLevelUp } from '../character/progression';
import { npcInfo } from '../content/npcs/npcs';
import type { Rng } from '../core/rng';
import type { Character, DialogueLine, Item, NpcId, Quest } from '../core/types';
import { advanceQuest, currentQuest, currentStep, fillNames, progressAtLeast } from './quest-progress';
import type { QuestNote } from './quest-progress';

export interface Talk {
  npc: NpcId;
  lines: DialogueLine[];
  action: 'accept' | 'turnin' | 'talk' | null;
  quest?: Quest;
}

/** Câu nói thường ngày hợp với đoạn truyện đang đi. */
function everydayLines(character: Character, npc: NpcId): string[] {
  const { classId } = character;
  const { lines, linesFor } = npcInfo(npc, classId)
    .everyday.filter(({ from }) => progressAtLeast(character, from))
    .at(-1)!;
  return linesFor?.[classId] ?? lines;
}

export function talkTo(character: Character, npc: NpcId): Talk {
  const quest = currentQuest(character);
  const st = character.quest.state;
  const fmt = (lines: DialogueLine[]) => lines.map(line => ({ ...line, text: fillNames(character, line.text) }));
  if (quest && st === 'offer' && quest.giver === npc && character.level >= quest.level) {
    return { npc, lines: fmt(quest.start), action: 'accept', quest: quest };
  }
  const step = currentStep(character);
  if (step?.type === 'talk' && step.npc === npc) {
    // bước cuối là gặp đúng người trả nhiệm vụ thì gộp luôn vào lời kết
    if (quest!.turnIn === npc && character.quest.step === quest!.steps.length - 1) {
      return { npc, lines: fmt(quest!.end), action: 'turnin', quest: quest! };
    }
    return { npc, lines: fmt(step.lines ?? []), action: 'talk', quest: quest! };
  }
  if (quest && st === 'ready' && quest.turnIn === npc) {
    return { npc, lines: fmt(quest.end), action: 'turnin', quest: quest };
  }
  const lines = everydayLines(character, npc);
  let text = lines[Math.floor(character.playTime / 20) % lines.length];
  if (quest && quest.giver === npc && st === 'offer') {
    text = `Tu vi của ngươi còn mỏng. Đạt cấp ${quest.level} rồi hãy quay lại gặp ta.`;
  } else if (quest && quest.turnIn === npc && step) {
    text = `Chuyện kia sao rồi? ${fillNames(character, step.text)} nhé.`;
  }
  return { npc, lines: [{ speaker: npc, text }], action: null };
}

export interface TurnInResult {
  quest: Quest;
  exp: number;
  levelUps: number;
  items: Item[];
}

export function resolveTalk(
  character: Character,
  npc: NpcId,
  rng: Rng,
): { talk: Talk; notes: QuestNote[]; reward?: TurnInResult } {
  const talk = talkTo(character, npc);
  let notes: QuestNote[] = [];
  let reward: TurnInResult | undefined;
  if (talk.action === 'accept') {
    character.quest = { index: character.quest.index, state: 'active', step: 0, count: 0, used: [] };
    if (talk.quest!.id === 'q11') {
      character.doubleJump = true;
    }
    if (talk.quest!.id === 'q19') {
      character.canFly = true;
    }
    notes = advanceQuest(character, { type: 'check' }, rng);
  } else if (talk.action === 'talk') {
    notes = advanceQuest(character, { type: 'talk', npc }, rng);
  } else if (talk.action === 'turnin') {
    const quest = talk.quest!;
    const rewards = quest.reward;
    character.gold += rewards.gold;
    character.stones += rewards.stones ?? 0;
    character.hpPotions = Math.min(POTION_CAP, character.hpPotions + (rewards.hpPotions ?? 0));
    character.mpPotions = Math.min(POTION_CAP, character.mpPotions + (rewards.mpPotions ?? 0));
    const items = (rewards.items ?? []).map(i =>
      rollItem(rng, character.nextUid++, i.slot, i.tier, i.quality, character.classId),
    );
    character.bag.push(...items); // phần thưởng nhiệm vụ luôn được nhận, kể cả khi túi đầy
    const exp = Math.round(rewards.exp * expToLevelUp(quest.level));
    character.quest = { index: character.quest.index + 1, state: 'offer', step: 0, count: 0, used: [] };
    reward = { quest: quest, exp, levelUps: gainExp(character, exp), items };
  }
  return { talk, notes, reward };
}
