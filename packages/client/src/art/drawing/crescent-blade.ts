/** Lưỡi nguyệt nha của Ảnh Tu: trăng khuyết, thân thép sẫm viền sáng. Tay cầm, lưỡi bay và biểu tượng đều vẽ từ đây. */
import type { Ramp } from './colors';
import type { Raster } from './raster';

type Outline = [along: number, across: number][];

/** Nửa trên của lưỡi là đủ, nửa kia lật qua trục cánh tay. */
export interface CrescentShape {
  /** Viền sáng phía ngoài, từ đầu sừng tới mũi giữa. */
  edge: Outline;
  /** Thân thép sẫm bên trong viền. */
  body: Outline;
  /** Mép trong ôm lấy nắm tay. */
  hollow: Outline;
}

export interface CrescentColors {
  edge: number;
  steel: number;
  /** Gân giữa chạy ra mũi. */
  ridge: number;
  /** Khung sắt ôm nắm tay. */
  frame: number;
}

/** Dáng gốc ba mũi. */
export const PLAIN_CRESCENT: CrescentShape = {
  edge: [
    [-3, -9],
    [1.6, -7.8],
    [4.8, -5],
    [6, -2.2],
    [10.4, 0],
  ],
  body: [
    [-0.6, -7.4],
    [3.2, -4.8],
    [4.4, -1.8],
    [6.8, 0],
  ],
  hollow: [
    [1, 6],
    [1.6, 3.8],
    [3, 3.2],
  ],
};

const flat = (color: number): Ramp => [color, color, color];
const mirrored = (half: Outline): Outline => [
  ...half,
  ...half
    .filter(([, across]) => across !== 0)
    .reverse()
    .map(([along, across]): [number, number] => [along, -across]),
];

/** `at` đổi (dọc theo cánh tay, ngang) thành điểm trên hình; gốc là nắm tay, mũi giữa hướng ra trước. */
export function drawCrescentBlade(
  raster: Raster,
  at: (along: number, across?: number) => [number, number],
  { edge, steel, ridge, frame }: CrescentColors,
  thickness = 1,
  shape = PLAIN_CRESCENT,
) {
  const hollow = mirrored(shape.hollow);
  const outline = (half: Outline) => [...mirrored(half), ...hollow].flatMap(([along, across]) => at(along, across));
  const [ridgeEnd] = shape.body[shape.body.length - 1];
  raster
    .beginPart()
    .line(...at(-0.4, -2.4), ...at(-0.4, 2.4), frame, thickness)
    .line(...at(-0.4, -2.4), ...at(3.4, -3.8), frame, thickness)
    .line(...at(-0.4, 2.4), ...at(3.4, 3.8), frame, thickness);
  raster
    .beginPart()
    .polygon(outline(shape.edge), flat(edge), 0)
    .polygon(outline(shape.body), flat(steel), 0)
    .line(...at(3.6), ...at(ridgeEnd - 0.4), ridge, thickness);
}
