import {
  ACT_CODES,
  Game,
  InvalidCommandError,
  MAPS,
  packEvent,
  populate,
  Rng,
  runCommand,
  SNAPSHOT_INTERVAL_TICKS,
  SnapshotWriter,
  TICK_SECONDS,
  World,
} from '@ctl/shared';
import type { Character, CommandReply, GameEvent, MapId, PlayerAct, Snapshot, StateChanges } from '@ctl/shared';
import { DungeonRuns } from './dungeon-runs';
import { Seat } from './seat';
import type { CarriedState, Destination } from './seat';

/** Khựng lâu hơn ngần này nhịp thì bỏ phần dôi, không chạy bù. */
const MAX_CATCH_UP_TICKS = 30;
const TICKS_PER_MS = 0.06;
const DUNGEON_CLEANUP_TICKS = 600;
const ARRIVAL_PROTECTION_SECONDS = 2;
/** Hiệu ứng ở xa hơn tầm này thì không gửi về. */
const VIEW_DISTANCE = { x: 700, y: 500 };

export interface ZoneHooks {
  onSnapshot(seat: Seat, snapshot: Snapshot): void;
  onLeaving(seat: Seat, destination: Destination): void;
  /** Một phần của khu ném lỗi: ghi lại, phần còn lại vẫn chạy. Bỏ trống thì lỗi ném thẳng ra ngoài. */
  onFault?(error: unknown, where: string): void;
}

/** Một khu của một bản đồ: thế giới chung và những người đang ở trong. Không biết gì về mạng. */
export class Zone {
  readonly world: World;
  readonly seats = new Map<string, Seat>();
  private seatByGame = new Map<Game, Seat>();
  private dungeonRuns: DungeonRuns;
  /** Động tác của mọi người từ lần gửi trước, để người khác thấy. */
  private playerActs: PlayerAct[] = [];
  private tick = 0;
  private lastStepAt = 0;
  constructor(
    readonly mapId: MapId,
    private hooks: ZoneHooks,
    seed = Date.now() & 0x7fffffff,
  ) {
    this.world = new World(MAPS[mapId], new Rng(seed), true);
    this.dungeonRuns = new DungeonRuns(this.world);
    populate(this.world);
  }

  // ---------- Vào và rời khu ----------
  addSeat(key: string, characterId: number, character: Character, carried?: CarriedState): Seat {
    const game = new Game(character, this.world.rng.int(1, 2 ** 30), {
      world: this.world,
      moveTo: (map, x, y) => {
        seat.destination = { map, x, y };
        Object.assign(character, seat.destination);
      },
      openDungeon: (visitor, id, level) => this.dungeonRuns.open(visitor, id, level),
    });
    const snapshots = new SnapshotWriter(game, player => this.seatByGame.get(player)?.characterId ?? 0);
    const seat = new Seat(key, characterId, game, snapshots);
    if (carried) {
      seat.restore(carried);
    }
    game.invulnerableTimer = ARRIVAL_PROTECTION_SECONDS;
    this.seats.set(key, seat);
    this.seatByGame.set(game, seat);
    return seat;
  }

  removeSeat(key: string) {
    const seat = this.seats.get(key);
    if (!seat) return;
    const { game } = seat;
    if (!game.leaving) {
      game.settleOnExit();
    }
    this.seats.delete(key);
    this.seatByGame.delete(game);
    game.world.leave(game);
    game.leaving = true;
  }

  // ---------- Lệnh ----------
  runCommand(seat: Seat, name: unknown, args: unknown): Pick<CommandReply, 'result' | 'error'> {
    if (typeof name !== 'string' || !Array.isArray(args) || args.length > 4) {
      seat.malformedInputs++;
      return { error: 'lệnh hỏng' };
    }
    try {
      const result = runCommand(seat.game, name, args);
      seat.snapshots.dirty = true;
      return { result };
    } catch (error) {
      if (!(error instanceof InvalidCommandError)) throw error;
      return { error: error.message };
    }
  }
  /** Lấy ngay thay đổi và sự kiện sau một lệnh, để trả lời kèm luôn. */
  flushReply(seat: Seat): StateChanges {
    this.collectEvents(seat);
    const events = seat.events.map(packEvent);
    seat.events = [];
    return { character: seat.snapshots.changedFields(), events };
  }

