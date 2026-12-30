export interface VirtualTime {
  /** Cho đồng hồ chạy thêm chừng này mili giây, chạy hẹn giờ tới hạn rồi vẽ một khung hình. */
  frame(ms: number): void;
  /** Từ đây hẹn giờ của trang cũng theo đồng hồ giả, và số ngẫu nhiên bắt đầu lại từ hạt giống. */
  takeOver(now: number, seed: number): void;
  now(): number;
  /** Chờ theo giờ thật, để trình duyệt kịp nạp và vẽ. */
  waitReal(ms: number): Promise<void>;
}

/**
 * Thay đồng hồ, khung hình, hẹn giờ và số ngẫu nhiên của trang bằng bản điều khiển được, để hai lần chạy giống hệt nhau.
 * Hàm này được gửi nguyên văn sang trang nên không được dùng thứ gì bên ngoài nó.
 */
export function installVirtualTime() {
  const START_DATE = 1_790_000_000_000;
  const FIRST_TIMER_ID = 1_000_000;
  let now = 1000;
  let randomState = 1;
  let isInControl = false;

  Math.random = () => {
    randomState = (randomState + 0x6d2b79f5) | 0;
    let mixed = Math.imul(randomState ^ (randomState >>> 15), 1 | randomState);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
  performance.now = () => now;
  Date.now = () => START_DATE + now;

  let frameCallbacks: { id: number; run: FrameRequestCallback }[] = [];
  let lastFrameId = 0;
  window.requestAnimationFrame = run => {
    lastFrameId++;
    frameCallbacks.push({ id: lastFrameId, run });
    return lastFrameId;
  };
  window.cancelAnimationFrame = id => {
    frameCallbacks = frameCallbacks.filter(callback => callback.id !== id);
  };

  interface Timer {
    id: number;
    dueAt: number;
    interval: number;
    run: () => void;
  }
  type AnyFunction = (...args: unknown[]) => void;
  let timers: Timer[] = [];
  let lastTimerId = FIRST_TIMER_ID;
  const real = {
    setTimeout: window.setTimeout.bind(window),
    clearTimeout: window.clearTimeout.bind(window),
    setInterval: window.setInterval.bind(window),
  };
  const addTimer = (callback: AnyFunction, ms: number, interval: number, args: unknown[]) => {
    lastTimerId++;
    timers.push({ id: lastTimerId, dueAt: now + ms, interval, run: () => callback(...args) });
    return lastTimerId;
  };
  const clearTimer = (id: number) => {
    if (id > FIRST_TIMER_ID) {
      timers = timers.filter(timer => timer.id !== id);
    } else {
      real.clearTimeout(id);
    }
  };
  Object.assign(window, {
    setTimeout: (callback: AnyFunction, ms = 0, ...args: unknown[]) =>
      isInControl ? addTimer(callback, ms, 0, args) : real.setTimeout(callback, ms, ...args),
    setInterval: (callback: AnyFunction, ms = 0, ...args: unknown[]) =>
      isInControl ? addTimer(callback, ms, ms, args) : real.setInterval(callback, ms, ...args),
    clearTimeout: clearTimer,
    clearInterval: clearTimer,
  });

  const runDueTimers = () => {
    for (const timer of timers.filter(({ dueAt }) => dueAt <= now)) {
      if (timer.interval) {
        timer.dueAt += timer.interval;
      } else {
        clearTimer(timer.id);
      }
      timer.run();
    }
  };
  const virtualTime: VirtualTime = {
    frame(ms) {
      now += ms;
      runDueTimers();
      const callbacks = frameCallbacks;
      frameCallbacks = [];
      for (const { run } of callbacks) {
        run(now);
      }
    },
    takeOver(startAt, seed) {
      isInControl = true;
      now = startAt;
      randomState = seed;
    },
    now: () => now,
    waitReal: ms => new Promise(resolve => real.setTimeout(resolve, ms)),
  };
  Object.assign(window, { virtualTime });

  // luồng phụ chạy theo giờ thật nên lúc nhanh lúc chậm; bỏ nó đi thì game tự vẽ ngay ở luồng chính, lần nào cũng như nhau
  Object.defineProperty(window, 'Worker', { value: undefined });
  // hai trang mở cùng lúc thì một trang bị che, game tưởng người chơi chuyển thẻ mà gọi tới luồng phụ
  Object.defineProperty(document, 'hidden', { value: false });

  // giữ lại hình vừa vẽ để đọc được điểm ảnh sau mỗi khung
  const getContext = HTMLCanvasElement.prototype.getContext as (kind: string, options?: object) => unknown;
  Object.assign(HTMLCanvasElement.prototype, {
    getContext(this: HTMLCanvasElement, kind: string, options?: object) {
      const isWebGl = kind.includes('webgl');
      return getContext.call(this, kind, isWebGl ? { ...options, preserveDrawingBuffer: true } : options);
    },
  });
}
