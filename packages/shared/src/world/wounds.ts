/** Vết thương mất máu dần trên người quái. */
import { elementMultiplier } from '../character/stats';
import type { Game } from '../game/game';
import type { Mob, Wound } from './entities';
import type { World } from './world';

/** Đốt cháy một con quái trong vài giây. */
export function ignite(mob: Mob, attacker: Game, seconds: number, damageMultiplier: number) {
  if (mob.def.ai === 'dummy') return;
  mob.burn = {
    timer: Math.max(mob.burn.timer, seconds),
    damage: Math.max(1, Math.round(attacker.stats.atk * damageMultiplier)),
    owner: attacker,
  };
}

/** Mỗi giây một nhịp, cũng tính khắc hệ như đòn đánh. Trả về true nếu mất máu tới chết. */
export function tickWounds(world: World, mob: Mob, dt: number): boolean {
  tickWound(world, mob, mob.burn, dt);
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
  if (mob.burn.owner === player) {
    mob.burn.owner = undefined;
  }
}
