/** Quái và người chơi khác: nội suy giữa hai ảnh chụp cho chuyển động mượt. */
import { leaderLevel, MOBS } from '../content/mobs/mobs';
import { TICK_SECONDS, TILE } from '../core/physics';
import type { Rank } from '../core/types';
import { createMob } from '../world/entities';
import type { Mob } from '../world/entities';
import { mobStats } from '../world/mob-stats';
import { shadowMobHp } from '../world/spawning';
import type { NetGame } from './net-game';
import { HOLD_KINDS, MOB_FLAGS, MOB_IDS, MOB_STATES, PLAYER_FLAGS, SNAPSHOT_INTERVAL_TICKS } from './protocol';
import type { PlayerInfo, Snapshot } from './protocol';

export interface RemotePlayer extends PlayerInfo {
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  vx: number;
  vy: number;
  face: 1 | -1;
  onGround: boolean;
  flying: boolean;
  dashing: boolean;
  dead: boolean;
  shielded: boolean;
  boosted: boolean;
  transformed: boolean;
  hp: number;
  acts: { code: number; value: number }[];
}

/** Lệch quá xa giữa hai ảnh chụp là dịch chuyển tức thời: nhảy thẳng tới chỗ mới, không trượt. */
const TELEPORT_DISTANCE = 90;
/** Đồng hồ vẽ lệch quá số nhịp này thì chỉnh thẳng, ít hơn thì nhanh chậm dần cho khớp. */
const MAX_CLOCK_DRIFT = 40;

/** Hai ảnh chụp kẹp lấy thời điểm đang vẽ. */
interface Frame {
  from: Snapshot;
  to: Snapshot;
  blend: (from: number, to: number) => number;
}

/** Quái và người khác được vẽ trễ khoảng 0,1 giây để luôn có hai ảnh chụp mà nội suy ở giữa. */
export function interpolateActors(game: NetGame) {
  if (!game.snapshotBuffer.length) return;
  advanceRenderClock(game);
  const [from, to = from] = game.snapshotBuffer;
  const progress = to === from ? 1 : Math.max(0, Math.min(1, (game.renderTick - from.t) / (to.t - from.t)));
  const blend = (from: number, to: number) =>
    Math.abs(to - from) > TELEPORT_DISTANCE ? to : from + (to - from) * progress;
  const frame: Frame = { from, to, blend };
  placeMobs(game, frame);
  placeRemotePlayers(game, frame);
  replayActs(game);
}

function advanceRenderClock(game: NetGame) {
  const buffer = game.snapshotBuffer;
  const wanted = buffer.at(-1)!.t - SNAPSHOT_INTERVAL_TICKS * 2;
  if (game.renderTick < 0 || Math.abs(wanted - game.renderTick) > MAX_CLOCK_DRIFT) {
    game.renderTick = wanted;
  } else {
    game.renderTick += 1 + Math.max(-0.1, Math.min(0.1, (wanted + 1.5 - game.renderTick) * 0.02));
  }
  while (buffer.length > 2 && buffer[1].t <= game.renderTick) {
    buffer.shift();
  }
}

function placeMobs(game: NetGame, { from, to, blend }: Frame) {
  const previous = new Map(from.b.map(row => [row[0], row]));
  const mobs: Mob[] = [];
  for (const row of to.b) {
    const [id, , x, y, hp, flags, , stateTimer] = row;
    if (game.removedMobIds.has(id)) continue;
    let mob = game.mobsById.get(id);
    if (!mob) {
      game.mobsById.set(id, (mob = mobFromRow(game, row)));
    }
    const [, , oldX, oldY] = previous.get(id) ?? row;
    const has = (bit: number) => (flags & bit) !== 0;
    mob.prevX = mob.body.x;
    mob.prevY = mob.body.y;
    mob.body.x = blend(oldX, x);
    mob.body.y = blend(oldY, y);
    mob.body.vx = ((x - oldX) / Math.max(1, to.t - from.t)) * 60;
    mob.hp = hp;
    mob.state = MOB_STATES[flags & MOB_FLAGS.stateMask];
    mob.stateTimer = stateTimer;
    mob.face = has(MOB_FLAGS.facingRight) ? 1 : -1;
    mob.aggressive = has(MOB_FLAGS.aggressive);
    mob.enraged = has(MOB_FLAGS.enraged);
    mob.attackIndex = (flags >> MOB_FLAGS.attackShift) & 3;
    // chỉ cần biết còn hay hết, không cần biết còn bao lâu
    mob.rootTimer = has(MOB_FLAGS.rooted) ? 0.1 : 0;
    mob.slowTimer = has(MOB_FLAGS.slowed) ? 0.1 : 0;
    mob.heldBy = HOLD_KINDS[(flags >> MOB_FLAGS.holdShift) & 7];
    mob.burn.timer = has(MOB_FLAGS.burning) ? 0.1 : 0;
    mob.bleed.timer = has(MOB_FLAGS.bleeding) ? 0.1 : 0;
    mob.brokenTimer = has(MOB_FLAGS.broken) ? 0.1 : 0;
    mob.hurtTimer = has(MOB_FLAGS.hurt) ? 0.1 : 0;
    mob.spawnTimer = Math.max(0, mob.spawnTimer - TICK_SECONDS);
    mobs.push(mob);
  }
  game.world.mobs = mobs;
  forgetOldMobs(game, mobs);
}

