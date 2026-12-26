import { formatNumber } from '../ui/dom';
import type { App } from './app';

const PAGE_TITLE = document.title;
const TICK_INTERVAL_MS = 50;
/** Mô phỏng bù từng quãng nhỏ, một quãng dài thì nhân vật đi xuyên tường. */
const MAX_STEP_MS = 100;
/** Bù tối đa bấy nhiêu cho mỗi lần thức dậy. Chơi mạng thì máy chủ vẫn chạy nên không được bù nhiều. */
const MAX_CATCH_UP_MS = { solo: 4000, online: 250 };
const TITLE_INTERVAL_MS = 1000;
const CLOCK_SOURCE =
  'let timer=0;onmessage=({data:ms})=>{clearInterval(timer);if(ms)timer=setInterval(()=>postMessage(0),ms)}';

/**
 * Giữ cho lượt treo máy chạy tiếp khi không ai nhìn.
 * Thẻ bị ẩn thì trình duyệt ngừng vẽ, phải nhờ một luồng phụ giữ nhịp; thẻ đang mở thì giữ màn hình không tự tắt.
 */
export class BackgroundRunner {
  isRunning = false;
  private clock: Worker | null = null;
  private wakeLock: WakeLockSentinel | null = null;
  private lastTickAt = 0;
  private titleUpdatedAt = 0;

  constructor(private app: App) {
    document.addEventListener('visibilitychange', () => this.refresh());
  }

  /** Gọi khi thẻ ẩn hiện, khi bật tắt treo máy. */
  refresh() {
    const isFarming = !!this.app.farming.farm;
    if (!isFarming) {
      void this.wakeLock?.release().catch(() => {});
      this.wakeLock = null;
    } else if (!document.hidden) {
      void this.keepScreenOn();
    }
    this.setRunning(isFarming && document.hidden);
  }

  private async keepScreenOn() {
    try {
      const lock = await navigator.wakeLock.request('screen');
      if (this.app.farming.farm) {
        this.wakeLock = lock;
      } else {
        await lock.release();
      }
    } catch {
      /* máy không hỗ trợ hoặc sắp hết pin: chấp nhận màn hình tự tắt */
    }
  }

  private setRunning(isRunning: boolean) {
    if (isRunning === this.isRunning) return;
    this.isRunning = isRunning;
    this.app.resetClock();
    if (!isRunning) {
      this.clock?.postMessage(0);
      document.title = PAGE_TITLE;
      return;
    }
    this.app.controls.clear();
    this.lastTickAt = performance.now();
    this.clock ??= this.createClock();
    this.clock.postMessage(TICK_INTERVAL_MS);
  }

  private createClock() {
    const clock = new Worker(URL.createObjectURL(new Blob([CLOCK_SOURCE], { type: 'text/javascript' })));
    clock.onmessage = () => this.tick();
    return clock;
  }

  private tick() {
    if (!this.isRunning) return;
    const now = performance.now();
    const elapsed = Math.min(MAX_CATCH_UP_MS[this.app.link ? 'online' : 'solo'], now - this.lastTickAt);
    this.lastTickAt = now;
    for (let left = elapsed; left > 0 && this.isRunning; left -= MAX_STEP_MS) {
      this.app.update(Math.min(MAX_STEP_MS, left));
    }
    this.updateTitle(now);
  }

  private updateTitle(now: number) {
    const { farm } = this.app.farming;
    if (!farm || now - this.titleUpdatedAt < TITLE_INTERVAL_MS) return;
    this.titleUpdatedAt = now;
    document.title = `+${formatNumber(farm.exp)} exp, hạ ${farm.kills} - Treo máy`;
  }
}
