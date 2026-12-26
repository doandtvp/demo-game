import { describe, expect, it } from 'vitest';
import {
  findNpc,
  findSpawnOf,
  leaderSpawnOf,
  MAP_ORDER,
  MAPS,
  MOBS,
  NPCS,
  portalLock,
  progressAtLeast,
  QUESTS,
} from '../src';
import type { Character } from '../src';
import { newCharacter } from './helpers/test-games';

type Quest = (typeof QUESTS)[number];
type Step = Quest['steps'][number];
/** Từ nhiệm vụ này trở đi nhân vật đã đột phá Trúc Cơ. */
const FIRST_FOUNDATION_QUEST = 18;
const ALL_MAPS = Object.values(MAPS);

/** Quái cần đánh có thật, vừa sức, và cổng vào nơi nó ở đã mở. */
function expectPreyReachable(character: Character, quest: Quest, mob: keyof typeof MOBS) {
  const [spawn] = findSpawnOf(mob);
  expect(spawn, `${quest.id} nơi có ${mob}`).toBeTruthy();
  expect(MOBS[mob].level).toBeLessThanOrEqual(quest.level + 2);
  for (const map of ALL_MAPS) {
    const forwardPortals = map.portals.filter(
      portal => portal.to === spawn.map && MAPS[spawn.map].levels[0] > map.levels[0],
    );
    for (const portal of forwardPortals) {
      expect(portalLock(character, portal), `${quest.id} -> ${portal.to}`).toBeNull();
    }
  }
}
function expectStepPlayable(character: Character, quest: Quest, step: Step) {
  switch (step.type) {
    case 'kill':
    case 'collect':
      expectPreyReachable(character, quest, step.mob);
      break;
    case 'use':
      for (const propId of step.props) {
        const prop = ALL_MAPS.flatMap(map => map.props).find(({ id }) => id === propId);
        expect(prop, `${quest.id} vật ${propId}`).toBeTruthy();
        expect(prop!.questId ?? quest.id).toBe(quest.id);
      }
      break;
    case 'leader':
      expect(
        MAP_ORDER.some(mapId => leaderSpawnOf(mapId)?.mob === step.mob),
        `${quest.id} thủ lĩnh`,
      ).toBe(true);
      break;
    case 'talk':
      expect(findNpc(character, step.npc), `${quest.id} gặp ${step.npc}`).toBeTruthy();
      break;
  }
}

describe('nhiệm vụ chính tuyến', () => {
  it('mã liên tục, cấp không giảm, lời thoại không trống', () => {
    for (const [index, quest] of QUESTS.entries()) {
      expect(quest.id).toBe(`q${index + 1}`);
      expect(quest.level).toBeGreaterThanOrEqual(QUESTS[index - 1]?.level ?? 0);
      expect(quest.steps.length && quest.start.length && quest.end.length).toBeTruthy();
      for (const { speaker } of [...quest.start, ...quest.end]) {
        expect(speaker === 'me' || NPCS[speaker]).toBeTruthy();
      }
    }
  });
  it('người giao, người nhận, quái và vật phẩm đều có mặt đúng lúc', () => {
    const character = newCharacter();
    for (const [index, quest] of QUESTS.entries()) {
      character.realm = index >= FIRST_FOUNDATION_QUEST ? 1 : 0;
      character.quest = { index, state: 'offer', step: 0, count: 0, used: [] };
      expect(findNpc(character, quest.giver), `${quest.id} người giao`).toBeTruthy();
      character.quest.state = 'ready';
      expect(findNpc(character, quest.turnIn), `${quest.id} người nhận`).toBeTruthy();
      character.quest.state = 'active';
      for (const step of quest.steps) {
        expectStepPlayable(character, quest, step);
      }
    }
    expect(progressAtLeast(character, 'q18+')).toBe(true);
  });
});
