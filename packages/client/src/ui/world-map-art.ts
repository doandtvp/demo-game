import type { MapId } from '@ctl/shared';
import { seededRandom } from '../art/drawing/math';
import { PixelCanvas } from '../art/drawing/pixel-canvas';
import { cachedImage } from '../art/icons/image-cache';

export const WORLD_MAP_SIZE = { width: 320, height: 156 };
/** Chỗ đặt từng vùng trên giấy: đi từ thôn ra rìa phải, vòng lên tiên môn rồi sang trái xuống biển. */
export const MAP_POSITIONS: Partial<Record<MapId, [x: number, y: number]>> = {
  thanh_van: [40, 110],
  linh_dien: [92, 128],
  truc_lam: [152, 112],
  hac_phong: [212, 128],
  van_hai: [274, 94],
  tien_mon: [262, 34],
  huyet_lam: [184, 50],
  co_chien: [104, 36],
  vong_hai: [80, 47],
  toai_tinh: [24, 24],
  da_minh: [22, 57],
  tram_thien: [24, 86],
};
/** Mấy nơi nằm sát nhau ven biển: ghim đứng ngay trên đảo để khỏi lấn sang đảo phía trên, tên thì né nhau. */
export const CROWDED_ISLES: Partial<Record<MapId, 'name-above' | 'name-right'>> = {
  toai_tinh: 'name-above',
  da_minh: 'name-above',
  tram_thien: 'name-above',
  vong_hai: 'name-right',
};
const INK_BROWN = '#4a3018';
const WASH = '#b9a06c';

interface Brush {
  pixels: PixelCanvas;
  /** Nguồn ngẫu nhiên có hạt giống cố định nên bản đồ lần nào vẽ cũng như nhau. Thứ tự các nét vì thế không đổi tùy tiện được. */
  random: () => number;
}

/** Bản đồ vẽ tay trên giấy. Vùng chưa tới thì mây che kín. */
export const worldMapImage = (visited: readonly MapId[]) =>
  cachedImage(`world-map-${visited.join()}`, () => drawWorldMap(visited));

function drawWorldMap(visited: readonly MapId[]) {
  const brush: Brush = {
    pixels: new PixelCanvas(WORLD_MAP_SIZE.width, WORLD_MAP_SIZE.height),
    random: seededRandom(21),
  };
  drawSea(brush);
  drawFarMountains(brush);
  drawRiver(brush);
  drawRoad(brush);
  drawVillage(brush);
  drawFields(brush);
  drawBambooForest(brush);
  drawBlackWindCave(brush);
  drawFloatingCliff(brush);
  drawSectPeak(brush);
  drawMapleForest(brush);
  drawBattlefield(brush);
  drawHarbor(brush);
  drawStarIslets(brush);
  drawLighthouseIsle(brush);
  drawSunkenPalace(brush);
  drawClouds(brush);
  drawFog(brush, visited);
  drawCompass(brush);
  return brush.pixels.canvas;
}

function drawHill({ pixels }: Brush, x: number, y: number, w: number, h: number, lit: string, shaded: string) {
  pixels
    .triangle(x - w - 1, y, x + w + 1, y, x, y - h - 2, INK_BROWN)
    .triangle(x - w, y, x + w, y, x, y - h, lit)
    .triangle(x, y, x + w, y, x, y - h, shaded);
  for (let i = 0; i < h / 4; i++) {
    pixels.line(x + 1 + i, y - h + 5 + i * 4, x + 3 + i * 1.6, y - h + 9 + i * 4, INK_BROWN);
  }
}

function drawCloud({ pixels }: Brush, x: number, y: number, size: number, color = '#f4ead0') {
  pixels
    .ellipse(x, y, 9 * size, 4 * size, WASH)
    .ellipse(x - 5 * size, y - 2 * size, 5 * size, 4 * size, WASH)
    .ellipse(x + 4 * size, y - 3 * size, 6 * size, 5 * size, WASH)
    .ellipse(x, y - 1, 9 * size - 1, 4 * size - 1, color)
    .ellipse(x - 5 * size, y - 2 * size - 1, 5 * size - 1, 4 * size - 1, color)
    .ellipse(x + 4 * size, y - 3 * size - 1, 6 * size - 1, 5 * size - 1, color);
}

