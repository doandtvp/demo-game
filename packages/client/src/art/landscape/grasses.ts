/** Khóm cỏ, hoa dại đứng trên mặt đất, mỗi khóm có vài khung hình rạp theo gió. */
import type { Spot } from '../drawing/curves';
import { seededRandom } from '../drawing/math';
import { createPaintJob } from '../drawing/atlas';
import type { Atlas } from '../drawing/atlas';
import type { Painter } from '../drawing/painter';
import { toneColor, tones } from '../drawing/tones';
import type { Tones } from '../drawing/tones';

/** Cỡ một khóm, tính bằng đơn vị game; gốc cỏ ở giữa mép dưới. */
const TUFT = { w: 26, h: 18 };
export const TUFT_KINDS = 7;
/** Các khung đi từ rạp hẳn sang trái, qua đứng thẳng, tới rạp hẳn sang phải. */
export const TUFT_LEANS = 9;
const PETALS = [
  tones('#b8486c', '#f08cac', '#ffe0e8'),
  tones('#b8862c', '#f6cc50', '#fff4b8'),
  tones('#8494d0', '#d4dcf8', '#ffffff'),
];
const FLOWERING_KINDS = [2, 4, 6];

export function bakeTufts(grass: Tones): Atlas {
  const job = createPaintJob(TUFT.w, TUFT.h, TUFT_KINDS * TUFT_LEANS, (painter, frame) => {
    const kind = Math.floor(frame / TUFT_LEANS);
    const lean = ((frame % TUFT_LEANS) / (TUFT_LEANS - 1)) * 2 - 1;
    paintTuft(painter, kind, lean, grass);
  });
  job.step(Infinity);
  return job.atlas!;
}

function paintTuft(painter: Painter, kind: number, lean: number, grass: Tones) {
  const random = seededRandom(kind * 97 + 5);
  const rootY = TUFT.h - 0.6;
  const middle = TUFT.w / 2;
  const count = 4 + Math.floor(random() * 4);
  const flowerColor = PETALS[kind % PETALS.length];
  for (let i = 0; i < count; i++) {
    const spread = (i - (count - 1) / 2) * 0.3 + (random() - 0.5) * 0.2;
    const height = 5 + random() * 7;
    const rootX = middle + (i - (count - 1) / 2) * 1.3;
    const bend = spread * height * 0.7 + lean * height * 0.55;
    const drop = Math.abs(lean) * height * 0.22;
    const path: Spot[] = [
      [rootX, rootY],
      [rootX + bend * 0.35, rootY - height * 0.6],
      [rootX + bend, rootY - height + drop],
    ];
    painter.stroke(path, 0.6, 0.15, grass, (t, side) => 0.34 + t * 0.42 + side * 0.12 + spread * 0.12).endPart(1, 0);
    if (i === 1 && FLOWERING_KINDS.includes(kind)) {
      paintFlower(painter, path[2], flowerColor);
    }
  }
}
function paintFlower(painter: Painter, [x, y]: Spot, petals: Tones) {
  const px = Math.round(x * painter.density);
  const py = Math.round(y * painter.density);
  for (const [dx, dy, value] of [
    [0, -2, 0.9],
    [-2, 0, 0.6],
    [2, 0, 0.76],
    [0, 2, 0.4],
    [-1, -1, 0.7],
    [1, -1, 0.86],
    [-1, 1, 0.5],
    [1, 1, 0.6],
  ]) {
    painter.putPixel(px + dx, py + dy, petals, value, 0);
  }
  painter.dotPixel(px, py, toneColor(PETALS[1], 4));
  painter.endPart(1, 0);
}
