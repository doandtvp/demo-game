import { atBarrier } from '../character/character';
import { expToLevelUp } from '../character/progression';
import { computeStats } from '../character/stats';
import type { Stats } from '../character/stats';
import { SKILL_SLOT_COUNT } from '../content/classes/class-types';
import { CLASSES } from '../content/classes/classes';
import type { ClassDef } from '../content/classes/class-types';
import { dungeonRoom, DUNGEONS } from '../content/dungeons';
import type { MapDef } from '../content/maps/map-types';
import { allowsFlight } from '../content/maps/map-types';
import { MAPS, PRIVATE_MAPS } from '../content/maps/maps';
import { makeMotion, SOLID, TICK_SECONDS, TILE, tileAt } from '../core/physics';
import type { Motion, MoveInput } from '../core/physics';
import { Rng } from '../core/rng';
import { Scheduler } from '../core/scheduler';
import type { Character, DungeonId, MapId, MobId } from '../core/types';
import { isStandable, nodeBelow } from '../navigation/nav-graph';
import { advanceQuest, progressAtLeast } from '../quests/quest-progress';
import type { QuestEvent } from '../quests/quest-progress';
import type { Dungeon, DungeonView } from '../world/dungeon';
import { isUntouchable } from '../world/entities';
import type { Drop, Hazard, Mob, Shot } from '../world/entities';
import type { OnMobFault } from '../world/mob-tick';
import { populate } from '../world/spawning';
import { World } from '../world/world';
import type { CarriedKind } from './carrying';
import type { GameEvent } from './game-events';
import type { Input } from './input';
import { tickPlayer } from './player-tick';
import { tickDrops } from './rewards';
import { leaveDungeon } from './travel';
import { endTribulation, loseTribulation, tickTribulation } from './tribulation';
import type { Tribulation } from './tribulation';

/** Chỗ đứng đã lưu. Bản đồ đổi hình từ lần chơi trước thì hạ xuống mặt đất ngay bên dưới, không có đất thì về cổng vào. */
function savedStandingPlace({ map, x, y }: Character): { map: MapId; x: number; y: number } {
  const { tiles, entrance } = MAPS[map];
  if (isStandable(tiles, x, y)) return { map, x, y };
  const inOpenAir = x >= 0 && x < tiles.w && tileAt(tiles, x, y - 1) !== SOLID;
  const node = inOpenAir ? nodeBelow(tiles, x * TILE + 8, y * TILE) : null;
  return node === null ? { map, ...entrance } : { map, x: node % tiles.w, y: Math.floor(node / tiles.w) };
}

/** Nơi chứa người chơi khi chơi mạng: cung cấp khu dùng chung và lo việc chuyển bản đồ. */
export interface Host {
  world: World;
  moveTo(id: MapId, x: number, y: number): void;
  /** Tìm hoặc mở lượt vượt ải cho người này; mang theo cả tổ đội nếu có. */
  openDungeon(player: Game, id: DungeonId, level: number): World;
}
/** Trọng thương mất bấy nhiêu phần exp của cấp hiện tại. */
const DEATH_EXP_LOSS = 0.02;
let nextPlayerId = 1;

/** Những đồng hồ đếm ngược về 0, mỗi nhịp giảm một chút. */
const COUNTDOWNS = [
  'attackCooldown',
  'comboTimer',
  'castTimer',
  'invulnerableTimer',
  'hurtTimer',
  'combatTimer',
  'travelCooldown',
  'portalLockTimer',
  'shieldTimer',
  'boostTimer',
  'slowTimer',
  'formTimer',
  'carryTimer',
] as const;
const isBossLike = (mob: Mob) => mob.rank === 2 || !!mob.def.boss;

/**
 * Một người chơi và thế giới quanh họ. Không biết gì về đồ họa: nhận phím bấm, trả sự kiện.
 * Lớp này chỉ giữ trạng thái và vòng lặp; từng mảng luật chơi nằm ở các file bên cạnh (combat, skills, travel…).
 */
export class Game {
  readonly playerId = nextPlayerId++;
  rng: Rng;
  world!: World;
  stats!: Stats;
  classDef: ClassDef;
  partyId = '';
  /** Đang chờ chuyển sang khu khác. */
  leaving = false;
  /** Số giây đã chơi kể từ lúc vào game. */
  time = 0;
  events: GameEvent[] = [];
  /** Chơi mạng: từ lúc quái ra tay tới lúc phím né có hiệu lực, người này chậm bao nhiêu giây. */
  latency = 0;