function drawFarMountains(brush: Brush) {
  for (const [x, y, w, h] of [
    [90, 86, 12, 14],
    [76, 88, 13, 18],
  ]) {
    drawHill(brush, x, y, w, h, '#d8c594', '#c4ad76');
  }
}

/** Biển ở góc trái trên: bờ ngoằn ngoèo, sóng vẽ bằng nét mực ngắn. */
const coastAt = (y: number) => 54 + Math.sin(y * 0.11) * 5 + Math.sin(y * 0.29) * 2 - Math.max(0, y - 77) * 2.6;
const SEA_BOTTOM = 97;
function drawSea({ pixels }: Brush) {
  for (let y = 0; y < SEA_BOTTOM; y++) {
    const coast = coastAt(y);
    pixels
      .rect(0, y, coast, 1, '#8fb4b4')
      .rect(coast - 5, y, 5, 1, '#b4d0c4')
      .rect(coast, y, 2, 1, INK_BROWN);
    for (let x = ((y * 17) % 23) + 2; y % 6 === 2 && x < coast - 12; x += 23) {
      pixels.rect(x, y, 5, 1, '#5f8790').rect(x + 5, y - 1, 3, 1, '#5f8790');
    }
  }
}

/** Sông từ núi chảy xuống, luồn giữa thôn và ruộng. */
function drawRiver({ pixels }: Brush) {
  for (let i = 26; i < 100; i++) {
    const x = 64 - i * 0.02 + Math.sin(i * 0.09) * 7;
    const y = 60 + i;
    pixels.rect(x - 1, y, 8, 1, '#5f7f8c').rect(x, y, 6, 1, '#9cc0c4');
    if (i % 9 < 4) {
      pixels.rect(x + 2, y, 2, 1, '#d8ecea');
    }
  }
}

/** Đường nối các vùng, vẽ bằng nét đứt màu son. */
function drawRoad({ pixels }: Brush) {
  const stops = Object.values(MAP_POSITIONS);
  for (let i = 0; i < stops.length - 1; i++) {
    const [from, to] = [stops[i], stops[i + 1]];
    const dashCount = Math.hypot(to[0] - from[0], to[1] - from[1]) / 6;
    // từ vách biển mây lên tiên môn đường gần như dựng đứng nên cong sang bên, các đoạn khác cong lên trên
    const isClimb = i === 4;
    for (let k = 2; k < dashCount - 1; k++) {
      const t = k / dashCount;
      const bend = Math.sin(t * 3.14);
      pixels.rect(
        from[0] + (to[0] - from[0]) * t + (isClimb ? bend * 22 : 0),
        from[1] + (to[1] - from[1]) * t + (isClimb ? 0 : 8 + bend * 6),
        3,
        2,
        '#8c3a24',
      );
    }
  }
}

function drawVillage({ pixels }: Brush) {
  for (const [x, y, roof] of [
    [22, 108, '#4f6a86'],
    [46, 109, '#8a4a3a'],
    [34, 119, '#4a7a66'],
  ] as const) {
    pixels
      .rect(x - 7, y - 7, 15, 9, INK_BROWN)
      .rect(x - 6, y - 6, 13, 7, '#efe2c0')
      .rect(x - 1, y - 4, 4, 5, '#6b4022')
      .triangle(x - 11, y - 6, x + 12, y - 6, x, y - 15, INK_BROWN)
      .triangle(x - 9, y - 7, x + 10, y - 7, x, y - 14, roof);
  }
}

