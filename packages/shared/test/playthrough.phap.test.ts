import { expect, it } from 'vitest';
import { Bot } from './bot';
import { QUESTS } from '../src';

// Bot chơi trọn chính tuyến: bắt lỗi kẹt nhiệm vụ, đường không đi được, lệch cân bằng.
it.each([1, 2])('phap đi hết chính tuyến, hạt giống %i', seed => {
  const b = new Bot('phap', seed);
  expect(b.run(75 * 60), b.log.join('\n')).toBe(true);
  const c = b.g.c;
  expect(b.rows.length).toBe(QUESTS.length);
  expect(c.level).toBeGreaterThanOrEqual(11);
  expect(b.bountyDone, 'phải có đoạn cày cần tới lệnh treo thưởng').toBeGreaterThanOrEqual(1);
  expect(c.playTime / 60).toBeGreaterThan(18); expect(c.playTime / 60).toBeLessThan(45);
  expect(c.deaths).toBeLessThan(15);
}, 60000);
