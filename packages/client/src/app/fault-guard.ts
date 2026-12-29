/** Lỗi lặp lại mỗi khung hình thì chừng này mới ghi một lần, kẻo nhật ký của trình duyệt đầy lên theo. */
const REPEAT_SILENCE_MS = 5000;

/**
 * Chạy một việc của khung hình, có lỗi thì ghi lại rồi chơi tiếp.
 * Phaser chỉ hẹn khung kế tiếp khi khung này chạy xong, nên một lỗi lọt ra ngoài là màn hình đứng hẳn tới khi tải lại trang.
 */
export class FaultGuard {
  private reportedAt = new Map<string, number>();

  run(work: () => void) {
    try {
      work();
    } catch (error) {
      this.report(error);
    }
  }

  readonly report = (error: unknown) => {
    const now = performance.now();
    const reportedAt = this.reportedAt.get(String(error));
    if (reportedAt !== undefined && now - reportedAt < REPEAT_SILENCE_MS) return;
    this.reportedAt.set(String(error), now);
    console.error(error);
  };
}
