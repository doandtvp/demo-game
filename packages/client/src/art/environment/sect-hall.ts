/** Đại điện của Tiên Môn: hai tầng mái, mái dưới ngang tầm bục gỗ, nóc trên đi lại được. */
import { TILE } from '@ctl/shared';
import { mixHex } from '../drawing/colors';
import { PixelCanvas } from '../drawing/pixel-canvas';

/** Chữ đề trên biển, mỗi chữ 9×10 điểm. */
const GLYPHS = {
  hoi: '....#....|..##.##..|##.###.##|.#######.|.#.#.#.#.|.#######.|..#...#..|..#####..|..#...#..|..#####..',
  tien: '..#...#..|.##...#..|.#....#..|##.#..#.#|.#.#..#.#|.#.#..#.#|.#.#..#.#|.#.#..#.#|.#.######|.#......#',
  phong: '..#...#..|..#..####|#.#.#..#.|#.#...##.|#.#.##..#|#.#...#..|####.####|..#...#..|..#..####|..#...#..',
  hong: '.#..#..#.|..#.#..#.|...######|#...#..#.|.#..#..#.|...######|..#......|..#.#..#.|.#.#...#.|#.#.....#',
  hoang: '..#...#..|#########|..#.#.#..|....#....|#########|..#......|..######.|.#..#..#.|.#..#..#.|#...#..##',
  mon: '####.####|#..#.#..#|####.####|#..#.#..#|####.####|#.......#|#.......#|#.......#|#.......#|#......##',
};
type Glyph = keyof typeof GLYPHS;
const GLYPH_SPACING = 13;

interface HallStyle {
  roof: string;
  roofLight: string;
  roofShadow: string;
  wall: string;
  signBoard: string;
  sign: Glyph[];
  /** Điện của Kiếm Tu toàn cửa sổ vuông, điện của Pháp Tu xen cửa sổ tròn. */
  hasRoundWindows: boolean;
}
/** Khóa là `kind` của tòa nhà trên bản đồ: 3 là Kiếm Cốt Đường, 4 là Vạn Pháp Điện, 5 là Hồng Hoang Điện. */
const HALL_STYLES: Record<number, HallStyle> = {
  3: {
    roof: '#3a6488',
    roofLight: '#8cc0dc',
    roofShadow: '#1c3650',
    wall: '#e4ddcc',
    signBoard: '#16304a',
    sign: ['hoi', 'tien', 'phong'],
    hasRoundWindows: false,
  },
  4: {
    roof: '#6a4a94',
    roofLight: '#b89ae0',
    roofShadow: '#36225a',
    wall: '#ece0e0',
    signBoard: '#321a50',
    sign: ['tien', 'mon'],
    hasRoundWindows: true,
  },
  5: {
    roof: '#8a5030',
    roofLight: '#dc9c60',
    roofShadow: '#4a2618',
    wall: '#dccdb0',
    signBoard: '#3c1c12',
    sign: ['hong', 'hoang', 'mon'],
    hasRoundWindows: false,
  },
};

const HEIGHT = 178;
const GROUND_Y = HEIGHT - 2;
const BAY_COUNT = 7;
const DOOR_BAY = 3;
const GOLD = '#e8bc54';
const PILLAR = { color: '#a03a34', light: '#d8685a', shadow: '#662026' };
const FRAME = '#5a3028';
const LATTICE = '#7a4a34';

export function drawHall(kind: number, widthTiles: number): PixelCanvas {
  const style = HALL_STYLES[kind];
  const pixels = new PixelCanvas(widthTiles * TILE + 40, HEIGHT);
  const { w: width } = pixels;
  drawBase(pixels);
  drawGroundFloor(pixels, style);
  drawRoof(pixels, style, 54, width * 0.36, width * 0.5 - 12, 24);
  drawUpperFloor(pixels, style);
  drawSign(pixels, style);
  drawRoof(pixels, style, 4, width * 0.22, width * 0.37, 22);
  const ridgeLeft = width / 2 - width * 0.22;
  pixels.rect(ridgeLeft, 0, width * 0.44, 5, style.roofShadow).rect(ridgeLeft, 0, width * 0.44, 1, style.roofLight);
  pixels.outline();
  drawLantern(pixels, width / 2 - 44);
  drawLantern(pixels, width / 2 + 40);
  return pixels;
}