/** Ruộng lúa và cây đào bên bờ ruộng. */
function drawFields({ pixels }: Brush) {
  for (let y = 0; y < 4; y++) {
    for (let x = 0; x < 11; x++) {
      pixels.rect(74 + x * 4 + y, 112 + y * 5, 1, 3, '#7a8a3a').rect(74 + x * 4 + y, 111 + y * 5, 2, 1, '#c8a83a');
    }
  }
  pixels
    .rect(112, 106, 2, 12, INK_BROWN)
    .ellipse(112, 102, 7, 6, INK_BROWN)
    .ellipse(112, 102, 6, 5, '#d888a0')
    .ellipse(110, 100, 3, 2, '#f0b8c4');
}

function drawBambooForest({ pixels, random }: Brush) {
  for (let i = 0; i < 17; i++) {
    const x = 130 + i * 2.7 + random() * 2;
    const top = 84 + random() * 9;
    const bottom = 110 + random() * 14;
    const color = i % 3 ? '#5f8f4a' : '#3f6b3a';
    pixels.rect(x, top, 2, bottom - top, color);
    for (let joint = top + 5; joint < bottom; joint += 7) {
      pixels.rect(x, joint, 2, 1, '#2f4f2a');
    }
    pixels.line(x + 1, top + 2, x + 5, top - 1, color).line(x, top + 8, x - 4, top + 5, color);
  }
}

/** Hắc Phong Động: hang tối có hai mắt sói. */
function drawBlackWindCave(brush: Brush) {
  drawHill(brush, 202, 124, 20, 34, '#6b5a72', '#4f4058');
  drawHill(brush, 223, 126, 17, 25, '#5f4f68', '#453850');
  brush.pixels
    .ellipse(210, 121, 7, 7, '#1a1018')
    .rect(206, 119, 2, 1, '#ff4a3a')
    .rect(211, 119, 2, 1, '#ff4a3a')
    .triangle(194, 127, 198, 127, 196, 120, '#2f2438');
}

/** Vân Hải Nhai: vách đá lơ lửng. */
function drawFloatingCliff({ pixels }: Brush) {
  pixels
    .triangle(252, 90, 298, 90, 276, 116, INK_BROWN)
    .triangle(254, 90, 296, 90, 276, 113, '#8a8f9c')
    .triangle(276, 90, 296, 90, 276, 113, '#6b7080')
    .rect(251, 86, 48, 5, INK_BROWN)
    .rect(252, 86, 46, 3, '#7fae5a')
    .rect(266, 74, 2, 13, INK_BROWN)
    .ellipse(267, 72, 6, 3, '#3f7a58')
    .ellipse(266, 77, 8, 3, '#4f8a60');
}

/** Hội Tiên Phong: ngọn núi có điện thờ và cổng đá. */
function drawSectPeak(brush: Brush) {
  const { pixels } = brush;
  drawHill(brush, 244, 48, 16, 24, '#b8c0b4', '#8f9a94');
  drawHill(brush, 284, 50, 18, 28, '#b8c0b4', '#8f9a94');
  drawHill(brush, 263, 52, 24, 40, '#cfd4c4', '#a0aaa2');
  for (const [x, y, w] of [
    [263, 24, 11],
    [246, 44, 8],
    [281, 44, 8],
  ]) {
    pixels
      .rect(x - w * 0.6, y - 5, w * 1.2, 8, INK_BROWN)
      .rect(x - w * 0.6 + 1, y - 4, w * 1.2 - 2, 6, '#efe2c0')
      .rect(x - 1, y - 2, 3, 4, '#8a2f22')
      .triangle(x - w, y - 4, x + w, y - 4, x, y - 11, INK_BROWN)
      .triangle(x - w + 2, y - 5, x + w - 2, y - 5, x, y - 10, '#3f6a8a');
  }
  pixels
    .rect(256, 43, 2, 9, '#b0402f')
    .rect(268, 43, 2, 9, '#b0402f')
    .rect(253, 42, 20, 2, '#8a2f22')
    .line(263, 30, 263, 41, '#8f7a4a', 2);
}

