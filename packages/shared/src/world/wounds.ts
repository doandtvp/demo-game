/** Vết thương mất máu dần trên người quái: lửa cháy, chảy máu. */
import { elementMultiplier } from '../character/stats';
import type { Game } from '../game/game';
import { attackNow } from '../game/support';
import type { Mob, Wound } from './entities';
import type { World } from './world';

const WOUND_KINDS = ['burn', 'bleed'] as const;
type WoundKind = (typeof WOUND_KINDS)[number];

/** Mỗi giây mất máu bằng `damageMultiplier` phần công của người gây ra. */
export function inflictWound(
  mob: Mob,
  kind: WoundKind,
  attacker: Game,
  wound: { seconds: number; damageMultiplier: number },
) {
  if (mob.def.ai === 'dummy') return;
  mob[kind] = {
    timer: Math.max(mob[kind].timer, wound.seconds),
    damage: Math.max(1, Math.round(attackNow(attacker) * wound.damageMultiplier)),
    owner: attacker,
  };
}

/** Mỗi giây một nhịp, cũng tính khắc hệ như đòn đánh. Trả về true nếu mất máu tới chết. */
export function tickWounds(world: World, mob: Mob, dt: number): boolean {
  for (const kind of WOUND_KINDS) {
    tickWound(world, mob, mob[kind], dt);
  }
  return mob.state === 'dead';
}
function tickWound(world: World, mob: Mob, wound: Wound, dt: number) {
  if (wound.timer <= 0) return;
  const secondsLeft = Math.ceil(wound.timer);
  wound.timer -= dt;
  if (Math.ceil(wound.timer) === secondsLeft) return;
  const { owner, damage } = wound;
  const element = owner ? elementMultiplier(owner.character.spiritRoot, mob.def.element) : 1;
  world.damageMob(mob, Math.round(damage * element), false, element > 1, owner);
}

/** Người gây ra đã rời khu: vết thương vẫn còn nhưng không tính cho ai nữa. */
export function forgetWoundOwner(mob: Mob, player: Game) {
  for (const kind of WOUND_KINDS) {
    if (mob[kind].owner === player) {
      mob[kind].owner = undefined;
    }
  }
}
