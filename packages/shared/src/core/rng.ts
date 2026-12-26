/** Bộ sinh số ngẫu nhiên có hạt giống (mulberry32), để kiểm thử lặp lại được. */
export class Rng {
  constructor(private state: number) {}
  next(): number {
    this.state = (this.state + 0x6d2b79f5) | 0;
    let mixed = Math.imul(this.state ^ (this.state >>> 15), 1 | this.state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  }
  range(min: number, max: number) {
    return min + (max - min) * this.next();
  }
  /** Số nguyên, có thể rơi đúng vào cả hai đầu. */
  int(min: number, max: number) {
    return Math.floor(this.range(min, max + 1));
  }
  chance(probability: number) {
    return this.next() < probability;
  }
  pick<T>(items: readonly T[]): T {
    return items[Math.floor(this.next() * items.length)];
  }
}
