/** Tung một chiêu. Cách đánh của từng chiêu nằm ở file của phái đó, con số nằm ở content/classes/. */
import { ACTIVE_SKILL_COUNT } from '../../content/classes/class-types';
import type { SkillDef } from '../../content/classes/class-types';
import type { ClassId } from '../../core/types';
import { isWithin } from '../../world/terrain';
import { spendCharge } from '../charge';
import { COMBAT_TIME } from '../combat';
import type { Game } from '../game';
import { targetMob } from '../targeting';
import { startSkillMotion } from './cast-kit';
import type { Cast, SkillBook } from './cast-kit';
import { CUNG_TU_SKILLS } from './cung-tu';
import { KIEM_TU_SKILLS } from './kiem-tu';
import { PHAP_TU_SKILLS } from './phap-tu';
import { THE_TU_SKILLS } from './the-tu';

const SKILL_BOOKS: Record<ClassId, SkillBook> = {
  kiem: KIEM_TU_SKILLS,
  phap: PHAP_TU_SKILLS,
  the: THE_TU_SKILLS,
  cung: CUNG_TU_SKILLS,
};

export function skillDamage(player: Game, index: number): number {
  const skill = player.classDef.skills[index];
  return skill.damage + skill.damagePerLevel * (Math.max(1, player.character.skills[index]) - 1);
}

export function castSkill(player: Game, index: number) {
  const { character, motion } = player;
  const skill: SkillDef | undefined = player.classDef.skills[index];
  if (!skill || index >= ACTIVE_SKILL_COUNT || player.skillCooldowns[index] > 0 || player.castTimer > 0) return;
  if (!character.skills[index]) {
    const text =
      character.level < skill.level ? `${skill.name} mở ở cấp ${skill.level}` : `Chưa lĩnh ngộ ${skill.name}`;
    return player.emit({ type: 'warn', text });
  }
  if (character.mp < skill.mp) return player.emit({ type: 'warn', text: 'Không đủ linh lực' });
  const chosen = targetMob(player);
  const target = chosen && isWithin(chosen.body, motion, skill.range + chosen.body.w, 90) ? chosen : undefined;
  const { free, targeted: needsTarget } = SKILL_BOOKS[character.classId];
  const targeted = needsTarget[skill.id];
  if (targeted && !target) return player.emit({ type: 'warn', text: 'Cần có mục tiêu trong tầm' });
  if (target && !player.inputResolved) {
    motion.face = target.body.x >= motion.x ? 1 : -1;
  }
  character.mp -= skill.mp;
  player.skillCooldowns[index] = skill.cooldown;
  player.castTimer = 0.28;
  player.combatTimer = COMBAT_TIME;
  player.emit({ type: 'cast', skill: index });
  startSkillMotion(motion, skill);
  const damageMultiplier = skillDamage(player, index) * (skill.damage ? spendCharge(player) : 1);
  const cast: Cast = { player, skill, damageMultiplier, target };
  if (targeted && target) {
    targeted({ ...cast, target });
  } else {
    free[skill.id]?.(cast);
  }
}
