import { UserError } from '../user-error';

interface Attempts {
  count: number;
  until: number;
}
/** Nhớ nhiều hơn ngần này thì dọn những lượt đã hết hạn. */
const MAX_REMEMBERED = 5000;

/** Đếm số lần thử trong một khoảng thời gian, quá số thì báo lỗi. */
export class AttemptLimiter {
  private attempts = new Map<string, Attempts>();
  constructor(
    private max: number,
    private windowMs: number,
  ) {}

  hit(key: string) {
    const now = Date.now();
    if (this.attempts.size > MAX_REMEMBERED) {
      this.forgetExpired(now);
    }
    const previous = this.attempts.get(key);
    if (!previous || previous.until < now) {
      this.attempts.set(key, { count: 1, until: now + this.windowMs });
      return;
    }
    previous.count++;
    if (previous.count > this.max) throw new UserError('Thử quá nhiều lần, hãy chờ ít phút', 429);
  }

  clear(key: string) {
    this.attempts.delete(key);
  }

  private forgetExpired(now: number) {
    for (const [key, { until }] of this.attempts) {
      if (until < now) {
        this.attempts.delete(key);
      }
    }
  }
}