/** Bệ đá hai bậc. */
function drawBase(pixels: PixelCanvas) {
  const { w: width } = pixels;
  pixels
    .rect(8, GROUND_Y - 10, width - 16, 10, '#98a0a4')
    .rect(8, GROUND_Y - 10, width - 16, 2, '#dce0dc')
    .rect(14, GROUND_Y - 14, width - 28, 5, '#aab2b4')
    .rect(14, GROUND_Y - 14, width - 28, 1, '#eef0ec');
}

function drawGroundFloor(pixels: PixelCanvas, { wall, hasRoundWindows }: HallStyle) {
  const { w: width } = pixels;
  pixels.rect(24, 74, width - 48, GROUND_Y - 88, wall).rect(24, 74, width - 48, 10, mixHex(wall, '#6a5a6a', 0.35));
  const bayStep = (width - 56) / BAY_COUNT;
  for (let bay = 0; bay <= BAY_COUNT; bay++) {
    drawPillar(pixels, 25 + bay * bayStep);
  }
  const bayWidth = bayStep - 7;
  for (let bay = 0; bay < BAY_COUNT; bay++) {
    const x = 32 + bay * bayStep;
    if (bay === DOOR_BAY) {
      drawDoor(pixels, x, bayWidth);
    } else if (hasRoundWindows && bay % 2 === 0) {
      drawRoundWindow(pixels, x + bayWidth / 2);
    } else {
      drawSquareWindow(pixels, x, bayWidth);
    }
  }
}
function drawPillar(pixels: PixelCanvas, x: number) {
  pixels
    .rect(x, 72, 7, GROUND_Y - 86, PILLAR.color)
    .rect(x, 72, 2, GROUND_Y - 86, PILLAR.light)
    .rect(x + 5, 72, 2, GROUND_Y - 86, PILLAR.shadow)
    .rect(x - 1, GROUND_Y - 18, 9, 4, '#c8ced0');
}
function drawDoor(pixels: PixelCanvas, x: number, width: number) {
  const leafWidth = width / 2 - 3;
  pixels
    .rect(x, 92, width, GROUND_Y - 106, '#2c1a1c')
    .rect(x + 2, 94, leafWidth, GROUND_Y - 108, '#6e3a2a')
    .rect(x + width / 2 + 1, 94, leafWidth, GROUND_Y - 108, '#6e3a2a');
  for (let row = 0; row < 5; row++) {
    const y = 98 + row * 9;
    for (const leafX of [x + 5, x + width / 2 + 4]) {
      pixels.rect(leafX, y, width / 2 - 9, 2, GOLD).rect(leafX + 4, y, 2, 9, '#a87c3c');
    }
  }
}
function drawSquareWindow(pixels: PixelCanvas, x: number, width: number) {
  const paneWidth = width - 8;
  pixels.rect(x + 2, 96, width - 4, 34, FRAME).rect(x + 4, 98, paneWidth, 30, '#ffe0a0');
  for (let row = 0; row < 4; row++) {
    pixels.rect(x + 4, 104 + row * 7, paneWidth, 1, LATTICE);
  }
  for (let column = 1; column < 4; column++) {
    pixels.rect(x + 4 + (column * paneWidth) / 4, 98, 1, 30, LATTICE);
  }
}
function drawRoundWindow(pixels: PixelCanvas, centerX: number) {
  const lattice = '#7a4a64';
  pixels
    .ellipse(centerX, 113, 13, 15, FRAME)
    .ellipse(centerX, 113, 11, 13, '#ffd8f0')
    .rect(centerX, 100, 1, 26, lattice)
    .rect(centerX - 10, 113, 21, 1, lattice)
    .ellipse(centerX, 113, 5, 6, '#c89af0');
}

