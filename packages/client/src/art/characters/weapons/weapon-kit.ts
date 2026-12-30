/** Đồ dùng chung khi vẽ vũ khí: tọa độ dọc thân, lưỡi có sống, nét khắc, chuôi quấn dây, và ánh sáng của các bậc cao. */
import { mixColor, rgb } from '../../drawing/colors';
import type { Spot } from '../../drawing/curves';
import { TAU } from '../../drawing/math';
import type { Point } from '../../drawing/math';
import type { Painter } from '../../drawing/painter';
import { toneColor, tones, tonesOf } from '../../drawing/tones';
import type { Tones } from '../../drawing/tones';
import type { BodyLook } from '../skeleton';

export const WOOD = tones('#4c3018', '#86603a', '#c89a64');
export const LEATHER = tones('#2c1a18', '#5c3a30', '#946450');
export const GOLD = tones('#8a5a1c', '#dca83c', '#ffe898');
export const LEAF = tones('#3c6c2c', '#7fb85c', '#ccf09c');
export const DARK_IRON = tones('#1e1e34', '#44446c', '#8c8cc4');
export const BLOOD_GEM = tones('#8c1828', '#f04c60', '#ffb8b8');
export const FLAME = tones('#a82c10', '#f88030', '#ffe890');
export const MOONLIGHT = tones('#1c8c90', '#8cecdc', '#ffffff');
/** Bộ Toái Tinh: thép chàm vỡ mảnh, ánh sao vàng giữ lại. */
export const STAR_GOLD = tones('#b87820', '#ffdc70', '#fffce0');
/** Bộ Trầm Thiên: vàng dưới biển, san hô và ngọc trai. */
export const CORAL = tones('#a02440', '#ff6c64', '#ffd0b0');
export const PEARL = tones('#98a8d0', '#f0e8ff', '#ffffff');
export const DEEP_SEA = tones('#104c6c', '#2c94b4', '#a8f0f4');
const WHITE = rgb('#ffffff');