  // Thân người
  motion!: Motion;
  prevX = 0;
  prevY = 0;
  /** Bước di chuyển vừa thực hiện, để máy khách phát lại khi đối chiếu với máy chủ. */
  lastMove: MoveInput | null = null;
  /** Chiêu vừa tung ở nhịp này đẩy thân người đi thế nào, cũng để phát lại. */
  lastSkillMotion: Partial<Motion> | null = null;
  lastSafePlace = { x: 0, y: 0 };

  // Giao chiến
  targetId = 0;
  /** Phím nhịp này đã được máy khách chọn sẵn mục tiêu và hướng mặt, đừng tự xoay người nữa. */
  inputResolved = false;
  attackCooldown = 0;
  comboStep = 0;
  comboTimer = 0;
  castTimer = 0;
  skillCooldowns: number[] = Array(SKILL_SLOT_COUNT).fill(0);
  potionCooldowns: [hp: number, mp: number] = [0, 0];
  shieldTimer = 0;
  shieldTickTimer = 0;
  /** Đang được tăng công: còn bao lâu và thêm bấy nhiêu phần. */
  boostTimer = 0;
  attackBoost = 0;
  /** Đang hóa thân: còn bao lâu, bao lâu nữa lũ quỷ lại cào, đã chịu bao nhiêu sát thương. */
  formTimer = 0;
  formTickTimer = 0;
  absorbedDamage = 0;
  /** Huyết Khí, Tiễn Ý… đang tích được, xem charge.ts. */
  charge = 0;
  /** Đang cầm gì trên tay để ném và còn cầm được bấy lâu, xem carrying.ts. */
  carrying: CarriedKind | null = null;
  carryTimer = 0;
  /** Còn đang giao chiến: chưa hồi sức, chưa độn thổ được. */
  combatTimer = 0;
  invulnerableTimer = 0;
  hurtTimer = 0;
  slowTimer = 0;
  deadTimer = 0;
  regenTimer = 0;
  /** Đã đứng yên không làm gì được bấy nhiêu giây. */
  stillTime = 0;

  // Bản đồ và đồ vật
  drops: Drop[] = [];
  nextDropId = 1;
  herbRegrowTimes = new Map<string, number>();
  portalLockTimer = 0;
  travelCooldown = 0;
  tribulation: Tribulation | null = null;
  /** Ai muốn game chạy tiếp khi một con quái bị lỗi thì nghe ở đây. */
  onMobFault?: OnMobFault;
  /** Số lần còn được ngã trong bí cảnh. */
  dungeonLives = 0;
  /** Chơi một mình: thủ lĩnh và trùm vừa hạ thì ra vào bản đồ cũng không hiện lại sớm hơn. */
  private fallenBosses = new Map<MapId, { type: MobId; until: number }[]>();
  private readonly scheduler = new Scheduler();

  get map(): MapDef {
    return this.world.map;
  }
  get mobs(): Mob[] {
    return this.world.mobs;
  }
  get shots(): Shot[] {
    return this.world.shots;
  }
  get hazards(): Hazard[] {
    return this.world.hazards;
  }

  constructor(
    public character: Character,
    seed = Date.now() & 0x7fffffff,
    readonly host?: Host,
  ) {
    this.rng = new Rng(seed);
    this.classDef = CLASSES[character.classId];
    const place = PRIVATE_MAPS[character.map] ?? savedStandingPlace(character);
    this.refreshStats();
    this.enterMap(place.map, place.x, place.y);
  }
  refreshStats() {
    this.stats = computeStats(this.character);
  }
  emit(event: GameEvent) {
    this.events.push(event);
  }
  drainEvents(): GameEvent[] {
    const events = this.events;
    this.events = [];
    return events;
  }
  /** Hẹn một việc sau `delay` giây; sang bản đồ khác thì hủy hết. */
  schedule(delay: number, action: () => void) {
    this.scheduler.add(this.time + delay, action);
  }

