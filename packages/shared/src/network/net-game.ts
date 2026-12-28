import { ACTIVE_SKILL_SLOTS } from '../content/classes/class-types';
import { MAPS } from '../content/maps/maps';
import { PHYSICS, stepMotion, TICK_SECONDS, TILE } from '../core/physics';
import type { Motion, MoveInput } from '../core/physics';
import { Rng } from '../core/rng';
import type { Character, MapId } from '../core/types';
import { CARRIED_KINDS } from '../game/carrying';
import { Game } from '../game/game';
import type { GameEvent } from '../game/game-events';
import type { Input } from '../game/input';
import { FLY_MP_PER_SECOND } from '../game/player-tick';
import { applyAimAssist } from '../game/targeting';
import { liftFromSea } from '../game/whale';
import type { DungeonView } from '../world/dungeon';
import type { Mob } from '../world/entities';
import { tickHazards, tickShots } from '../world/projectiles';
import { World } from '../world/world';
import { packInput, quantizeAxis } from './input-codec';
import { interpolateActors } from './interpolation';
import type { RemotePlayer } from './interpolation';
import { syncProjectiles } from './projectile-sync';
import { INPUT_INTERVAL_TICKS, MAP_IDS, SNAPSHOT_INTERVAL_TICKS, unpackEvent, unpackMotion } from './protocol';
import type { PlayerInfo, Snapshot } from './protocol';

interface PendingInput {
  sequence: number;
  move: MoveInput | null;
  toggledFlight: boolean;
  skillUsed: number;
  skillMotion: Partial<Motion> | null;
  potionUsed: number;
}
/** Chỉ dự đoán những gì người chơi cần thấy ngay; phần còn lại chờ máy chủ. */
const PREDICTED_EVENTS = new Set<GameEvent['type']>(['motion', 'swing', 'cast']);

export class NetGame extends Game {
  remotePlayers = new Map<number, RemotePlayer>();
  sequence = 0;
  corrections = 0;
  maxCorrection = 0;
  snapshotCount = 0;
  /** Độ lệch hình ảnh sau khi bị máy chủ sửa vị trí, giảm dần về 0 cho mắt khỏi thấy giật. */
  correctionX = 0;
  correctionY = 0;
  pendingInputs: PendingInput[] = [];
  snapshotBuffer: Snapshot[] = [];
  renderTick = -1;
  playerInfo = new Map<number, PlayerInfo>();
  private outgoing: number[] = [];
  private outgoingSequence = 0;
  private syncedDungeonView: DungeonView | null = null;
  get dungeonView() {
    return this.syncedDungeonView;
  }
  removedMobIds = new Set<number>();
  seenShotIds = new Set<number>();
  seenHazardIds = new Set<number>();
  mobsById = new Map<number, Mob>();
  private receiving = false;
  actTimer = 0;

  constructor(
    character: Character,
    public serverPlayerId: number,
    private send: (first: number, flat: number[], late: number) => void,
  ) {
    super(character, 1);
    this.events = [];
  }
  createWorld(map: World['map']) {
    const world = new World(map, new Rng(1), true);
    world.replica = true;
    return world;
  }
  emit(event: GameEvent) {
    if (this.receiving || PREDICTED_EVENTS.has(event.type)) {
      this.events.push(event);
    }
  }
  protected revive() {
    this.deadTimer = 0.001;
  }
  /** Khoảng thời gian (số nhịp) phím bấm chưa được máy chủ xác nhận. */
  get unconfirmedTicks() {
    return this.pendingInputs.length;
  }

