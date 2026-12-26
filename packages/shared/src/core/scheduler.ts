/** Hẹn giờ theo đồng hồ của trò chơi, để kết quả không phụ thuộc máy nhanh hay chậm. */
export class Scheduler {
  private tasks: { at: number; action: () => void }[] = [];

  add(at: number, action: () => void) {
    this.tasks.push({ at, action });
  }
  clear() {
    this.tasks = [];
  }
  /** Chạy mọi việc đã tới giờ, theo thứ tự hẹn. */
  runDue(now: number) {
    if (!this.tasks.length) return;
    const due = this.tasks.filter(task => task.at <= now);
    if (!due.length) return;
    this.tasks = this.tasks.filter(task => task.at > now);
    for (const task of due) {
      task.action();
    }
  }
}
