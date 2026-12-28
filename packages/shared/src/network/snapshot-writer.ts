/** Phía máy chủ: viết ảnh chụp trạng thái cho từng người chơi. */
import { ACTIVE_SKILL_SLOTS } from '../content/classes/class-types';
import { TILE } from '../core/physics';
import type { Character } from '../core/types';
import { CARRIED_KINDS } from '../game/carrying';
import type { Game } from '../game/game';
import type { GameEvent } from '../game/game-events';
import { isLit } from '../world/devices';
import type { Drop, Hazard, Mob, Shot } from '../world/entities';
import {
  DROP_KINDS,
  flag,
  HAZARD_KINDS,
  HOLD_KINDS,
  MAP_IDS,
  MOB_FLAGS,
  MOB_IDS,
  MOB_STATES,
  packEvent,
  packMotion,
  PLAYER_FLAGS,
  SHOT_KINDS,
} from './protocol';
import type { PlayerAct, PlayerInfo, Snapshot } from './protocol';

const VIEW_RANGE_X = 640;

const VIEW_RANGE_Y = 460;

/** Thứ trong Character thay đổi liên tục, đã nằm sẵn trong ảnh chụp hoặc không cần gửi. */
const UNSYNCED_FIELDS = new Set<keyof Character>(['hp', 'mp', 'x', 'y', 'playTime', 'map']);

const round1 = (value: number) => Math.round(value * 10) / 10;

const round2 = (value: number) => Math.round(value * 100) / 100;

/** Phía máy chủ: viết ảnh chụp cho đúng một người chơi, chỉ gồm những gì người đó thấy được. */
export class SnapshotWriter {
  private sentFields = new Map<string, string>();
  private sentPlayerInfo = new Map<number, string>();
  dirty = true;
  constructor(
    private game: Game,
    private characterIdOf: (game: Game) => number,
  ) {}
  /** Bản đầy đủ lúc vừa vào khu. */
  fullCharacter(): Character {
    this.sentPlayerInfo.clear();
    this.sentFields.clear();
    this.changedFields();
    return this.game.character;
  }
  changedFields(): Partial<Character> | undefined {
    if (!this.dirty && this.sentFields.size) return;
    this.dirty = false;
    const out: Record<string, unknown> = {};
    let changed = 0;
    for (const [field, value] of Object.entries(this.game.character)) {
      if (UNSYNCED_FIELDS.has(field as keyof Character)) continue;
      const j = JSON.stringify(value);
      if (this.sentFields.get(field) !== j) {
        this.sentFields.set(field, j);
        out[field] = value;
        changed++;
      }
    }
    return changed ? (out as Partial<Character>) : undefined;
  }
  write(tick: number, ack: number, events: GameEvent[], acts: PlayerAct[]): Snapshot {
    const { game } = this;
    const others = game.world.players.filter(
      player => player !== game && this.canSee(player.motion.x, player.motion.y),
    );
    const snapshot: Snapshot = {
      t: tick,
      a: ack,
      m: MAP_IDS.indexOf(game.map.id),
      me: packMotion(game.motion),
      v: packVitals(game),
      b: game.mobs
        .filter(mob => game.isMobActive(mob) && this.canSee(mob.body.x, mob.body.y))
        .map(mob => packMob(mob, !!game.world.dungeon)),
      p: others.map(packPlayer),
      s: game.shots.filter(shot => this.canSeeShot(shot)).map(packShot),
      h: game.hazards.filter(hazard => this.canSeeHazard(hazard)).map(packHazard),
      d: game.drops.map(packDrop),
    };
    const newInfos = others.map(player => this.playerInfoIfChanged(player)).filter(info => info !== null);
    if (newInfos.length) {
      snapshot.w = newInfos;
    }
    const visibleActs = acts.filter(act => others.some(player => player.playerId === act.playerId));
    if (visibleActs.length) {
      snapshot.x = visibleActs.map(act => [act.playerId, act.code, act.value]);
    }
    if (game.dungeonView) {
      snapshot.D = { ...game.dungeonView, timeLeft: Math.ceil(game.dungeonView.timeLeft) };
    }
    if (game.tribulation) {
      snapshot.T = [game.tribulation.wave, round2(game.tribulation.endTimer), +game.tribulation.won];
    }
    if (game.world.devices.length) {
      snapshot.u = game.world.devices.map(device => [+isLit(device), round1(device.waitTimer)]);
    }
    if (events.length) {
      snapshot.e = events.map(packEvent);
      this.dirty = true;
    }
    const changes = this.changedFields();
    if (changes) {
      snapshot.c = changes;
    }
    return snapshot;
  }

  private canSee(x: number, y: number) {
    const me = this.game.motion;
    return Math.abs(x - me.x) < VIEW_RANGE_X && Math.abs(y - me.y) < VIEW_RANGE_Y;
  }
  /** Đạn của chính mình thì máy khách tự vẽ, không gửi lại. */
  private canSeeShot(shot: Shot) {
    const { game } = this;
    return shot.owner !== game && this.canSee(shot.x, shot.y) && (!shot.source || game.isMobActive(shot.source, true));
  }
  private canSeeHazard(hazard: Hazard) {
    const { game } = this;
    if (hazard.done || !this.canSee(hazard.x, game.motion.y)) return false;
    return !hazard.source || game.isMobActive(hazard.source, true);
  }
  /** Tên, cấp, trang phục chỉ gửi lần đầu gặp và khi có thay đổi. */
  private playerInfoIfChanged(player: Game): PlayerInfo | null {
    const { name, classId, level, equipment } = player.character;
    const info: PlayerInfo = {
      id: player.playerId,
      name,
      classId,
      level,
      robeTier: equipment.ao?.tier ?? 0,
      weaponTier: equipment.vu_khi?.tier ?? 0,
      partyId: player.partyId,
      characterId: this.characterIdOf(player),
    };
    const signature = JSON.stringify(info);
    if (this.sentPlayerInfo.get(info.id) === signature) return null;
    this.sentPlayerInfo.set(info.id, signature);
    return info;
  }
}

