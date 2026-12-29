/** Chọn mục tiêu và trợ giúp điều khiển khi người chơi giữ nút đánh. */
import { EMPTY, TILE, tileAt } from '../core/physics';
import { isAimable } from '../world/entities';
import type { Mob } from '../world/entities';
import { isWithin } from '../world/terrain';
import type { Game } from './game';
import type { Input } from './input';

export function targetMob(player: Game): Mob | undefined {
  return player.mobs.find(mob => mob.id === player.targetId && canAimAt(player, mob));
}

function canAimAt(player: Game, mob: Mob) {
  return player.isMobActive(mob) && isAimable(mob);
}

/** Trợ giúp điều khiển: chọn mục tiêu, tự áp sát khi giữ nút đánh ngoài tầm, giống dòng game gốc. */
export function applyAimAssist(player: Game, input: Input): Input {
  const motion = player.motion;
  let move = input.move;
  let face = 0;
  if (input.targetId) {
    player.targetId = input.targetId;
  }
  if (input.nextTarget) {
    cycleTarget(player);
  }
  autoTarget(player);
  const target = targetMob(player);
  // đang lướt xuyên qua mục tiêu mà xoay mặt lại thì cú lướt bị quay ngược
  const isFree = !motion.flying && motion.dashTimer <= 0;
  if (input.attack && Math.abs(move) < 0.1 && target && isFree) {
    const dx = target.body.x - motion.x;
    const gap = Math.abs(dx) - target.body.w / 2;
    const near = gap > player.classDef.basic.range * 0.8 && gap < 210 && Math.abs(target.body.y - motion.y) < 40;
    if (
      near &&
      (!motion.onGround || hasFooting(player, motion.x + Math.sign(dx) * 9, motion.y, target.body.y - motion.y))
    ) {
      move = Math.sign(dx);
    } else if (player.attackCooldown <= 0) {
      face = dx >= 0 ? 1 : -1;
    }
  }
  if (face) {
    motion.face = face as 1 | -1;
  }
  return { ...input, move, face, targetId: player.targetId };
}

function autoTarget(player: Game) {
  const current = targetMob(player);
  const motion = player.motion;
  if (current && isWithin(current.body, motion, 260, 130)) return;
  let best = 0;
  let bestDistance = 1e9;
  for (const mob of player.mobs) {
    if (!canAimAt(player, mob) || !isWithin(mob.body, motion, 210, 80)) continue;
    const dx = mob.body.x - motion.x;
    const distance =
      Math.abs(dx) +
      Math.abs(mob.body.y - motion.y) * 2 +
      (Math.sign(dx) !== motion.face ? 60 : 0) +
      (mob.def.ai === 'dummy' ? 40 : 0);
    if (distance < bestDistance) {
      bestDistance = distance;
      best = mob.id;
    }
  }
  player.targetId = best;
}

function cycleTarget(player: Game) {
  const mobs = player.mobs
    .filter(mob => canAimAt(player, mob) && isWithin(mob.body, player.motion, 250, 120))
    .sort((a, b) => a.body.x - b.body.x);
  if (mobs.length) {
    player.targetId = mobs[(mobs.findIndex(mob => mob.id === player.targetId) + 1) % mobs.length].id;
  }
}

/** Bước tới đây có chỗ đặt chân không. Mục tiêu ở thấp hơn thì được phép tụt xuống ngang tầm nó. */
function hasFooting(player: Game, x: number, y: number, drop: number) {
  const column = Math.floor(x / TILE);
  const row = Math.round(y / TILE);
  for (let step = 0; step <= Math.max(0, Math.round(drop / TILE)); step++) {
    if (tileAt(player.map.tiles, column, row + step) !== EMPTY) return true;
  }
  return false;
}
