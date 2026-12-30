/** Nhà ngói trong thôn. Kích thước tính bằng điểm ảnh, tức nửa đơn vị game. */
import { TILE } from '@ctl/shared';
import type { Spot } from '../drawing/curves';
import { hash2d, lerp, noise, seededRandom } from '../drawing/math';
import type { RandomFn } from '../drawing/math';
import { ART_DENSITY, Painter } from '../drawing/painter';
import { toneColor, tones } from '../drawing/tones';
import type { Tones } from '../drawing/tones';
import { CLAY, DARK_WOOD, GOLD, MOSS, paintBlock, paintTimber, PAPER, PLASTER, RED_CLOTH, STONE, WOOD } from './timber';

const ROOF_TILES: Tones[] = [
  tones('#26405e', '#46698e', '#8fb8d2'),
  tones('#24504a', '#45806e', '#96ccaa'),
  tones('#5a2628', '#9c4a3c', '#dc8c68'),
];
/** Mái chìa ra ngoài tường mỗi bên. */
const EAVES = 28;
/** Bờ nóc ngang đúng bậc nhảy cách mặt đất 6 ô, để người chơi chạy trên nóc nhà. */
const RIDGE_HEIGHT = 6 * TILE * ART_DENSITY;
/** Kìm nóc và quả cầu nhô lên trên bờ nóc. */
const CREST_HEIGHT = 30;
const WALL_HEIGHT = 112;
const DOOR_WIDTH = 50;

/** Chỗ các phần của ngôi nhà, tính trên tấm vẽ. */
interface Frame {
  left: number;
  right: number;
  middle: number;
  /** Mép trên của tường và mặt đất. */
  wallTop: number;
  ground: number;
}
const houseSize = (widthTiles: number) => ({
  w: widthTiles * TILE * ART_DENSITY + EAVES * 2,
  h: RIDGE_HEIGHT + CREST_HEIGHT,
});

/** widthTiles: bề ngang tính bằng ô; kind: màu ngói. */
export function drawHouse(widthTiles: number, kind: number): HTMLCanvasElement {
  const { w, h } = houseSize(widthTiles);
  const painter = new Painter(w, h, 1);
  const random = seededRandom(77 + kind * 13 + widthTiles);
  const ground = h - 1;
  const frame = { left: EAVES + 6, right: w - EAVES - 6, middle: w / 2, wallTop: ground - WALL_HEIGHT, ground };
  paintWalls(painter, frame, random);
  paintFoundation(painter, frame, random);
  paintDoor(painter, frame);
  for (const x of [frame.left + 22, frame.right - 66]) {
    paintWindow(painter, x, frame.wallTop + 22);
  }
  paintPillars(painter, frame);
  paintCouplets(painter, frame);
  paintEaveBeams(painter, frame);
  const roof = {
    middle: frame.middle,
    top: ground - RIDGE_HEIGHT + 10,
    bottom: frame.wallTop - 4,
    topHalf: (frame.right - frame.left) / 2 - 30,
    bottomHalf: w / 2 - 12,
    tiles: ROOF_TILES[kind % ROOF_TILES.length],
    seed: kind + 1,
  };
  paintRoofTiles(painter, roof);
  paintTileEnds(painter, roof);
  paintHips(painter, roof);
  paintRidge(painter, roof);
  painter.outline();
  return painter.toCanvas();
}
/** Hai bên cửa có chỗ treo đèn lồng; trả về độ lệch tính từ giữa nhà và từ mặt đất, theo đơn vị game. */
export const LANTERN_HOOKS = [-31.5, 31.5].map(x => ({ x, y: -(WALL_HEIGHT - 6) / ART_DENSITY }));

