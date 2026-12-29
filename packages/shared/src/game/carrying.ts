/** Đồ cầm trên tay để ném: đang cầm thì đòn đánh kế tiếp là ném nó đi. */
import { canSwallow, choke } from '../world/mob-ai/fish-head';
import { returnTear } from '../world/mob-ai/mermaid-queen';
import type { Mob, Shot } from '../world/entities';
import { fireShot } from './combat';
import type { Game } from './game';
import { targetMob } from './targeting';

export type CarriedKind = 'iron' | 'pearl';
interface CarriedDef {
  /** Cầm được bấy lâu thì nguội, phải bỏ. */
  seconds: number;
  shot: Pick<Shot, 'kind' | 'life' | 'radius' | 'damageMultiplier'> & { speed: number };
  /** Ném trúng rồi thì sao. Trả về false là không ăn thua, chỉ tính như một đòn thường. */
  land(player: Game, mob: Mob): boolean;
}
export const CARRIED: Record<CarriedKind, CarriedDef> = {
  iron: {
    seconds: 14,
    shot: { kind: 'iron', speed: 330, life: 1, radius: 9, damageMultiplier: 1 },
    land(player, mob) {
      if (!canSwallow(mob)) return false;
      choke(player, mob);
      return true;
    },
  },
  pearl: {
    seconds: 12,
    shot: { kind: 'pearl', speed: 330, life: 1, radius: 9, damageMultiplier: 1 },
    land(player, mob) {
      if (mob.def.ai !== 'weep') return false;
      returnTear(player, mob);
      return true;
    },
  },
};
export const CARRIED_KINDS = Object.keys(CARRIED) as CarriedKind[];
/** Ném xa được chừng này. */
export const THROW_RANGE = 300;
const THROW_COOLDOWN = 0.5;

export function pickUp(player: Game, kind: CarriedKind) {
  player.carrying = kind;
  player.carryTimer = CARRIED[kind].seconds;
}
export function throwCarried(player: Game) {
  const kind = player.carrying!;
  const target = targetMob(player);
  player.carrying = null;
  player.attackCooldown = THROW_COOLDOWN;
  player.emit({ type: 'swing', combo: 1 });
  fireShot(player, { ...CARRIED[kind].shot, thrown: kind, targetId: 0, aimAt: target });
}
