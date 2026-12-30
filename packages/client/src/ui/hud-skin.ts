/**
 * Da của màn chơi: tấm gỗ đặt chiêu, cuộn lụa bản đồ, dải giấy nhiệm vụ, và nét mực của cụm máu.
 * Vẽ bằng bút mới rồi đưa vào CSS dưới dạng biến `--hud-*`; một điểm ảnh hình là hai điểm ảnh CSS.
 */
import { hash2d, noise } from '../art/drawing/math';
import { Painter } from '../art/drawing/painter';
import { tones } from '../art/drawing/tones';
import type { Tones } from '../art/drawing/tones';

const WOOD = tones('#3c241e', '#74483a', '#b07c58');
const DARK_WOOD = tones('#1e1418', '#3e2a2a', '#6c4c44');
const BRONZE = tones('#5c3c1c', '#b8863c', '#ffe09c');
const SILK = tones('#a88c60', '#ecdcb4', '#fffaec');
const INK = tones('#0e1018', '#1e2230', '#3c4458');
const BLOOD = tones('#7c1420', '#e0384c', '#ffb0a8');
const SPIRIT = tones('#183c8c', '#3c8ce4', '#b8ecff');

/** Có nằm trong hình chữ nhật bo góc không. */
function isInRect(x: number, y: number, left: number, top: number, w: number, h: number, corner: number) {
  if (x < left || y < top || x > left + w || y > top + h) return false;
  const dx = Math.max(left + corner - x, x - (left + w - corner), 0);
  const dy = Math.max(top + corner - y, y - (top + h - corner), 0);
  return dx * dx + dy * dy <= corner * corner + 0.01;
}

