/** Tung một chiêu. Cách đánh của từng chiêu nằm ở file của phái đó, con số nằm ở content/classes/. */
import { ACTIVE_SKILL_SLOTS } from '../../content/classes/class-types';
import type { LeveledValue, SkillDef } from '../../content/classes/class-types';
import type { ClassId } from '../../core/types';
import type { Mob } from '../../world/entities';
import { isWithin } from '../../world/terrain';
import { spendCharge } from '../charge';
import { COMBAT_TIME } from '../combat';
import type { Game } from '../game';
import { targetMob } from '../targeting';
import { ANH_TU_SKILLS } from './anh-tu';
import { CAM_TU_SKILLS } from './cam-tu';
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
  cam: CAM_TU_SKILLS,
  anh: ANH_TU_SKILLS,
};

const skillLevel = (player: Game, index: number) => Math.max(1, player.character.skills[index]);

export function skillDamage(player: Game, index: number): number {
  const skill = player.classDef.skills[index];
  return skill.damage + skill.damagePerLevel * (skillLevel(player, index) - 1);
}

export const valueAtLevel = ({ base, perLevel }: LeveledValue, level: number) => base + perLevel * (level - 1);

export function castSkill(player: Game, index: number) {
  const { character, motion } = player;
  const skill: SkillDef | undefined = player.classDef.skills[index];
  if (!skill || !ACTIVE_SKILL_SLOTS.includes(index)) return;
  if (player.skillCooldowns[index] > 0 || player.castTimer > 0) return;
  if (!character.skills[index]) {
    const text =
      character.level < skill.level ? `${skill.name} mở ở cấp ${skill.level}` : `Chưa lĩnh ngộ ${skill.name}`;
    return player.emit({ type: 'warn', text });
  }
  if (character.mp < skill.mp) return player.emit({ type: 'warn', text: 'Không đủ linh lực' });
  const chosen = targetMob(player);
  const target = chosen && isWithin(chosen.body, motion, skill.range + chosen.body.w, 90) ? chosen : undefined;
  const needsTarget = !!SKILL_BOOKS[character.classId].targeted[skill.id];
  if (needsTarget && !target) return player.emit({ type: 'warn', text: 'Cần có mục tiêu trong tầm' });
  if (target && !player.inputResolved) {
    motion.face = target.body.x >= motion.x ? 1 : -1;
  }
  character.mp -= skill.mp;
  player.skillCooldowns[index] = skill.cooldown;
  player.castTimer = 0.28;
  player.combatTimer = COMBAT_TIME;
  player.emit({ type: 'cast', skill: index });
  startSkillMotion(player, skill);
  perform(player, index, target);
}

/** Ra chiêu, có hồi âm thì hẹn ngân lại lần nữa. */
function perform(player: Game, index: number, target?: Mob) {
  const skill = player.classDef.skills[index];
  const level = skillLevel(player, index);
  const { multiplier, echo } = spendCharge(player, skill);
  const cast: Cast = {
    player,
    skill,
    damageMultiplier: skillDamage(player, index) * multiplier,
    healing: skill.heal ? valueAtLevel(skill.heal, level) : 0,
    attackBoost: skill.attackBoost ? valueAtLevel(skill.attackBoost, level) : 0,
    isEcho: false,
    target,
  };
  runCast(cast);
  if (!echo) return;
  const { delay, power } = echo;
  player.schedule(delay, () =>
    runCast({
      ...cast,
      damageMultiplier: cast.damageMultiplier * power,
      healing: cast.healing * power,
      isEcho: true,
    }),
  );
}

function runCast(cast: Cast) {
  const { player, skill, target } = cast;
  const { free, targeted } = SKILL_BOOKS[player.character.classId];
  if (target && targeted[skill.id]) {
    targeted[skill.id]!({ ...cast, target });
  } else {
    free[skill.id]?.(cast);
  }
}
