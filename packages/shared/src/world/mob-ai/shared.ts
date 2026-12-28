/** Những bước dùng chung cho mọi cách đánh của quái. */
import { EMPTY, moveBody, TILE, tileAt } from '../../core/physics';
import { hurtPlayer } from '../../game/combat';
import type { Game } from '../../game/game';
import { createHazard, createShot } from '../entities';
import type { Hazard, Mob, Shot } from '../entities';
import type { World } from '../world';

/** Những gì một con quái biết khi tới lượt mình: con mồi ở đâu và nó đi được nhanh cỡ nào. */
export interface MobTurn {
  target: Game;
  dx: number;
  dy: number;
  distance: number;
  speed: number;
  dt: number;
}
/** Một cách đánh: chạy một nhịp cho một con quái. */
export type MobBehavior = (world: World, mob: Mob, turn: MobTurn) => void;

/** Đòn không né được bằng chỉ số, chỉ né được bằng chân. */
export const ALWAYS_HIT = 9999;
/** Tâm thân người chơi cách bàn chân bấy nhiêu. */
export const CHEST_HEIGHT = 13;

export const clamp = (value: number, low: number, high: number) => Math.max(low, Math.min(high, value));

// ---------- Chuyển trạng thái ----------
export function windUp(mob: Mob, seconds: number, attackIndex = 0) {
  mob.state = 'wind';
  mob.stateTimer = seconds;
  mob.attackIndex = attackIndex;
}
export function startAct(mob: Mob, seconds: number) {
  mob.state = 'act';
  mob.stateTimer = seconds;
  mob.hasRammed = false;
}
export function rest(mob: Mob, seconds: number) {
  mob.state = 'rest';
  mob.stateTimer = seconds;
}
export function finishRest(mob: Mob) {
  if (mob.stateTimer <= 0) {
    mob.state = mob.aggressive ? 'chase' : 'idle';
  }
}
export function faceToward(mob: Mob, dx: number) {
  mob.face = dx > 0 ? 1 : -1;
}

/** Quay người chậm: chạy vòng ra sau là đánh được lưng. Trả về đã nhìn đúng phía chưa. */
export function turnSlowly(mob: Mob, dx: number, dt: number, seconds: number): boolean {
  const wantedFace = dx > 0 ? 1 : -1;
  if (wantedFace === mob.face) {
    mob.behaviorTimer = 0;
    return true;
  }
  mob.behaviorTimer += dt;
  if (mob.behaviorTimer <= seconds) return false;
  mob.face = wantedFace;
  mob.behaviorTimer = 0;
  return true;
}

// ---------- Đi lại ----------
export function fall(world: World, mob: Mob, dt: number) {
  mob.body.vy = Math.min(400, mob.body.vy + 900 * dt);
  moveBody(world.map.tiles, mob.body, dt);
}

/** Bước đi nhưng không rơi khỏi mép và không ra ngoài [low, high]. Trả về false nếu bị chặn. */
export function walk(world: World, mob: Mob, vx: number, dt: number, low = mob.minX - 80, high = mob.maxX + 80) {
  const { body } = mob;
  const ahead = body.x + Math.sign(vx) * (body.w / 2 + 2);
  const tile = tileAt(world.map.tiles, Math.floor(ahead / TILE), Math.round(body.y / TILE));
  // đi lạc ra ngoài thì vẫn được quay về
  const blocked = body.onGround && (tile === EMPTY || (vx < 0 && ahead < low) || (vx > 0 && ahead > high));
  body.vx = blocked ? 0 : vx;
  fall(world, mob, dt);
  return !blocked && body.wallSide === 0;
}

/** Nhún xong thì bay theo vòng cung tới x trong bấy nhiêu giây. */
export function startLeap(mob: Mob, x: number, seconds: number) {
  mob.leapFromX = mob.body.x;
  mob.leapToX = x;
  mob.leapToY = mob.body.y;
  startAct(mob, seconds);
}
/** Một nhịp giữa cú nhảy. Trả về true khi đã đáp xuống. */
export function followLeap(mob: Mob, seconds: number, height: number): boolean {
  const { body, leapFromX, leapToX, leapToY } = mob;
  const progress = Math.min(1, 1 - mob.stateTimer / seconds);
  body.x = leapFromX + (leapToX - leapFromX) * progress;
  body.y = leapToY - Math.sin(Math.PI * progress) * height;
  if (mob.stateTimer > 0) return false;
  body.y = leapToY;
  body.vy = 0;
  return true;
}

/** Đi quanh nhà khi chưa thấy ai. */
function patrol(world: World, mob: Mob, { speed, dt }: MobTurn) {
  if (mob.stateTimer <= 0) {
    mob.stateTimer = world.rng.range(1, 3);
    mob.patrolDirection = world.rng.chance(0.55) ? (world.rng.chance(0.5) ? 1 : -1) : 0;
    mob.face = mob.patrolDirection || mob.face;
  }
  if (!mob.patrolDirection) {
    walk(world, mob, 0, dt);
  } else if (!walk(world, mob, mob.patrolDirection * speed * 0.6, dt, mob.minX, mob.maxX)) {
    mob.patrolDirection = mob.face = -mob.patrolDirection as 1 | -1;
  }
}

/** Hai mép sân của trùm, tính cả phần chừa cho thân nó. */
export function arenaBounds(world: World, margin: number) {
  const arena = world.map.arena!;
  return { low: arena.x0 * TILE + margin, high: (arena.x1 + 1) * TILE - margin };
}

