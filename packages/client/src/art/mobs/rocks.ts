/** Tảng đá vẽ tay: đa giác méo chia nhiều mặt vát, mặt nào hướng nắng thì sáng, rêu bám phía trên. */
import { hash2d, noise } from '../drawing/math';
import { litFrom } from '../drawing/painter';
import type { Painter } from '../drawing/painter';
import type { Tones } from '../drawing/tones';

type Corner = readonly [x: number, y: number];

interface RockShape {
  outer: Corner[];
  /** Mặt trước của tảng đá, hơi lệch về phía nắng; quanh nó là các mặt vát. */
  face: Corner[];
}

/** Hình của tảng đá chỉ phụ thuộc hạt giống, nên giữ lại cho mọi khung hình. */
const shapes = new Map<number, RockShape>();
function rockShape(seed: number): RockShape {
  let shape = shapes.get(seed);
  if (!shape) {
    const count = 7 + Math.floor(hash2d(seed, 1) * 3);
    const outer = Array.from({ length: count }, (_, i): Corner => {
      const angle = ((i + (hash2d(seed, i + 9) - 0.5) * 0.5) / count) * Math.PI * 2;
      const radius = 0.88 + hash2d(seed, i + 31) * 0.2;
      return [Math.cos(angle) * radius, Math.sin(angle) * radius];
    });
    const face = outer.map(([x, y], i): Corner => [
      x * (0.5 + hash2d(seed, i + 51) * 0.16) + 0.12,
      y * (0.5 + hash2d(seed, i + 71) * 0.16) - 0.16,
    ]);
    shape = { outer, face };
    shapes.set(seed, shape);
  }
  return shape;
}
function isInside(corners: readonly Corner[], x: number, y: number) {
  let inside = false;
  for (let i = 0, j = corners.length - 1; i < corners.length; j = i++) {
    const [ax, ay] = corners[i];
    const [bx, by] = corners[j];
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) {
      inside = !inside;
    }
  }
  return inside;
}

interface RockLook {
  tones: Tones;
  /** Đổi hạt giống là ra tảng đá khác. */
  seed: number;
  rotation?: number;
  /** Sáng hơn (dương) hay tối hơn (âm) mức nắng chiếu. */
  lift?: number;
  /** Rêu phủ bao nhiêu phần từ trên xuống. */
  moss?: { tones: Tones; cover: number };
}

export function drawRock(painter: Painter, cx: number, cy: number, rx: number, ry: number, look: RockLook) {
  const { tones, seed, rotation = 0, lift = 0, moss } = look;
  const { outer, face } = rockShape(seed);
  const count = outer.length;
  const cos = Math.cos(rotation);
  const sin = Math.sin(rotation);
  const reach = 1.12;
  const spanX = Math.hypot(rx * cos, ry * sin) * reach;
  const spanY = Math.hypot(rx * sin, ry * cos) * reach;
  // từ tọa độ game về tọa độ của tảng đá, bán kính 1
  const across = (x: number, y: number) => ((x - cx) * cos + (y - cy) * sin) / rx;
  const down = (x: number, y: number) => ((y - cy) * cos - (x - cx) * sin) / ry;

  painter.shape(cx - spanX, cy - spanY, cx + spanX, cy + spanY, tones, (x, y) => {
    const u = across(x, y);
    const v = down(x, y);
    if (!isInside(outer, u, v)) return NaN;
    const grain = (noise(u * 6 + seed, v * 6) - 0.5) * 0.16;
    const crack = Math.abs(noise(u * 2.2 + seed * 3, v * 2.2) - 0.5) < 0.018 ? -0.2 : 0;
    const texture = grain + crack + lift;
    if (isInside(face, u, v)) return litFrom(0.05 * cos, -0.3, 0.9) + 0.02 + texture;
    for (let i = 0; i < count; i++) {
      const j = (i + 1) % count;
      if (!isInside([outer[i], outer[j], face[j], face[i]], u, v)) continue;
      const middleX = (outer[i][0] + outer[j][0]) / 2;
      const middleY = (outer[i][1] + outer[j][1]) / 2;
      const facingX = middleX * cos - middleY * sin;
      const facingY = middleX * sin + middleY * cos;
      const unevenness = (hash2d(seed, i + 90) - 0.5) * 0.12;
      return litFrom(facingX * 0.8, facingY * 0.8, 0.5) - 0.04 + unevenness + texture;
    }
    return 0.86 + lift;
  });
  if (moss) {
    const { cover } = moss;
    painter.shape(cx - spanX, cy - spanY, cx + spanX, cy + spanY, moss.tones, (x, y) => {
      const u = across(x, y);
      const v = down(x, y);
      if (!isInside(outer, u, v)) return NaN;
      const height = -(u * sin + v * cos);
      const edge = 1 - cover + noise(u * 5 + seed, 4) * 0.5 - 0.12;
      if (height <= edge) return NaN;
      const tuft = hash2d(Math.round(u * 14), Math.round(v * 14)) - 0.5;
      return 0.4 + height * 0.26 + tuft * 0.36;
    });
  }
  painter.endPart(3, 1);
}
