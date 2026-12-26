/** Phần riêng của mỗi đạo tu. Thêm đạo tu mới là thêm một file như sword-moves.ts rồi ghi vào bảng CLASS_MOVES trong hero-clips.ts. */
import type { Pose } from '../pose';

/** Thế đứng: mọi động tác đều xuất phát từ đây. */
export interface Stance {
  rest: Pose;
  isSword: boolean;
}

/** Một đòn hay một chiêu. Đòn áp sát (isLunge) thì vạt áo và tóc hất mạnh về sau. */
export interface Move {
  duration: number;
  pose: (t: number) => Pose;
  isLunge?: boolean;
}

export interface ClassMoves {
  rest: Pose;
  /** Ba nhịp đánh thường. */
  attacks: Move[];
  /** Mỗi chiêu một thế, theo thứ tự chiêu. */
  casts: Move[];
}