// ---------- Ra đòn ----------
/** Góc từ miệng con quái tới ngực người chơi. */
export const aimAngle = (mob: Mob, player: Game) =>
  Math.atan2(player.motion.y - CHEST_HEIGHT - (mob.body.y - mob.body.h * 0.6), player.motion.x - mob.body.x);

export function fireMobShot(
  world: World,
  mob: Mob,
  kind: Shot['kind'],
  angle: number,
  speed: number,
  options: Partial<Shot> = {},
) {
  world.shots.push(
    createShot({
      id: world.nextId(),
      source: mob,
      kind,
      x: mob.body.x + Math.cos(angle) * 12,
      y: mob.body.y - mob.body.h * 0.6,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: 1.6,
      radius: 6,
      damage: mob.stats.atk,
      level: mob.level,
      accuracy: mob.stats.acc,
      ...options,
    }),
  );
}

/** Đặt vùng nguy hiểm giáng xuống sau `delay` giây; `power` nhân với sức đánh của quái. */
export function placeHazard(
  world: World,
  mob: Mob,
  area: Pick<Hazard, 'kind' | 'x' | 'y' | 'w' | 'h'> & { delay: number; power: number } & Partial<
      Pick<Hazard, 'linger' | 'lingerPower' | 'slowTime'>
    >,
) {
  const { delay, power, ...place } = area;
  world.hazards.push(
    createHazard({
      ...place,
      id: world.nextId(),
      source: mob,
      timer: delay,
      damage: mob.stats.atk * power,
      level: mob.level,
    }),
  );
}

export function strikePlayer(mob: Mob, player: Game, power: number, accuracy = mob.stats.acc) {
  hurtPlayer(player, mob.stats.atk * power, false, mob.level, accuracy, mob);
}

export function strikeInFront(world: World, mob: Mob, range: number, power: number, height = 34) {
  const half = mob.body.w / 2;
  for (const player of world.players) {
    const ahead = (player.motion.x - mob.body.x) * mob.face;
    if (
      player.isMobActive(mob) &&
      ahead > -half - 6 &&
      ahead < range + half &&
      Math.abs(player.motion.y - mob.body.y) < height
    ) {
      strikePlayer(mob, player, power);
    }
  }
}

/** Va chạm trong lúc lao tới: mỗi cú lao chỉ gây đòn một lần. */
export function ramPlayers(world: World, mob: Mob, power: number, touches: (player: Game) => boolean) {
  if (mob.hasRammed) return;
  for (const player of world.players) {
    if (player.isMobActive(mob) && touches(player)) {
      mob.hasRammed = true;
      strikePlayer(mob, player, power);
    }
  }
}

// ---------- Khung chung ----------
/** Quái đi bộ: dạo quanh ổ → đuổi → vận đòn → (ra đòn kéo dài) → nghỉ. Mỗi loài chỉ cần mô tả phần khác biệt. */
export interface WalkerPattern {
  /** Đang đuổi: tiến lại gần hoặc gọi windUp để ra đòn. */
  chase: MobBehavior;
  /** Vận xong: tung đòn rồi gọi rest, hoặc gọi startAct nếu đòn còn kéo dài. */
  release: MobBehavior;
  act?: MobBehavior;
  /** Vận tốc lúc nghỉ, mặc định đứng yên. */
  restVelocity?: (turn: MobTurn) => number;
}
export const walkerBehavior =
  (pattern: WalkerPattern): MobBehavior =>
  (world, mob, turn) => {
    if (mob.state === 'act') return pattern.act?.(world, mob, turn);
    if (mob.state === 'wind') {
      walk(world, mob, 0, turn.dt);
      if (mob.stateTimer <= 0) {
        pattern.release(world, mob, turn);
      }
      return;
    }
    if (mob.state === 'rest') {
      walk(world, mob, pattern.restVelocity?.(turn) ?? 0, turn.dt);
      return finishRest(mob);
    }
    if (!mob.aggressive) return patrol(world, mob, turn);
    mob.state = 'chase';
    pattern.chase(world, mob, turn);
  };

/** Trùm: đứng trong sân của mình, gầm lên một tiếng rồi mới đánh, nghỉ xong là đuổi tiếp. */
export interface BossPattern {
  chase: MobBehavior;
  release: MobBehavior;
  act?: MobBehavior;
  /** Chừa mép sân cho thân trùm. */
  arenaMargin: number;
  /** Gầm xong bao lâu thì đánh, và chiêu lớn đầu tiên tới sau bao lâu. */
  roarTime: number;
  firstSpecialAfter: number;
  /** Luôn tỉnh, không chờ người chơi lại gần. */
  alwaysAwake?: boolean;
}
export const bossBehavior =
  (pattern: BossPattern): MobBehavior =>
  (world, mob, turn) => {
    if (mob.state === 'act') return pattern.act?.(world, mob, turn);
    if (mob.state === 'wind' || mob.state === 'rest') {
      fall(world, mob, turn.dt);
      mob.body.vx = 0;
      if (mob.stateTimer > 0) return;
      if (mob.state === 'wind') return pattern.release(world, mob, turn);
      mob.state = 'chase';
      return;
    }
    if (!mob.aggressive && !pattern.alwaysAwake) {
      const { low, high } = arenaBounds(world, pattern.arenaMargin);
      walk(world, mob, 0, turn.dt, low, high);
      return faceToward(mob, turn.dx);
    }
    if (mob.state === 'idle') {
      mob.aggressive = true;
      rest(mob, pattern.roarTime);
      mob.specialCooldown = pattern.firstSpecialAfter;
      return world.announceCry(mob, 'roar');
    }
    pattern.chase(world, mob, turn);
  };
