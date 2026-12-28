/** Thao tác từ các bảng giao diện: nói chuyện, cộng điểm, học chiêu, mặc và rèn đồ. */
import { allocatePoints, learnSkill } from '../character/character';
import { enhanceItem, equipBestItems, equipItem, transferEnhancement, unequipItem } from '../character/inventory';
import { resetAttributes, resetSkills } from '../character/point-reset';
import type { AttributeId, Bounty, NpcId, SlotId } from '../core/types';
import { resolveTalk } from '../quests/dialogue';
import type { Game } from './game';

export function confirmTalk(player: Game, npc: NpcId) {
  const result = resolveTalk(player.character, npc, player.rng);
  if (result.talk.action === 'accept') {
    player.emit({ type: 'accept', questId: result.talk.quest!.id });
  }
  for (const note of result.notes) {
    player.emit({ type: 'note', note });
  }
  if (result.reward) {
    player.refreshStats();
    player.emit({ type: 'reward', result: result.reward });
    if (result.reward.levelUps) {
      player.emit({ type: 'level', level: player.character.level });
    }
  }
  return result;
}

export function acceptBounty(player: Game, bounty: Bounty) {
  player.character.bounty = { ...bounty, killed: 0 };
}

export function allocate(player: Game, attribute: AttributeId, points: number) {
  if (allocatePoints(player.character, attribute, points)) {
    player.refreshStats();
    player.advanceQuest({ type: 'check' });
    return true;
  }
  return false;
}

export function learn(player: Game, i: number) {
  if (learnSkill(player.character, i)) {
    player.refreshStats(); // tâm pháp cộng thẳng vào chỉ số
    player.advanceQuest({ type: 'check' });
    return true;
  }
  return false;
}

/** Tẩy điểm tiềm năng hoặc kỹ năng. */
export function resetPoints(player: Game, kind: 'attributes' | 'skills') {
  const ok = kind === 'skills' ? resetSkills(player.character) : resetAttributes(player.character);
  if (ok) {
    player.refreshStats();
  }
  return ok;
}

export function equip(player: Game, uid: number) {
  const ok = equipItem(player.character, uid);
  if (ok) {
    player.refreshStats();
    player.advanceQuest({ type: 'check' });
  }
  return ok;
}

export function unequip(player: Game, slot: SlotId) {
  const ok = unequipItem(player.character, slot);
  if (ok) {
    player.refreshStats();
  }
  return ok;
}

export function equipBest(player: Game) {
  const changed = equipBestItems(player.character);
  if (changed) {
    player.refreshStats();
    player.advanceQuest({ type: 'check' });
  }
  return changed;
}

export function enhance(player: Game, uid: number) {
  const result = enhanceItem(player.character, uid, player.rng);
  if (typeof result !== 'string') {
    player.refreshStats();
    player.advanceQuest({ type: 'check' });
  }
  return result;
}

export function transfer(player: Game, fromUid: number, toUid: number) {
  const problem = transferEnhancement(player.character, fromUid, toUid);
  if (!problem) {
    player.refreshStats();
    player.advanceQuest({ type: 'check' });
  }
  return problem;
}
