/** Đồ dùng chung khi vẽ vũ khí. */
import { flatRamp, ramp, rgb } from '../../drawing/colors';
import type { Point } from '../../drawing/math';
import type { Raster } from '../../drawing/raster';
import type { BodyLook } from '../skeleton';

export const HANDLE_WOOD = flatRamp('#6b4a2f');
export const HILT_GOLD = rgb('#e8bc54');
/** Bộ Toái Tinh: thép chàm vỡ mảnh, ánh sao vàng giữ lại. */
export const STARLIGHT = rgb('#ffe88c');
export const STAR_GOLD = ramp('#d8982c', '#ffe07c', '#fffce0');
/** Bộ Trầm Thiên: vàng dưới biển, san hô và ngọc trai. */
export const CORAL = ramp('#b02c44', '#ff6c64', '#ffc8a8');
export const PEARL = ramp('#a8b8dc', '#f4ecff', '#ffffff');
export const DEEP_SEA = rgb('#1c7c9c');
export const SEA_FOAM = rgb('#a8fff0');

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