/** Huyết Phong Lâm: rừng phong đỏ. */
function drawMapleForest({ pixels, random }: Brush) {
  for (let i = 0; i < 15; i++) {
    const x = 162 + (i % 8) * 6 + random() * 3;
    const y = (i < 8 ? 40 : 50) + random() * 5;
    const leaves = ['#b8402c', '#d8683a', '#8f2c28'][i % 3];
    pixels
      .rect(x, y - 5, 2, 9, INK_BROWN)
      .ellipse(x + 1, y - 10, 6, 7, INK_BROWN)
      .ellipse(x + 1, y - 10, 5, 6, leaves)
      .ellipse(x - 1, y - 13, 2, 2, '#f0a060');
  }
}

/** Cổ Chiến Trường: thành đổ dưới trăng máu. */
function drawBattlefield({ pixels }: Brush) {
  pixels.ellipse(118, 18, 9, 9, '#8a2430').ellipse(118, 18, 8, 8, '#c84048').ellipse(115, 15, 3, 3, '#e87a70');
  for (const [x, y, w, h] of [
    [82, 52, 12, 20],
    [98, 52, 9, 12],
    [111, 52, 9, 15],
    [124, 52, 10, 24],
  ]) {
    pixels
      .rect(x - w / 2 - 1, y - h - 1, w + 2, h + 2, INK_BROWN)
      .rect(x - w / 2, y - h, w, h, '#8f8272')
      .rect(x + w / 2 - 3, y - h, 3, h, '#6c6054');
    for (let offset = 0; offset < w; offset += 4) {
      pixels.rect(x - w / 2 + offset, y - h - 3, 2, 3, '#8f8272');
    }
    pixels.rect(x - 1, y - h + 4, 2, 4, INK_BROWN);
  }
  pixels
    .rect(74, 52, 60, 3, INK_BROWN)
    .line(90, 50, 96, 38, '#5a4a3a', 2)
    .line(104, 51, 101, 40, '#5a4a3a', 2)
    .line(98, 41, 104, 41, '#5a4a3a')
    .line(118, 50, 121, 34, INK_BROWN)
    .triangle(121, 34, 121, 42, 131, 38, '#a02a30');
}

/** Vọng Hải Trấn: hai mái nhà sát bờ, cầu gỗ vươn ra và chiếc thuyền kéo lên cạn. */
function drawHarbor({ pixels }: Brush) {
  for (const [x, y, roof] of [
    [68, 46, '#2f6478'],
    [79, 50, '#8a4a34'],
  ] as const) {
    pixels
      .rect(x - 5, y - 6, 11, 8, INK_BROWN)
      .rect(x - 4, y - 5, 9, 6, '#efe2c0')
      .rect(x - 1, y - 3, 3, 4, '#6b4022')
      .triangle(x - 8, y - 5, x + 9, y - 5, x, y - 12, INK_BROWN)
      .triangle(x - 6, y - 6, x + 7, y - 6, x, y - 11, roof);
  }
  pixels.rect(42, 48, 20, 3, INK_BROWN).rect(43, 48, 18, 1, '#b98a58');
  for (const x of [44, 50, 56]) {
    pixels.rect(x, 50, 2, 4, INK_BROWN);
  }
  pixels
    .ellipse(36, 53, 7, 3, INK_BROWN)
    .ellipse(36, 52, 6, 2, '#a83c30')
    .rect(29, 48, 14, 3, '#8fb4b4')
    .rect(36, 41, 1, 9, INK_BROWN)
    .triangle(37, 42, 37, 49, 43, 48, '#efe2c0');
}

