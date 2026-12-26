import { mixHex } from '../art/drawing/colors';
import { seededRandom } from '../art/drawing/math';
import { PixelCanvas } from '../art/drawing/pixel-canvas';

/** Da giao diện: gỗ sơn, đồng, giấy dó và mực, vẽ từng điểm ảnh như phần còn lại của game rồi đưa vào CSS dưới dạng biến. */
const INK = '#1c0f0a';
const SCALE = 2;
const toCssImage = (pixels: PixelCanvas): string => {
  const canvas = document.createElement('canvas');
  canvas.width = pixels.w * SCALE;
  canvas.height = pixels.h * SCALE;
  const context = canvas.getContext('2d')!;
  context.imageSmoothingEnabled = false;
  context.drawImage(pixels.canvas, 0, 0, canvas.width, canvas.height);
  return `url(${canvas.toDataURL()})`;
};
const erase = (pixels: PixelCanvas, x: number, y: number, w: number, h: number) => {
  pixels.context.clearRect(x, y, w, h);
  return pixels;
};
/** Vẽ một góc rồi lật ra bốn góc. */
const mirrorCorners = (pixels: PixelCanvas, draw: () => void) => {
  for (const [flipX, flipY] of [
    [1, 1],
    [-1, 1],
    [1, -1],
    [-1, -1],
  ]) {
    pixels.context.save();
    pixels.context.translate(flipX < 0 ? pixels.w : 0, flipY < 0 ? pixels.h : 0);
    pixels.context.scale(flipX, flipY);
    draw();
    pixels.context.restore();
  }
};
/** Vạt chéo bốn góc cho đỡ vuông. */
const chamfer = (pixels: PixelCanvas, size: number) =>
  mirrorCorners(pixels, () => {
    for (let i = 0; i < size; i++) {
      pixels.context.clearRect(0, i, size - i, 1);
    }
  });

