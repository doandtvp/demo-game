/** Đồ dùng chung khi viết chiêu. */
import type { SkillDef } from '../../content/classes/class-types';
import type { Motion } from '../../core/physics';
import { isAimable, isFlying } from '../../world/entities';
import type { Mob } from '../../world/entities';
import { canFit, hasFloorAt, isWithin } from '../../world/terrain';
import { mobsAround } from '../combat';
import type { Game } from '../game';

/** Dò va chạm bấy nhiêu lần dọc đường lướt. */
const DASH_CHECKS = 6;

/** Một lần tung chiêu. */
export interface Cast {
  player: Game;
  skill: SkillDef;
  damageMultiplier: number;
  /** Phần máu tối đa hồi được, với chiêu hồi máu. */
  healing: number;
  /** Phần công tăng thêm, với chiêu tăng công. */
  attackBoost: number;
  /** Lượt ngân lại của hồi âm: thân người không chuyển động nữa. */
  isEcho: boolean;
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
/** Đẩy thân người đi theo chiêu, và nhớ lại để máy khách phát lại được lúc đối chiếu với máy chủ. */
export function moveCaster(player: Game, change: Partial<Motion>) {
  Object.assign(player.motion, change);
  player.lastSkillMotion = { ...player.lastSkillMotion, ...change };
}
/** Chiêu có lướt hay bật nhảy thì thân người chuyển động ngay. */
export function startSkillMotion(player: Game, { dashTime, dashesBack, leapSpeed }: SkillDef) {
  if (dashTime) {
    moveCaster(player, { dashTimer: dashTime, dashDirection: dashesBack ? -1 : 1 });
  }
  if (leapSpeed && player.motion.onGround) {
    moveCaster(player, { vy: -leapSpeed });
  }
}
/** Trong lúc lướt không trúng đòn và chưa ra được chiêu khác, cộng thêm một chút. */
export function dash({ player, skill }: Cast, extraCast: number, extraInvulnerable: number) {
  const seconds = skill.dashTime!;
  player.castTimer = seconds + extraCast;
  player.invulnerableTimer = Math.max(player.invulnerableTimer, seconds + extraInvulnerable);
}

/** Lướt xuyên qua bầy quái, mỗi con chỉ trúng một lần. */
export function strikeWhileDashing(cast: Cast, onTouch: (mob: Mob, isFirstTouch: boolean) => void) {
  const { player, skill } = cast;
  const touched = new Set<number>();
  for (let i = 0; i <= DASH_CHECKS; i++) {
    player.schedule((i * skill.dashTime!) / DASH_CHECKS, () => {
      for (const mob of mobsAround(player, player.motion.x, player.motion.y, 24)) {
        onTouch(mob, !touched.has(mob.id));
        touched.add(mob.id);
      }
    });
  }
}

/** Mấy con gần nhất trong tầm, không kể mộc nhân. */
export function nearestMobs(player: Game, range: number, count: number): Mob[] {
  const { motion } = player;
  return player.mobs
    .filter(
      mob => player.canTouch(mob) && isAimable(mob) && isWithin(mob.body, motion, range, 130) && mob.def.ai !== 'dummy',
    )
    .sort((a, b) => Math.abs(a.body.x - motion.x) - Math.abs(b.body.x - motion.x))
    .slice(0, count);
}

/** Bật chiêu hộ thân. */
export function raiseGuard({ player, skill }: Cast) {
  player.shieldTimer = skill.guard!.seconds;
  player.shieldTickTimer = 0;
  if (skill.guard!.isSteady) {
    player.slowTimer = 0;
  }
}

/** Bật chiêu hóa thân. */
export function assumeForm({ player, skill }: Cast) {
  player.formTimer = skill.form!.seconds;
  player.formTickTimer = 0;
  player.absorbedDamage = 0;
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
