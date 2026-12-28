/** Thứ mỗi phái tích dần trong lúc đánh rồi dồn vào chiêu kế: Huyết Khí, Tiễn Ý, Nốt Nhạc, Hồn Ấn. Bảng nằm ở `charge` của từng phái. */
import type { ChargeDef, SkillDef } from '../content/classes/class-types';
import type { Mob } from '../world/entities';
import type { Game } from './game';
import { isBehind } from './stealth';

function addCharge(player: Game, points = 1) {
  player.charge = Math.min(player.classDef.charge!.max, player.charge + points);
}

export function chargeFromWound(player: Game) {
  if (player.classDef.charge?.whenHurt) {
    addCharge(player);
  }
}

export function chargeFromShot(player: Game, mob: Mob) {
  const from = player.classDef.charge?.shotFrom;
  if (from !== undefined && Math.abs(mob.body.x - player.motion.x) >= from) {
    addCharge(player);
  }
}

/** Một nhát đòn thường cận chiến vừa trúng những con này: cả nhát chỉ tích một lần. */
export function chargeFromStrike(player: Game, struck: Mob[]) {
  const points = player.classDef.charge?.forStrike;
  if (points && struck.length) {
    addCharge(player, struck.some(mob => isBehind(player, mob)) ? points.behind : points.front);
  }
}

/** Dồn hết vào một chiêu. Loại phải đầy mà chưa đầy thì giữ lại, không tiêu. */
export function spendCharge(player: Game, skill: SkillDef): { multiplier: number; echo?: ChargeDef['echo'] } {
  const { charge } = player.classDef;
  // chiêu không gây sát thương thì chỉ có hồi âm mới có ích; gọi quỷ thì để dành cho những đòn đánh sau đó
  const isUseful = charge && ((skill.damage && !skill.form?.haunts) || charge.echo);
  if (!isUseful || (charge.needsFull && player.charge < charge.max)) return { multiplier: 1 };
  const multiplier = 1 + charge.bonus * player.charge;
  player.charge = 0;
  return { multiplier, echo: charge.echo };
}