/** Khung gỗ then bịt đồng bốn góc, ruột để trống cho lớp giấy phía sau. */
function drawFrame() {
  const pixels = new PixelCanvas(56, 56);
  const random = seededRandom(7);
  pixels
    .rect(0, 0, 56, 56, INK)
    .rect(1, 1, 54, 54, '#6b3822')
    .rect(1, 1, 54, 1, '#b0713f')
    .rect(1, 2, 54, 1, '#8a5030')
    .rect(1, 1, 1, 54, '#8f5532')
    .rect(54, 1, 1, 54, '#4a2415')
    .rect(1, 54, 54, 1, '#43200f');
  for (let i = 0; i < 26; i++) {
    const a = 3 + random() * 46;
    const b = 3 + Math.floor(random() * 4);
    const l = 4 + random() * 9;
    const c = random() < 0.5 ? '#5a2d1a' : '#7c4529';
    pixels
      .rect(a, b, l, 1, c)
      .rect(a, 55 - b, l, 1, c)
      .rect(b, a, 1, l, c)
      .rect(55 - b, a, 1, l, c);
  }
  pixels.rect(7, 7, 42, 42, '#c08a45').rect(8, 8, 40, 40, INK).rect(9, 9, 38, 38, '#b8955a');
  erase(pixels, 10, 10, 36, 36);
  pixels
    .rect(10, 10, 36, 1, 'rgba(70,40,14,.32)')
    .rect(10, 11, 36, 1, 'rgba(70,40,14,.14)')
    .rect(10, 10, 1, 36, 'rgba(70,40,14,.2)');
  mirrorCorners(pixels, () => {
    pixels
      .rect(0, 0, 17, 8, INK)
      .rect(0, 0, 8, 17, INK)
      .rect(1, 1, 15, 6, '#c98f35')
      .rect(1, 1, 6, 15, '#c98f35')
      .rect(1, 1, 15, 1, '#ffe9a6')
      .rect(1, 1, 1, 15, '#ffe9a6')
      .rect(7, 6, 9, 1, '#85551a')
      .rect(6, 7, 1, 9, '#85551a')
      .rect(9, 3, 5, 2, '#85551a')
      .rect(3, 9, 2, 5, '#85551a')
      .rect(9, 3, 4, 1, '#ffd978')
      .rect(3, 9, 1, 4, '#ffd978')
      .rect(3, 3, 3, 3, '#85551a')
      .rect(3, 3, 2, 2, '#fff2c0');
  });
  chamfer(pixels, 2);
  return pixels;
}
function drawPaper() {
  const pixels = new PixelCanvas(96, 96);
  const random = seededRandom(3);
  pixels.rect(0, 0, 96, 96, '#ecdcb2');
  for (let i = 0; i < 150; i++) {
    const x = random() * 96;
    const y = random() * 96;
    const w = 2 + random() * 9;
    const c = ['#e6d3a3', '#f1e4c0', '#e2cc98'][Math.floor(random() * 3)];
    for (const dx of [0, -96]) {
      pixels.rect(x + dx, y, w, 1 + (random() < 0.3 ? 1 : 0), c);
    }
  }
  for (let i = 0; i < 16; i++) {
    let x = random() * 96;
    let y = random() * 96;
    const d = random() * 6.28;
    const c = random() < 0.5 ? '#cdb27a' : '#d8c08c';
    for (let k = 0; k < 4 + random() * 6; k++) {
      pixels.pixel((x + 96) % 96, (y + 96) % 96, c);
      x += Math.cos(d + k * 0.2);
      y += Math.sin(d + k * 0.2);
    }
  }
  return pixels;
}
/** Nút có gờ dưới; lip là độ dày gờ, bấm xuống thì gờ mất. */
function drawButton(face: string, edge: string, lip: number) {
  const pixels = new PixelCanvas(22, 20);
  const hi = mixHex(face, '#ffffff', 0.38);
  const hi2 = mixHex(face, '#ffffff', 0.14);
  const lo = mixHex(face, '#1c0f0a', 0.42);
  const y = 3 - lip;
  if (y) {
    erase(pixels, 0, 0, 22, y);
  }
  pixels
    .rect(0, y, 22, 20 - y, INK)
    .rect(1, y + 1, 20, 18 - y, lo)
    .rect(1, y + 1, 20, 18 - y - lip, face)
    .rect(1, y + 1, 20, 1, hi)
    .rect(1, y + 2, 20, 1, hi2)
    .rect(1, y + 1, 1, 17 - y - lip, hi2);
  const b = 18 - lip;
  pixels
    .rect(3, y + 3, 16, 1, edge)
    .rect(3, b - 2, 16, 1, edge)
    .rect(3, y + 3, 1, b - 4 - y, edge)
    .rect(18, y + 3, 1, b - 4 - y, edge)
    .rect(4, y + 4, 14, b - 6 - y, mixHex(face, '#1c0f0a', 0.07));
  pixels.context.clearRect(0, y, 1, 1);
  pixels.context.clearRect(21, y, 1, 1);
  pixels.context.clearRect(0, 19, 1, 1);
  pixels.context.clearRect(21, 19, 1, 1);
  return pixels;
}
function drawSlot(ring: string, well: string) {
  const pixels = new PixelCanvas(26, 26);
  const hi = mixHex(ring, '#ffffff', 0.45);
  const lo = mixHex(ring, '#1c0f0a', 0.55);
  pixels
    .rect(0, 0, 26, 26, INK)
    .rect(1, 1, 24, 24, ring)
    .rect(1, 1, 24, 1, hi)
    .rect(1, 1, 1, 24, hi)
    .rect(1, 24, 24, 1, lo)
    .rect(24, 1, 1, 24, lo)
    .rect(3, 3, 20, 20, INK)
    .rect(4, 4, 18, 18, well)
    .rect(4, 4, 18, 2, mixHex(well, '#000000', 0.45))
    .rect(4, 4, 1, 18, mixHex(well, '#000000', 0.3));
  mirrorCorners(pixels, () => pixels.rect(1, 1, 4, 1, hi).rect(1, 1, 1, 4, hi).rect(3, 3, 2, 2, ring));
  chamfer(pixels, 2);
  return pixels;
}
function drawBar() {
  const pixels = new PixelCanvas(26, 12);
  pixels
    .rect(1, 0, 24, 12, INK)
    .rect(0, 1, 26, 10, INK)
    .rect(2, 1, 22, 10, '#a8763a')
    .rect(1, 2, 24, 8, '#a8763a')
    .rect(2, 1, 22, 1, '#f0cd84')
    .rect(1, 2, 1, 7, '#dcae62')
    .rect(2, 10, 22, 1, '#5c3a18')
    .rect(3, 3, 20, 6, INK)
    .rect(3, 3, 20, 1, '#0c0604');
  return pixels;
}
/** Vệt bút lông: đầu đậm, đuôi xước. */
function drawBrushStroke(w: number, h: number, col: string, seed: number) {
  const pixels = new PixelCanvas(w, h);
  const random = seededRandom(seed);
  const a: number[] = [];
  const b: number[] = [];
  for (let y = 0; y < h; y++) {
    const v = 1 - Math.abs(((y + 0.5) / h) * 2 - 1) ** 3;
    a.push((1 - v) * w * 0.12 + random() * w * 0.035);
    b.push(w - (1 - v) * w * 0.16 - random() * w * 0.09);
  }
  for (let y = 0; y < h; y++) {
    pixels.rect(a[y], y, b[y] - a[y], 1, col);
    if (random() < 0.55) {
      for (let k = 0; k < 3; k++) {
        const x = w * (0.6 + random() * 0.36);
        erase(pixels, Math.round(x), y, Math.round(3 + random() * w * 0.09), 1);
      }
    }
    if (random() < 0.25) {
      erase(pixels, Math.round(w * random() * 0.12), y, Math.round(3 + random() * 6), 1);
    }
  }
  return pixels;
}
/** Đũa cuốn hai đầu cuộn giấy. */
function drawScrollRod() {
  const pixels = new PixelCanvas(48, 14);
  pixels
    .rect(8, 1, 32, 12, INK)
    .rect(8, 2, 32, 10, '#7a3a24')
    .rect(8, 3, 32, 2, '#b46a42')
    .rect(8, 9, 32, 3, '#4e2314');
  for (const x of [0, 40]) {
    pixels
      .rect(x, 2, 8, 10, INK)
      .rect(x + 1, 1, 6, 12, INK)
      .rect(x + 1, 3, 6, 8, '#d9a441')
      .rect(x + 2, 2, 4, 10, '#d9a441')
      .rect(x + 1, 3, 6, 2, '#ffe9a6')
      .rect(x + 1, 9, 6, 2, '#8a5a1c')
      .rect(x === 0 ? 6 : 41, 2, 1, 10, '#8a5a1c');
  }
  return pixels;
}
/** Dải lụa treo tên bảng. */
function drawRibbon(c: string) {
  const pixels = new PixelCanvas(56, 24);
  const hi = mixHex(c, '#ffffff', 0.28);
  const lo = mixHex(c, INK, 0.5);
  for (const s of [0, 1]) {
    const X = (x: number, w: number) => (s ? 56 - x - w : x);
    for (let y = 0; y < 18; y++) {
      const cut = Math.round(5 - Math.abs(y - 9) * 0.55);
      const x = Math.max(0, cut);
      pixels.rect(X(x, 14 - x), y + 5, 14 - x, 1, y === 0 || y === 17 ? INK : y > 14 ? mixHex(lo, INK, 0.3) : lo);
      pixels.rect(X(x, 1), y + 5, 1, 1, INK);
    }
    pixels.triangle(X(9, 1), 18, X(13, 1), 18, X(13, 1), 23, INK);
  }
  pixels
    .rect(8, 0, 40, 20, INK)
    .rect(9, 1, 38, 18, c)
    .rect(9, 1, 38, 1, hi)
    .rect(9, 3, 38, 1, '#e8bf62')
    .rect(9, 16, 38, 1, '#e8bf62')
    .rect(9, 18, 38, 1, lo);
  return pixels;
}
function drawRing() {
  const pixels = new PixelCanvas(42, 42);
  const context = pixels.context;
  const disc = (R: number, c: string) => pixels.ellipse(20.5, 20.5, R, R, c);
  disc(20, INK);
  disc(19, '#a8763a');
  for (let a = 0; a < 200; a++) {
    const k = (a / 200) * 6.283;
    const c = Math.cos(k);
    const s = Math.sin(k);
    const l = -c * 0.6 - s;
    pixels.pixel(20.5 + c * 18.4, 20.5 + s * 18.4, l > 0.5 ? '#ffe3a0' : l > -0.2 ? '#cf9c50' : '#6e4720');
  }
  for (let a = 0; a < 8; a++) {
    pixels.rect(20 + Math.cos(a * 0.785) * 17, 20 + Math.sin(a * 0.785) * 17, 2, 2, a % 2 ? '#6e4720' : '#ffe9a6');
  }
  disc(16, INK);
  context.globalCompositeOperation = 'destination-out';
  disc(15, '#000');
  context.globalCompositeOperation = 'source-over';
  return pixels;
}
/** Bảng gỗ treo dây ở màn mở đầu. */
function drawPlaque(c: string) {
  const pixels = new PixelCanvas(64, 34);
  const random = seededRandom(c.length + c.charCodeAt(2));
  for (const x of [13, 49]) {
    pixels
      .rect(x, 0, 2, 9, '#3a2414')
      .rect(x, 0, 1, 9, '#a07a48')
      .rect(x, 3, 1, 1, '#3a2414')
      .rect(x, 6, 1, 1, '#3a2414');
  }
  pixels
    .rect(1, 7, 62, 26, INK)
    .rect(0, 9, 64, 22, INK)
    .rect(2, 8, 60, 24, c)
    .rect(1, 10, 62, 20, c)
    .rect(2, 8, 60, 1, mixHex(c, '#ffffff', 0.4))
    .rect(2, 9, 60, 1, mixHex(c, '#ffffff', 0.16))
    .rect(2, 30, 60, 2, mixHex(c, INK, 0.5));
  for (let i = 0; i < 16; i++) {
    pixels.rect(
      3 + random() * 46,
      11 + random() * 18,
      5 + random() * 10,
      1,
      random() < 0.6 ? mixHex(c, INK, 0.18) : mixHex(c, '#ffffff', 0.1),
    );
  }
  for (const x of [12, 48]) {
    pixels.rect(x, 9, 4, 4, INK).rect(x + 1, 10, 2, 2, '#ffe9a6');
  }
  return pixels;
}
/** Ấn triện hai chữ Cửu Thiên. */
function drawSeal() {
  const pixels = new PixelCanvas(26, 40);
  const random = seededRandom(12);
  const c = '#b8291e';
  const f = '#f8e6cc';
  pixels
    .rect(1, 0, 24, 40, c)
    .rect(0, 1, 26, 38, c)
    .rect(3, 3, 20, 1, f)
    .rect(3, 36, 20, 1, f)
    .rect(3, 3, 1, 34, f)
    .rect(22, 3, 1, 34, f);
  pixels
    .line(11, 6, 10, 12, f, 2)
    .line(10, 12, 6, 18, f, 2)
    .rect(6, 9, 11, 2, f)
    .rect(16, 9, 2, 8, f)
    .rect(16, 17, 4, 2, f)
    .rect(19, 15, 1, 3, f);
  pixels
    .rect(7, 22, 12, 2, f)
    .rect(5, 26, 16, 2, f)
    .rect(12, 22, 2, 6, f)
    .line(12, 28, 6, 34, f, 2)
    .line(13, 28, 19, 34, f, 2);
  for (let i = 0; i < 26; i++) {
    erase(pixels, Math.floor(random() * 26), Math.floor(random() * 40), 1 + (random() < 0.3 ? 1 : 0), 1);
  }
  return pixels;
}
function drawTick() {
  const pixels = new PixelCanvas(10, 10);
  pixels.line(2, 5, 4, 7, '#2f6b3c', 2).line(4, 7, 8, 2, '#2f6b3c', 2);
  return pixels;
}
function drawDashes() {
  const pixels = new PixelCanvas(12, 2);
  pixels.rect(1, 0, 6, 1, '#b99a63').rect(2, 1, 4, 1, '#d2b780').rect(9, 0, 1, 1, '#c8aa72');
  return pixels;
}
function drawCursor() {
  const pixels = new PixelCanvas(16, 16);
  pixels.line(2, 8, 11, 8, '#e4f4ff', 3).triangle(10, 5, 10, 11, 15, 8, '#ffffff').rect(3, 4, 2, 9, '#ffd070');
  return pixels.outline();
}

