/** Đồ vật bấm được đã vẽ lại bằng bút mới. Tọa độ tính bằng đơn vị game, chân đồ vật nằm ở mép dưới. */
import type { Spot } from '../drawing/curves';
import { hash2d, noise } from '../drawing/math';
import { Painter } from '../drawing/painter';
import { tones, toneColor } from '../drawing/tones';
import type { Tones } from '../drawing/tones';
import { DARK_WOOD, GOLD, IRON, MOSS, PALE_WOOD, RED_CLOTH, WOOD } from './timber';

const PAPER = tones('#a88c60', '#ecdcb4', '#fffaec');
const VELVET = tones('#3c1428', '#7a2844', '#c05878');

function draw(width: number, height: number, paint: (painter: Painter) => void) {
  return () => {
    const painter = new Painter(width, height);
    paint(painter);
    painter.outline();
    return painter.toCanvas();
  };
}

// ---------- Rương gỗ ----------
const CHEST = { w: 36, h: 32, left: 4, right: 32, ground: 31, seam: 18.6 };
/** Thân rương ghép ván ngang, nẹp sắt hai bên, rêu bám ở chân. */
function drawChestBody(painter: Painter) {
  const { left, right, ground, seam } = CHEST;
  painter.shape(left, seam, right, ground, WOOD, (x, y) => {
    if (x < left || x > right || y < seam || y > ground) return NaN;
    const board = Math.floor((y - seam) / 4.2);
    const inBoard = (y - seam) / 4.2 - board;
    const grain = noise(x * 0.22 + board * 7, y * 1.3) - 0.5;
    return 0.52 + grain * 0.24 + (x - 18) * 0.008 - (inBoard > 0.84 ? 0.3 : inBoard < 0.14 ? -0.14 : 0);
  });
  painter.endPart(2, 1);
  for (const x of [left - 0.6, right - 3.4]) {
    drawIronStrap(painter, x, seam - 0.4, 4, ground - seam + 0.4);
  }
  for (let clump = 0; clump < 7; clump++) {
    const x = left + 2 + clump * 4 + hash2d(clump, 4) * 2;
    painter.ellipse(x, ground - 0.4, 1.5 + hash2d(clump, 7), 0.6 + hash2d(clump, 9) * 1.1, MOSS);
  }
  painter.endPart(1, 0);
}
function drawIronStrap(painter: Painter, x: number, y: number, w: number, h: number) {
  painter.plate([x, y, x + w, y, x + w, y + h, x, y + h], IRON, 0.9, 0.08).endPart(1, 1);
  for (let rivetY = y + 2; rivetY < y + h - 1; rivetY += 4.2) {
    painter.ellipse(x + w / 2, rivetY, 0.8, 0.8, GOLD).endPart(1, 0);
  }
}
const drawClosedChest = draw(CHEST.w, CHEST.h, painter => {
  const { left, right, seam } = CHEST;
  drawChestBody(painter);
  // nắp vòm
  const top = 7;
  painter.shape(left - 1, top, right + 1, seam + 0.6, WOOD, (x, y) => {
    const v = (seam - y) / (seam - top);
    const edge = 1 - Math.max(0, v - 0.45) * 0.24;
    if (v < 0 || v > 1 || Math.abs(x - 18) > (right - left + 2) * 0.5 * edge) return NaN;
    const board = Math.floor(v * 3.4);
    const isGap = v * 3.4 - board < 0.13;
    const grain = noise(x * 0.22 + board * 5 + 30, y * 1.4) - 0.5;
    return 0.38 + v * 0.42 + grain * 0.2 - (isGap ? 0.26 : 0);
  });
  painter.endPart(3, 1);
  for (const x of [left - 1.4, right - 3.2]) {
    painter
      .plate([x + 0.6, top + 0.6, x + 4.6, top + 0.6, x + 4.8, seam + 0.6, x, seam + 0.6], IRON, 0.9, 0.12)
      .endPart(1, 1);
    for (const y of [top + 3, top + 7.4]) {
      painter.ellipse(x + 2.4, y, 0.8, 0.8, GOLD).endPart(1, 0);
    }
  }
  // viền đồng chỗ nắp gặp thân, ổ khóa tròn
  painter
    .plate([left - 1, seam - 1, right + 1, seam - 1, right + 1, seam + 1, left - 1, seam + 1], GOLD, 0.8, 0.04)
    .endPart(2, 0);
  painter
    .ellipse(18, seam + 1.2, 3.6, 3.8, GOLD)
    .capsule(15.6, seam - 1.2, 1.3, 20.4, seam - 1.2, 1.3, GOLD)
    .endPart(2, 1);
  const hole = toneColor(DARK_WOOD, 0);
  for (const [dx, dy] of [
    [-0.5, 0.6],
    [0, 0.6],
    [0.5, 0.6],
    [-0.5, 1.1],
    [0, 1.1],
    [0.5, 1.1],
    [0, 1.6],
    [0, 2.1],
    [0, 2.6],
  ]) {
    painter.dot(18 + dx, seam + dy, hole);
  }
  for (const [x, y, size] of [
    [8, 7.6, 2.4],
    [11, 7, 1.7],
    [27, 7.4, 2.1],
  ]) {
    painter.ellipse(x, y, size, 1.1, MOSS);
  }
  painter.endPart(1, 0);
});
const drawOpenChest = draw(CHEST.w, CHEST.h, painter => {
  const { left, right, seam } = CHEST;
  // nắp bật ra sau, thấy lòng lót nhung
  painter.plate([left + 1, 4, right - 1, 4, right + 0.6, seam - 3, left - 0.6, seam - 3], DARK_WOOD, 1.2).endPart(2, 1);
  painter.shape(left + 1, 5, right - 1, seam - 3, VELVET, (x, y) => {
    if (x < left + 2.4 || x > right - 2.4 || y < 5.8 || y > seam - 3) return NaN;
    return 0.4 + (y - 5) * 0.014 + Math.sin(x * 1.1) * 0.08 + Math.sin((x + y) * 0.9) * Math.sin((x - y) * 0.9) * 0.18;
  });
  painter.endPart(1, 0);
  painter.shape(left, seam - 4, right, seam + 1, VELVET, (x, y) =>
    y > seam - 3.6 && x > left && x < right ? 0.06 : NaN,
  );
  painter.endPart(1, 0);
  drawChestBody(painter);
  painter
    .plate([left - 1, seam - 1, right + 1, seam - 1, right + 1, seam + 0.8, left - 1, seam + 0.8], GOLD, 0.8)
    .endPart(2, 0);
  painter.ellipse(18, seam + 1.4, 2.8, 2.6, GOLD).endPart(2, 1);
});

