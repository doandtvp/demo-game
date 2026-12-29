import { gainExp } from '../character/character';
import { dropTierOf, rollItem, rollQuality } from '../character/items';
import { expToLevelUp } from '../character/progression';
import { DUNGEONS } from '../content/dungeons';
import type { MapTheme, Room } from '../content/maps/map-types';
import { TILE } from '../core/physics';
import type { DungeonId, Item, SlotId } from '../core/types';
import type { Game } from '../game/game';
import type { DungeonPhase } from '../game/game-events';
import { leaveDungeon } from '../game/travel';
import { addMob } from './spawning';
import type { World } from './world';

/** Trạng thái lượt vượt ải mà giao diện cần. */
export interface DungeonView {
  level: number;
  roomsCleared: number;
  room: number;
  wave: number;
  waveCount: number;
  timeLeft: number;
  lives: number;
  mobsLeft: number;
  outcome: 0 | 1 | 2;
  /** Phòng phải giữ đèn: lửa còn mấy phần. */
  flame?: number;
  /** Ảo ảnh đang mượn cảnh của kiểu bản đồ này. */
  scenery?: MapTheme;
}

/** Con nào đứng gần đèn chừng này thì mỗi giây lấy đi bấy nhiêu phần lửa; mỗi đợt mới ông lão châm thêm một ít. */
const LAMP_THEFT_RANGE = 44;
const LAMP_THEFT = 0.016;
const OIL_PER_WAVE = 0.1;
/** Phòng phải giữ: quá bấy lâu thì đợt sau tới, dù đợt trước chưa dọn xong. */
const WARD_WAVE_SECONDS = 22;

/** Một lượt vượt ải: gắn vào một World riêng, một người hay cả tổ đội cùng chung. */
export class Dungeon {
  roomsCleared = 0;
  room = -1;
  wave = -1;
  timeLeft: number;
  /** 1 thắng, 2 hết giờ hoặc để đèn tắt. */
  outcome: 0 | 1 | 2 = 0;
  private scenery: MapTheme | undefined;
  /** Lửa của ngọn đèn phải giữ, 1 là đầy. */
  private flame = 1;
  private waveDelay = 1.2;
  private waveTimer = 0;
  private exitTimer = 0;
  constructor(
    readonly id: DungeonId,
    readonly world: World,
    readonly level: number,
    readonly party = '',
  ) {
    this.timeLeft = this.def.timeLimitSeconds;
  }
  private get def() {
    return DUNGEONS[this.id];
  }
  get rooms() {
    return this.world.map.rooms!;
  }
  get mobsLeft() {
    return this.world.mobs.filter(mob => mob.state !== 'dead').length;
  }
  viewFor(lives: number): DungeonView {
    return {
      level: this.level,
      roomsCleared: this.roomsCleared,
      room: Math.max(0, this.room),
      wave: Math.max(0, this.wave),
      waveCount: this.rooms[Math.max(0, this.room)].waves.length,
      timeLeft: this.timeLeft,
      lives,
      mobsLeft: this.mobsLeft,
      outcome: this.outcome,
      ...(this.wardColumn === undefined ? {} : { flame: Math.round(this.flame * 100) / 100 }),
      ...(this.scenery && { scenery: this.scenery }),
    };
  }
  /** Đổi cảnh quanh sân, chỉ đổi cái nhìn thấy: đất đứng vẫn nguyên. Bỏ trống là trở lại như cũ. */
  changeScenery(theme?: MapTheme) {
    this.scenery = theme;
    this.emit({ phase: 'scenery', theme });
  }
  /** Cột của ngọn đèn đang phải giữ, bỏ trống nếu phòng này không phải giữ gì. */
  get wardColumn(): number | undefined {
    return this.outcome ? undefined : this.rooms[Math.max(0, this.room)].wardX;
  }
  /** Đi đông thì quái trâu hơn, nhưng chia ra mỗi người vẫn nhẹ hơn đi một mình. */
  private get hpScale() {
    return 1 + 0.65 * (Math.max(1, this.world.players.length) - 1);
  }

  private emit(event: DungeonPhase) {
    this.world.emit({ type: 'dungeon', map: this.id, ...event });
  }