/** Đưa mọi tấm da vào CSS dưới dạng biến `--skin-*`. */
export function applySkin() {
  const skins: Record<string, PixelCanvas> = {
    frame: drawFrame(),
    paper: drawPaper(),
    button: drawButton('#8a5a34', '#b58450', 3),
    'button-down': drawButton('#754a2a', '#a07040', 0),
    'button-red': drawButton('#b23a2b', '#f0c060', 3),
    'button-red-down': drawButton('#992e22', '#d9a848', 0),
    'button-jade': drawButton('#3f7d5a', '#8fd0a0', 3),
    slot: drawSlot('#8f6a3c', '#33211a'),
    'slot-active': drawSlot('#f3c14e', '#4a3018'),
    'slot-paper': drawSlot('#a98452', '#cdb482'),
    bar: drawBar(),
    'ink-wide': drawBrushStroke(240, 30, 'rgba(24,14,10,.82)', 4),
    'ink-short': drawBrushStroke(120, 16, 'rgba(24,14,10,.78)', 9),
    rod: drawScrollRod(),
    ribbon: drawRibbon('#a5322a'),
    ring: drawRing(),
    plaque: drawPlaque('#8a5a34'),
    'plaque-red': drawPlaque('#a53a2a'),
    seal: drawSeal(),
    tick: drawTick(),
    dash: drawDashes(),
    cursor: drawCursor(),
  };
  for (const [name, pixels] of Object.entries(skins)) {
    document.documentElement.style.setProperty('--skin-' + name, toCssImage(pixels));
  }
}
