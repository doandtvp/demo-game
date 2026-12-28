/** Đồ dùng chung khi viết chiêu. */
import type { SkillDef } from '../../content/classes/class-types';
import { isFlying } from '../../world/entities';
import type { Mob } from '../../world/entities';
import { canFit, hasFloorAt } from '../../world/terrain';
import type { Game } from '../game';

/** Một lần tung chiêu. */
export interface Cast {
  player: Game;
  skill: SkillDef;
  damageMultiplier: number;
  /** Mục tiêu trong tầm, nếu có. */
  target?: Mob;
}
/** Chiêu phải có mục tiêu mới tung được. */
export type TargetedCast = Cast & { target: Mob };

/** Chiêu của một phái, theo mã chiêu. */
export interface SkillBook {
  /** Tung lúc nào cũng được. */
  free: Partial<Record<string, (cast: Cast) => void>>;
  /** Phải có mục tiêu trong tầm mới tung được. */
  targeted: Partial<Record<string, (cast: TargetedCast) => void>>;
}

/** Lặp lại một việc nhiều lần, cách đều nhau, bắt đầu sau `delay` giây. */
export function repeat(player: Game, times: number, delay: number, interval: number, action: (index: number) => void) {
  for (let i = 0; i < times; i++) {
    player.schedule(delay + i * interval, () => action(i));
  }
}
/** Lướt đi và không trúng đòn trong lúc lướt, cộng thêm một chút. */
export function dash(player: Game, seconds: number, extraCast: number, extraInvulnerable: number) {
  player.motion.dashTimer = seconds;
  player.castTimer = seconds + extraCast;
  player.invulnerableTimer = Math.max(player.invulnerableTimer, seconds + extraInvulnerable);
}

/** Bật chiêu hộ thân. */
export function raiseGuard({ player, skill }: Cast) {
  player.shieldTimer = skill.guard!.seconds;
  player.shieldTickTimer = 0;
}

/** Kéo một con quái về phía x nếu chỗ đó đứng được; đang vận đòn thì hỏng đòn. */
export function dragTo(player: Game, mob: Mob, x: number) {
  if (mob.def.boss || mob.rank === 2 || mob.def.ai === 'dummy' || mob.state === 'dead') return;
  const { world } = player;
  const toX = mob.body.x + Math.max(-34, Math.min(34, x - mob.body.x));
  if ((isFlying(mob) || hasFloorAt(world, toX, mob.homeY)) && canFit(world, mob, toX, mob.body.y)) {
    mob.body.x = toX;
    if (mob.state === 'wind') {
      mob.state = 'chase';
    }
  }
}