// ---------- Đóng gói từng thứ thành một dòng số; chỗ đọc là interpolation.ts, net-game.ts và projectile-sync.ts ----------
/** Còn chút xíu nữa mới tỉnh thì vẫn là đang ngã; làm tròn về 0 là máy khách tưởng đã hồi sinh và cho bấm chiêu sớm. */
const packDeadTimer = (seconds: number) => (seconds > 0 ? Math.max(0.01, round2(seconds)) : 0);
const packVitals = (game: Game) => [
  round1(game.character.hp),
  round1(game.character.mp),
  packDeadTimer(game.deadTimer),
  round2(game.invulnerableTimer),
  round2(game.shieldTimer),
  round2(game.hurtTimer),
  round2(game.combatTimer),
  ...ACTIVE_SKILL_SLOTS.map(slot => round2(game.skillCooldowns[slot])),
  ...game.potionCooldowns.map(round2),
  round2(game.attackCooldown),
  round2(game.character.tribulationCooldown),
  round2(game.travelCooldown),
  round2(game.slowTimer),
  game.charge,
  round2(game.boostTimer),
  round2(game.formTimer),
  game.carrying ? CARRIED_KINDS.indexOf(game.carrying) + 1 : 0,
  round2(game.carryTimer),
];

/** Bí cảnh chỉnh cấp và máu theo người vào nên phải gửi kèm; nơi khác máy khách tự tính được. */
const packMob = (mob: Mob, withStats: boolean) => [
  mob.id,
  MOB_IDS.indexOf(mob.type),
  round1(mob.body.x),
  round1(mob.body.y),
  Math.ceil(mob.hp),
  packMobFlags(mob),
  Math.round(mob.homeY / TILE),
  round1(mob.stateTimer),
  ...(withStats ? [mob.stats.hp, mob.level] : []),
];
const packMobFlags = (mob: Mob) =>
  MOB_STATES.indexOf(mob.state) |
  flag(mob.face > 0, MOB_FLAGS.facingRight) |
  flag(mob.aggressive, MOB_FLAGS.aggressive) |
  flag(mob.rootTimer > 0, MOB_FLAGS.rooted) |
  flag(mob.slowTimer > 0, MOB_FLAGS.slowed) |
  flag(mob.burn.timer > 0, MOB_FLAGS.burning) |
  flag(mob.hurtTimer > 0, MOB_FLAGS.hurt) |
  flag(mob.spawnTimer > 0, MOB_FLAGS.spawning) |
  flag(mob.enraged, MOB_FLAGS.enraged) |
  flag(mob.bleed.timer > 0, MOB_FLAGS.bleeding) |
  flag(mob.brokenTimer > 0, MOB_FLAGS.broken) |
  (HOLD_KINDS.indexOf(mob.heldBy) << MOB_FLAGS.holdShift) |
  (mob.attackIndex << MOB_FLAGS.attackShift) |
  (mob.rank << MOB_FLAGS.rankShift);

const packPlayer = (player: Game) => [
  player.playerId,
  round1(player.motion.x),
  round1(player.motion.y),
  packPlayerFlags(player),
  Math.round((player.character.hp / player.stats.hp) * 100),
  Math.round(player.motion.vx),
  Math.round(player.motion.vy),
];
const packPlayerFlags = ({ motion, deadTimer, shieldTimer, boostTimer, formTimer }: Game) =>
  flag(motion.face > 0, PLAYER_FLAGS.facingRight) |
  flag(motion.onGround, PLAYER_FLAGS.onGround) |
  flag(motion.flying, PLAYER_FLAGS.flying) |
  flag(motion.dashTimer > 0, PLAYER_FLAGS.dashing) |
  flag(deadTimer > 0, PLAYER_FLAGS.dead) |
  flag(shieldTimer > 0, PLAYER_FLAGS.shielded) |
  flag(boostTimer > 0, PLAYER_FLAGS.boosted) |
  flag(formTimer > 0, PLAYER_FLAGS.transformed);

const packShot = (shot: Shot) => [
  shot.id,
  SHOT_KINDS.indexOf(shot.kind),
  round1(shot.x),
  round1(shot.y),
  Math.round(shot.vx),
  Math.round(shot.vy),
  round2(shot.life),
  shot.radius,
  +!!shot.owner,
];
const packHazard = (hazard: Hazard) => [
  hazard.id,
  HAZARD_KINDS.indexOf(hazard.kind),
  Math.round(hazard.x),
  Math.round(hazard.y),
  hazard.w,
  hazard.h,
  round2(hazard.timer),
  round2(hazard.duration),
  hazard.linger,
];
const packDrop = (drop: Drop) => [
  drop.id,
  DROP_KINDS.indexOf(drop.kind),
  Math.round(drop.body.x),
  Math.round(drop.body.y),
  drop.item?.quality ?? 0,
];
