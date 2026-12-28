/** Đóng gói phím bấm. */
import { ACTIVE_SKILL_COUNT } from '../content/classes/class-types';
import { noInput } from '../game/input';
import type { Input } from '../game/input';

export const quantizeAxis = (value: number) => Math.round(Math.max(-1, Math.min(1, value)) * 100) / 100;

const INPUT_FLAGS = ['jump', 'down', 'attack', 'dash', 'fly', 'interact', 'drinkHp', 'drinkMp'] as const;

/** Mỗi nhịp gói thành 4 số: cờ, hướng ngang, hướng dọc, mục tiêu. */
export function packInput(input: Input): [number, number, number, number] {
  let bits = 0;
  INPUT_FLAGS.forEach((name, bit) => {
    if (input[name]) {
      bits |= 1 << bit;
    }
  });
  return [
    bits | ((input.skill + 1) << 8) | (((input.face ?? 0) + 1) << 12),
    Math.round(input.move * 100),
    Math.round(input.moveY * 100),
    input.targetId,
  ];
}

export function unpackInput(a: ArrayLike<unknown>, at = 0): Input | null {
  const numbers = [0, 1, 2, 3].map(offset => a[at + offset]) as number[];
  if (
    !numbers.every(number => Number.isInteger(number)) ||
    numbers[0] < 0 ||
    numbers[0] > 16383 ||
    Math.abs(numbers[1]) > 100 ||
    Math.abs(numbers[2]) > 100 ||
    numbers[3] < 0
  ) {
    return null;
  }
  const input = noInput();
  INPUT_FLAGS.forEach((name, bit) => {
    input[name] = !!(numbers[0] & (1 << bit));
  });
  input.skill = Math.min(ACTIVE_SKILL_COUNT, (numbers[0] >> 8) & 15) - 1;
  input.face = Math.min(1, ((numbers[0] >> 12) & 3) - 1);
  input.move = numbers[1] / 100;
  input.moveY = numbers[2] / 100;
  input.targetId = numbers[3];
  input.resolved = true;
  return input;
}
