import { expect, it } from 'vitest';
import { QUESTS } from '../../src';
import type { ClassId } from '../../src';
import { STORY_TIME_LIMIT, StoryBot } from './story-bot';

/** Bot chơi trọn chính tuyến: bắt lỗi kẹt nhiệm vụ, đường không đi được, lệch cân bằng. */
export function testStoryPlaythrough(classId: ClassId) {
  it.each([1, 2])(
    `${classId} đi hết chính tuyến, hạt giống %i`,
    seed => {
      const bot = new StoryBot(classId, seed);
      expect(bot.run(STORY_TIME_LIMIT), bot.log.join('\n')).toBe(true);
      const { character } = bot.game;
      expect(bot.questRecords.length).toBe(QUESTS.length);
      expect(character.level).toBeGreaterThanOrEqual(29);
      expect(bot.bountiesSeen, 'phải có đoạn cày cần tới lệnh treo thưởng').toBeGreaterThanOrEqual(5);
      expect(character.playTime / 60).toBeGreaterThan(150);
      expect(character.deaths).toBeLessThan(28);
      expect(character.dungeonClears, 'phải qua được bí cảnh').toBeGreaterThanOrEqual(1);
      expect(character.leaderKills).toBeGreaterThanOrEqual(1);
    },
    300_000,
  );
}
