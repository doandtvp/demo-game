/** Khống chế quái: giữ chân, làm choáng, khiêu khích. */
import type { Game } from '../game/game';
import { isHeartDemon } from './entities';
import type { HoldKind, Mob } from './entities';

/** Trùm không bị khống chế, thay vào đó hở thế thủ trong bấy nhiêu giây và chỉ còn bấy nhiêu phần phòng thủ. */
const BREAK_SECONDS = 5;
const BROKEN_DEFENSE = 0.6;
/** Thủ lĩnh và tâm ma vùng ra nhanh. */
const STRONG_HOLD_SECONDS = 0.7;
/** Đòn đánh thức kẻ đang ngủ đau gấp bấy nhiêu, tỉnh dậy còn chậm chân bấy nhiêu giây. */
const SLEEPER_DAMAGE = 1.6;
const DROWSY_SECONDS = 2;

/** Giữ chân một con quái: đứng im, đòn đang vận cũng hỏng. */
export function holdMob(mob: Mob, seconds: number, kind: HoldKind) {
  if (mob.def.boss) {
    mob.brokenTimer = BREAK_SECONDS;
    return;
  }
  const isStrong = isHeartDemon(mob) || mob.rank === 2;
  mob.rootTimer = isStrong ? Math.min(STRONG_HOLD_SECONDS, seconds) : seconds;
  mob.heldBy = kind;
}

/** Đang ngủ thì đòn trúng làm tỉnh dậy, lơ mơ một lúc. Trả về hệ số nhân sát thương của đòn đó. */
export function wakeSleeper(mob: Mob): number {
  if (mob.rootTimer <= 0 || mob.heldBy !== 'sleep') return 1;
  mob.rootTimer = 0;
  mob.slowTimer = Math.max(mob.slowTimer, DROWSY_SECONDS);
  return SLEEPER_DAMAGE;
}

/** Khiêu khích: trong bấy nhiêu giây con quái chỉ đánh người này, dù ai gây nhiều sát thương hơn. */
export function tauntMob(mob: Mob, player: Game, seconds: number) {
  mob.tauntTimer = seconds;
  mob.tauntedBy = player;
}

export const defenseOf = ({ stats, brokenTimer }: Pick<Mob, 'stats' | 'brokenTimer'>) =>
  stats.def * (brokenTimer > 0 ? BROKEN_DEFENSE : 1);
