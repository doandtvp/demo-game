/** Thứ mỗi phái tích dần trong lúc đánh rồi dồn vào chiêu kế: Huyết Khí, Tiễn Ý. Bảng nằm ở `charge` của từng phái. */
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

export function chargeFromFarShot(player: Game, mob: Mob) {
  const from = player.classDef.charge?.farShotFrom;
  if (from && Math.abs(mob.body.x - player.motion.x) >= from) {
    addCharge(player);
  }
}

/** Dồn hết vào một chiêu. Trả về hệ số nhân sát thương; loại phải đầy mà chưa đầy thì giữ lại, không tiêu. */
export function spendCharge(player: Game): number {
  const { charge } = player.classDef;
  if (!charge || (charge.needsFull && player.charge < charge.max)) return 1;
  const multiplier = 1 + charge.bonus * player.charge;
  player.charge = 0;
  return multiplier;
}