  tick(dt: number) {
    const { world } = this;
    if (!world.players.length) return;
    if (this.outcome) return this.tickEnding(dt);
    this.timeLeft -= dt;
    if (this.timeLeft <= 0) return this.fail();
    if (this.room < this.roomsCleared) return this.waitAtDoor();
    const room = this.rooms[this.room];
    if (room.goalX !== undefined) {
      if (this.hasSomeonePassed(room.goalX)) {
        this.finishRoom();
      }
      return;
    }
    if (room.wardX !== undefined && this.burnLamp(room.wardX, dt) <= 0) return this.fail();
    this.tickWaves(room, dt);
  }
  /** Thua thì đợi một lát rồi đưa mọi người ra. */
  private tickEnding(dt: number) {
    if (this.outcome !== 2) return;
    this.exitTimer -= dt;
    if (this.exitTimer > 0) return;
    for (const player of [...this.world.players]) {
      leaveDungeon(player);
    }
  }
  private fail() {
    this.timeLeft = Math.max(0, this.timeLeft);
    this.outcome = 2;
    this.exitTimer = 4;
    this.world.hazards = [];
    this.emit({ phase: 'timeout' });
  }
  /** Phòng kế bắt đầu khi có người bước vào. */
  private waitAtDoor() {
    const next = this.rooms[this.roomsCleared] as Room | undefined;
    const isInside = ({ deadTimer, motion }: Game) =>
      deadTimer <= 0 && motion.x > (next!.entryX - 3) * TILE && motion.x < (next!.x1 + 12) * TILE;
    if (!next || !this.world.players.some(isInside)) return;
    this.room = this.roomsCleared;
    this.wave = -1;
    this.waveDelay = 1.4;
    this.emit({ phase: 'room', index: this.room, name: next.name });
  }
  private hasSomeonePassed(column: number) {
    return this.world.players.some(({ deadTimer, motion }) => deadTimer <= 0 && motion.x > column * TILE);
  }
  /** Mỗi con vây quanh đèn lấy đi một ít lửa. Trả về phần lửa còn lại. */
  private burnLamp(column: number, dt: number) {
    const x = column * TILE + TILE / 2;
    const thieves = this.world.mobs.filter(
      ({ state, body }) => state !== 'dead' && Math.abs(body.x - x) < LAMP_THEFT_RANGE,
    );
    this.flame -= thieves.length * LAMP_THEFT * dt;
    return this.flame;
  }
  private tickWaves(room: Room, dt: number) {
    if (!this.isWaveOver(room, dt)) return;
    this.waveDelay -= dt;
    if (this.waveDelay > 0) return;
    this.wave++;
    this.waveDelay = 1.1;
    if (this.wave >= room.waves.length) return this.finishRoom();
    this.spawnWave(room);
  }
  /** Phòng phải giữ thì đợt sau không chờ dọn xong đợt trước, trừ đợt cuối. */
  private isWaveOver({ wardX, waves }: Room, dt: number) {
    if (!this.mobsLeft) return true;
    if (wardX === undefined || this.wave >= waves.length - 1) return false;
    this.waveTimer -= dt;
    return this.waveTimer <= 0;
  }
  private finishRoom() {
    const { world } = this;
    this.roomsCleared = this.room + 1;
    world.hazards = [];
    world.shots = world.shots.filter(shot => shot.owner);
    if (this.roomsCleared < this.rooms.length) return this.emit({ phase: 'open', index: this.roomsCleared });
    this.outcome = 1;
    for (const player of [...world.players]) {
      this.payReward(player);
    }
  }
  private spawnWave(room: Room) {
    const { world } = this;
    if (this.wave) {
      this.emit({ phase: 'wave', index: this.wave });
      this.flame = Math.min(1, this.flame + OIL_PER_WAVE);
    }
    this.waveTimer = WARD_WAVE_SECONDS;
    for (const group of room.waves[this.wave]) {
      for (let i = 0; i < group.count; i++) {
        const mob = addMob(world, group.mob, room.x0, room.x1, room.y, {
          rank: group.rank ?? 0,
          level: this.level,
          hpScale: this.hpScale * (group.rank === 2 ? this.def.hpScale.leader : this.def.hpScale.mob),
          once: true,
          at: this.spawnColumn(room, i, group.count),
        });
        mob.leashed = false;
        if (!mob.def.boss) {
          mob.aggressive = true;
        }
      }
    }
  }
  /** Cả đợt dàn đều trong phòng; phòng phải giữ thì kéo vào từ hai mép. */
  private spawnColumn({ x0, x1, wardX }: Room, index: number, count: number) {
    const { rng } = this.world;
    if (wardX !== undefined) return index % 2 ? x1 - rng.range(0, 5) : x0 + rng.range(0, 5);
    return count > 1 ? x0 + ((x1 - x0) * (index + 0.5)) / count + rng.range(-1, 1) : undefined;
  }
  /** Phần thưởng cuối, mỗi người một phần riêng, không ai phải giành. */
  private payReward(player: Game) {
    const character = player.character;
    const rng = player.rng;
    const { reward, timeLimitSeconds } = this.def;
    const exp = Math.round(expToLevelUp(Math.min(character.level, this.level)) * reward.expShare);
    const gold = reward.gold(this.level);
    const stones = reward.stones(this.level);
    const items: Item[] = [];
    character.gold += gold;
    character.stones += stones;
    character.dungeonClears++;
    const tier = dropTierOf(Math.min(character.level, this.level));
    for (let roll = 0; roll < reward.items; roll++) {
      items.push(
        rollItem(
          rng,
          character.nextUid++,
          rng.pick(['vu_khi', 'mu', 'ao', 'quan', 'giay', 'nhan', 'ngoc', 'phap_bao'] as SlotId[]),
          tier,
          Math.max(roll ? 1 : 2, rollQuality(rng, 2, true)),
          character.classId,
        ),
      );
    }
    character.bag.push(...items);
    const ups = gainExp(character, exp);
    player.refreshStats();
    player.emit({
      type: 'dungeon',
      map: this.id,
      phase: 'clear',
      time: Math.round(timeLimitSeconds - this.timeLeft),
      exp,
      gold,
      stones,
      items,
    });
    player.emit({ type: 'exp', amount: exp });
    if (ups) {
      player.emit({ type: 'level', level: character.level });
    }
    player.advanceQuest({ type: 'dungeon', map: this.id });
  }
}
