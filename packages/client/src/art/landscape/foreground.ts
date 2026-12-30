/** Lớp tiền cảnh: đứng sát máy quay nên tối, ít chi tiết, chỉ gợi chiều sâu. Kích thước tính bằng điểm ảnh. */
import type { Spot } from '../drawing/curves';
import { noise, seededRandom } from '../drawing/math';
import { Painter } from '../drawing/painter';
import { tones } from '../drawing/tones';
import { paintFoliage } from './foliage';

const DARK_REED = tones('#0f2a2e', '#1c4440', '#3a6e54');
const DARK_PLUME = tones('#4a4238', '#7a6c54', '#b0a078');
const ELDER_BARK = tones('#38241f', '#6e4a36', '#ad8058');
const ELDER_LEAF = tones('#1c4f4a', '#3f8c48', '#a6cf58');

/** Khóm lau sậy cao sát máy quay, có bông. Cao nhất chừng 105 đơn vị game. */
export function drawReeds(variant: number) {
  const height = 216;
  const painter = new Painter(180, height, 1);
  const random = seededRandom(variant * 71 + 3);
  for (let i = 0; i < 17; i++) {
    const rootX = 62 + random() * 56;
    const reach = 120 + random() * 88;
    const bend = (random() - 0.5) * 100;
    const path: Spot[] = [
      [rootX, height],
      [rootX + bend * 0.25, height - reach * 0.6],
      [rootX + bend, height - reach],
    ];
    painter.stroke(path, 3, 0.6, DARK_REED, (t, side) => 0.16 + t * 0.34 + side * 0.14, 0.8).endPart(1, 0);
    if (i % 4 !== variant) continue;
    const [tipX, tipY] = path[2];
    const plume: Spot[] = [
      [tipX, tipY + 5],
      [tipX + bend * 0.12, tipY - 7],
    ];
    painter.stroke(plume, 1.6, 0.6, DARK_PLUME, (t, side) => 0.36 + side * 0.2 + t * 0.2, 2.2).endPart(1, 0);
  }
  return painter.toCanvas();
}
/** Cành ngang của cổ thụ đủ to để đứng: mặt trên phẳng nằm cách mép trên 8 điểm ảnh, gốc cành ở bên phải. */
export function drawBranch() {
  const painter = new Painter(236, 82, 1);
  const random = seededRandom(5);
  const shade = (t: number, side: number) => 0.46 - side * 0.24 + (noise(side * 4, t * 9) - 0.5) * 0.4;
  const boughs: { path: Spot[]; from: number; to: number }[] = [
    {
      path: [
        [222, 66],
        [186, 40],
        [138, 17],
        [86, 14],
        [44, 13],
      ],
      from: 9,
      to: 4.6,
    },
    {
      path: [
        [92, 16],
        [70, 30],
        [48, 40],
      ],
      from: 3.4,
      to: 1.4,
    },
    {
      path: [
        [144, 24],
        [122, 42],
        [110, 58],
      ],
      from: 3.6,
      to: 1.4,
    },
  ];
  for (const { path, from, to } of boughs) {
    painter.stroke(path, from, to, ELDER_BARK, shade).endPart(2, 1);
  }
  for (const [x, y, rx, ry] of [
    [46, 42, 22, 13],
    [108, 60, 24, 13],
    [80, 34, 17, 9],
    [34, 22, 13, 9],
  ]) {
    paintFoliage(painter, { x, y, rx, ry, light: 0.04 }, ELDER_LEAF, random, 9);
  }
  painter.outline();
  return painter.toCanvas();
}
