/** Cấp độ, cảnh giới và lượng exp. */

export const LEVEL_CAP = 20;

export function realmTitle(level: number): string {
  return level <= 10 ? `Luyện Khí tầng ${level}` : `Trúc Cơ tầng ${level - 10}`;
}

/** Kẻ địch này nguy hiểm tới đâu với người chơi: hơn cấp, ngang sức, hay đã yếu hơn từ hai cấp. */
export function levelThreat(player: number, mob: number): 'deadly' | 'even' | 'easy' {
  if (mob > player) return 'deadly';
  return player - mob >= 2 ? 'easy' : 'even';
}

export const mobExp = (level: number) => Math.round(9 + 4 * level + 0.6 * level * level);

/** Số quái cùng cấp cần hạ để lên cấp nếu không làm nhiệm vụ. */
const killsPerLevel = (level: number) => 18 * Math.pow(1.19, level - 1);

/** Những cấp đầu lên nhanh cho đỡ nản, từ cấp 3 trở đi phải cày thật. */
const grindFactor = (level: number) => 1 + 0.45 * Math.min(1, Math.max(0, (level - 1) / 4));

export const expToLevelUp = (level: number) => Math.round(mobExp(level) * killsPerLevel(level) * grindFactor(level));

/** Đánh quái thấp cấp hơn nhiều thì exp giảm dần, để người chơi tiến sang vùng mới. */
export function expScale(player: number, mob: number): number {
  const levelGap = player - mob;
  return levelGap <= 2 ? 1 : levelGap === 3 ? 0.7 : levelGap === 4 ? 0.4 : 0.12;
}
