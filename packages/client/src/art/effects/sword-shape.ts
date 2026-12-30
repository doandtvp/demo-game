/** Thanh kiếm của Kiếm Tu: hai mặt vát quanh sống kiếm, đốc hình mây cuộn, chuôi quấn dây. Mọi chiêu dùng chung hình này. */
import type { Painter } from '../drawing/painter';
import type { Spot } from '../drawing/curves';
import { tones } from '../drawing/tones';
import type { Tones } from '../drawing/tones';

export interface SwordLook {
  blade: Tones;
  guard: Tones;
  grip: Tones;
  /** Dây tua buộc ở chuôi, chỉ vẽ trên kiếm lớn. */
  tassel: Tones;
}
const GUARD_GOLD = tones('#8a5a20', '#e0ac4c', '#fff0b4');
/** Kiếm khí lam bạc. */
export const SPIRIT_SWORD: SwordLook = {
  blade: tones('#2f6cc4', '#8fd4ff', '#ffffff'),
  guard: GUARD_GOLD,
  grip: tones('#1c2c5c', '#3c5ca0', '#8cb4e4'),
  tassel: tones('#2c4c98', '#6cb0f0', '#e0f6ff'),
};
/** Kiếm hóa ra từ kim đan. */
export const GOLDEN_SWORD: SwordLook = {
  blade: tones('#c8781c', '#ffd668', '#fffdf0'),
  guard: tones('#7c4414', '#e89c34', '#ffe89c'),
  grip: tones('#5c2418', '#a84c2c', '#f0a060'),
  tassel: tones('#a83420', '#f07038', '#ffd890'),
};

/** Lưỡi, chuôi chiếm bao nhiêu phần chiều dài cả thanh. */
const BLADE_PART = 0.76;
const GRIP_PART = 0.17;
/** Từ đây tới mũi thì lưỡi thon dần. */
const TAPER_FROM = 0.8;
/** Kiếm dài hơn mức này mới đủ chỗ cho tua và bảy sao khảm. */
const GREAT_LENGTH = 90;

interface SwordPlace {
  tipX: number;
  tipY: number;
  /** Hướng mũi kiếm chỉ tới. */
  angle: number;
  length: number;
  /** Nửa bề ngang lưỡi. */
  width: number;
}

export function drawSword(painter: Painter, place: SwordPlace, look: SwordLook) {
  const { tipX, tipY, angle, length, width } = place;
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const bladeLength = length * BLADE_PART;
  const guardX = tipX - cos * bladeLength;
  const guardY = tipY - sin * bladeLength;
  /** Từ đốc kiếm: đi dọc lưỡi `along`, đi ngang `aside`. */
  const at = (along: number, aside: number): Spot => [
    guardX + cos * along - sin * aside,
    guardY + sin * along + cos * aside,
  ];
  // nắng từ trên bên phải: mặt nào của lưỡi quay về phía ấy thì sáng
  const litSide = -sin * 0.42 - cos * 0.72 > 0 ? 1 : -1;
  const isGreat = length > GREAT_LENGTH;

  if (isGreat) {
    drawTassel(painter, at, length, width, look.tassel);
  }
  const gripLength = length * GRIP_PART;
  const [buttX, buttY] = at(-gripLength, 0);
  const gripWidth = width * 0.5;
  painter.shape(
    Math.min(guardX, buttX) - width,
    Math.min(guardY, buttY) - width,
    Math.max(guardX, buttX) + width,
    Math.max(guardY, buttY) + width,
    look.grip,
    (x, y) => {
      const along = -((x - guardX) * cos + (y - guardY) * sin);
      const across = ((y - guardY) * cos - (x - guardX) * sin) / gripWidth;
      if (along < 0 || along > gripLength || Math.abs(across) > 1) return NaN;
      const wrap = Math.sin(((along + across * gripWidth * 0.7) / gripLength) * Math.PI * (isGreat ? 9 : 5));
      return 0.5 + across * litSide * 0.24 + wrap * 0.18;
    },
  );
  painter.endPart(1, 0);
  painter.ellipse(...at(-gripLength - width * 0.3, 0), width * 0.72, width * 0.72, look.guard).endPart(1, 0);

  drawBlade(painter, place, look.blade, { guardX, guardY, bladeLength, litSide });
  if (isGreat) {
    drawSevenStars(painter, at, bladeLength, width, look.guard);
  }
  // đốc kiếm: hai cánh mây cuộn về phía lưỡi, viên ngọc ở giữa
  for (const side of [-1, 1]) {
    const wing: Spot[] = [at(0, 0), at(-width * 0.3, side * width * 1.3), at(width * 0.7, side * width * 2.1)];
    painter.stroke(wing, width * 0.66, width * 0.34, look.guard, (t, across) => 0.6 - across * 0.24 + t * 0.12);
    painter.ellipse(...at(width * 0.62, side * width * 2), width * 0.46, width * 0.46, look.guard, 0, 0.08);
  }
  painter.endPart(2, 0);
  painter.ellipse(guardX, guardY, width * 0.62, width * 0.62, look.tassel, 0, 0.1).endPart(1, 0);
}

