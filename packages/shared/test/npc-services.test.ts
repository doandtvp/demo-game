import { describe, expect, it } from 'vitest';
import { DUNGEONS, npcServices, questIndex, QUESTS, SMITHS } from '../src';
import type { NpcId } from '../src';
import { createVeteran } from './helpers/test-games';

function heroOn(quest: string, step = 0) {
  const character = createVeteran(26);
  character.quest = { index: questIndex(quest), state: 'active', step, count: 0, used: [] };
  return character;
}
const kindsAt = (npc: NpcId, quest: string) =>
  npcServices(heroOn(quest), npc).map(service => (service.kind === 'dungeon' ? service.id : service.kind));
const dungeonSteps = QUESTS.flatMap(({ id, steps }) =>
  steps.flatMap((step, index) => (step.type === 'dungeon' ? [{ id, index, map: step.map }] : [])),
);

describe('việc của từng người', () => {
  it.each(dungeonSteps)('nhiệm vụ $id cần vào $map thì người giữ cửa mời vào ngay đầu tiên', ({ id, index, map }) => {
    expect(npcServices(heroOn(id, index), DUNGEONS[map].gatekeeper)[0]).toEqual({ kind: 'dungeon', id: map });
  });

  it('Lò Tám chở ra bão rồi vẫn rèn đồ, xong nhiệm vụ thì rèn lại đứng đầu', () => {
    expect(kindsAt('lo_tam', 'q44')).toEqual(['forge']);
    expect(kindsAt('lo_tam', 'q45')).toEqual(['xuyen_bao', 'forge']);
    expect(kindsAt('lo_tam', 'q46')).toEqual(['forge', 'xuyen_bao']);
  });

  it('người giữ đèn mở được cả hai nơi khi truyện đã tới Ngư Tinh', () => {
    expect(kindsAt('giu_den', 'q51')).toEqual(['giu_den_bien']);
    expect(kindsAt('giu_den', 'q52')).toEqual(['ngu_tinh', 'giu_den_bien']);
  });

  it('ai rèn được thì lúc nào cũng rèn được', () => {
    for (const smith of SMITHS) {
      expect(kindsAt(smith, 'q52')).toContain('forge');
    }
  });
});
