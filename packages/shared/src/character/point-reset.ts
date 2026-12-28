/** Tẩy điểm: trả vàng để lấy lại điểm tiềm năng hoặc điểm kỹ năng rồi chia lại từ đầu. */
import type { Character } from '../core/types';
import { attributePointsSpent, skillPointsSpent, startingAttributes } from './character';
import { clampVitals } from './stats';

const RESET_GOLD_PER_LEVEL = 100;
/** Giá tẩy điểm, tiềm năng hay kỹ năng cũng như nhau. */
export const resetCost = ({ level }: Character) => level * RESET_GOLD_PER_LEVEL;

function payForReset(character: Character, pointsSpent: number): boolean {
  if (pointsSpent <= 0 || character.gold < resetCost(character)) return false;
  character.gold -= resetCost(character);
  return true;
}

/** Lấy lại mọi điểm tiềm năng đã cộng để chia lại từ đầu. */
export function resetAttributes(character: Character): boolean {
  const pointsSpent = attributePointsSpent(character);
  if (!payForReset(character, pointsSpent)) return false;
  character.attributes = startingAttributes();
  character.attributePoints += pointsSpent;
  clampVitals(character);
  return true;
}

/** Quên hết chiêu thức và tâm pháp, lấy lại đủ điểm kỹ năng. */
export function resetSkills(character: Character): boolean {
  const pointsSpent = skillPointsSpent(character);
  if (!payForReset(character, pointsSpent)) return false;
  character.skills = character.skills.map(() => 0);
  character.skillPoints += pointsSpent;
  clampVitals(character);
  return true;
}