  tick(raw: Input) {
    if (this.leaving) return;
    const input = applyAimAssist(this, { ...raw, move: quantizeAxis(raw.move), moveY: quantizeAxis(raw.moveY) });
    input.resolved = true;
    input.move = quantizeAxis(input.move);
    const fly = this.motion.flying;
    const cd = [...this.skillCooldowns];
    const pc = [...this.potionCooldowns];
    this.sequence++;
    this.step(input);
    this.pendingInputs.push({
      sequence: this.sequence,
      move: this.lastMove,
      toggledFlight: input.fly && this.motion.flying !== fly,
      skillUsed: this.skillCooldowns.findIndex((cooldown, i) => cooldown > cd[i]),
      skillMotion: this.lastSkillMotion,
      potionUsed: this.potionCooldowns.findIndex((cooldown, i) => cooldown > pc[i]),
    });
    if (this.pendingInputs.length > 240) {
      this.pendingInputs.shift();
    }
    if (!this.outgoing.length) {
      this.outgoingSequence = this.sequence;
    }
    this.outgoing.push(...packInput(input));
    if (this.outgoing.length >= INPUT_INTERVAL_TICKS * 4) {
      this.send(this.outgoingSequence, this.outgoing, this.unconfirmedTicks + SNAPSHOT_INTERVAL_TICKS * 2);
      this.outgoing = [];
    }
    this.correctionX *= 0.86;
    this.correctionY *= 0.86;
    if (Math.abs(this.correctionX) + Math.abs(this.correctionY) < 0.05) {
      this.correctionX = this.correctionY = 0;
    }
    this.world.time += TICK_SECONDS;
    tickShots(this.world, TICK_SECONDS);
    tickHazards(this.world, TICK_SECONDS);
    interpolateActors(this);
  }

  /** Nhận sự kiện từ máy chủ, đúng thứ tự. */
  receive(events: unknown[]) {
    this.receiving = true;
    if (this.events.length > 300) {
      this.events = this.events.filter(
        event => !['effect', 'damage', 'miss', 'exp', 'swing', 'motion'].includes(event.type),
      );
    } // thẻ trình duyệt bị ẩn lâu
    for (const raw of events) {
      const event = unpackEvent(raw);
      if (event.type === 'die') {
        this.removedMobIds.add(event.mobId);
        this.mobsById.delete(event.mobId);
        this.world.mobs = this.world.mobs.filter(mob => mob.id !== event.mobId);
      }
      if (event.type === 'damage' && !event.byPlayer) {
        this.hurtTimer = 0.25;
      }
      this.emit(event);
    }
    this.receiving = false;
  }
  patchCharacter(changes: Partial<Character>) {
    Object.assign(this.character, changes);
    this.refreshStats();
  }

  applySnapshot(snapshot: Snapshot) {
    this.snapshotCount++;
    const mapId = MAP_IDS[snapshot.m];
    const mapChanged = mapId !== this.map.id;
    if (mapChanged) {
      this.switchMap(mapId);
    }
    if (snapshot.c) {
      this.patchCharacter(snapshot.c);
    }
    for (const info of snapshot.w ?? []) {
      this.playerInfo.set(info.id, info);
      const other = this.remotePlayers.get(info.id);
      if (other) {
        Object.assign(other, info);
      }
    }
    this.syncedDungeonView = snapshot.D ?? null;
    // sang khu hoặc vừa hồi sinh thì đổi chỗ là đúng, không tính là đoán sai
    const justRevived = this.deadTimer > 0 && snapshot.v[2] === 0;
    this.reconcile(snapshot, mapChanged || justRevived);
    this.snapshotBuffer.push(snapshot);
    if (this.snapshotBuffer.length > 40) {
      this.snapshotBuffer.shift();
    }
    this.tribulation = snapshot.T
      ? {
          time: 0,
          nextStrikeTimer: 9,
          wave: snapshot.T[0],
          endTimer: snapshot.T[1],
          won: !!snapshot.T[2],
        }
      : null;
    snapshot.u?.forEach(([isOn, wait], index) => {
      Object.assign(this.world.devices[index], { litTimer: isOn ? Infinity : 0, waitTimer: wait });
    });
    syncProjectiles(this, snapshot);
    if (snapshot.e) {
      this.receive(snapshot.e);
    }
  }
  /** Vào hoặc rời Độ Kiếp Đài ngay trong khu. */
  private switchMap(id: MapId) {
    this.world.leave(this);
    this.world = this.createWorld(MAPS[id]);
    this.world.join(this);
    this.character.map = id;
    this.snapshotBuffer = [];
    this.renderTick = -1;
    this.mobsById.clear();
    this.seenShotIds.clear();
    this.seenHazardIds.clear();
    this.removedMobIds.clear();
    this.remotePlayers.clear();
    this.targetId = 0;
  }

