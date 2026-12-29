/** Ẩn thân và đánh sau lưng. */
import { CLASSES } from '../content/classes/classes';
import { PHYSICS } from '../core/physics';
import type { ClassId } from '../core/types';
import type { Mob } from '../world/entities';
import { isHeartDemon } from '../world/entities';
import { groundYBelow, hasClearLine, hasFloorAt } from '../world/terrain';
import type { Game } from './game';

/** Đòn trúng rồi còn khuất thêm bấy nhiêu giây, đủ để cả nhát quét cùng được tính là đánh lén. */
const REVEAL_SECONDS = 0.1;
/** Hiện ra cách mép thân nó bấy nhiêu. */
const BACK_GAP = 14;
/** Con bay cao hơn mặt đất quá mức này thì không có chỗ đứng sau lưng. */
const MAX_DROP = 70;

export const isHidden = (player: Game) => !!player.guard?.hides;

/** Lớp hộ thân của phái này là ẩn thân chứ không phải khiên. */
export const guardsByHiding = (classId: ClassId) => CLASSES[classId].skills.some(({ guard }) => guard?.hides);

export function reveal(player: Game) {
  player.shieldTimer = Math.min(player.shieldTimer, REVEAL_SECONDS);
}

/** Quái thường mất dấu người đang ẩn thân; thủ lĩnh, trùm và tâm ma vẫn đánh hơi ra. */
export const canSense = (mob: Mob, player: Game) =>
  !isHidden(player) || mob.rank === 2 || !!mob.def.boss || isHeartDemon(mob);

/** Đứng sau lưng con quái, hoặc nó không thấy mình, hoặc đang có lũ quỷ che mắt nó. */
export const isBehind = (player: Game, mob: Mob) =>
  isHidden(player) || !!player.form?.haunts || Math.sign(player.motion.x - mob.body.x) === -mob.face;

/** Chỗ đứng được ngay sau lưng con quái, không có thì trước mặt nó. Vướng tường hay không có đất thì trả về null. */
export function placeBehind(player: Game, { body, face }: Mob): { x: number; y: number } | null {
  const { world, motion } = player;
  const chest = PHYSICS.bodyHeight / 2;
  for (const side of [-face, face]) {
    // làm tròn để máy khách, vốn chỉ biết chỗ của quái tới một số lẻ, tính ra đúng chỗ này
    const x = Math.round(body.x + side * (body.w / 2 + BACK_GAP));
    const y = groundYBelow(world, x, body.y);
    const isOpen = hasClearLine(world, { x: motion.x, y: motion.y - chest }, { x, y: y - chest });
    if (y - body.y < MAX_DROP && hasFloorAt(world, x, y) && isOpen) return { x, y };
  }
  return null;
}
