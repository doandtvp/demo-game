/** Thứ mỗi phái tích dần trong lúc đánh rồi dồn vào chiêu kế: Huyết Khí, Tiễn Ý, Nốt Nhạc. Bảng nằm ở `charge` của từng phái. */
import type { ChargeDef, SkillDef } from '../content/classes/class-types';
import type { Mob } from '../world/entities';
import type { Game } from './game';

function addCharge(player: Game) {
  player.charge = Math.min(player.classDef.charge!.max, player.charge + 1);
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

/** Dồn hết vào một chiêu. Loại phải đầy mà chưa đầy thì giữ lại, không tiêu. */
export function spendCharge(player: Game, skill: SkillDef): { multiplier: number; echo?: ChargeDef['echo'] } {
  const { charge } = player.classDef;
  // chiêu không gây sát thương thì chỉ có hồi âm mới có ích
  const isUseful = charge && (skill.damage || charge.echo);
  if (!isUseful || (charge.needsFull && player.charge < charge.max)) return { multiplier: 1 };
  const multiplier = 1 + charge.bonus * player.charge;
  player.charge = 0;
  return { multiplier, echo: charge.echo };
}
