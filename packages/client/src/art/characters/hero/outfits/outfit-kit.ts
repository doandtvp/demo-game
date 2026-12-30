/** Những món dùng chung khi may áo cho sáu phái: áo choàng, giáp vai, lông chim, dây rủ. */
import { curveAt } from '../../../drawing/curves';
import type { Spot } from '../../../drawing/curves';
import { sinTurn } from '../../../drawing/math';
import type { Tones } from '../../../drawing/tones';
import type { PersonScene, PersonStyle } from '../../person/person-style';

/** Tám bậc áo chia thành bốn kiểu cắt, cứ hai bậc đổi một lần. */
export type Cut = 0 | 1 | 2 | 3;
export type OutfitMaker = (cut: Cut) => PersonStyle;

const plus = ([x, y]: Spot, [dx, dy]: Spot, k = 1): Spot => [x + dx * k, y + dy * k];

/** Vải chạm đất thì trải ra sau chứ không lún xuống; đang lộn vòng trên không thì thôi. */
export function aboveGround({ joints }: PersonScene, [x, y]: Spot, thickness = 0): Spot {
  if (Math.cos(joints.rot) < 0.7) return [x, y];
  const spill = Math.max(0, y - (joints.at(0, -0.8).y - thickness));
  return [x - spill * 0.8, y - spill];
}

/** Vạt áo đang bay về hướng nào, suy từ dây mềm sau hông. */
function tailDirection({ soft }: PersonScene): Spot {
  const [root, , , end] = soft.robeTail;
  const length = Math.hypot(end.x - root.x, end.y - root.y) || 1;
  return [(end.x - root.x) / length, (end.y - root.y) / length];
}

export interface Cape {
  /** Từ vai xuống gấu. */
  length: number;
  /** Đường vai áo choàng: cao bao nhiêu trên hông, từ sau lưng ra trước mặt. */
  height: number;
  from: number;
  to: number;
  /** Gấu xòe rộng bao nhiêu. */
  spread: number;
  cloth: Tones;
  trim?: Tones;
  /** Gấu nhọn hay rách: tại u dài thêm hay ngắn đi bao nhiêu phần. */
  hem?: (u: number) => number;
  folds?: number;
  light?: number;
  /** Lệch cả tấm về phía trước bao nhiêu. */
  shift?: number;
}
/** Chỗ của điểm (u, v) trên áo choàng: u từ sau lưng ra trước, v từ vai xuống gấu. */
export function capePlace(scene: PersonScene, cape: Omit<Cape, 'cloth'>): (u: number, v: number) => Spot {
  const [dirX, dirY] = tailDirection(scene);
  const { length, height, from, to, spread, hem, shift = 0 } = cape;
  const ripple = scene.progress * Math.PI * 4;
  return (u, v) => {
    const top = scene.onSpine(height - Math.abs(u - 0.5) * 0.8, from + (to - from) * u);
    const reach = length * (1 + (hem?.(u) ?? 0)) * v;
    // gần vai thì rủ xuống, càng xa càng theo gió
    const follow = v * v * (3 - 2 * v);
    const x = dirX * follow + -0.12 * (1 - follow);
    const y = dirY * follow + (1 - follow);
    const across = (u - 0.45) * spread * v + shift * v;
    const wave = Math.sin(v * 5 - ripple + u * 2) * 0.5 * v;
    return aboveGround(scene, [top[0] + x * reach + y * (across + wave), top[1] + y * reach - x * (across + wave)]);
  };
}
export function drawCape(scene: PersonScene, cape: Cape) {
  const { painter } = scene;
  const { cloth, trim, folds = 3, light = 0.46, length } = cape;
  const place = capePlace(scene, cape);
  painter
    .cloth(
      place,
      (u, v) => {
        const fold = Math.cos(u * folds * Math.PI * 2 + v * 1.4);
        return light + Math.sign(fold) * Math.sqrt(Math.abs(fold)) * 0.15 * (0.3 + v) + u * 0.14 - v * 0.06;
      },
      trim ? (u, v) => (v > 0.92 || u < 0.04 || u > 0.96 ? trim : cloth) : cloth,
      cape.spread + 4,
      length * 1.15,
    )
    .endPart();
}

