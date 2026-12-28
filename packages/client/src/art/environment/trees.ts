/** Cây cối, vẽ sẵn các khung đung đưa. */
import { seededRandom } from '../drawing/math';
import type { RandomFn } from '../drawing/math';
import { PixelCanvas } from '../drawing/pixel-canvas';

interface TreeStyle {
  size: [width: number, height: number];
  /** Ngọn cây lắc bao nhiêu điểm ảnh. */
  sway: number;
  bark: [dark: string, light: string];
  leaf: string[];
}
const BROWN_BARK: TreeStyle['bark'] = ['#5b3f2c', '#7a5840'];
const TREES = {
  pine: { size: [78, 104], sway: 1.6, bark: BROWN_BARK, leaf: ['#2f6a52', '#478a62', '#6fb078'] },
  peach: { size: [78, 104], sway: 2, bark: BROWN_BARK, leaf: ['#d87a98', '#f0a4b8', '#ffd4dc'] },
  old: { size: [150, 190], sway: 2.2, bark: BROWN_BARK, leaf: ['#3f7a44', '#5f9e50', '#94c868'] },
  willow: { size: [78, 104], sway: 2.6, bark: BROWN_BARK, leaf: ['#5a8f48', '#84b85a', '#b8dc80'] },
  maple: { size: [122, 158], sway: 2.2, bark: ['#46262a', '#704440'], leaf: ['#8c1f2c', '#c8382e', '#ff7a48'] },
  ginkgo: { size: [96, 124], sway: 2, bark: BROWN_BARK, leaf: ['#c08428', '#eab440', '#fff0a0'] },
  palm: { size: [104, 112], sway: 3, bark: ['#6a4c34', '#a8845c'], leaf: ['#2c6a4c', '#4a9a58', '#9ccc6c'] },
  glow: { size: [92, 128], sway: 2.4, bark: ['#241f3c', '#5a5282'], leaf: ['#1f5a6c', '#3fa096', '#c8ffd8'] },
  dead: { size: [78, 104], sway: 0.8, bark: ['#2c2028', '#54404a'], leaf: ['#5a2430', '#8a3440', '#c85a58'] },
} satisfies Record<string, TreeStyle>;
export type TreeKind = keyof typeof TREES;
/** Một phần ba số cây phong ngả vàng cam cho rừng đỡ đơn điệu. */
const ORANGE_MAPLE_LEAF = ['#a83a24', '#e06a30', '#ffb060'];

export const TREE_SWAY_FRAMES = 14;
const SWAY_MARGIN = 8;

/** Dải khung cây đung đưa: xô lệch từng lát ngang, càng lên cao càng nhiều. */
export function bakeTreeSway(kind: TreeKind, seed: number): { canvas: HTMLCanvasElement; w: number; h: number } {
  const tree = drawTree(kind, seed);
  const frameWidth = tree.w + SWAY_MARGIN * 2;
  const strip = new PixelCanvas(frameWidth * TREE_SWAY_FRAMES, tree.h);
  const { sway } = TREES[kind];
  for (let frame = 0; frame < TREE_SWAY_FRAMES; frame++) {
    const angle = (frame / TREE_SWAY_FRAMES) * Math.PI * 2;
    for (let y = 0; y < tree.h; y += 2) {
      const heightShare = 1 - y / tree.h;
      const swing = Math.sin(angle - (1 - heightShare) * 1.6) * sway + Math.sin(angle * 2 + y * 0.09) * 0.7;
      const shift = Math.round(swing * Math.pow(heightShare, 1.3));
      strip.context.drawImage(tree.canvas, 0, y, tree.w, 2, frame * frameWidth + SWAY_MARGIN + shift, y, tree.w, 2);
    }
  }
  return { canvas: strip.canvas, w: frameWidth, h: tree.h };
}

function drawTree(kind: TreeKind, seed: number): PixelCanvas {
  const random = seededRandom(seed);
  const [width, height] = TREES[kind].size;
  const pixels = new PixelCanvas(width, height);
  if (kind === 'dead') {
    drawDeadTree(pixels, random);
    return pixels.outline('#170f18');
  }
  if (kind === 'palm') {
    drawPalm(pixels, random);
  } else if (kind === 'pine') {
    drawPine(pixels, random);
  } else {
    drawBroadleafTree(pixels, kind, seed, random);
  }
  return pixels.outline('#1f2a24');
}

