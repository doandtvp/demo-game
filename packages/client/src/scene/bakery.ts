/** Xưởng vẽ: xếp hàng các đơn, giao cho luồng phụ, trả hình về khi xong. Máy không có luồng phụ thì vẽ dần ngay ở đây. */
import type { WorkerReply, WorkerRequest } from '../art/bakery/bake-worker';
import { createTask } from '../art/bakery/orders';
import type { Baked, BakeOrder, BakeTask } from '../art/bakery/orders';
import { canvasFromPixels } from '../art/drawing/canvas';

/** Chừa ít nhất một nhân cho game và một nhân cho trình duyệt. */
const MAX_WORKERS = 3;
const SPARE_CORES = 2;

/** Số nhỏ làm trước. */
export const PRIORITY = {
  /** Đang phải hiện mà chưa có. */
  urgent: 0,
  /** Cảnh trước mắt lúc vừa vào vùng. */
  scenery: 1,
  nearby: 2,
  /** Rồi sẽ dùng tới. */
  later: 3,
};

interface Ticket {
  id: number;
  order: BakeOrder;
  priority: number;
  onDone: (baked: Baked) => void;
  /** Chỉ có khi vẽ ngay ở luồng chính. */
  task?: BakeTask;
}
/** Giữ lấy để đẩy đơn lên trước hoặc hủy. */
export interface BakeHandle {
  hurry(priority: number): void;
  cancel(): void;
}

/** Vite nhận ra đúng cách viết này để đóng gói luồng phụ thành file riêng. */
const openWorker = () => new Worker(new URL('../art/bakery/bake-worker.ts', import.meta.url), { type: 'module' });

interface Bench {
  worker: Worker;
  /** Những đơn đã giao mà chưa trả, đơn đang vẽ đứng đầu. */
  tickets: Ticket[];
}
/**
 * Giao sẵn mỗi luồng ngần này đơn. Giao từng đơn một thì vẽ xong lại phải chờ luồng chính hết bận mới có việc kế;
 * giao nhiều quá thì đơn gấp tới sau phải đợi lâu.
 */
const TICKETS_PER_BENCH = 4;

export class Bakery {
  private queue: Ticket[] = [];
  private benches: Bench[] = [];
  private lastId = 0;
  constructor() {
    if (typeof Worker === 'undefined' || typeof OffscreenCanvas === 'undefined') return;
    const count = Math.max(1, Math.min(MAX_WORKERS, (navigator.hardwareConcurrency || 4) - SPARE_CORES));
    for (let i = 0; i < count; i++) {
      this.openBench();
    }
  }
  private openBench() {
    const bench: Bench = { worker: openWorker(), tickets: [] };
    bench.worker.onmessage = ({ data }: MessageEvent<WorkerReply>) => this.receive(bench, data);
    // luồng phụ hỏng (máy cũ, thiếu bộ nhớ) thì đóng nó, đơn đang dở quay lại hàng
    bench.worker.onerror = () => {
      bench.worker.terminate();
      this.benches = this.benches.filter(other => other !== bench);
      this.queue.unshift(...bench.tickets);
      this.assign();
    };
    this.benches.push(bench);
  }

  order(order: BakeOrder, priority: number, onDone: (baked: Baked) => void): BakeHandle {
    const ticket: Ticket = { id: ++this.lastId, order, priority, onDone };
    this.queue.push(ticket);
    this.assign();
    return {
      hurry: wanted => {
        ticket.priority = Math.min(ticket.priority, wanted);
      },
      cancel: () => {
        ticket.onDone = () => {};
        this.queue = this.queue.filter(other => other !== ticket);
      },
    };
  }
  private get mostUrgent(): Ticket | undefined {
    const [first] = this.queue;
    return first && this.queue.reduce((best, ticket) => (ticket.priority < best.priority ? ticket : best), first);
  }
  private takeNext(): Ticket | undefined {
    const next = this.mostUrgent;
    if (next) {
      this.queue.splice(this.queue.indexOf(next), 1);
    }
    return next;
  }
  /** Chia đều: ai ít việc nhất nhận trước. */
  private assign() {
    while (this.queue.length) {
      const [bench] = [...this.benches].sort((a, b) => a.tickets.length - b.tickets.length);
      if (!bench || bench.tickets.length >= TICKETS_PER_BENCH) return;
      // thứ chưa cần ngay thì chỉ giao khi luồng rảnh hẳn, kẻo cảnh trước mắt tới sau phải đứng chờ cả hàng
      if (bench.tickets.length && this.mostUrgent!.priority >= PRIORITY.later) return;
      const ticket = this.takeNext()!;
      bench.tickets.push(ticket);
      const request: WorkerRequest = { id: ticket.id, order: ticket.order };
      bench.worker.postMessage(request);
    }
  }
  private receive(bench: Bench, { id, pixels, width, height, layout, mob }: WorkerReply) {
    const ticket = bench.tickets.find(candidate => candidate.id === id);
    bench.tickets = bench.tickets.filter(candidate => candidate !== ticket);
    this.assign();
    const canvas = pixels && canvasFromPixels(new Uint32Array(pixels), width, height);
    ticket?.onDone({ canvas, layout, mob });
  }

  /** Máy không có luồng phụ: mỗi khung hình làm một ít. Có luồng phụ thì hàm này không làm gì. */
  workHere(ms: number) {
    if (this.benches.length) return;
    const deadline = performance.now() + ms;
    for (let left = ms; left > 0.5; left = deadline - performance.now()) {
      const ticket = this.takeNext();
      if (!ticket) return;
      ticket.task ??= createTask(ticket.order);
      if (!ticket.task.step(left)) {
        this.queue.unshift(ticket);
        return;
      }
      ticket.onDone(ticket.task.result());
    }
  }
}