// ---------- Thân nhà ----------
function paintWalls(painter: Painter, { left, right, middle, wallTop, ground }: Frame, random: RandomFn) {
  for (let y = wallTop - 8; y < ground - 18; y++) {
    for (let x = left; x < right; x++) {
      // mái hắt bóng xuống ba nấc, chân tường ố nước mưa
      const under = y - wallTop;
      const shadow = under < 6 ? 0.42 : under < 12 ? 0.24 : under < 16 ? 0.1 : 0;
      const stain = Math.max(0, (y - (ground - 58)) / 60) * noise(x * 0.12, 3) * 0.5;
      const patch = (noise(x * 0.06, y * 0.08) - 0.5) * 0.22;
      painter.putPixel(x, y, PLASTER, 0.68 - shadow + patch - stain + (x > middle ? 0.03 : 0));
    }
  }
  painter.endPart(0, 0);
  // vữa bong lộ gạch
  for (const { x, y, rows } of [
    { x: left + 74, y: ground - 54, rows: 2 },
    { x: right - 88, y: wallTop + 24, rows: 2 },
  ]) {
    for (let row = 0; row < rows; row++) {
      for (let brick = 0; brick < 3 - (row % 2); brick++) {
        paintBlock(painter, x + brick * 9 + (row % 2) * 4, y + row * 5, 8, 4, CLAY, 0.42, row * 7 + brick, 0.24);
      }
    }
    painter.endPart(1, 0);
  }
  for (let x = left; x < right; x += 11) {
    paintTimber(painter, x, ground - 40, 10, 22, WOOD, 0.34 + random() * 0.1);
  }
  paintTimber(painter, left, ground - 43, right - left, 4, WOOD, 0.54);
  painter.endPart(1, 0);
}
function paintFoundation(painter: Painter, { left, right, ground }: Frame, random: RandomFn) {
  for (const { inset, y, h, value } of [
    { inset: 8, y: ground - 18, h: 9, value: 0.56 },
    { inset: 12, y: ground - 9, h: 10, value: 0.46 },
  ]) {
    let x = left - inset;
    while (x < right + inset) {
      const w = Math.min(right + inset - x, 15 + Math.floor(random() * 14));
      paintBlock(painter, x, y, w, h, STONE, value + random() * 0.1, x);
      x += w;
    }
  }
  painter.endPart(2, 0);
  for (let x = left - 12; x < right + 12; x++) {
    const height = (noise(x * 0.09, 9) - 0.6) * 22;
    for (let up = 0; up < height; up++) {
      painter.putPixel(x, ground - up, MOSS, 0.32 + hash2d(x, up) * 0.4);
    }
  }
  painter.endPart(1, 0);
}
function paintDoor(painter: Painter, { middle, wallTop, ground }: Frame) {
  const left = Math.round(middle - DOOR_WIDTH / 2);
  const top = wallTop + 14;
  const height = ground - 18 - top;
  paintTimber(painter, left - 7, top - 4, 7, height + 4, WOOD, 0.5);
  paintTimber(painter, left + DOOR_WIDTH, top - 4, 7, height + 4, WOOD, 0.5);
  paintTimber(painter, left - 11, top - 8, DOOR_WIDTH + 22, 7, WOOD, 0.52);
  painter.endPart(2, 0);
  const leafWidth = DOOR_WIDTH / 2;
  for (const side of [0, 1]) {
    const x = left + side * leafWidth;
    paintTimber(painter, x, top - 1, leafWidth, height + 1, DARK_WOOD, 0.46);
    paintPaperPane(painter, x + 4, top + 3, leafWidth - 8, 30, side);
    paintBlock(painter, x + 4, top + 38, leafWidth - 8, height - 44, DARK_WOOD, 0.52, side * 9);
    paintBlock(painter, x + 7, top + 41, leafWidth - 14, height - 50, DARK_WOOD, 0.36, side * 9 + 3);
    painter.endPart(1, 0);
    paintKnocker(painter, x + (side ? 4 : leafWidth - 5), top + 35);
  }
  for (let y = top - 1; y < ground - 18; y++) {
    painter.shiftPixel(Math.round(middle), y, -3);
  }
  paintBlock(painter, left - 12, ground - 13, DOOR_WIDTH + 24, 7, STONE, 0.72, 40);
  paintBlock(painter, left - 20, ground - 6, DOOR_WIDTH + 40, 7, STONE, 0.62, 41);
  painter.endPart(2, 0);
}
/** Ô giấy hắt sáng đèn, song gỗ đan chéo. */
function paintPaperPane(painter: Painter, left: number, top: number, w: number, h: number, side: number) {
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const isLattice = (x + y) % 8 === 0 || (x - y + 80) % 8 === 0 || x % 8 === 4;
      if (isLattice) {
        painter.putPixel(left + x, top + y, DARK_WOOD, 0.55);
      } else {
        painter.putPixel(left + x, top + y, PAPER, 0.5 + y * 0.012 + (side ? -1 : 1) * x * 0.012);
      }
    }
  }
}
function paintKnocker(painter: Painter, x: number, y: number) {
  for (const [dx, dy, level] of [
    [0, 0, 5],
    [-1, 1, 3],
    [1, 1, 3],
    [-1, 2, 4],
    [1, 2, 3],
    [0, 3, 2],
  ]) {
    painter.dotPixel(x + dx, y + dy, toneColor(GOLD, level));
  }
}
function paintWindow(painter: Painter, left: number, top: number) {
  paintTimber(painter, left - 4, top - 4, 52, 5, WOOD, 0.6);
  paintTimber(painter, left - 4, top, 5, 34, WOOD, 0.5);
  paintTimber(painter, left + 43, top, 5, 34, WOOD, 0.5);
  painter.endPart(2, 0);
  for (let y = 0; y < 31; y++) {
    for (let x = 0; x < 42; x++) {
      const inPane = x % 14;
      const downPane = y % 15;
      const isBar = inPane === 0 || downPane === 0 || x === 41;
      const isInnerX = inPane > 3 && inPane < 11;
      const isInnerY = downPane > 3 && downPane < 12;
      const isFret = isInnerX && isInnerY && (downPane === 4 || downPane === 11 || inPane === 4 || inPane === 10);
      if (isBar || isFret) {
        painter.putPixel(left + 1 + x, top + 1 + y, DARK_WOOD, isBar ? 0.5 : 0.42);
      } else {
        painter.putPixel(left + 1 + x, top + 1 + y, PAPER, 0.85 - Math.hypot(x - 21, y - 19) * 0.016);
      }
    }
  }
  painter.endPart(0, 0);
  paintBlock(painter, left - 7, top + 32, 58, 5, WOOD, 0.66, 3);
  painter.endPart(2, 0);
}
function paintPillars(painter: Painter, { left, right, middle, wallTop, ground }: Frame) {
  const half = DOOR_WIDTH / 2;
  for (const x of [left - 3, middle - half - 24, middle + half + 14, right - 7].map(Math.round)) {
    paintTimber(painter, x, wallTop - 8, 10, ground - 10 - wallTop, WOOD, 0.5);
    painter.endPart(2, 0);
    paintBlock(painter, x - 3, ground - 25, 16, 8, STONE, 0.66, x);
    painter.endPart(1, 0);
  }
}
/** Nét chữ trên câu đối, lược bớt ngẫu nhiên nên chữ nào cũng khác. */
const BRUSH_MARKS = [
  [2, 0],
  [3, 0],
  [4, 0],
  [5, 0],
  [4, 1],
  [3, 2],
  [4, 2],
  [2, 3],
  [5, 3],
  [4, 4],
  [3, 5],
  [5, 5],
];
function paintCouplets(painter: Painter, { middle, wallTop }: Frame) {
  const half = DOOR_WIDTH / 2;
  for (const x of [middle - half - 13, middle + half + 3].map(Math.round)) {
    paintBlock(painter, x, wallTop + 16, 9, 46, RED_CLOTH, 0.5, x, 0.1);
    for (let word = 0; word < 4; word++) {
      for (const [dx, dy] of BRUSH_MARKS) {
        if (hash2d(x + dx * 3 + word, dy + word * 5) > 0.22) {
          painter.dotPixel(x + 1 + dx, wallTop + 20 + word * 10 + dy, toneColor(GOLD, 4));
        }
      }
    }
    painter.endPart(1, 0);
  }
}
function paintEaveBeams(painter: Painter, { left, right, wallTop }: Frame) {
  paintTimber(painter, left - 10, wallTop - 4, right - left + 20, 8, WOOD, 0.4);
  painter.endPart(2, 0);
  for (let x = left - 8; x < right + 4; x += 13) {
    paintBlock(painter, x, wallTop - 11, 7, 6, DARK_WOOD, 0.44, x, 0.14);
    painter.dotPixel(x + 3, wallTop - 8, toneColor(GOLD, 3));
  }
  painter.endPart(1, 0);
}

