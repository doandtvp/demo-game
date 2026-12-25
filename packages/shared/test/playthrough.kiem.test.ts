import { expect, it } from 'vitest';
import { Bot } from './bot';
import { QUESTS } from '../src';

// Bot chơi trọn chính tuyến: bắt lỗi kẹt nhiệm vụ, đường không đi được, lệch cân bằng.
it.each([1, 2])('kiem đi hết chính tuyến, hạt giống %i', seed => {
  const b = new Bot('kiem', seed);
  expect(b.run(4 * 3600), b.log.join('\n')).toBe(true);
  const c = b.g.c;
  expect(b.rows.length).toBe(QUESTS.length);
  expect(c.level).toBeGreaterThanOrEqual(19);
  expect(b.bountyDone, 'phải có đoạn cày cần tới lệnh treo thưởng').toBeGreaterThanOrEqual(5);
  expect(c.playTime / 60).toBeGreaterThan(75); expect(c.playTime / 60).toBeLessThan(150);
  expect(c.deaths).toBeLessThan(28); expect(c.clears, 'phải qua được bí cảnh').toBeGreaterThanOrEqual(1); expect(c.leads).toBeGreaterThanOrEqual(1);
}, 120000);