/** Giáp vai bên gần người xem, vẽ sau cánh tay: các điểm tính từ khớp vai, x ra trước mặt, y xuống dưới. */
export function drawNearPauldron(
  { painter, onSpine }: PersonScene,
  points: Spot[],
  metal: Tones,
  { bevel = 1.4, tilt = 0.04, rim }: { bevel?: number; tilt?: number; rim?: Tones } = {},
) {
  const spots = points.map(([x, y]) => onSpine(8.2 - y, 0.4 + x));
  painter.plate(spots.flat(), metal, bevel, tilt).endPart(2, 1);
  if (rim) {
    // chỉ viền mép dưới; viền kín cả vòng thì trông như con mắt
    painter.stroke(spots.slice(2), 0.3, 0.3, rim, () => 0.64).endPart(0, 0);
  }
}

/** Tấm giáp vai bên xa: các điểm tính từ mỏm vai, x ra phía ngoài thân, y xuống dưới. */
export function drawPauldron(
  { painter, onSpine }: PersonScene,
  side: 1 | -1,
  points: Spot[],
  metal: Tones,
  { bevel = 1.3, tilt = 0, rim }: { bevel?: number; tilt?: number; rim?: Tones } = {},
) {
  const spots = points.map(([x, y]) => onSpine(9.4 - y, side * (2.6 + x) - 0.4));
  painter.plate(spots.flat(), metal, bevel, tilt + (side > 0 ? 0.08 : -0.1)).endPart(2, 1);
  if (rim) {
    painter.stroke(spots.slice(0, Math.ceil(points.length / 2) + 1), 0.35, 0.35, rim, () => 0.66).endPart(0, 0);
  }
}

/** Một chiếc lông chim: sống lông ở giữa, hai bên xòe, đầu nhọn. */
export function drawFeather(
  { painter }: PersonScene,
  root: Spot,
  tip: Spot,
  width: number,
  tones: Tones,
  light = 0.5,
  quill?: Tones,
) {
  const bend: Spot = [(root[0] + tip[0]) / 2 + (tip[1] - root[1]) * 0.08, (root[1] + tip[1]) / 2];
  painter
    .stroke([root, bend, tip], width * 0.55, 0.15, tones, (t, side) => light + side * 0.2 - t * 0.1, width * 0.45)
    .endPart(1, 1);
  if (quill) {
    painter.stroke([root, bend, tip], 0.22, 0.1, quill, () => 0.7).endPart(0, 0);
  }
}

/** Dây buông từ đai theo đà của dải đai: `lag` là lệch nhịp, `length` là phần dây dùng tới. */
export function sashPath({ soft, onSpine }: PersonScene, forward: number, length = 1, height = 0.8): Spot[] {
  const root = onSpine(height, forward);
  const [anchor] = soft.sash;
  return [0, 1, 2, 3].map((i): Spot => {
    const { x, y } = soft.sash[i];
    return plus(root, [(x - anchor.x) * length, (y - anchor.y) * length]);
  });
}
/** Dải lụa dài bay ngoài thân: gốc ở đâu, theo dây mềm nào, dài gấp mấy. */
export function drawStreamer(
  scene: PersonScene,
  root: Spot,
  tones: Tones,
  { length = 1, width = 0.9, phase = 0, light = 0.5, from = scene.soft.ribbon, drop = 0 } = {},
) {
  const { painter, progress } = scene;
  const [anchor] = from;
  const path = from.map(({ x, y }, i): Spot => {
    const wave = Math.sin(i * 1.7 + progress * Math.PI * 4 + phase) * 0.7 * i * 0.5;
    const down = root[1] + (y - anchor.y) * length + wave + drop * i;
    return aboveGround(scene, [root[0] + (x - anchor.x) * length + wave * 0.3, down], width);
  });
  const shade = (t: number, side: number) => light + side * 0.18 + Math.sin(t * 10 + phase) * 0.16;
  painter.stroke(path, width * 0.7, width * 0.4, tones, shade, width * 0.5).endPart(1, 0);
  return path;
}
/** Chuỗi hạt chạy theo một đường cong. */
export function drawBeads(
  { painter }: PersonScene,
  path: Spot[],
  count: number,
  radius: number,
  tones: Tones,
  lift = 0,
) {
  for (let i = 0; i < count; i++) {
    painter.ellipse(...curveAt(path, count === 1 ? 1 : i / (count - 1)), radius, radius, tones, 0, lift).endPart(1, 0);
  }
}
/** Nhấp nhô chậm của vật lơ lửng, mỗi vòng hoạt ảnh `turns` lần. */
export const bob = ({ progress }: PersonScene, turns = 1, phase = 0) => sinTurn(progress * turns + phase);
