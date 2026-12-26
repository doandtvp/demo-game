/** Phím bấm của một nhịp. */

export interface Input {
  move: number;
  moveY: number;
  jump: boolean;
  down: boolean;
  attack: boolean;
  dash: boolean;
  fly: boolean;
  interact: boolean;
  skill: number;
  nextTarget: boolean;
  targetId: number;
  drinkHp: boolean;
  drinkMp: boolean;
  /** Phím đã được máy khách xử lý xong phần trợ giúp (tự áp sát, chọn mục tiêu): máy chủ làm đúng như vậy, không đoán lại. */
  resolved?: boolean;
  face?: number;
}

export const noInput = (): Input => ({
  move: 0,
  moveY: 0,
  jump: false,
  down: false,
  attack: false,
  dash: false,
  fly: false,
  interact: false,
  skill: -1,
  nextTarget: false,
  targetId: 0,
  drinkHp: false,
  drinkMp: false,
});