function mobFromRow(game: NetGame, row: number[]): Mob {
  const [id, typeIndex, x, y, hp, flags, homeRow, , dungeonHp, dungeonLevel] = row;
  const type = MOB_IDS[typeIndex];
  const rank = ((flags >> MOB_FLAGS.rankShift) & 3) as Rank;
  const level = dungeonLevel ?? (rank === 2 ? leaderLevel(type) : MOBS[type].level);
  const stats = mobStats(type, rank, level);
  if (dungeonHp) {
    stats.hp = dungeonHp;
  }
  if (type === 'tam_ma') {
    stats.hp = shadowMobHp(game);
  }
  const spawnTimer = flags & MOB_FLAGS.spawning ? 0.4 : 0;
  return createMob({ id, type, rank, level, stats, hp, x, y, homeY: homeRow * TILE, spawnTimer });
}

/** Dọn bớt sổ ghi khi đã đi qua nhiều nơi. */
function forgetOldMobs(game: NetGame, mobs: Mob[]) {
  if (game.mobsById.size > mobs.length + 40) {
    game.mobsById = new Map(mobs.map(mob => [mob.id, mob]));
  }
  if (game.removedMobIds.size > 200) {
    game.removedMobIds = new Set([...game.removedMobIds].slice(-60));
  }
}

function placeRemotePlayers(game: NetGame, { from, to, blend }: Frame) {
  const previous = new Map(from.p.map(row => [row[0], row]));
  const present = new Set<number>();
  for (const row of to.p) {
    const [id, x, y, flags, hp, vx, vy] = row;
    const info = game.playerInfo.get(id);
    if (!info) continue;
    present.add(id);
    const [, oldX, oldY] = previous.get(id) ?? row;
    const has = (bit: number) => (flags & bit) !== 0;
    const known = game.remotePlayers.get(id);
    const player = known ?? ({ ...info, x, y, acts: [] } as unknown as RemotePlayer);
    if (!known) {
      game.remotePlayers.set(id, player);
    }
    Object.assign(player, {
      prevX: player.x,
      prevY: player.y,
      x: blend(oldX, x),
      y: blend(oldY, y),
      vx,
      vy,
      hp,
      face: has(PLAYER_FLAGS.facingRight) ? 1 : -1,
      onGround: has(PLAYER_FLAGS.onGround),
      flying: has(PLAYER_FLAGS.flying),
      dashing: has(PLAYER_FLAGS.dashing),
      dead: has(PLAYER_FLAGS.dead),
      shielded: has(PLAYER_FLAGS.shielded),
      boosted: has(PLAYER_FLAGS.boosted),
      transformed: has(PLAYER_FLAGS.transformed),
    } satisfies Partial<RemotePlayer>);
  }
  for (const id of game.remotePlayers.keys()) {
    if (!present.has(id)) {
      game.remotePlayers.delete(id);
    }
  }
}

/** Động tác của người khác (vung kiếm, tung chiêu…) phát đúng lúc hình của họ tới nơi. */
function replayActs(game: NetGame) {
  for (const { t, x: acts = [] } of game.snapshotBuffer) {
    if (t <= game.actTimer || t > game.renderTick + SNAPSHOT_INTERVAL_TICKS) continue;
    game.actTimer = t;
    for (const [id, code, value] of acts) {
      game.remotePlayers.get(id)?.acts.push({ code, value });
    }
  }
}