  /** Lấy vị trí máy chủ xác nhận, phát lại những phím chưa được xử lý rồi so với dự đoán. */
  private reconcile(snapshot: Snapshot, expectJump: boolean) {
    this.pendingInputs = this.pendingInputs.filter(pending => pending.sequence > snapshot.a);
    const { motion, mp } = this.replayPendingInputs(unpackMotion(snapshot.me), snapshot.v[1]);
    this.smoothCorrection(motion, expectJump);
    this.motion = motion;
    this.applyVitals(snapshot.v, mp);
  }
  private replayPendingInputs(motion: Motion, mp: number) {
    const { character, map } = this;
    for (const { toggledFlight, move, skillMotion } of this.pendingInputs) {
      if (toggledFlight) {
        motion.flying = !motion.flying;
        motion.vy = 0;
      }
      if (!move) continue;
      stepMotion(map.tiles, motion, move, { doubleJump: character.doubleJump }, TICK_SECONDS);
      Object.assign(motion, skillMotion);
      liftFromSea(map, motion);
      if (motion.flying) {
        motion.y = Math.max(PHYSICS.bodyHeight + 4, motion.y);
        mp -= FLY_MP_PER_SECOND * TICK_SECONDS;
        if (mp <= 0) {
          mp = 0;
          motion.flying = false;
        }
      }
      if (motion.y > (map.tiles.h + 2) * TILE) {
        motion.x = this.lastSafePlace.x;
        motion.y = this.lastSafePlace.y;
        motion.vx = motion.vy = 0;
        motion.flying = false;
      }
    }
    return { motion, mp };
  }
  /** Lệch ít thì hình trôi dần về chỗ đúng, lệch nhiều thì nhảy thẳng tới. */
  private smoothCorrection(corrected: Motion, expectJump: boolean) {
    const dx = this.motion.x - corrected.x;
    const dy = this.motion.y - corrected.y;
    const distance = Math.hypot(dx, dy);
    if (distance <= 0.02) return;
    if (!expectJump) {
      this.corrections++;
      this.maxCorrection = Math.max(this.maxCorrection, distance);
    }
    if (distance < 60) {
      this.correctionX += dx;
      this.correctionY += dy;
    } else {
      this.correctionX = this.correctionY = 0;
    }
    this.prevX = corrected.x;
    this.prevY = corrected.y;
  }
  /** Máu, linh lực và các đồng hồ. Thứ tự các cột giống packVitals ở snapshot-writer.ts. */
  private applyVitals(vitals: number[], predictedMp: number) {
    const { character, pendingInputs } = this;
    const elapsed = pendingInputs.length * TICK_SECONDS;
    const [hp, , dead, invulnerable, shield, hurt, combat] = vitals;
    const afterSkills = 7 + ACTIVE_SKILL_SLOTS.length;
    const skillCooldowns = vitals.slice(7, afterSkills);
    const potionCooldowns = vitals.slice(afterSkills, afterSkills + 2);
    const [attack, tribulation, travel, slow, charge, boost, form, carried, carry] = vitals.slice(afterSkills + 2);
    character.hp = hp;
    if (!pendingInputs.some(pending => pending.skillUsed >= 0)) {
      this.charge = charge;
      character.mp = predictedMp;
    }
    this.deadTimer = dead;
    this.invulnerableTimer = Math.max(invulnerable - elapsed, this.motion.dashTimer > 0 ? this.invulnerableTimer : 0);
    this.shieldTimer = shield;
    this.boostTimer = boost;
    this.formTimer = form;
    this.carrying = carried ? CARRIED_KINDS[carried - 1] : null;
    this.carryTimer = carry;
    this.hurtTimer = Math.max(this.hurtTimer, hurt - elapsed);
    this.combatTimer = combat;
    character.tribulationCooldown = tribulation;
    this.travelCooldown = travel;
    this.slowTimer = Math.max(0, slow - elapsed);
    ACTIVE_SKILL_SLOTS.forEach((slot, i) => {
      if (!pendingInputs.some(pending => pending.skillUsed === slot)) {
        this.skillCooldowns[slot] = Math.max(0, skillCooldowns[i] - elapsed);
      }
    });
    potionCooldowns.forEach((cooldown, i) => {
      if (!pendingInputs.some(pending => pending.potionUsed === i)) {
        this.potionCooldowns[i] = Math.max(0, cooldown - elapsed);
      }
    });
    if (attack === 0 && pendingInputs.length === 0) {
      this.attackCooldown = 0;
    }
  }
}