// ---------- Mái ----------
interface Roof {
  middle: number;
  top: number;
  bottom: number;
  topHalf: number;
  bottomHalf: number;
  tiles: Tones;
  seed: number;
}
const TILE_PITCH = 11;
/** Phần ngói ống trên mỗi cột ngói, còn lại là máng. */
const COVER_SHARE = 0.62;
const TILE_ROWS = 7.4;
/** Hai góc mái vểnh lên: u đi từ -1 tới 1 ngang mái. */
const cornerLift = (u: number) => 15 * Math.pow(Math.abs(u), 6);
const halfAt = ({ topHalf, bottomHalf }: Roof, t: number) => lerp(topHalf, bottomHalf, 0.35 * t + 0.65 * t * t);
const columnsOf = ({ bottomHalf }: Roof) => Math.round((bottomHalf * 2) / TILE_PITCH);
const clampSide = (value: number) => Math.max(-1, Math.min(1, value));
const clampDown = (value: number) => Math.max(0, Math.min(1, value));

/** Điểm này nằm ở đâu trên mái: u ngang, t dọc. Mái cong nên phải dò vài lượt mới ra. */
function roofSpot(roof: Roof, x: number, y: number) {
  const height = roof.bottom - roof.top;
  let t = (y - roof.top) / height;
  let u = 0;
  for (let round = 0; round < 4; round++) {
    u = (x - roof.middle) / halfAt(roof, clampDown(t));
    t = (y - roof.top + cornerLift(clampSide(u)) * clampDown(t) ** 2) / height;
  }
  return { u, t };
}
function paintRoofTiles(painter: Painter, roof: Roof) {
  const { middle, top, bottom, bottomHalf, tiles, seed } = roof;
  const columns = columnsOf(roof);
  for (let y = top - 16; y <= bottom; y++) {
    for (let x = Math.floor(middle - bottomHalf); x <= middle + bottomHalf; x++) {
      const { u, t } = roofSpot(roof, x, y);
      if (t < 0 || t > 1 || Math.abs(u) > 1) continue;
      const along = ((u + 1) / 2) * columns;
      const column = Math.floor(along);
      const inColumn = along - column;
      const isCover = inColumn <= COVER_SHARE;
      const depth = t * TILE_ROWS + (isCover ? 0 : 0.5);
      const row = Math.floor(depth);
      const inRow = depth - row;
      const across = isCover ? (inColumn / COVER_SHARE) * 2 - 1 : 0;
      const round = isCover ? 0.66 - (across - 0.35) ** 2 * 0.34 : 0.16 + (inColumn - COVER_SHARE) * 0.2;
      const lip = inRow < 0.14 ? 0.16 : inRow > 0.86 ? -0.3 : 0;
      const tint = (hash2d(column * 7 + seed, row * 13) - 0.5) * 0.2;
      const value = round + lip + tint + (t - 0.5) * 0.12 + u * 0.06;
      const isMossy = noise(x * 0.045 + seed * 3, y * 0.07) > 0.72 && (!isCover || inRow > 0.5);
      painter.putPixel(x, y, isMossy && hash2d(x, y) > 0.25 ? MOSS : tiles, value);
    }
  }
  painter.endPart(3, 0);
}
/** Đầu ngói tròn dọc diềm mái, giữa hai đầu ngói là lá diềm nhọn. */
function paintTileEnds(painter: Painter, roof: Roof) {
  const { middle, bottom, bottomHalf, tiles } = roof;
  const columns = columnsOf(roof);
  const edgeAt = (along: number) => {
    const u = (along / columns) * 2 - 1;
    return { x: middle + u * bottomHalf, y: bottom - cornerLift(u) };
  };
  for (let column = 0; column < columns; column++) {
    const { x: cx, y: cy } = edgeAt(column + 0.31);
    const shade = (x: number, y: number) => {
      const distance = Math.hypot(x - cx, y - cy - 0.5) / 3.9;
      if (distance > 1) return NaN;
      if (distance < 0.3) return 0.72;
      return distance > 0.72 ? 0.62 + (x - cx) * 0.05 - (y - cy) * 0.07 : 0.28;
    };
    painter.shape(cx - 5, cy - 4, cx + 5, cy + 6, tiles, shade).endPart(1, 0);
    if (column === columns - 1) continue;
    const drip = edgeAt(column + 0.81);
    for (let down = 0; down < 4; down++) {
      const reach = down < 3 ? 1 : 0;
      for (let across = -reach; across <= reach; across++) {
        painter.putPixel(Math.round(drip.x) + across, Math.round(drip.y) + down, tiles, 0.42 - down * 0.09);
      }
    }
    painter.endPart(1, 0);
  }
}
/** Bờ chảy hai bên mái, cuối bờ là đầu đao cong vút, trên bờ có hai con nghê nhỏ. */
function paintHips(painter: Painter, roof: Roof) {
  const { middle, top, bottom, tiles } = roof;
  for (const side of [-1, 1]) {
    const path = Array.from({ length: 8 }, (_, i): Spot => {
      const t = i / 7;
      return [middle + side * (halfAt(roof, t) - 1), top + t * (bottom - top) - cornerLift(1) * t * t];
    });
    const [endX, endY] = path[7];
    const shade = (t: number, across: number) => 0.56 - across * side * 0.18 + (Math.floor(t * 26) % 2 ? 0.08 : -0.1);
    painter
      .stroke([...path, [endX + side * 5, endY - 5], [endX + side * 8, endY - 13]], 4.2, 1.4, tiles, shade)
      .endPart(2, 1);
    for (const [x, y] of [path[4], path[5]]) {
      painter
        .ellipse(x, y - 6, 2.4, 3, tiles, 0, 0.1)
        .ellipse(x + side * 1.6, y - 9, 1.7, 1.7, tiles, 0, 0.16)
        .endPart(1);
    }
  }
}
/** Bờ nóc xây gạch, hai đầu là kìm nóc cuộn, giữa là bầu rượu vàng. */
function paintRidge(painter: Painter, { middle, top, topHalf, tiles }: Roof) {
  const left = Math.round(middle - topHalf - 4);
  const right = Math.round(middle + topHalf + 4);
  for (let y = top - 9; y <= top + 3; y++) {
    const course = y - top + 9;
    for (let x = left; x <= right; x++) {
      const isJoint = (x + (course > 6 ? 5 : 0)) % 10 === 0;
      const value = course < 3 ? 0.78 - course * 0.1 : course > 9 ? 0.22 : isJoint ? 0.24 : 0.46;
      painter.putPixel(x, y, tiles, value + (hash2d(x >> 2, course) - 0.5) * 0.08);
    }
  }
  painter.endPart(2, 0);
  for (const side of [-1, 1]) {
    const x = side < 0 ? left : right;
    const shade = (t: number, across: number) => 0.52 - across * side * 0.2 + (Math.floor(t * 12) % 2 ? 0.1 : -0.06);
    const scroll: Spot[] = [
      [x - side * 7, top - 1],
      [x + side, top - 8],
      [x + side * 3, top - 17],
      [x - side * 3, top - 23],
      [x - side * 8, top - 19],
    ];
    painter.stroke(scroll, 5.4, 1.2, tiles, shade).endPart(2);
    painter.dotPixel(x - side, top - 9, toneColor(GOLD, 5));
    painter.dotPixel(x - side * 2, top - 9, toneColor(GOLD, 3));
  }
  painter.ellipse(middle, top - 12, 6.5, 4, tiles, 0, 0.05).endPart(1);
  painter.ellipse(middle, top - 18, 4.6, 4.8, GOLD).endPart(1);
  painter.stroke(
    [
      [middle, top - 21],
      [middle + 1, top - 26],
    ],
    1.8,
    0.4,
    GOLD,
    (_, side) => 0.6 + side * 0.2,
  );
  painter.endPart(1);
}
