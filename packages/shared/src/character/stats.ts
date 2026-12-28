/** Chỉ số chiến đấu của người chơi và công thức trúng đòn. */
import { CLASSES } from '../content/classes/classes';
import { ELEMENTS } from '../content/elements';
import { ATTRIBUTES } from '../content/items';
import { SLOTS } from '../core/types';
import type { AttributeId, Character, ElementId, StatBonus, StatId } from '../core/types';
import { AWAKENED_STATS, itemStats } from './items';
import { REALMS } from './progression';

export type Stats = Record<StatId, number>;

function addBonus(stats: Stats, bonus: StatBonus = {}, times: number) {
  for (const [stat, [flat, pct]] of Object.entries(bonus) as [StatId, [number, number]][]) {
    stats[stat] = (stats[stat] + flat * times) * (1 + pct * times);
  }
}

export function computeStats(character: Character): Stats {
  const attributes = character.attributes;
  const main = CLASSES[character.classId].mainAttribute;
  const stats: Stats = {
    atk: 6 + 2 * attributes[main],
    hp: 110 + 15 * (character.level - 1) + 9 * attributes.the + REALMS[character.realm].hpBonus,
    mp: 58 + 5 * (character.level - 1) + 4 * attributes.linh,
    def: 2 * character.level,
    crit: 12 + 1.2 * attributes.than,
    acc: 60 + 7 * character.level + 2.5 * attributes.than,
    eva: 4 + 1.6 * attributes.than,
  };
  for (const slot of SLOTS) {
    const item = character.equipment[slot];
    if (!item) continue;
    for (const [stat, value] of itemStats(item)) {
      stats[stat] += value;
    }
    for (const [stat, value] of item.bonusStats) {
      stats[stat] += value;
    }
    for (const [at, stat, value] of AWAKENED_STATS[slot]) {
      if (item.enhanceLevel >= at) {
        stats[stat] += value;
      }
    }
  }
  // thể chất của phái, tâm pháp và linh căn nhân lên sau cùng
  const { physique, skills } = CLASSES[character.classId];
  addBonus(stats, physique, 1);
  skills.forEach((skill, i) => addBonus(stats, skill.passive, character.skills[i]));
  addBonus(stats, ELEMENTS[character.spiritRoot].stats, 1);
  for (const stat of Object.keys(stats) as StatId[]) {
    stats[stat] = Math.round(stats[stat]);
  }
  return stats;
}

/** Chỉ số vừa giảm thì máu và linh lực không được vượt trần mới. */
export function clampVitals(character: Character) {
  const { hp, mp } = computeStats(character);
  character.hp = Math.min(character.hp, hp);
  character.mp = Math.min(character.mp, mp);
}

export const damageReduction = (def: number, attackerLevel: number) =>
  Math.min(0.75, def / (def + 100 + 20 * attackerLevel));

export const critRate = (crit: number) => Math.min(0.6, crit / (crit + 300));

export const dodgeRate = (eva: number, acc: number) => Math.min(0.4, eva / (eva + acc + 100));

export const elementMultiplier = (attacker: ElementId, defender: ElementId) =>
  ELEMENTS[attacker].beats === defender ? 1.15 : 1;

/** Chiến lực: chỉ để người chơi thấy mình mạnh lên, không dùng trong tính toán. */
export function combatPower(character: Character): number {
  const stats = computeStats(character);
  return Math.round(
    stats.atk * 6 * (1 + critRate(stats.crit) * 0.5) +
      stats.hp * 0.8 +
      stats.def * 5 +
      stats.mp * 0.4 +
      stats.eva * 1.5 +
      stats.acc * 0.5 +
      character.skills.reduce((a, b) => a + b * 25, 0),
  );
}

export const ATTRIBUTE_IDS = Object.keys(ATTRIBUTES) as AttributeId[];