/** Cây khô: cành tách đôi dần, đầu cành còn sót vài chiếc lá. */
function drawDeadTree(pixels: PixelCanvas, random: RandomFn) {
  const { bark, leaf } = TREES.dead;
  const drawBranch = (x: number, y: number, angle: number, length: number, thickness: number) => {
    const tipX = x + Math.cos(angle) * length;
    const tipY = y + Math.sin(angle) * length;
    pixels.line(x, y, tipX, tipY, bark[0], thickness);
    if (thickness > 2) {
      pixels.line(x - 1, y, tipX - 1, tipY, bark[1], 1);
    }
    if (length > 9) {
      drawBranch(tipX, tipY, angle - 0.35 - random() * 0.4, length * (0.62 + random() * 0.14), thickness * 0.66);
      drawBranch(tipX, tipY, angle + 0.3 + random() * 0.45, length * (0.58 + random() * 0.16), thickness * 0.6);
    } else if (random() < 0.3) {
      pixels.rect(tipX, tipY, 2, 2, leaf[2]);
    }
  };
  const centerX = pixels.w / 2;
  const groundY = pixels.h - 1;
  drawBranch(centerX, groundY - 1, -1.57 + (random() - 0.5) * 0.3, pixels.h * 0.33, 7);
  pixels.triangle(centerX - 7, groundY, centerX + 7, groundY, centerX, groundY - 13, bark[0]);
}

function drawPine(pixels: PixelCanvas, random: RandomFn) {
  const { h: height } = pixels;
  const { leaf } = TREES.pine;
  const centerX = pixels.w / 2;
  pixels
    .line(centerX, height - 2, centerX - 3, height * 0.5, '#5b3f2c', 5)
    .line(centerX - 3, height * 0.5, centerX + 6, 16, '#6e4e36', 3);
  const layers = [
    { y: height * 0.62, radius: 26, offsetX: -8 },
    { y: height * 0.45, radius: 24, offsetX: 12 },
    { y: height * 0.3, radius: 20, offsetX: -4 },
    { y: height * 0.15, radius: 14, offsetX: 8 },
  ];
  for (const { y, radius, offsetX } of layers) {
    const x = centerX + offsetX;
    pixels.ellipse(x, y, radius, 6, leaf[0]).ellipse(x, y - 2, radius - 3, 4, leaf[1]);
    for (let k = 0; k < 9; k++) {
      pixels.rect(x - radius + 5 + random() * (radius * 2 - 10), y - 4 + random() * 3, 3, 1, leaf[2]);
    }
  }
}

/** Dừa ven biển: thân cong có đốt, tàu lá rủ xuống bốn phía. */
function drawPalm(pixels: PixelCanvas, random: RandomFn) {
  const { bark, leaf } = TREES.palm;
  const groundY = pixels.h - 1;
  const lean = 10 + random() * 12;
  const crown = { x: pixels.w / 2 + lean * 0.7, y: 30 };
  const trunkAt = (t: number) => pixels.w / 2 - 8 + (lean * 0.7 + 8) * t * t;
  for (let y = groundY; y > crown.y; y--) {
    const t = (groundY - y) / (groundY - crown.y);
    const x = trunkAt(t);
    const width = 6 - t * 2.4 + (t < 0.06 ? 3 : 0);
    pixels.rect(x - width / 2, y, width, 1, y % 7 === 0 ? bark[0] : bark[1]).rect(x + width / 2 - 1, y, 1, 1, bark[0]);
  }
  for (const [angle, length] of [
    [-2.7, 40],
    [-0.4, 40],
    [-2.2, 34],
    [-0.9, 34],
    [-3.2, 34],
    [0.1, 34],
    [-1.6, 24],
  ]) {
    drawFrond(pixels, crown, angle + (random() - 0.5) * 0.24, length, leaf);
  }
  for (const [x, y] of [
    [-3, 3],
    [2, 5],
    [5, 2],
  ]) {
    pixels.ellipse(crown.x + x, crown.y + y, 3, 3, '#7a4e2c').pixel(crown.x + x - 1, crown.y + y - 1, '#c08a50');
  }
}
/** Một tàu dừa: sống lá cong xuống, lá chét rủ hai bên. */
function drawFrond(
  pixels: PixelCanvas,
  { x, y }: { x: number; y: number },
  angle: number,
  length: number,
  leaf: string[],
) {
  for (let i = 0; i < length; i++) {
    const t = i / length;
    const spineX = x + Math.cos(angle) * i;
    const spineY = y + Math.sin(angle) * i * 0.9 + t * t * length * 0.62;
    const drop = 3 + Math.sin(t * Math.PI) * 9;
    pixels.rect(spineX, spineY, 1, drop, i % 3 === 0 ? leaf[0] : leaf[1]).rect(spineX, spineY - 1, 1, 2, leaf[2]);
  }
}

