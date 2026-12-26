import { expect, it } from 'vitest';
import { QUESTS } from '../../src';
import type { ClassId } from '../../src';
import { StoryBot } from './story-bot';

/** Bot chơi trọn chính tuyến: bắt lỗi kẹt nhiệm vụ, đường không đi được, lệch cân bằng. */
export function testStoryPlaythrough(classId: ClassId) {
  it.each([1, 2])(
    `${classId} đi hết chính tuyến, hạt giống %i`,
    seed => {
      const bot = new StoryBot(classId, seed);
      expect(bot.run(4 * 3600), bot.log.join('\n')).toBe(true);
      const { character } = bot.game;
      const minutes = character.playTime / 60;
      expect(bot.questRecords.length).toBe(QUESTS.length);
      expect(character.level).toBeGreaterThanOrEqual(19);
      expect(bot.bountiesSeen, 'phải có đoạn cày cần tới lệnh treo thưởng').toBeGreaterThanOrEqual(5);
      expect(minutes).toBeGreaterThan(75);
      expect(minutes).toBeLessThan(150);
      expect(character.deaths).toBeLessThan(28);
      expect(character.dungeonClears, 'phải qua được bí cảnh').toBeGreaterThanOrEqual(1);
      expect(character.leaderKills).toBeGreaterThanOrEqual(1);
    },
    120_000,
  );
}
