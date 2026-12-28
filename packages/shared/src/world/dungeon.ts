import { gainExp } from '../character/character';
import { dropTierOf, rollItem, rollQuality } from '../character/items';
import { expToLevelUp } from '../character/progression';
import { DUNGEONS } from '../content/dungeons';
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
}

/** Một lượt vượt ải: gắn vào một World riêng, một người hay cả tổ đội cùng chung. */
export class Dungeon {
  roomsCleared = 0;
  room = -1;
  wave = -1;
  timeLeft: number;
  /** 1 thắng, 2 hết giờ. */
  outcome: 0 | 1 | 2 = 0;
  private waveDelay = 1.2;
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
    };
  }
  /** Đi đông thì quái trâu hơn, nhưng chia ra mỗi người vẫn nhẹ hơn đi một mình. */
  private get hpScale() {
    return 1 + 0.65 * (Math.max(1, this.world.players.length) - 1);
  }

  private emit(event: DungeonPhase) {
    this.world.emit({ type: 'dungeon', map: this.id, ...event });
  }

  tick(dt: number) {
    const world = this.world;
    if (!world.players.length) return;
    if (this.outcome) {
      if (this.outcome === 2 && (this.exitTimer -= dt) <= 0) {
        for (const player of [...world.players]) {
          leaveDungeon(player);
        }
      }
      return;
    }
    if ((this.timeLeft -= dt) <= 0) {
      this.timeLeft = 0;
      this.outcome = 2;
      this.exitTimer = 4;
      world.hazards = [];
      this.emit({ phase: 'timeout' });
      return;
    }
    if (this.room < this.roomsCleared) {
      // phòng kế bắt đầu khi có người bước vào
      const finished = this.rooms[this.roomsCleared];
      if (
        !finished ||
        !world.players.some(
          player =>
            player.deadTimer <= 0 &&
            player.motion.x > (finished.entryX - 3) * TILE &&
            player.motion.x < (finished.x1 + 12) * TILE,
        )
      ) {
        return;
      }
      this.room = this.roomsCleared;
      this.wave = -1;
      this.waveDelay = 1.4;
      this.emit({ phase: 'room', index: this.room, name: finished.name });
      return;
    }
    if (this.mobsLeft) return;
    if ((this.waveDelay -= dt) > 0) return;
    const current = this.rooms[this.room];
    this.wave++;
    this.waveDelay = 1.1;
    if (this.wave < current.waves.length) return this.spawnWave();
    this.roomsCleared = this.room + 1;
    world.hazards = [];
    world.shots = world.shots.filter(shot => shot.owner);
    if (this.roomsCleared >= this.rooms.length) {
      this.outcome = 1;
      for (const player of [...world.players]) {
        this.payReward(player);
      }
    } else {
      this.emit({ phase: 'open', index: this.roomsCleared });
    }
  }
  private spawnWave() {
    const world = this.world;
    const room = this.rooms[this.room];
    if (this.wave) {
      this.emit({ phase: 'wave', index: this.wave });
    }
    for (const group of room.waves[this.wave]) {
      for (let i = 0; i < group.count; i++) {
        const mob = addMob(world, group.mob, room.x0, room.x1, room.y, {
          rank: group.rank ?? 0,
          level: this.level,
          hpScale: this.hpScale * (group.rank === 2 ? this.def.hpScale.leader : this.def.hpScale.mob),
          once: true,
          ...(group.count > 1
            ? { at: room.x0 + ((room.x1 - room.x0) * (i + 0.5)) / group.count + world.rng.range(-1, 1) }
            : {}),
        });
        mob.leashed = false;
        if (!mob.def.boss) {
          mob.aggressive = true;
        }
      }
    }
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
