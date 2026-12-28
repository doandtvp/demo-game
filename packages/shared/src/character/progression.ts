/** Cấp độ, cảnh giới và lượng exp. */

export interface Realm {
  name: string;
  /** Cấp cuối của cảnh giới; muốn lên nữa phải độ kiếp. */
  topLevel: number;
  /** Sinh lực cộng thêm khi đang ở cảnh giới này. */
  hpBonus: number;
}

/** Các cảnh giới từ thấp lên cao. `character.realm` là vị trí trong bảng này. */
export const REALMS: readonly Realm[] = [
  { name: 'Luyện Khí', topLevel: 10, hpBonus: 0 },
  { name: 'Trúc Cơ', topLevel: 20, hpBonus: 80 },
  { name: 'Kim Đan', topLevel: 30, hpBonus: 230 },
];

export const LEVEL_CAP = REALMS.at(-1)!.topLevel;

/** Cấp đầu tiên của một cảnh giới. */
export const firstLevelOf = (realm: number) => (realm ? REALMS[realm - 1].topLevel + 1 : 1);

/** Cảnh giới của một cấp, tính theo số cấp. */
export const realmOfLevel = (level: number) => REALMS.findIndex(({ topLevel }) => level <= topLevel);

export function realmTitle(level: number): string {
  const realm = realmOfLevel(level);
  return `${REALMS[realm].name} tầng ${level - firstLevelOf(realm) + 1}`;
}

/** Kẻ địch này nguy hiểm tới đâu với người chơi: hơn cấp, ngang sức, hay đã yếu hơn từ hai cấp. */
export function levelThreat(player: number, mob: number): 'deadly' | 'even' | 'easy' {
  if (mob > player) return 'deadly';
  return player - mob >= 2 ? 'easy' : 'even';
}

export const mobExp = (level: number) => Math.round(9 + 4 * level + 0.6 * level * level);

/** Từ cấp này trở đi mỗi cấp chỉ cày thêm một chút, không thì mười cấp Kim Đan dài gấp đôi cả đoạn trước. */
const SLOW_GROWTH_LEVEL = 20;

/** Số quái cùng cấp cần hạ để lên cấp nếu không làm nhiệm vụ. */
const killsPerLevel = (level: number) =>
  18 * 1.19 ** (Math.min(level, SLOW_GROWTH_LEVEL) - 1) * 1.05 ** Math.max(0, level - SLOW_GROWTH_LEVEL);

/** Những cấp đầu lên nhanh cho đỡ nản, từ cấp 3 trở đi phải cày thật. */
const grindFactor = (level: number) => 1 + 0.45 * Math.min(1, Math.max(0, (level - 1) / 4));

export const expToLevelUp = (level: number) => Math.round(mobExp(level) * killsPerLevel(level) * grindFactor(level));

/** Đánh quái thấp cấp hơn nhiều thì exp giảm dần, để người chơi tiến sang vùng mới. */
export function expScale(player: number, mob: number): number {
  const levelGap = player - mob;
  return levelGap <= 2 ? 1 : levelGap === 3 ? 0.7 : levelGap === 4 ? 0.4 : 0.12;
}
