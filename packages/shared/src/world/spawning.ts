/** Đặt quái vào khu và tính thời gian mọc lại. */
import { leaderLevel, MOBS } from '../content/mobs/mobs';
import type { MobDef } from '../content/mobs/mob-types';
import { TILE } from '../core/physics';
import type { MobId, Rank } from '../core/types';
import type { Game } from '../game/game';
import { createMob, isFlying, isHeartDemon } from './entities';
import type { Mob } from './entities';
import { mobStats } from './mob-stats';
import { canFit } from './terrain';
import type { World } from './world';

/** Bao lâu thì thủ lĩnh hiện lại. */
export const LEADER_RESPAWN_TIME = 180;
/** Loài bay lơ lửng cách mặt đất bấy nhiêu. */
const HOVER_HEIGHT = 52;
const ELITE_CHANCE = 0.05;

/** Máu của tâm ma tính theo sức đánh của chính người độ kiếp. */
export const shadowMobHp = (player: Game) => Math.round(player.stats.atk * 26);

export function populate(world: World) {
  if (world.replica) return;
  for (const spawn of world.map.spawns) {
    for (let i = 0; i < spawn.count; i++) {
      addMob(world, spawn.mob, spawn.x0, spawn.x1, spawn.y, spawn.leader ? { rank: 2 } : {});
    }
  }
}

export interface AddMobOptions {
  /** Cột đứng; bỏ trống thì chọn ngẫu nhiên trong ổ. */
  at?: number;
  /** Người đang độ kiếp, chỉ dùng cho tâm ma. */
  owner?: Game;
  rank?: Rank;
  level?: number;
  /** Nhân thêm máu, dùng trong bí cảnh. */
  hpScale?: number;
  /** Chết là hết, không mọc lại. */
  once?: boolean;
}

function rollRank(world: World, def: MobDef): Rank {
  const canBeElite =
    !def.boss &&
    !isHeartDemon({ def }) &&
    !def.illusion &&
    def.ai !== 'dummy' &&
    (world.shared || world.players.some(player => player.character.level >= 3));
  return canBeElite && world.rng.chance(ELITE_CHANCE) && !world.mobs.some(mob => mob.rank === 1 && mob.state !== 'dead')
    ? 1
    : 0;
}

/** Thêm một con quái vào ổ [x0, x1] (tính theo ô), đứng trên hàng đất y. */
export function addMob(world: World, type: MobId, x0: number, x1: number, y: number, options: AddMobOptions = {}): Mob {
  const def = MOBS[type];
  const rank = options.rank ?? rollRank(world, def);
  const level = options.level ?? (rank === 2 ? leaderLevel(type) : def.level);
  const stats = mobStats(type, rank, level, options.hpScale);
  if (type === 'tam_ma') {
    stats.hp = shadowMobHp(options.owner!);
    stats.acc = 120;
  }
  const { rng } = world;
  const homeY = y * TILE;
  const x = (options.at ?? rng.range(x0, x1)) * TILE + 8;
  const mob = createMob({
    id: world.nextId(),
    type,
    rank,
    level,
    stats,
    x,
    y: homeY - (isFlying({ def }) ? HOVER_HEIGHT : 0),
    face: rng.chance(0.5) ? 1 : -1,
    minX: x0 * TILE,
    maxX: (x1 + 1) * TILE,
    homeY,
    stateTimer: rng.range(0.5, 2.5),
    specialCooldown: rng.range(2, 4),
    seed: rng.next(),
    noRespawn: !!options.once,
    spawnTimer: 0.4,
  });
  mob.behaviorTimer = mob.seed;
  nudgeOutOfWall(world, mob);
  world.mobs.push(mob);
  return mob;
}

/** Ổ sát vách: con to nhích vào trong cho lọt thân. */
function nudgeOutOfWall(world: World, mob: Mob) {
  const { x, y } = mob.body;
  if (canFit(world, mob, x, y)) return;
  for (let step = 8; step < 40 * 8; step += 8) {
    const free = [x + step, x - step].find(
      candidate => candidate >= mob.minX && candidate <= mob.maxX && canFit(world, mob, candidate, y),
    );
    if (free !== undefined) {
      mob.body.x = mob.prevX = free;
      return;
    }
  }
}

/** Khu đông thì quái mọc lại nhanh hơn để ai cũng có việc làm. */
export function respawnTime(world: World, mob: Mob) {
  return mob.rank === 2
    ? LEADER_RESPAWN_TIME
    : mob.def.boss
      ? mob.def.respawnTime
      : mob.def.respawnTime / (1 + 0.15 * Math.max(0, world.players.length - 1));
}
