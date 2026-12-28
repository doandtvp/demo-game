/** Tự đánh và người chơi máy chọn chiêu nào lúc nào. */
import { CORE_SKILL_SLOT } from '../content/classes/class-types';
import type { SkillDef } from '../content/classes/class-types';
import type { Game } from '../game/game';
import { placeBehind } from '../game/stealth';
import { alliesAround, fallenAlliesAround } from '../game/support';
import { isFlying, isTooHeavy } from '../world/entities';
import type { Mob } from '../world/entities';
import { hasFloorAt } from '../world/terrain';

/** Thứ tự ưu tiên theo ô chiêu: chiêu mạnh trước. */
const SKILL_PRIORITY = [CORE_SKILL_SLOT, 5, 2, 4, 3, 1, 0];
const DASH_DISTANCE = 110;
const RETREAT_DISTANCE = 90;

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

/** Hộ thân: bật khi đang bị vây hoặc đã sứt mẻ. */
const guardRule: CastRule = (_game, target, { gap, crowd, isHurt }) =>
  gap < 60 && target.aggressive && (isHurt || crowd > 1);

/** Chiêu đánh quanh mình: đứng sát rồi mới tung. */
const closeRule =
  (maxGap: number): CastRule =>
  (_game, target, situation) =>
    situation.gap < maxGap && isWorthBigSkill(target, situation);

/** Lướt lùi: bị áp sát thì mới lùi, và sau lưng phải còn đất. */
const retreatRule: CastRule = (game, target, { gap }) => {
  const { x, y } = game.motion;
  const landingX = x - Math.sign(target.body.x - x) * RETREAT_DISTANCE;
  return gap < 45 && target.aggressive && hasFloorAt(game.world, landingX, y);
};

/** Hồi máu: mình hoặc đồng đội đứng gần đã sứt mẻ nhiều. */
const healRule: CastRule = (game, _target, _situation, skill) =>
  alliesAround(game, game.motion, skill.range).some(({ character, stats }) => character.hp < stats.hp * 0.7);

/** Vòng ra sau lưng: con có mai che lưng thì đừng. Thủ lĩnh và trùm đang vận đòn thì không quay lại kịp, nên canh đúng lúc đó mà tránh luôn. */
const slipBehindRule: CastRule = (game, target, situation, skill) =>
  target.def.shield?.side !== 'back' &&
  (!isTooHeavy(target) || target.state === 'wind') &&
  attackRule(game, target, situation, skill);

/** Nhát kết liễu: đợi địch vơi máu, trừ khi gặt được cả bầy. */
const reapRule: CastRule = (game, target, situation, skill) =>
  (situation.crowd > 2 || target.hp < target.stats.hp * 0.6) &&
  isWorthBigSkill(target, situation) &&
  horizontalRule(game, target, situation, skill);

/** Không ngã được mấy giây: để dành cho lúc đã sứt mẻ nhiều hoặc bị vây kín. */
const lastStandRule: CastRule = (game, target, { gap, crowd }) =>
  gap < 60 && target.aggressive && (crowd > 2 || game.character.hp < game.stats.hp * 0.55);

/** Có người ngã thì đỡ dậy ngay, còn không thì như chiêu hồi máu. */
const raiseRule: CastRule = (game, target, situation, skill) =>
  fallenAlliesAround(game, game.motion, skill.range).length > 0 || healRule(game, target, situation, skill);

/** Chiêu không có trong bảng thì theo luật chung của chiêu tấn công. */
const CAST_RULES: Partial<Record<string, CastRule>> = {
  kiem_khi: horizontalRule,
  ho_the: guardRule,
  van_kiem: horizontalRule,
  truy_anh: dashRule(0),
  kiem_vuc: closeRule(50),
  kiem_dan: (game, target, situation, skill) =>
    isWorthBigSkill(target, situation) && horizontalRule(game, target, situation, skill),
  ngu_hanh: (game, target, situation, skill) =>
    isWorthBigSkill(target, situation) && attackRule(game, target, situation, skill),
  kim_cuong: lastStandRule,
  cuu_tinh: (game, target, situation, skill) =>
    situation.isTough && target.aggressive && attackRule(game, target, situation, skill),
  phuong_minh: raiseRule,
  bach_quy: closeRule(60),
  long_quyen: horizontalRule,
  thuan_di: dashRule(-20),
  khai_son: (game, target, situation, skill) => !isFlying(target) && horizontalRule(game, target, situation, skill),
  huyen_thiet: guardRule,
  chan_dia: closeRule(45),
  man_nguu: dashRule(0),
  toan_phong: closeRule(50),
  khai_thien: (game, target, situation, skill) =>
    isWorthBigSkill(target, situation) && horizontalRule(game, target, situation, skill),
  dinh_than: (game, target, situation, skill) =>
    target.aggressive && (situation.isTough || situation.gap < 70) && attackRule(game, target, situation, skill),
  hoi_yen: retreatRule,
  hoi_xuan: healRule,
  lang_ba: dashRule(-20),
  tran_hon: (game, target, situation, skill) =>
    isWorthBigSkill(target, situation) && attackRule(game, target, situation, skill),
  cuu_tieu: closeRule(85),
  cau_hon: slipBehindRule,
  don_anh: guardRule,
  nguyet_nha: closeRule(50),
  di_hinh: (game, target, situation, skill) =>
    isWorthBigSkill(target, situation) &&
    slipBehindRule(game, target, situation, skill) &&
    placeBehind(game, target) !== null,
  toa_hon: (game, target, situation, skill) =>
    isWorthBigSkill(target, situation) && attackRule(game, target, situation, skill),
  vo_thuong: reapRule,
  xa_nhat: (game, target, situation, skill) =>
    isWorthBigSkill(target, situation) && attackRule(game, target, situation, skill),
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