/** Tấm gỗ có vân dọc theo chiều dài, mép trên bắt sáng, mép dưới dày. */
function drawPlank(w: number, h: number, wood: Tones, corner: number, hasNails: boolean) {
  const painter = new Painter(w, h, 1);
  painter.shape(1, 1, w - 2, h - 2, wood, (x, y) => {
    if (!isInRect(x, y, 1, 1, w - 3, h - 3, corner)) return NaN;
    const rim = y < 3 ? 0.26 : y > h - 5 ? -0.24 : x < 3 ? 0.1 : 0;
    return 0.5 + (noise(x * 0.09, y * 0.6 + w) - 0.5) * 0.3 + rim;
  });
  painter.endPart(1, 0);
  if (hasNails) {
    for (const x of [6, w - 7]) {
      painter.ellipse(x, h / 2 - 0.5, 2.4, 2.4, BRONZE).endPart(1, 0);
    }
  }
  return painter.outline();
}
/** Ô lõm trên tấm gỗ, viền đồng hoặc viền gỗ. */
function drawWell(rim: Tones) {
  const size = 32;
  const painter = new Painter(size, size, 1);
  painter.shape(0, 0, size, size, rim, (x, y) => {
    const isRim = isInRect(x, y, 1, 1, size - 3, size - 3, 5) && !isInRect(x, y, 3, 3, size - 7, size - 7, 3);
    return isRim ? 0.6 - (y - size / 2) * 0.014 - (x - size / 2) * 0.004 : NaN;
  });
  painter.shape(0, 0, size, size, DARK_WOOD, (x, y) =>
    isInRect(x, y, 3, 3, size - 7, size - 7, 3) ? 0.12 + (y - 3) * 0.004 : NaN,
  );
  painter.endPart(0, 0);
  return painter.outline();
}
/** Nút tròn trên điện thoại: vành gỗ, lòng tối. */
function drawRoundWell(size: number, rim: Tones) {
  const painter = new Painter(size, size, 1);
  const middle = (size - 1) / 2;
  painter.shape(0, 0, size, size, rim, (x, y) => {
    const distance = middle - 0.6 - Math.hypot(x - middle, y - middle);
    if (distance < 0) return NaN;
    if (distance > 3) return 0.02;
    const angle = Math.atan2(y - middle, x - middle);
    return 0.34 + Math.sin((distance / 3) * Math.PI) * 0.26 + Math.cos(angle + 1) * 0.2;
  });
  painter.shape(0, 0, size, size, DARK_WOOD, (x, y) =>
    Math.hypot(x - middle, y - middle) < middle - 3.8 ? 0.13 : NaN,
  );
  painter.endPart(0, 0);
  return painter.outline();
}
/** Vành cần điều khiển: lòng trong để không che đất và quái. */
function drawStickRing() {
  const size = 70;
  const painter = new Painter(size, size, 1);
  const middle = (size - 1) / 2;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      if (Math.hypot(x - middle, y - middle) < middle - 3) {
        painter.dotPixel(x, y, 0x5a18120e);
      }
    }
  }
  painter.shape(0, 0, size, size, WOOD, (x, y) => {
    const distance = middle - 0.6 - Math.hypot(x - middle, y - middle);
    if (distance < 0 || distance > 3.4) return NaN;
    const angle = Math.atan2(y - middle, x - middle);
    return 0.34 + Math.sin((distance / 3.4) * Math.PI) * 0.26 + Math.cos(angle + 1) * 0.2;
  });
  painter.endPart(0, 0);
  return painter.outline();
}
/** Núm cần điều khiển: quả cầu đồng. */
function drawKnob() {
  const painter = new Painter(30, 30, 1);
  painter.ellipse(14.5, 14.5, 13, 13, BRONZE).endPart(1, 1);
  return painter.outline();
}
/** Trục gỗ hai đầu cuộn lụa. */
function drawRod() {
  const painter = new Painter(48, 9, 1);
  painter.capsule(3, 4, 3, 44, 4, 3, DARK_WOOD).endPart(1, 1);
  for (const x of [2.6, 44.4]) {
    painter.capsule(x, 2.4, 2, x, 5.6, 2, BRONZE).endPart(1, 1);
  }
  return painter.outline();
}
/** Mặt lụa ngả vàng loang nhẹ, hai mép dọc sẫm lại. */
function drawSilk() {
  const painter = new Painter(80, 50, 1);
  painter.shape(
    0,
    0,
    80,
    50,
    SILK,
    (x, y) => {
      const edge = Math.min(x, 79 - x);
      const isWorn = noise(x * 0.05, y * 0.09) > 0.62 && hash2d(x, y) > 0.3;
      return edge < 2 ? 0.44 : isWorn ? 0.52 : 0.68;
    },
    0,
  );
  return painter;
}
/** Dải giấy dó xé tay, hơi trong để còn thấy cảnh phía sau. */
function drawPaperStrip() {
  const [w, h] = [72, 36];
  const painter = new Painter(w, h, 1);
  const paper = 0xd8b4dcec;
  const fiber = 0xd89cc8dc;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const torn = Math.min(x, w - 1 - x, y + 1, h - y) + noise(x * 0.4, y * 0.4) * 3;
      if (torn > 2.4) {
        painter.dotPixel(x, y, (torn < 3.4 || hash2d(x >> 2, y) > 0.93 ? fiber : paper) >>> 0);
      }
    }
  }
  return painter;
}
/** Nét bút: đầu tì đậm, cuối nhấc nên khô và tơi từng sợi. */
function drawBrushBar(w: number, h: number, bristles: Tones, isGhost: boolean) {
  const painter = new Painter(w, h, 1);
  const middle = (h - 1) / 2;
  painter.shape(
    0,
    0,
    w,
    h,
    bristles,
    (x, y) => {
      const along = (x - 3) / (w - 10);
      const row = Math.floor(y);
      if (along < -0.02 - hash2d(row, 8) * 0.02 || along > 1 + (hash2d(row, 3) - 0.4) * 0.09) return NaN;
      const press = 0.8 + 0.2 * Math.exp(-(((along - 0.05) / 0.07) ** 2));
      const half = (h / 2 - 0.6) * press * (1 - Math.max(0, along - 0.84) * 1.2);
      const across = Math.abs(y - middle - Math.sin(along * 5) * 0.7) / half;
      if (across > 1) return NaN;
      const bristle = noise(along * 9, y * 1.1 + 5) * 0.6 + noise(along * 40, y * 2) * 0.4;
      if (along > 0.5 && bristle < (along - 0.72) * 1.5) return NaN;
      return isGhost ? 0.22 + bristle * 0.12 : 0.66 - across * 0.34 + bristle * 0.24;
    },
    0,
  );
  painter.endPart(0, 0);
  return painter;
}
/** Vòng mực quệt một hơi quanh chân dung, chỗ cất bút thì đứt. */
function drawInkRing() {
  const size = 50;
  const painter = new Painter(size, size, 1);
  const middle = (size - 1) / 2;
  painter.shape(
    0,
    0,
    size,
    size,
    INK,
    (x, y) => {
      const distance = Math.hypot(x - middle, y - middle);
      const angle = Math.atan2(y - middle, x - middle) + Math.PI;
      const along = ((angle + 5.2) % (Math.PI * 2)) / (Math.PI * 2);
      const width = 4.6 * (0.34 + 0.66 * along);
      const bristle = noise(angle * 3, distance * 0.9);
      const isInked = Math.abs(distance - middle + 3.2) < width / 2 && bristle > (1 - along) * 0.62 - 0.1;
      return isInked ? 0.26 + bristle * 0.3 : NaN;
    },
    0,
  );
  painter.endPart(0, 0);
  return painter;
}
/** Con dấu son đóng cấp, và nút mở bảng trên điện thoại. */
function drawSeal(size: number) {
  const painter = new Painter(size, size, 1);
  painter.shape(
    0,
    0,
    size,
    size,
    BLOOD,
    (x, y) =>
      isInRect(x, y, 0.6, 0.6, size - 2.2, size - 2.2, 3) && noise(x * 0.6, y * 0.6) > 0.13
        ? 0.42 + (x < 2 || y < 2 || x > size - 3 || y > size - 3 ? -0.14 : 0)
        : NaN,
    0,
  );
  painter.endPart(0, 0);
  return painter;
}

const PIECES: Record<string, () => Painter> = {
  plank: () => drawPlank(84, 44, WOOD, 6, true),
  tag: () => drawPlank(26, 26, WOOD, 4, false),
  well: () => drawWell(BRONZE),
  'well-wood': () => drawWell(WOOD),
  round: () => drawRoundWell(30, WOOD),
  'round-lit': () => drawRoundWell(30, BRONZE),
  'round-big': () => drawRoundWell(42, BRONZE),
  stick: drawStickRing,
  knob: drawKnob,
  rod: drawRod,
  silk: drawSilk,
  strip: drawPaperStrip,
  ring: drawInkRing,
  seal: () => drawSeal(18),
  'seal-big': () => drawSeal(24),
  hp: () => drawBrushBar(124, 13, BLOOD, false),
  'hp-ghost': () => drawBrushBar(124, 13, INK, true),
  mp: () => drawBrushBar(100, 11, SPIRIT, false),
  'mp-ghost': () => drawBrushBar(100, 11, INK, true),
};

export function applyHudSkin() {
  for (const [name, draw] of Object.entries(PIECES)) {
    document.documentElement.style.setProperty(`--hud-${name}`, `url(${draw().toCanvas().toDataURL()})`);
  }
}
