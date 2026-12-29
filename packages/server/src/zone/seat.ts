import { noInput, unpackInput } from '@ctl/shared';
import type { Game, GameEvent, Input, MapId, SnapshotWriter } from '@ctl/shared';

/** Thời gian hồi mang theo khi đổi khu, để không ai đi qua cổng để hồi chiêu. */
export interface CarriedState {
  skillCooldowns: number[];
  potionCooldowns: [number, number];
  travelCooldown: number;
  shieldTimer: number;
  charge: number;
}
export interface Destination {
  map: MapId;
  x: number;
  y: number;
}
interface QueuedInput {
  sequence: number;
  input: Input;
}

/** Hàng đợi dài hơn mức này thì bỏ bớt phím cũ. */
const MAX_QUEUED_INPUTS = 90;
const MAX_INPUTS_PER_MESSAGE = 60;
/** Một nhịp phím nén thành ngần này số. */
const NUMBERS_PER_INPUT = 4;
/** Số nhịp được phép dồn lại rồi chạy bù. */
const MAX_INPUT_CREDIT = 30;
/** Cấp dôi 2% để rút dần hàng đợi. */
const CREDIT_PER_TICK = 1.02;
/** Không nhận được phím nào trong ngần này nhịp thì cho nhân vật đứng yên mà thời gian vẫn trôi. */
const IDLE_AFTER_TICKS = 15;
/** Bù trễ tối đa, tính bằng giây. */
const MAX_COMPENSATED_LATENCY = 0.35;

/** Chỗ của một người chơi trong khu: hàng đợi phím bấm, trạng thái trận đấu và sự kiện chờ gửi về. */
export class Seat {
  events: GameEvent[] = [];
  /** Nơi sắp tới khi vừa bước qua cổng hoặc độn thổ. */
  destination: Destination | null = null;
  /** Số thứ tự phím cuối cùng đã xử lý, gửi về để máy khách biết phần còn phải đoán trước. */
  acknowledged = 0;
  malformedInputs = 0;
  /** Đang mất mạng, chỗ vẫn giữ. */
  isAway = false;
  private queue: QueuedInput[] = [];
  private credit = 10;
  private idleTicks = 0;
  constructor(
    readonly key: string,
    readonly characterId: number,
    readonly game: Game,
    readonly snapshots: SnapshotWriter,
  ) {}

  /** Máy khách vừa nối (lại): đếm phím từ đầu. */
  resetInputs() {
    this.queue = [];
    this.acknowledged = 0;
    this.idleTicks = 0;
  }

  /** ticksLate: số nhịp máy khách đang chậm. Khai gian cũng chỉ được quái vung tay chậm thêm tối đa MAX_COMPENSATED_LATENCY. */
  receiveInputs(firstSequence: unknown, packed: unknown, ticksLate: unknown = 0): boolean {
    const isWellFormed =
      Number.isInteger(firstSequence) &&
      Array.isArray(packed) &&
      packed.length % NUMBERS_PER_INPUT === 0 &&
      packed.length <= NUMBERS_PER_INPUT * MAX_INPUTS_PER_MESSAGE;
    if (!isWellFormed || !this.enqueue(firstSequence as number, packed)) {
      this.malformedInputs++;
      return false;
    }
    this.dropOldInputs();
    if (Number.isFinite(ticksLate)) {
      const latency = Math.max(0, Math.min(MAX_COMPENSATED_LATENCY, (ticksLate as number) / 60));
      this.game.latency += (latency - this.game.latency) * 0.1;
    }
    return true;
  }
  /** Gói gửi lặp lại những phím đã có thì bỏ qua phần trùng. Trả về false khi gặp phím hỏng. */
  private enqueue(firstSequence: number, packed: number[]): boolean {
    for (let i = 0; i < packed.length; i += NUMBERS_PER_INPUT) {
      const sequence = firstSequence + i / NUMBERS_PER_INPUT;
      const input = unpackInput(packed, i);
      if (!input) return false;
      const lastSequence = this.queue.at(-1)?.sequence ?? this.acknowledged;
      if (sequence > lastSequence) {
        this.queue.push({ sequence, input });
      }
    }
    return true;
  }
  private dropOldInputs() {
    const excess = this.queue.length - MAX_QUEUED_INPUTS;
    if (excess <= 0) return;
    this.acknowledged = this.queue[excess - 1].sequence;
    this.queue.splice(0, excess);
  }

  /**
   * Lượt xử lý phím được cấp theo thời gian thực, nên gửi phím nhanh hơn chỉ làm đầy hàng đợi.
   * Không cấp theo nhịp máy chủ: khi máy chủ khựng lại và bỏ nhịp, phím sẽ dồn ứ mãi thành độ trễ.
   */
  runTicks(elapsedTicks: number) {
    this.credit = Math.min(MAX_INPUT_CREDIT, this.credit + elapsedTicks * CREDIT_PER_TICK);
    if (!this.queue.length) {
      this.idleTicks++;
      if (this.idleTicks >= IDLE_AFTER_TICKS && this.credit >= 1) {
        this.credit--;
        this.game.step(noInput());
      }
      return;
    }
    this.idleTicks = 0;
    let budget = this.inputsPerTick();
    while (budget > 0 && this.queue.length && this.credit >= 1) {
      const { sequence, input } = this.queue.shift()!;
      budget--;
      this.credit--;
      this.acknowledged = sequence;
      this.game.step(input);
      if (this.game.leaving) return;
    }
  }
  /** Hàng đợi dài thì chạy nhiều phím hơn trong một nhịp để đuổi kịp. */
  private inputsPerTick() {
    if (this.queue.length > 12) return 3;
    return this.queue.length > 4 ? 2 : 1;
  }

  carriedState(): CarriedState {
    const { game } = this;
    return {
      skillCooldowns: [...game.skillCooldowns],
      potionCooldowns: [...game.potionCooldowns],
      travelCooldown: game.travelCooldown,
      shieldTimer: game.shieldTimer,
      charge: game.charge,
    };
  }
  restore(carried: CarriedState) {
    const { game } = this;
    game.skillCooldowns = [...carried.skillCooldowns];
    game.potionCooldowns = [...carried.potionCooldowns];
    game.travelCooldown = carried.travelCooldown;
    game.shieldTimer = carried.shieldTimer;
    game.charge = carried.charge;
  }
}
