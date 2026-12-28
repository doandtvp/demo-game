/** Lưỡi nguyệt nha của Ảnh Tu: trăng khuyết ba mũi, thân thép sẫm viền sáng. Tay cầm, lưỡi bay và biểu tượng đều vẽ từ đây. */
import type { Ramp } from './colors';
import type { Raster } from './raster';

type Outline = [along: number, across: number][];

export interface CrescentColors {
  edge: number;
  steel: number;
  /** Gân giữa chạy ra mũi. */
  ridge: number;
  /** Khung sắt ôm nắm tay. */
  frame: number;
}

const flat = (color: number): Ramp => [color, color, color];
/** Nửa hình là đủ, nửa kia lật qua trục tay. */
const mirrored = (half: Outline): Outline => [
  ...half,
  ...half
    .filter(([, across]) => across !== 0)
    .reverse()
    .map(([along, across]): [number, number] => [along, -across]),
];
const HOLLOW = mirrored([
  [1, 6],
  [1.6, 3.8],
  [3, 3.2],
]);
const EDGE = mirrored([
  [-3, -9],
  [1.6, -7.8],
  [4.8, -5],
  [6, -2.2],
  [10.4, 0],
]);
const BODY = mirrored([
  [-0.6, -7.4],
  [3.2, -4.8],
  [4.4, -1.8],
  [6.8, 0],
]);
/** Từ nắm tay tới mũi giữa khi vẽ cỡ 1. */
export const CRESCENT_LENGTH = 10.4;

/** `at` đổi (dọc theo cánh tay, ngang) thành điểm trên hình; gốc là nắm tay, mũi giữa hướng ra trước. */
export function drawCrescentBlade(
  raster: Raster,
  at: (along: number, across?: number) => [number, number],
  { edge, steel, ridge, frame }: CrescentColors,
  thickness = 1,
) {
  const outline = (points: Outline) => points.flatMap(([along, across]) => at(along, across));
  raster
    .beginPart()
    .line(...at(-0.4, -2.4), ...at(-0.4, 2.4), frame, thickness)
    .line(...at(-0.4, -2.4), ...at(3.4, -3.8), frame, thickness)
    .line(...at(-0.4, 2.4), ...at(3.4, 3.8), frame, thickness);
  raster
    .beginPart()
    .polygon(outline([...EDGE, ...HOLLOW]), flat(edge), 0)
    .polygon(outline([...BODY, ...HOLLOW]), flat(steel), 0)
    .line(...at(3.6), ...at(6.4), ridge, thickness);
}