  // ---------- Bản đồ ----------
  /** Đặt người chơi vào ô (x, y) của bản đồ. `into` là một lượt bí cảnh đã mở sẵn. */
  enterMap(id: MapId, x: number, y: number, into?: World) {
    const oldWorld = this.world as World | undefined;
    const host = PRIVATE_MAPS[id] ? undefined : this.host;
    if (host && host.world.map.id !== id) {
      this.leaving = true;
      oldWorld?.leave(this);
      return host.moveTo(id, x, y);
    }
    this.standAt(id, x, y);
    const sameWorld = host ? oldWorld === host.world : !!oldWorld?.dungeon && oldWorld.map.id === id && !into;
    if (sameWorld) return this.savePosition();
    this.rememberFallenBosses(oldWorld);
    this.herbRegrowTimes.clear();
    oldWorld?.leave(this);
    this.world = into ?? host?.world ?? this.createWorld(MAPS[id]);
    this.world.join(this);
    if (!host && !into) {
      populate(this.world);
      this.keepBossesFallen();
    }
    const { character } = this;
    const firstVisit = !character.visitedMaps.includes(id) && !PRIVATE_MAPS[id];
    if (firstVisit) {
      character.visitedMaps.push(id);
    }
    character.map = id;
    this.savePosition();
    this.emit({ type: 'map', mapId: id, firstVisit });
  }
  private standAt(id: MapId, x: number, y: number) {
    const old = this.motion as Motion | undefined;
    const motion = makeMotion(x * TILE + 8, y * TILE);
    motion.onGround = true;
    motion.face = old?.face ?? 1;
    motion.flying = !!old?.flying && allowsFlight(MAPS[id], this.character);
    this.motion = motion;
    this.prevX = motion.x;
    this.prevY = motion.y;
    this.lastSafePlace = { x: motion.x, y: motion.y };
    this.drops = [];
    this.scheduler.clear();
    this.targetId = 0;
    this.portalLockTimer = 0.6;
  }
  private rememberFallenBosses(world?: World) {
    if (!world || world === this.host?.world || PRIVATE_MAPS[world.map.id]) return;
    const fallen = world.mobs.filter(mob => mob.state === 'dead' && isBossLike(mob));
    this.fallenBosses.set(
      world.map.id,
      fallen.map(({ type, respawnTimer }) => ({ type, until: this.time + respawnTimer })),
    );
  }
  private keepBossesFallen() {
    for (const { type, until } of this.fallenBosses.get(this.map.id) ?? []) {
      const mob = this.mobs.find(candidate => candidate.type === type && isBossLike(candidate));
      if (mob && until > this.time) {
        mob.state = 'dead';
        mob.respawnTimer = until - this.time;
      }
    }
  }
  createWorld(map: MapDef) {
    return new World(map, this.rng);
  }
  savePosition() {
    this.character.x = Math.floor(this.motion.x / TILE);
    this.character.y = Math.round(this.motion.y / TILE);
  }

  /** Ô của chiêu hộ thân, -1 nếu phái này không có. */
  get guardSkill() {
    return this.classDef.skills.findIndex(skill => skill.guard);
  }
  /** Lớp hộ thân đang bật. */
  get guard() {
    return this.shieldTimer > 0 ? this.classDef.skills[this.guardSkill]?.guard : undefined;
  }

  /** Ô của chiêu hóa thân, -1 nếu phái này không có. */
  get formSkill() {
    return this.classDef.skills.findIndex(skill => skill.form);
  }
  /** Hình dạng đang hóa thân. */
  get form() {
    return this.formTimer > 0 ? this.classDef.skills[this.formSkill]?.form : undefined;
  }

  // ---------- Bí cảnh ----------
  /** null khi không ở trong bí cảnh. Máy khách chơi mạng nhận sẵn từ máy chủ. */
  get dungeonView(): DungeonView | null {
    return this.world?.dungeon?.viewFor(this.dungeonLives) ?? null;
  }

  /** Boss chỉ hiện diện khi nhiệm vụ đã tới lúc. */
  isMobActive(mob: Mob, evenDead = false): boolean {
    if (mob.state === 'dead' && !evenDead) return false;
    if (!mob.def.boss) return true;
    const questId = this.map.spawns.find(spawn => spawn.mob === mob.type)?.questId;
    return !questId || progressAtLeast(this.character, questId + '+');
  }

  /** Đòn của người này có chạm được vào nó không. Bóng cũ và con đang lặn thì đánh xuyên qua. */
  canTouch(mob: Mob): boolean {
    return this.isMobActive(mob) && !isUntouchable(mob);
  }