/** Cây tán tròn: thân và hai cành, rồi ba lớp lá từ tối tới sáng. */
function drawBroadleafTree(pixels: PixelCanvas, kind: TreeKind, seed: number, random: RandomFn) {
  const { w: width, h: height } = pixels;
  const { bark } = TREES[kind];
  const leaf = kind === 'maple' && seed % 3 === 1 ? ORANGE_MAPLE_LEAF : TREES[kind].leaf;
  const isBig = kind === 'old' || kind === 'maple';
  const trunkWidth = kind === 'old' ? 14 : isBig ? 9 : 5;
  drawTrunk(pixels, trunkWidth, isBig ? 6 : 3, bark);

  const centerX = width / 2;
  /** Một chỗ ngẫu nhiên trong tán, tản đều theo diện tích. */
  const spotInCrown = (y: number, radiusX: number, radiusY: number) => {
    const angle = random() * 6.28;
    const distance = Math.sqrt(random());
    return { x: centerX + Math.cos(angle) * distance * radiusX, y: y + Math.sin(angle) * distance * radiusY };
  };
  const count = isBig ? 34 : 20;
  for (let k = 0; k < count; k++) {
    const { x, y } = spotInCrown(height * 0.32, width * 0.36, height * 0.2);
    const size = (isBig ? 13 : 9) * (0.7 + random() * 0.6);
    pixels.ellipse(x, y + 3, size, size * 0.72, leaf[0]);
  }
  for (let k = 0; k < count; k++) {
    const { x, y } = spotInCrown(height * 0.28, width * 0.33, height * 0.17);
    const size = (isBig ? 10 : 7) * (0.6 + random() * 0.6);
    pixels.ellipse(x, y, size, size * 0.65, leaf[1]);
  }
  for (let k = 0; k < count * 3; k++) {
    const { x, y } = spotInCrown(height * 0.27, width * 0.33, height * 0.15);
    pixels.rect(x, y, 2, 1, leaf[2]);
  }
  if (kind === 'willow') {
    for (let k = 0; k < 16; k++) {
      const x = width * 0.14 + random() * width * 0.72;
      const length = 16 + random() * 26;
      pixels.line(x, height * 0.36, x + random() * 4 - 2, height * 0.36 + length, leaf[k % 3]);
    }
  }
}
function drawTrunk(pixels: PixelCanvas, thickness: number, lean: number, [dark, light]: TreeStyle['bark']) {
  const { w: width, h: height } = pixels;
  const centerX = width / 2;
  const groundY = height - 2;
  const forkX = centerX + lean;
  pixels
    .line(centerX, groundY, forkX, height * 0.45, dark, thickness)
    .line(centerX - thickness / 3, groundY, forkX - thickness / 3, height * 0.45, light, Math.max(1, thickness / 4))
    .triangle(centerX - thickness, groundY, centerX + thickness, groundY, centerX, groundY - thickness * 1.4, dark)
    .line(forkX, height * 0.55, width * 0.2, height * 0.34, dark, thickness * 0.4)
    .line(forkX, height * 0.5, width * 0.82, height * 0.3, dark, thickness * 0.4);
}

const DARK_BAMBOO = ['#2f5a3c', '#3f704a', '#5a8f58'];
const LIGHT_BAMBOO = ['#4f8a46', '#6fae52', '#a8d870'];

export function drawBambooStalk(
  pixels: PixelCanvas,
  x: number,
  top: number,
  bottom: number,
  random: RandomFn,
  isDark: boolean,
) {
  const [shadow, body, highlight] = isDark ? DARK_BAMBOO : LIGHT_BAMBOO;
  pixels
    .rect(x, top, 5, bottom - top, body)
    .rect(x, top, 1, bottom - top, shadow)
    .rect(x + 3, top, 1, bottom - top, highlight);
  for (let y = bottom - 12; y > top; y -= 20 + Math.floor(random() * 5)) {
    pixels.rect(x - 1, y, 7, 2, shadow).rect(x - 1, y - 1, 7, 1, highlight);
    if (random() < 0.5) {
      const side = random() < 0.5 ? -1 : 1;
      drawBambooTwig(pixels, x + 2, y, side, shadow, [highlight, body]);
    }
  }
}
function drawBambooTwig(
  pixels: PixelCanvas,
  x: number,
  y: number,
  side: number,
  twigColor: string,
  leafColors: [string, string],
) {
  pixels.line(x, y, x + side * 10, y - 7, twigColor);
  for (let k = 0; k < 4; k++) {
    pixels.triangle(
      ...([x + side * (5 + k * 3), y - 4 - k] as const),
      ...([x + side * (13 + k * 4), y + 2 - k * 4] as const),
      ...([x + side * (6 + k * 3), y - 6 - k] as const),
      leafColors[k % 2],
    );
  }
}
