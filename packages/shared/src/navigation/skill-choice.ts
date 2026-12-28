/** Tự đánh và người chơi máy chọn chiêu nào lúc nào. */
import type { SkillDef } from '../content/classes/class-types';
import type { Game } from '../game/game';
import type { Mob } from '../world/entities';
import { hasFloorAt } from '../world/terrain';

/** Thứ tự ưu tiên theo ô chiêu: chiêu mạnh trước. */
const SKILL_PRIORITY = [5, 2, 4, 3, 1, 0];
const DASH_DISTANCE = 110;

/** Những điều cần biết về trận đánh để quyết định có nên ra chiêu không. */
interface FightSituation {
  gap: number;
  crowd: number;
  isTough: boolean;
  isHurt: boolean;
}
function assessFight(game: Game, target: Mob): FightSituation {
  const crowd = game.mobs.filter(
    mob =>
      game.isMobActive(mob) &&
      mob.def.ai !== 'dummy' &&
      Math.abs(mob.body.x - target.body.x) < 80 &&
      Math.abs(mob.body.y - target.body.y) < 50,
  ).length;
  return {
    gap: Math.abs(target.body.x - game.motion.x) - target.body.w / 2,
    crowd,
    isTough: target.hp > game.stats.atk * 5,
    isHurt: game.character.hp < game.stats.hp * 0.9,
  };
}

type CastRule = (game: Game, target: Mob, situation: FightSituation, skill: SkillDef) => boolean;

const isWorthBigSkill = (target: Mob, { crowd, isTough }: FightSituation) =>
  target.aggressive && (crowd > 1 || isTough);

/** Chiêu lướt: đừng lướt xuống vực hoặc ra khỏi sân. */
const dashRule =
  (minGap: number): CastRule =>
  (game, target, situation) => {
    const { x, y } = game.motion;
    const landingX = x + Math.sign(target.body.x - x) * DASH_DISTANCE;
    const isInReach = situation.gap > minGap && situation.gap < 90;
    return isInReach && isWorthBigSkill(target, situation) && hasFloorAt(game.world, landingX, y);
  };

/** Đừng phí chiêu lớn lên con sắp ngã. */
const attackRule: CastRule = (game, target, { gap, crowd }, skill) =>
  gap <= skill.range * 0.8 && (skill === game.classDef.skills[0] || crowd >= 2 || target.hp >= game.stats.atk * 1.5);

/** Chiêu bay ngang, không với tới mục tiêu lệch độ cao, trừ con đang bổ nhào xuống. */
const horizontalRule: CastRule = (game, target, situation, skill) => {
  const { y } = game.motion;
  const isLevel = Math.abs(target.body.y - y) <= 34;
  const willSwoopDown = target.def.ai === 'fly' && target.body.y > y - 50;
  return (isLevel || willSwoopDown) && attackRule(game, target, situation, skill);
};

/** Chiêu không có trong bảng thì theo luật chung của chiêu tấn công. */
const CAST_RULES: Partial<Record<string, CastRule>> = {
  kiem_khi: horizontalRule,
  ho_the: (_game, target, { gap, crowd, isHurt }) => gap < 60 && target.aggressive && (isHurt || crowd > 1),
  van_kiem: horizontalRule,
  truy_anh: dashRule(0),
  kiem_vuc: (_game, target, situation) => situation.gap < 50 && isWorthBigSkill(target, situation),
  long_quyen: horizontalRule,
  thuan_di: dashRule(-20),
};

/** Chọn chiêu hợp lúc: chiêu lớn dành cho bầy đông hoặc con trâu, chiêu lướt chỉ dùng khi còn đủ chỗ. Trả về -1 nếu nên đánh thường. */
export function chooseSkill(game: Game, target: Mob, allowed: readonly boolean[] = []): number {
  if (game.castTimer > 0 || game.motion.flying) return -1;
  const { character, classDef, skillCooldowns } = game;
  const situation = assessFight(game, target);
  const isReady = (slot: number) =>
    allowed[slot] !== false &&
    !!character.skills[slot] &&
    skillCooldowns[slot] <= 0 &&
    character.mp >= classDef.skills[slot].mp;
  const isWorthCasting = (slot: number) => {
    const skill = classDef.skills[slot];
    return (CAST_RULES[skill.id] ?? attackRule)(game, target, situation, skill);
  };
  return SKILL_PRIORITY.find(slot => isReady(slot) && isWorthCasting(slot)) ?? -1;
}
