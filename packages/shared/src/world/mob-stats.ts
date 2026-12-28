/** Chỉ số của quái theo loài, cấp và bậc. */
import { mobExp } from '../character/progression';
import { LEADERS, MOBS } from '../content/mobs/mobs';
import type { MobId, Rank } from '../core/types';

export interface MobStats {
  hp: number;
  atk: number;
  def: number;
  acc: number;
  eva: number;
  exp: number;
}

/** Quái cứng và đau dần lên trong bảy cấp đầu, để người mới còn kịp làm quen. */
const toughness = (level: number, strength: number) => 1 + strength * Math.min(1, (level - 1) / 7);

const RANK_MULTIPLIERS = [
  { hp: 1, atk: 1, def: 1, exp: 1 },
  { hp: 4.4, atk: 1.45, def: 1, exp: 5 },
  { hp: 20, atk: 1.6, def: 1.2, exp: 18 },
];

/** Thủ lĩnh con nào cũng phải ra dáng thủ lĩnh: kéo chỉ số của loài mỏng và loài dày lại gần nhau. Vùng đầu đánh nhẹ tay hơn. */
const flattenSpecies = (multiplier: number, spread: number) => 1.1 + (multiplier - 1) * spread;

const earlyLeaderFactor = (level: number) => 0.68 + 0.32 * Math.min(1, level / 10);

/** level: bí cảnh nâng quái theo cấp người vào. scale: thêm máu khi đi đông. */
export function mobStats(id: MobId, rank: Rank = 0, level = MOBS[id].level, scale = 1): MobStats {
  const def = MOBS[id];
  const mobLevel = level;
  const rankMultiplier = RANK_MULTIPLIERS[rank];
  const difficulty =
    rank === 2
      ? {
          ...def,
          hp: flattenSpecies(def.hp, 0.4) * (LEADERS[id]?.hpScale ?? 1),
          def: flattenSpecies(def.def, 0.4),
          atk: earlyLeaderFactor(mobLevel) * (1 + (def.atk - 1) * 0.5),
        }
      : def;
  return {
    hp: Math.round(
      (52 + 40 * mobLevel + 5.2 * mobLevel * mobLevel) *
        toughness(mobLevel, 0.38) *
        difficulty.hp *
        rankMultiplier.hp *
        scale,
    ),
    atk:
      (9 + 7 * mobLevel + 0.45 * mobLevel * mobLevel) * toughness(mobLevel, 0.22) * difficulty.atk * rankMultiplier.atk,
    def: (4 + 5 * mobLevel) * difficulty.def * rankMultiplier.def,
    acc: 60 + 9 * mobLevel,
    eva: 4 + mobLevel,
    exp: Math.round(mobExp(mobLevel) * rankMultiplier.exp * (difficulty.boss ? 22 : id === 'moc_nhan' ? 0.25 : 1)),
  };
}
