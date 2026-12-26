/** Cùng một khóa thì việc sau chờ việc trước xong mới chạy, kể cả khi việc trước hỏng. */
export class KeyedLock {
  private lastJobs = new Map<number, Promise<unknown>>();

  run<T>(key: number, job: () => Promise<T>): Promise<T> {
    const previous = this.lastJobs.get(key) ?? Promise.resolve();
    const current = previous.then(job);
    const settled = current.catch(() => {});
    this.lastJobs.set(key, settled);
    settled.then(() => {
      if (this.lastJobs.get(key) === settled) {
        this.lastJobs.delete(key);
      }
    });
    return current;
  }
}
