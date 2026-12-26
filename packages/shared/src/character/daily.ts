/** Những thứ làm mới mỗi ngày. */
import type { Character } from '../core/types';

/** Đồng hồ thực, tách riêng để kiểm thử thay được. */
export const clock = { now: () => Date.now() };

/** Ngày tính theo giờ Việt Nam, đổi lúc nửa đêm. */
const vietnamDay = () => Math.floor((clock.now() + 7 * 3600e3) / 864e5);

export const DUNGEON_RUNS_PER_DAY = 2;

export const dungeonRunsLeft = (character: Character) =>
  character.daily.day === vietnamDay()
    ? Math.max(0, DUNGEON_RUNS_PER_DAY - character.daily.dungeonRuns)
    : DUNGEON_RUNS_PER_DAY;

export function spendDungeonRun(character: Character) {
  const today = vietnamDay();
  if (character.daily.day !== today) {
    character.daily = { day: today, dungeonRuns: 0 };
  }
  character.daily.dungeonRuns++;
}