  // ---------- Vòng lặp ----------
  /** now: đồng hồ thực tính bằng mili giây. Bỏ trống thì coi như đúng một nhịp vừa trôi qua. */
  step(now?: number) {
    this.tick++;
    const elapsedTicks = this.elapsedTicks(now);
    for (const seat of this.seats.values()) {
      if (!this.isPaused(seat.game.world)) {
        this.isolate('người chơi', () => seat.runTicks(elapsedTicks));
      }
    }
    this.tickWorlds();
    if (this.tick % DUNGEON_CLEANUP_TICKS === 0) {
      this.dungeonRuns.dropEmpty();
    }
    this.sendOffLeavers();
    if (this.tick % SNAPSHOT_INTERVAL_TICKS === 0) {
      this.sendSnapshots();
    }
  }
  /** Một người, một con quái hay một lượt bí cảnh hỏng không được kéo cả khu đứng theo. */
  private isolate(where: string, action: () => void) {
    const { onFault } = this.hooks;
    if (!onFault) return action();
    try {
      action();
    } catch (error) {
      onFault.call(this.hooks, error, where);
    }
  }
  /** Người ở đây đang ở nơi riêng: bí cảnh, sân trùm hay Độ Kiếp Đài. */
  isInPrivateWorld({ game }: Seat) {
    return game.world !== this.world;
  }
  /** Nơi riêng mà mọi người bên trong đều mất mạng thì đứng yên chờ, không để ai về tới nơi đã thua. */
  private isPaused(world: World) {
    return world !== this.world && world.players.every(player => this.seatByGame.get(player)?.isAway);
  }
  private elapsedTicks(now?: number) {
    const previous = this.lastStepAt;
    this.lastStepAt = now ?? 0;
    if (now === undefined || !previous) return 1;
    return Math.max(0, Math.min(MAX_CATCH_UP_TICKS, (now - previous) * TICKS_PER_MS));
  }
  /** Ngoài thế giới chung còn Độ Kiếp Đài và bí cảnh là thế giới riêng, mỗi thế giới chỉ chạy một nhịp. */
  private tickWorlds() {
    const worlds = new Set([this.world]);
    for (const { game } of this.seats.values()) {
      if (!game.leaving && !this.isPaused(game.world)) {
        worlds.add(game.world);
      }
    }
    const { onFault } = this.hooks;
    for (const world of worlds) {
      this.isolate(world.map.id, () =>
        world.tick(TICK_SECONDS, onFault && ((error, mob) => onFault.call(this.hooks, error, mob.type))),
      );
    }
  }
  private sendOffLeavers() {
    for (const seat of [...this.seats.values()]) {
      const { destination } = seat;
      if (destination) {
        seat.destination = null;
        this.collectEvents(seat);
        this.hooks.onLeaving(seat, destination);
      }
    }
  }
  private sendSnapshots() {
    // gom hết sự kiện trước, vì động tác của người này phải có trong gói của người kia
    for (const seat of this.seats.values()) {
      this.collectEvents(seat);
    }
    for (const seat of this.seats.values()) {
      if (!seat.game.leaving) {
        const { events } = seat;
        seat.events = [];
        this.isolate('ảnh chụp', () =>
          this.hooks.onSnapshot(seat, seat.snapshots.write(this.tick, seat.acknowledged, events, this.playerActs)),
        );
      }
    }
    this.playerActs = [];
  }

  // ---------- Sự kiện ----------
  /** Chính chủ đã tự thấy động tác của mình, chỉ người khác cần biết: động tác vào playerActs, còn lại vào seat.events. */
  private collectEvents(seat: Seat) {
    const { game } = seat;
    for (const event of game.drainEvents()) {
      const act = playerActOf(event, game.playerId);
      if (act) {
        this.playerActs.push(act);
      } else if (event.type !== 'motion' && isInView(event, game)) {
        seat.events.push(event);
      }
    }
  }
}

function playerActOf(event: GameEvent, playerId: number): PlayerAct | null {
  switch (event.type) {
    case 'swing':
      return { playerId, code: ACT_CODES.swing, value: event.combo };
    case 'cast':
      return { playerId, code: ACT_CODES.cast, value: event.skill };
    case 'motion':
      return event.motion === 'dash' || event.motion === 'airjump'
        ? { playerId, code: ACT_CODES[event.motion], value: 0 }
        : null;
    default:
      return null;
  }
}

function isInView(event: GameEvent, { motion }: Game): boolean {
  if (event.type !== 'effect') return true;
  return Math.abs(event.x - motion.x) <= VIEW_DISTANCE.x && Math.abs(event.y - motion.y) <= VIEW_DISTANCE.y;
}