// ---------- Bảng cáo thị ----------
const BOARD = { w: 56, h: 54, middle: 28, ground: 53 };
function drawPost(painter: Painter, x: number, top: number) {
  painter.shape(x - 2, top, x + 2, BOARD.ground, DARK_WOOD, (px, py) => {
    const across = (px - x) / 1.9;
    if (Math.abs(across) > 1 || py < top) return NaN;
    return 0.56 + across * 0.2 - across * across * 0.2 + (noise(px * 1.4, py * 0.18 + x) - 0.5) * 0.24;
  });
  painter.endPart(2, 1);
}
/** Tờ giấy ghim lên bảng: mép hơi cong, vài hàng chữ, có thể có dấu son. */
function drawNote(painter: Painter, x: number, y: number, w: number, h: number, seed: number, seal?: Spot) {
  const curl = 0.8 + hash2d(seed, 2);
  painter.cloth(
    (u, v) => [x + u * w + Math.sin(v * 3 + seed) * 0.35, y + v * h - (u > 0.7 && v > 0.8 ? (u - 0.7) * curl * 2 : 0)],
    (u, v) => 0.74 - v * 0.1 + (u - 0.5) * 0.1 - (u > 0.78 && v > 0.84 ? 0.2 : 0),
    PAPER,
    w,
    h,
  );
  painter.endPart(2, 0);
  const ink = toneColor(DARK_WOOD, 1);
  // chữ viết dọc, từ phải sang trái
  for (let column = x + w - 2; column > x + 1; column -= 2) {
    const length = (h - 4) * (0.6 + hash2d(seed, column) * 0.4);
    for (let row = 0; row < length; row += 0.5) {
      if (hash2d(Math.round(column * 2), Math.round((y + row) * 2) + seed) > 0.36) {
        painter.dot(column, y + 2 + row, ink);
        if (hash2d(Math.round(column * 2) + 9, Math.round((y + row) * 2)) > 0.5) {
          painter.dot(column + 0.5, y + 2 + row, ink);
        }
      }
    }
  }
  if (seal) {
    painter.plate(
      [seal[0], seal[1], seal[0] + 2.6, seal[1], seal[0] + 2.6, seal[1] + 2.6, seal[0], seal[1] + 2.6],
      RED_CLOTH,
      0.4,
    );
    painter.endPart(0, 0);
  }
  painter.ellipse(x + w / 2, y + 0.9, 0.8, 0.8, IRON).endPart(1, 0);
}
const drawBoard = draw(BOARD.w, BOARD.h, painter => {
  const { middle, ground } = BOARD;
  for (const side of [-1, 1]) {
    drawPost(painter, middle + side * 19, 10);
    painter.ellipse(middle + side * 19, ground - 0.6, 3.6, 1.8, MOSS).endPart(1, 0);
  }
  painter.shape(8, 15, 48, 41, PALE_WOOD, (x, y) => {
    if (x < 8.4 || x > 47.6 || y < 15 || y > 40) return NaN;
    const board = Math.floor((y - 15) / 6.3);
    const inBoard = (y - 15) / 6.3 - board;
    return 0.44 + (noise(x * 0.14 + board * 9, y * 0.9) - 0.5) * 0.26 - (inBoard > 0.9 ? 0.3 : 0) - (y < 18 ? 0.16 : 0);
  });
  painter.endPart(3, 1);
  drawFrame(painter, WOOD);
  drawNote(painter, 11.4, 19, 9, 14, 3, [16.6, 29]);
  drawNote(painter, 35.4, 18.4, 9.6, 17, 11, [36.6, 31]);
  drawPortraitNote(painter, 22.6, 18, 11, 16.6);
  drawRoof(painter);
});
function drawFrame(painter: Painter, wood: Tones) {
  for (const y of [14, 39.4]) {
    painter.plate([6.6, y, 49.4, y, 49.4, y + 2.6, 6.6, y + 2.6], wood, 0.9, 0.06).endPart(2, 1);
  }
}
/** Lệnh truy nã con lợn rừng, trẻ con vẽ thêm ria. */
function drawPortraitNote(painter: Painter, x: number, y: number, w: number, h: number) {
  painter.cloth(
    (u, v) => [x + u * w, y + v * h + Math.sin(u * 4) * 0.3],
    (u, v) => 0.82 - v * 0.12 + (u - 0.5) * 0.08,
    PAPER,
    w,
    h,
  );
  painter.endPart(2, 0);
  const cx = x + w / 2;
  const cy = y + 6.6;
  painter
    .ellipse(cx, cy, 3.6, 3.1, WOOD, 0, 0.04)
    .ellipse(cx + 1.6, cy + 1, 1.7, 1.3, PALE_WOOD)
    .endPart(0, 0);
  const ink = toneColor(DARK_WOOD, 0);
  for (const [dx, dy] of [
    [-1, -1],
    [1.5, -1],
    [1, 1],
    [2, 1],
    [-3, -3.2],
    [-2.5, -3.7],
    [2, -3.4],
    [2.5, -3],
  ]) {
    painter.dot(cx + dx, cy + dy, ink);
  }
  for (let i = 0; i < 6; i++) {
    painter.dot(cx - 2 - i * 0.5, cy + 1.4 + (i % 2) * 0.5, ink).dot(cx + 3.4 + i * 0.4, cy + 1.4 + (i % 2) * 0.5, ink);
    painter
      .dot(cx - 3 + i * 1.2, y + 12.4, ink)
      .dot(cx - 3 + i * 1.2, y + 12.9, ink)
      .dot(cx - 2.4 + i, y + 14.4, ink);
  }
  painter.ellipse(cx, y + 0.9, 0.8, 0.8, RED_CLOTH).endPart(1, 0);
}
/** Mái nhỏ lợp ván che mưa, sống mái có rêu. */
function drawRoof(painter: Painter) {
  const { middle } = BOARD;
  for (const side of [1, -1]) {
    painter.shape(2, 1, 54, 14, DARK_WOOD, (x, y) => {
      const across = (x - middle) * side;
      if (across < 0 || across > 25) return NaN;
      const ridge = 2.4 + across * 0.3 - (across > 20 ? (across - 20) * 0.22 : 0);
      if (y < ridge || y > ridge + 5) return NaN;
      const shingle = Math.floor(across / 3.6);
      const inShingle = across / 3.6 - shingle;
      const row = y - ridge > 2.5 ? 1 : 0;
      const isGap = (inShingle + row * 0.5) % 1 < 0.12 || (y - ridge) % 2.5 < 0.5;
      return 0.5 + side * 0.1 - (y - ridge) * 0.03 - (isGap ? 0.24 : 0) + (hash2d(shingle, row + side) - 0.5) * 0.14;
    });
  }
  painter.endPart(3, 1);
  painter.capsule(middle - 3, 2.4, 1.5, middle + 3, 2.4, 1.5, WOOD).endPart(1, 1);
  for (const [x, y, size] of [
    [18, 5.6, 2.6],
    [21, 4.6, 1.8],
    [39, 6, 2.2],
  ]) {
    painter.ellipse(x, y, size, 1, MOSS);
  }
  painter.endPart(1, 0);
}

export const PAINTED_PROPS = { chest: drawClosedChest, chest_done: drawOpenChest, board: drawBoard };
