import { h, img, reducedMotion } from '../dom';

const MAX_TOASTS = 5;
const LIFETIME_MS = 2600;
const LEAVE_MS = 320;
/** Nhặt lại cùng một thứ trong khoảng này thì cộng dồn vào dòng cũ. */
const MERGE_WINDOW_MS = 1900;

interface Gain {
  element: HTMLElement;
  total: number;
  updatedAt: number;
}

/** Các dòng báo nhỏ ở mép trái. */
export class Toasts {
  readonly element = h('div.toasts', { 'aria-live': 'polite' });
  private recentGains = new Map<string, Gain>();
  private removalTimers = new WeakMap<HTMLElement, number>();

  /** Câu nhắc y hệt còn đang hiện thì giữ nó lâu thêm, không xếp thêm một dòng nữa. Món đồ thì có hình kèm, nhặt mấy món vẫn báo đủ. */
  show(text: string, kind = '', icon?: string) {
    const twin = [...this.element.querySelectorAll<HTMLElement>('.toast:not(.leaving)')].find(
      ({ textContent }) => textContent === text,
    );
    if (twin && !icon) {
      this.scheduleRemoval(twin);
      return twin;
    }
    const toast = h('div.toast' + (kind ? '.' + kind : ''), {}, icon ? img(icon) : null, h('span', {}, text));
    this.element.append(toast);
    while (this.element.children.length > MAX_TOASTS) {
      this.element.firstChild!.remove();
    }
    this.scheduleRemoval(toast);
    return toast;
  }

  /** Nhặt liên tiếp thì cộng dồn vào một dòng thay vì đẩy ra cả chồng. */
  addGain(key: string, name: string, amount: number, icon: string) {
    const gain = this.recentGains.get(key);
    const now = performance.now();
    if (!gain?.element.isConnected || now - gain.updatedAt >= MERGE_WINDOW_MS) {
      const element = this.show(`${name} +${amount}`, '', icon);
      this.recentGains.set(key, { element, total: amount, updatedAt: now });
      return;
    }
    gain.total += amount;
    gain.updatedAt = now;
    gain.element.lastElementChild!.textContent = `${name} +${gain.total}`;
    this.scheduleRemoval(gain.element);
    if (!reducedMotion) {
      gain.element.animate([{ transform: 'scale(1.08)' }, { transform: 'none' }], { duration: 180 });
    }
  }

  private scheduleRemoval(toast: HTMLElement) {
    clearTimeout(this.removalTimers.get(toast));
    const timer = window.setTimeout(() => {
      toast.classList.add('leaving');
      setTimeout(() => toast.remove(), LEAVE_MS);
    }, LIFETIME_MS);
    this.removalTimers.set(toast, timer);
  }
}
