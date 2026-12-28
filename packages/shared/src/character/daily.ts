/** Những thứ làm mới mỗi ngày. */
import type { Character, MobId } from '../core/types';

/** Đồng hồ thực, tách riêng để kiểm thử thay được. */
export const clock = { now: () => Date.now() };

/** Ngày tính theo giờ Việt Nam, đổi lúc nửa đêm. */
const vietnamDay = () => Math.floor((clock.now() + 7 * 3600e3) / 864e5);

export const DUNGEON_RUNS_PER_DAY = 2;

/** Sổ đếm của hôm nay. Sổ của ngày cũ thì coi như trang trắng. */
function dailyOf({ daily }: Character): Character['daily'] {
  const day = vietnamDay();
  return daily.day === day ? daily : { day, dungeonRuns: 0, bossKills: {} };
}

export const dungeonRunsLeft = (character: Character) =>
  Math.max(0, DUNGEON_RUNS_PER_DAY - dailyOf(character).dungeonRuns);

export function spendDungeonRun(character: Character) {
  const daily = dailyOf(character);
  character.daily = { ...daily, dungeonRuns: daily.dungeonRuns + 1 };
}

/** Phần thưởng còn lại sau mỗi chặng ba lần hạ cùng một thủ lĩnh hoặc trùm trong ngày. */
const BOSS_REWARD_SCALES = [1, 0.5, 0.2];
const KILLS_PER_SCALE = 3;

export function bossRewardScale(character: Character, boss: MobId): number {
  const kills = dailyOf(character).bossKills[boss] ?? 0;
  return BOSS_REWARD_SCALES[Math.min(BOSS_REWARD_SCALES.length - 1, Math.floor(kills / KILLS_PER_SCALE))];
}

/** Đếm theo nhân vật chứ không theo khu: đổi sang khu khác hạ tiếp vẫn là con thứ mấy trong ngày. */
export function countBossKill(character: Character, boss: MobId) {
  const daily = dailyOf(character);
  const kills = (daily.bossKills[boss] ?? 0) + 1;
  character.daily = { ...daily, bossKills: { ...daily.bossKills, [boss]: kills } };
}
