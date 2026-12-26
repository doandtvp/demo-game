import type { ClassId } from '@ctl/shared';

export const formatTime = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;
export const average = (numbers: number[]) => numbers.reduce((sum, value) => sum + value, 0) / numbers.length;
export const formatPercent = (part: number, whole: number) => `${((part / whole) * 100).toFixed(0)}%`;

export function parseClassId(text: string): ClassId {
  if (text !== 'kiem' && text !== 'phap') throw new Error(`Đạo tu phải là kiem hoặc phap, không phải "${text}"`);
  return text;
}

/** Cộng dồn theo tên, in ra từ nhiều tới ít. */
export class Tally {
  private counts = new Map<string, number>();
  add(key: string) {
    this.counts.set(key, (this.counts.get(key) ?? 0) + 1);
  }
  countOf(key: string) {
    return this.counts.get(key) ?? 0;
  }
  print() {
    for (const [key, count] of [...this.counts].sort((a, b) => b[1] - a[1])) {
      console.log(`  ${count}× ${key}`);
    }
  }
}