  // ---------- Vòng lặp ----------
  tick(input: Input) {
    this.step(input);
    if (!this.host || this.world !== this.host.world) {
      this.world.tick(TICK_SECONDS, this.onMobFault);
    }
  }
  /** Phần của riêng người chơi trong một nhịp. Khu dùng chung do máy chủ chạy riêng. */
  step(input: Input) {
    if (this.leaving) return;
    const dt = TICK_SECONDS;
    this.lastMove = null;
    this.lastSkillMotion = null;
    this.time += dt;
    this.character.playTime += dt;
    this.prevX = this.motion.x;
    this.prevY = this.motion.y;
    this.countDown(dt);
    this.scheduler.runDue(this.time);
    if (this.deadTimer > 0) {
      this.deadTimer -= dt;
      if (this.deadTimer <= 0) {
        this.revive();
      }
    } else {
      tickPlayer(this, input, dt);
    }
    if (this.leaving || this.world.replica) return;
    tickDrops(this, dt);
    if (this.tribulation) {
      tickTribulation(this, dt);
    }
  }
  private countDown(dt: number) {
    const reduce = (seconds: number) => Math.max(0, seconds - dt);
    for (const timer of COUNTDOWNS) {
      this[timer] = reduce(this[timer]);
    }
    this.skillCooldowns = this.skillCooldowns.map(reduce);
    if (this.carryTimer <= 0) {
      this.carrying = null;
    }
    this.potionCooldowns = [reduce(this.potionCooldowns[0]), reduce(this.potionCooldowns[1])];
    this.character.tribulationCooldown = reduce(this.character.tribulationCooldown);
  }

  /** Đứng dậy sau khi trọng thương. */
  protected revive() {
    const { character, map } = this;
    if (this.world.dungeon) return this.reviveInDungeon(this.world.dungeon);
    if (!atBarrier(character)) {
      character.exp = Math.max(0, Math.round(character.exp - expToLevelUp(character.level) * DEATH_EXP_LOSS));
    }
    // ngã ở hang trùm thì tỉnh lại ngay trước cửa hang, không phải chạy lại từ đầu
    const { arena } = map;
    const inArena = arena && this.motion.x > arena.x0 * TILE;
    const place = inArena ? { x: arena.x0 - 8, y: arena.y } : map.entrance;
    this.standUp(map.id, place.x, place.y, { hp: 0.7, mp: 0.5, safeSeconds: 2 });
  }
  /** Ngã trong bí cảnh: đứng dậy ở cửa phòng, hết lượt thì bị trận pháp đẩy ra. */
  private reviveInDungeon({ id, room }: Dungeon) {
    this.dungeonLives--;
    if (this.dungeonLives <= 0) return leaveDungeon(this);
    const { lives, advice } = DUNGEONS[id];
    if (advice && lives - this.dungeonLives === advice.afterFalls) {
      this.emit({ type: 'dungeon', map: id, phase: 'advice', speaker: advice.speaker, text: advice.text });
    }
    const { entryX, y } = dungeonRoom(id, room);
    this.standUp(id, entryX, y, { hp: 0.8, mp: 0.6, safeSeconds: 2.5 });
  }
  private standUp(map: MapId, x: number, y: number, vitals: { hp: number; mp: number; safeSeconds: number }) {
    const { character, stats } = this;
    character.hp = Math.round(stats.hp * vitals.hp);
    character.mp = Math.max(character.mp, stats.mp * vitals.mp);
    this.deadTimer = 0;
    this.combatTimer = 0;
    this.formTimer = 0;
    this.carryTimer = 0;
    this.charge = 0;
    this.enterMap(map, x, y);
    this.invulnerableTimer = vitals.safeSeconds;
  }

  /** Rời game giữa chừng: chốt thiên kiếp và trọng thương ngay, để thoát ra không né được hình phạt. */
  settleOnExit() {
    if (this.tribulation) {
      if (!this.tribulation.won && this.tribulation.endTimer <= 0) {
        loseTribulation(this);
      }
      endTribulation(this);
    }
    if (this.deadTimer > 0) {
      this.revive();
    }
    if (this.world.dungeon) {
      leaveDungeon(this);
    }
    if (!this.leaving) {
      this.savePosition();
    }
  }

  advanceQuest(event: QuestEvent) {
    if (this.world.replica) return;
    for (const note of advanceQuest(this.character, event, this.rng)) {
      this.emit({ type: 'note', note });
    }
  }
}