/** Toái Tinh Hải: những mảnh sao nhọn cắm giữa sóng. */
function drawStarIslets({ pixels }: Brush) {
  for (const [x, y, size, lean] of [
    [14, 22, 13, -3],
    [24, 30, 18, 4],
    [36, 21, 11, 3],
    [32, 38, 8, -2],
  ]) {
    pixels
      .triangle(x - size * 0.4 - 1, y, x + size * 0.4 + 1, y, x + lean, y - size - 2, INK_BROWN)
      .triangle(x - size * 0.4, y, x + size * 0.4, y, x + lean, y - size, '#39477a')
      .triangle(x - size * 0.4, y, x - 1, y, x + lean, y - size, '#8fb0ee')
      .rect(x - size * 0.6, y, size * 1.2, 1, '#e8f4ec');
  }
}

/** Dạ Minh Đảo: hòn đảo có hải đăng, tia đèn quét lên trời. */
function drawLighthouseIsle({ pixels }: Brush) {
  pixels
    .ellipse(20, 68, 15, 4, INK_BROWN)
    .ellipse(20, 67, 14, 3, '#4c6a58')
    .ellipse(17, 66, 8, 1, '#7fae7a')
    .triangle(27, 57, 42, 53, 42, 59, '#f4e4a0')
    .triangle(21, 57, 6, 53, 6, 59, '#f4e4a0')
    .rect(20, 58, 9, 9, INK_BROWN)
    .rect(21, 58, 7, 8, '#efe2c0')
    .rect(21, 61, 7, 2, '#a83c30')
    .rect(21, 55, 7, 4, INK_BROWN)
    .rect(22, 56, 5, 2, '#ffd45a')
    .triangle(19, 55, 30, 55, 24, 50, INK_BROWN);
  // nấm phát sáng ven bờ
  for (const [x, y] of [
    [9, 65],
    [13, 64],
    [33, 65],
  ]) {
    pixels.rect(x, y - 1, 1, 3, '#e8f4ec').rect(x - 1, y - 2, 3, 1, '#b088e0');
  }
}

/** Trầm Thiên Cung: xoáy nước, dưới đáy xoáy thấy mái cung và ánh đèn. */
function drawSunkenPalace({ pixels }: Brush) {
  pixels
    .ellipse(20, 87, 12, 6, '#5f8790')
    .ellipse(20, 87, 10, 4, '#35586c')
    .ellipse(20, 88, 7, 3, '#1f3a50')
    .triangle(12, 89, 28, 89, 20, 80, INK_BROWN)
    .triangle(14, 88, 26, 88, 20, 81, '#5cb8b0')
    .rect(16, 89, 9, 3, '#efe2c0')
    .rect(19, 89, 3, 3, '#ffd45a')
    .rect(9, 84, 4, 1, '#e8f4ec')
    .rect(26, 91, 4, 1, '#e8f4ec');
}

function drawClouds(brush: Brush) {
  drawCloud(brush, 250, 108, 1);
  drawCloud(brush, 302, 100, 0.9);
  drawCloud(brush, 300, 24, 0.8);
  drawCloud(brush, 226, 22, 0.8);
  drawCloud(brush, 152, 70, 0.9);
  drawCloud(brush, 140, 16, 0.7);
}

function drawFog(brush: Brush, visited: readonly MapId[]) {
  const { random } = brush;
  for (const [id, [x, y]] of Object.entries(MAP_POSITIONS)) {
    if (visited.includes(id as MapId)) continue;
    for (let i = 0; i < 13; i++) {
      const angle = random() * 6.28;
      const distance = random() * 20;
      drawCloud(
        brush,
        x + Math.cos(angle) * distance * 1.4,
        y - 8 + Math.sin(angle) * distance,
        0.9 + random() * 0.5,
        '#e8d9b2',
      );
    }
  }
}

function drawCompass({ pixels }: Brush) {
  pixels
    .ellipse(302, 138, 10, 10, WASH)
    .ellipse(302, 138, 9, 9, '#efe2bf')
    .triangle(300, 138, 305, 138, 302, 125, '#b0382a')
    .triangle(300, 138, 305, 138, 302, 151, INK_BROWN)
    .triangle(302, 136, 302, 141, 290, 138, INK_BROWN)
    .triangle(302, 136, 302, 141, 315, 138, INK_BROWN);
}
