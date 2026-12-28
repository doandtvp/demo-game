/** Đồ dùng chung khi vẽ vũ khí. */
import { flatRamp, rgb } from '../../drawing/colors';
import type { Point } from '../../drawing/math';
import type { Raster } from '../../drawing/raster';
import type { BodyLook } from '../skeleton';

export const HANDLE_WOOD = flatRamp('#6b4a2f');
export const HILT_GOLD = rgb('#e8bc54');

/** Một lần vẽ vũ khí trên tay. */
export interface WeaponStroke {
  raster: Raster;
  look: BodyLook;
  weapon: NonNullable<BodyLook['weapon']>;
  /** Điểm cách tay cầm d dọc theo thân vũ khí, lệch ngang n. */
  at: (d: number, n?: number) => [number, number];
  angle: number;
  /** Đang vận chiêu thì phần phát sáng phình thêm bao nhiêu. */
  lift: number;
  /** Dây cung kéo tới đâu, từ 0 tới 1, và tay đang kéo nó. Đàn thì 1 là đặt hẳn trên tay kia, có xích thì là phóng hết xích. */
  pull: number;
  otherHand: Point;
}

export interface WeaponArt {
  /** Từ tay tới đầu mũi, theo bậc của vũ khí. */
  reach: (tier: number) => number;
  /** Vệt sáng khi vung dài bao nhiêu; thứ không vung như cung thì không có. */
  trailLength?: number;
  /** Có xích thì phóng hết cỡ (`pull` bằng 1) lưỡi đi xa thêm bao nhiêu. */
  chainReach?: number;
  /** Mỗi tay một chiếc, vẽ giống nhau. */
  isPaired?: true;
  /** Lúc tĩnh tọa vũ khí lơ lửng sau lưng: cách đất bao nhiêu, xoay góc nào. */
  floating: { height: number; angle: number };
  paint: (stroke: WeaponStroke) => void;
}