/** Một lần vẽ vũ khí trên tay. */
export interface WeaponStroke {
  painter: Painter;
  look: BodyLook;
  weapon: NonNullable<BodyLook['weapon']>;
  /** Màu của bậc vũ khí. */
  steel: Tones;
  /** Điểm cách tay cầm d dọc theo thân vũ khí, lệch ngang n. */
  at: (d: number, n?: number) => Spot;
  /** Ngược lại: điểm trên hình nằm ở đâu trên vũ khí. */
  local: (x: number, y: number) => Spot;
  /** Phía nào của thân đang ngửa lên trời: 1 hay -1 của n. */
  up: 1 | -1;
  angle: number;
  /** Đang vận chiêu thì phần phát sáng phình thêm bao nhiêu. */
  lift: number;
  /** Dây cung kéo tới đâu, từ 0 tới 1, và tay đang kéo nó. Đàn thì 1 là đặt hẳn trên tay kia, có xích thì là phóng hết xích. */
  pull: number;
  otherHand: Point;
  /** Đang ở đâu trong đoạn hoạt ảnh, để ánh sáng chạy trên lưỡi. */
  progress: number;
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

/** Tọa độ trên vũ khí: dọc thân tính từ tay cầm, và lệch ngang. */
export type Mark = readonly [along: number, across: number];
/** Mép lưỡi: cách tay cầm bao xa thì nửa bề ngang rộng bao nhiêu. */
export type Profile = readonly Mark[];

export const onBothSides = (paint: (side: 1 | -1) => void) => {
  paint(-1);
  paint(1);
};
export const spotsOf = ({ at }: WeaponStroke, marks: readonly Mark[]) => marks.map(([d, n]) => at(d, n));
export const flat = (stroke: WeaponStroke, marks: readonly Mark[]) => spotsOf(stroke, marks).flat();

/** Nét khắc hay nét nổi dọc theo các điểm. */
export function etch(stroke: WeaponStroke, marks: readonly Mark[], material: Tones, light = 0.6, width = 0.4) {
  stroke.painter.stroke(spotsOf(stroke, marks), width, width, material, (_, side) => light - side * stroke.up * 0.1);
}
/** Tấm vát mép, tự tách khỏi thứ nằm dưới. */
export function slab(stroke: WeaponStroke, marks: readonly Mark[], material: Tones, bevel = 0.9, tilt = 0) {
  stroke.painter.plate(flat(stroke, marks), material, bevel, tilt).endPart(1, 1);
}
/** Khúc tròn thuôn. */
export function rod(
  stroke: WeaponStroke,
  from: Mark,
  to: Mark,
  material: Tones,
  fromRadius = 1,
  toRadius = fromRadius,
) {
  stroke.painter.capsule(...stroke.at(...from), fromRadius, ...stroke.at(...to), toRadius, material).endPart(1, 1);
}
/** Viên ngọc tròn có đốm sáng. */
export function orb(stroke: WeaponStroke, [d, n]: Mark, radius: number, material: Tones) {
  const [x, y] = stroke.at(d, n);
  stroke.painter.ellipse(x, y, radius, radius, material, 0, 0.06).endPart(1, 1);
  stroke.painter.dot(x + radius * 0.3, y - radius * 0.45, WHITE);
}

export interface BladeStyle {
  /** Rãnh giữa lưỡi chạy từ đâu tới đâu, chất liệu gì. */
  fuller?: { from: number; to: number; width?: number; tones?: Tones };
}
const widthAt = (profile: Profile, d: number) => {
  for (let i = 1; i < profile.length; i++) {
    const [end, endWidth] = profile[i];
    const [start, startWidth] = profile[i - 1];
    if (d <= end) return startWidth + ((endWidth - startWidth) * (d - start)) / (end - start || 1);
  }
  return 0;
};
/**
 * Lưỡi thép hai mặt vát: mặt ngửa sáng, mặt úp tối, sống ở giữa, mép mài trắng.
 * Bậc cao có một vệt sáng chạy từ chuôi ra mũi.
 */
export function drawBlade(stroke: WeaponStroke, profile: Profile, { fuller }: BladeStyle = {}) {
  const { painter, steel: material, up, lift, progress, weapon } = stroke;
  const [from] = profile[0];
  const [to] = profile[profile.length - 1];
  const spots = profile.flatMap(([d, n]) => [stroke.at(d, n), stroke.at(d, -n)]);
  const xs = spots.map(([x]) => x);
  const ys = spots.map(([, y]) => y);
  const glint = weapon.tier >= GLOWING_FROM ? from + ((progress * 2) % 1) * (to - from + 10) - 5 : -99;
  painter.shape(
    Math.min(...xs) - 0.5,
    Math.min(...ys) - 0.5,
    Math.max(...xs) + 0.5,
    Math.max(...ys) + 0.5,
    material,
    (x, y) => {
      const [d, n] = stroke.local(x, y);
      if (d < from || d > to) return NaN;
      // rìa nửa điểm ảnh, để mũi nhọn không bị đứt
      const half = widthAt(profile, d) + 0.22;
      if (Math.abs(n) > half) return NaN;
      const q = (n / half) * up;
      const shine = Math.exp(-(((d - glint) / 2.2) ** 2)) * 0.4;
      if (fuller && d > fuller.from && d < fuller.to && Math.abs(n) < (fuller.width ?? 0.45)) return 0.2 + shine;
      const face = q > 0 ? 0.62 : 0.36;
      const honed = Math.abs(q) > 0.66 ? (q > 0 ? 0.28 : 0.16) : 0;
      const spine = !fuller && Math.abs(n) < 0.3 ? 0.26 : 0;
      return Math.min(1, face + honed + spine + shine + lift * 0.22 + ((d - from) / (to - from)) * 0.06);
    },
  );
  painter.endPart(1, 0);
  if (fuller?.tones) {
    etch(
      stroke,
      [
        [fuller.from, 0],
        [fuller.to, 0],
      ],
      fuller.tones,
      0.62,
      0.3,
    );
    painter.endPart(0, 0);
  }
}

/** Chuôi quấn dây chéo, từ `from` tới `to`. */
export function drawGrip(stroke: WeaponStroke, from: number, to: number, radius: number, wrap: Tones, cord: Tones) {
  rod(stroke, [from, 0], [to, 0], wrap, radius);
  for (let d = from + 0.6; d < to - 0.4; d += 1.3) {
    etch(
      stroke,
      [
        [d - 0.4, -radius],
        [d + 0.4, radius],
      ],
      cord,
      0.6,
      0.22,
    );
  }
  stroke.painter.endPart(0, 0);
}
/** Tua lụa buộc ở chuôi, lúc nào cũng rủ xuống đất và đung đưa. */
export function drawTassel({ painter, look, at, progress }: WeaponStroke, along: number, across = 0, length = 5) {
  const [x, y] = at(along, across);
  const sway = Math.sin(progress * TAU * 2) * 0.7;
  const silk = tonesOf(look.sash);
  // ba sợi mảnh tỏa dần ra
  for (const spread of [-1, 1, 0]) {
    const end: Spot = [x - 0.9 + sway + spread * 0.9, y + length - Math.abs(spread) * 0.8];
    painter.stroke(
      [[x, y], [x - 0.5 + sway * 0.4, y + length * 0.45], end],
      0.3,
      0.3,
      silk,
      t => 0.44 + spread * 0.14 + t * 0.12,
    );
  }
  painter.endPart(1, 0);
  painter.ellipse(x - 0.3, y + 1.1, 0.8, 0.8, GOLD).endPart(1, 0);
}

/** Từ bậc thứ năm, vũ khí tự tỏa sáng. */
const GLOWING_FROM = 4;
/** Hơi trong để không bị viền mực bao quanh. */
const MOTE_ALPHA = 0.76;
interface Aura {
  colors: [string, string];
  /** Hạt sáng bay lên nhanh bao nhiêu; âm là rơi xuống. */
  rise: number;
  shape: 'ember' | 'mist' | 'star' | 'bubble';
}
/** Lửa, trăng, sao, biển: mỗi bậc cao một thứ ánh sáng, chung cho mọi loại vũ khí. */
const AURAS: Record<number, Aura> = {
  4: { colors: ['#ffc452', '#ff7a30'], rise: 7, shape: 'ember' },
  5: { colors: ['#d8fff8', '#6ce0d4'], rise: 2.5, shape: 'mist' },
  6: { colors: ['#fff0a0', '#a8a0ff'], rise: 1.5, shape: 'star' },
  7: { colors: ['#c8fff8', '#ffb8a0'], rise: 5, shape: 'bubble' },
};
/** Hạt sáng rải dọc thân từ `from` tới `to`, cách thân không quá `spread`. */
export function drawAura(stroke: WeaponStroke, from: number, to: number, spread: number, count = 7) {
  const { painter, at, progress, weapon, lift } = stroke;
  const aura = AURAS[weapon.tier];
  if (!aura) return;
  painter.endPart(0, 0);
  for (let i = 0; i < count; i++) {
    const life = (progress * 2 + i * 0.381) % 1;
    const [x0, y0] = at(from + ((i * 0.618) % 1) * (to - from), (((i * 0.417) % 1) - 0.5) * 2 * spread);
    const [x, y] = [x0 + Math.sin(life * 5 + i) * 0.8, y0 - life * aura.rise * (1 + lift)];
    const color = rgb(aura.colors[i % 2], MOTE_ALPHA * (1 - life) ** 0.6);
    painter.mote(x, y, color);
    if (aura.shape === 'star') {
      const arm = Math.sin(life * Math.PI) * 1.4;
      for (let d = 0.5; d <= arm; d += 0.5) {
        painter
          .mote(x + d, y, color)
          .mote(x - d, y, color)
          .mote(x, y + d, color)
          .mote(x, y - d, color);
      }
    } else if (aura.shape === 'mist') {
      painter
        .mote(x + 0.5, y, color)
        .mote(x + 1, y, color)
        .mote(x - 0.5, y + 0.5, color);
    } else if (aura.shape === 'bubble') {
      painter
        .mote(x + 0.5, y - 0.5, color)
        .mote(x + 1, y, color)
        .mote(x + 0.5, y + 0.5, color);
    } else {
      painter.mote(x, y - 0.5, color).mote(x + 0.5, y, color);
    }
  }
}
/** Màu sáng nhất của bậc, để vẽ dây đàn, dây cung lúc vận chiêu. */
export const brightOf = ({ weapon, steel }: WeaponStroke) => mixColor(toneColor(steel, 6), weapon.glow, 0.5);
