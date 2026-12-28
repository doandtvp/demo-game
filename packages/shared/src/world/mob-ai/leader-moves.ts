/** Chiêu riêng của thủ lĩnh, chen vào giữa cách đánh thường của loài. */
import { LEADERS } from '../../content/mobs/mobs';
import type { LeaderDef, LeaderMove } from '../../content/mobs/mobs';
import { TILE } from '../../core/physics';
import type { Game } from '../../game/game';
import { isFlying } from '../entities';
import type { Mob, Shot } from '../entities';
import { addMob } from '../spawning';
import { groundYBelow, hasFloorAt } from '../terrain';
import type { World } from '../world';
import { aimAngle, clamp, faceToward, fireMobShot, placeHazard, rest, walk, windUp } from './shared';
import type { MobTurn } from './shared';

/** attackIndex dành riêng cho chiêu thủ lĩnh, để không lẫn với đòn thường của loài (0–2). */
export const LEADER_MOVE = 3;
const MAX_MINIONS = 2;

/** Trả về true nếu nhịp này đã dùng cho chiêu. */
export function tryLeaderMove(world: World, mob: Mob, turn: MobTurn): boolean {
  const leader = LEADERS[mob.type]!;
  if (!leader.moves.length) return false;
  const flying = isFlying(mob);
  mob.specialCooldown -= turn.dt;
  if (mob.state === 'wind' && mob.attackIndex === LEADER_MOVE) {
    if (!flying) {
      walk(world, mob, 0, turn.dt);
    }
    if (mob.stateTimer <= 0) {
      castMove(world, mob, leader.moves[mob.moveIndex], turn.target, leader.shotKind ?? 'dark');
      mob.attackIndex = 0;
      rest(mob, 0.9);
    }
    return true;
  }
  const free = mob.state === 'chase' || mob.state === 'rest';
  if (mob.specialCooldown > 0 || !mob.aggressive || !free || (!flying && !mob.body.onGround)) return false;
  mob.specialCooldown = world.rng.range(4.2, 6) * (mob.hp < mob.stats.hp * 0.4 ? 0.7 : 1);
  mob.moveIndex = chooseMove(world, mob, leader);
  faceToward(mob, turn.dx);
  windUp(mob, leader.moves[mob.moveIndex] === 'quake' ? 0.55 : 0.75, LEADER_MOVE);
  world.emit({ type: 'effect', effect: 'omen', x: mob.body.x, y: mob.body.y - mob.body.h - 10 });
  return true;
}

/** Chỉ gọi đàn em khi đã mất kha khá máu và bên cạnh còn ít đàn em. */
function chooseMove(world: World, mob: Mob, leader: LeaderDef): number {
  const canCall = mob.hp < mob.stats.hp * 0.7 && world.countMinions(mob) < MAX_MINIONS;
  const usable = leader.moves.map((_, index) => index).filter(index => leader.moves[index] !== 'call' || canCall);
  return world.rng.pick(usable.length ? usable : [0]);
}

function castMove(world: World, mob: Mob, move: LeaderMove, target: Game, shotKind: Shot['kind']) {
  switch (move) {
    case 'quake':
      return quake(world, mob);
    case 'rain':
      return rain(world, mob);
    case 'volley':
      return volley(world, mob, target, shotKind);
    case 'call':
      return callMinions(world, mob);
  }
}

/** Gai đá mọc lan dần ra hai bên. */
function quake(world: World, mob: Mob) {
  world.emit({ type: 'effect', effect: 'slam', x: mob.body.x, y: mob.homeY, radius: 46 });
  for (const step of [-3, -2, -1, 1, 2, 3]) {
    world.schedule(Math.abs(step) * 0.16, () => {
      const x = mob.body.x + step * 46;
      if (mob.state !== 'dead' && hasFloorAt(world, x, mob.homeY)) {
        placeHazard(world, mob, { kind: 'spike', x, y: mob.homeY, w: 40, h: 46, delay: 0.62, power: 1 });
      }
    });
  }
}

/** Gai trồi dưới chân những người ở gần, đợt lẻ thì lệch đi một chút. */
function rain(world: World, mob: Mob) {
  for (let i = 0; i < 6; i++) {
    world.schedule(i * 0.24, () => {
      if (mob.state === 'dead') return;
      const nearby = world.players.filter(
        player => player.isMobActive(mob) && player.deadTimer <= 0 && Math.abs(player.motion.x - mob.body.x) < 320,
      );
      if (!nearby.length) return;
      const { motion } = world.rng.pick(nearby);
      const x = motion.x + (i % 2 ? world.rng.range(-60, 60) : 0);
      const y = groundYBelow(world, x, motion.y);
      placeHazard(world, mob, { kind: 'spike', x, y, w: 38, h: 60, delay: 0.8, power: 0.95 });
    });
  }
}

/** Năm viên đạn xòe quạt; sóng gió thì tỏa sát đất sang hai bên. */
function volley(world: World, mob: Mob, target: Game, kind: Shot['kind']) {
  const angle = aimAngle(mob, target);
  const base = { radius: 8, life: 2, damage: mob.stats.atk * 0.7 };
  for (let i = -2; i <= 2; i++) {
    if (kind === 'gust') {
      fireMobShot(world, mob, kind, i < 0 ? Math.PI : 0, 140 + Math.abs(i) * 40, {
        ...base,
        piercing: true,
        y: mob.homeY - 9,
        vy: 0,
      });
    } else {
      fireMobShot(world, mob, kind, angle + i * 0.22, 140, base);
    }
  }
}

function callMinions(world: World, mob: Mob) {
  const x0 = mob.minX / TILE;
  const x1 = mob.maxX / TILE - 1;
  for (const side of [-1, 1]) {
    const minion = addMob(world, mob.type, x0, x1, mob.homeY / TILE, {
      at: clamp(mob.body.x / TILE + side * 3, x0, x1),
      rank: 0,
      level: mob.level - 1,
      once: true,
    });
    minion.aggressive = true;
    minion.leaderId = mob.id;
  }
}