function drawUpperFloor(pixels: PixelCanvas, { wall }: HallStyle) {
  const centerX = pixels.w / 2;
  const halfWidth = pixels.w * 0.3;
  const left = centerX - halfWidth;
  const pillarStep = (halfWidth * 2 - 6) / 5;
  pixels.rect(left, 26, halfWidth * 2, 32, wall);
  for (let i = 0; i < 6; i++) {
    const x = left + i * pillarStep;
    pixels.rect(x, 24, 6, 34, PILLAR.color).rect(x, 24, 2, 34, PILLAR.light);
  }
  const windowWidth = halfWidth * 0.27;
  for (const bay of [0, 1, 3, 4]) {
    const x = left + 8 + bay * pillarStep;
    pixels
      .rect(x, 33, windowWidth, 14, FRAME)
      .rect(x + 2, 35, windowWidth - 4, 10, '#ffe0a0')
      .rect(x + halfWidth * 0.13, 35, 1, 10, LATTICE);
  }
}

function drawSign(pixels: PixelCanvas, { signBoard, sign }: HallStyle) {
  const centerX = pixels.w / 2;
  pixels
    .rect(centerX - 24, 29, 48, 19, '#6a4a20')
    .rect(centerX - 22, 31, 44, 15, signBoard)
    .rect(centerX - 22, 31, 44, 1, GOLD)
    .rect(centerX - 22, 45, 44, 1, GOLD);
  for (const [i, glyph] of sign.entries()) {
    const x = Math.round(centerX) + (i - sign.length / 2) * GLYPH_SPACING + 2;
    drawGlyph(pixels, glyph, x, 34, '#ffe08a');
  }
}
function drawGlyph(pixels: PixelCanvas, glyph: Glyph, x: number, y: number, color: string) {
  for (const [j, row] of GLYPHS[glyph].split('|').entries()) {
    for (const [i, dot] of [...row].entries()) {
      if (dot === '#') {
        pixels.pixel(x + i, y + j, color);
      }
    }
  }
}

/** Mái ngói cong: nửa bề ngang ở nóc và ở diềm, cao bao nhiêu hàng. */
function drawRoof(
  pixels: PixelCanvas,
  { roof, roofLight, roofShadow }: HallStyle,
  y: number,
  topHalfWidth: number,
  eaveHalfWidth: number,
  height: number,
) {
  const centerX = pixels.w / 2;
  const eaveY = y + height;
  const halfWidthAt = (row: number) => topHalfWidth + (eaveHalfWidth - topHalfWidth) * Math.pow(row / height, 1.7);
  for (let row = 0; row < height; row++) {
    const halfWidth = halfWidthAt(row);
    pixels.rect(centerX - halfWidth, y + row, halfWidth * 2, 1, roof);
  }
  // sống ngói tỏa từ nóc xuống diềm
  for (let x = -eaveHalfWidth; x < eaveHalfWidth; x += 5) {
    for (let row = 2; row < height; row++) {
      const ribX = centerX + x * (halfWidthAt(row) / eaveHalfWidth);
      pixels.pixel(ribX, y + row, roofShadow).pixel(ribX + 1, y + row, row % 5 ? roof : roofLight);
    }
  }
  for (let x = -eaveHalfWidth; x < eaveHalfWidth; x += 5) {
    pixels.rect(centerX + x, eaveY - 1, 4, 3, roofShadow).rect(centerX + x + 1, eaveY - 1, 2, 2, GOLD);
  }
  // đầu đao cong và chuông treo hai góc
  for (const side of [-1, 1]) {
    const tipX = centerX + side * (eaveHalfWidth + 9);
    const innerX = centerX + side * (eaveHalfWidth - 12);
    const bellX = centerX + side * (eaveHalfWidth + 7);
    pixels
      .triangle(tipX, eaveY - 11, centerX + side * eaveHalfWidth, eaveY + 2, innerX, eaveY - 1, roof)
      .line(tipX, eaveY - 11, innerX, eaveY - 3, roofLight)
      .rect(bellX - 1, eaveY - 4, 1, 5, '#8a6a34')
      .ellipse(bellX, eaveY + 3, 2, 2, GOLD);
  }
}

function drawLantern(pixels: PixelCanvas, x: number) {
  pixels
    .rect(x + 2, 84, 1, 7, '#3a2a20')
    .ellipse(x + 2, 96, 5, 6, '#e0503c')
    .rect(x - 2, 90, 9, 1, '#ffd070')
    .rect(x - 2, 102, 9, 1, '#ffd070')
    .ellipse(x + 2, 96, 1, 4, '#ffb060')
    .rect(x + 2, 103, 1, 5, GOLD);
}