interface BladeFrame {
  guardX: number;
  guardY: number;
  bladeLength: number;
  litSide: number;
}
function drawBlade(painter: Painter, { tipX, tipY, angle, width }: SwordPlace, blade: Tones, frame: BladeFrame) {
  const { guardX, guardY, bladeLength, litSide } = frame;
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  painter.shape(
    Math.min(guardX, tipX) - width,
    Math.min(guardY, tipY) - width,
    Math.max(guardX, tipX) + width,
    Math.max(guardY, tipY) + width,
    blade,
    (x, y) => {
      const part = ((x - guardX) * cos + (y - guardY) * sin) / bladeLength;
      if (part < 0 || part > 1) return NaN;
      const taper = part < TAPER_FROM ? 1 - part * 0.16 : 0.872 * (1 - ((part - TAPER_FROM) / (1 - TAPER_FROM)) ** 1.6);
      const across = (((y - guardY) * cos - (x - guardX) * sin) / (width * Math.max(taper, 0.02))) * litSide;
      if (Math.abs(across) > 1) return NaN;
      if (Math.abs(across) < 0.13) return 1;
      const isEdge = Math.abs(across) > 0.76;
      return across > 0 ? (isEdge ? 1 : 0.8 + part * 0.1) : isEdge ? 0.66 : 0.4 + part * 0.16;
    },
  );
  painter.endPart(1, 0);
}

/** Bảy sao Bắc Đẩu khảm dọc sống kiếm, nối nhau bằng sợi vàng: dấu của kiếm Long Tuyền. */
const SEVEN_STARS: Spot[] = [
  [0.1, -0.3],
  [0.17, 0.32],
  [0.25, 0.1],
  [0.32, -0.34],
  [0.4, 0.12],
  [0.47, -0.22],
  [0.55, 0.2],
];
function drawSevenStars(
  painter: Painter,
  at: (along: number, aside: number) => Spot,
  bladeLength: number,
  width: number,
  gold: Tones,
) {
  const stars = SEVEN_STARS.map(([along, aside]) => at(bladeLength * along, width * aside));
  for (let i = 1; i < stars.length; i++) {
    painter.stroke([stars[i - 1], stars[i]], 0.22, 0.22, gold, () => 0.56);
  }
  for (const [x, y] of stars) {
    painter.ellipse(x, y, width * 0.17 + 0.3, width * 0.17 + 0.3, gold, 0, -0.05);
  }
  painter.endPart(0, 0);
}

function drawTassel(
  painter: Painter,
  at: (along: number, aside: number) => Spot,
  length: number,
  width: number,
  tassel: Tones,
) {
  const butt = -length * (GRIP_PART + 0.02);
  for (const [reach, aside, wave] of [
    [0.2, 3.1, 0.5],
    [0.27, 2.3, -0.6],
  ]) {
    const ribbon: Spot[] = [
      at(butt, 0),
      at(butt - length * 0.02, width * aside * 0.55),
      at(butt + length * reach * 0.35, width * (aside + wave)),
      at(butt + length * reach * 0.7, width * (aside - wave)),
      at(butt + length * reach, width * (aside + wave)),
    ];
    painter.stroke(
      ribbon,
      width * 0.12,
      width * 0.16,
      tassel,
      (t, across) => 0.6 + across * 0.2 - t * 0.16,
      width * 0.12,
    );
    painter.endPart(1, 0);
  }
}
