/** Đồ đạc trong thôn. Mọi hàm trả về tấm vẽ, kích thước tính bằng điểm ảnh; chân đồ vật nằm ở mép dưới. */
import { hash2d, noise, seededRandom } from '../drawing/math';
import { Painter } from '../drawing/painter';
import { toneColor, tones } from '../drawing/tones';
import type { Tones } from '../drawing/tones';
import {
  CLAY,
  DARK_WOOD,
  GOLD,
  IRON,
  LEAVES,
  MOSS,
  paintBlock,
  paintTimber,
  PALE_WOOD,
  PLASTER,
  RED_CLOTH,
  STONE,
  STRAW,
  WOOD,
} from './timber';

const EMBER = tones('#8a2414', '#f07a34', '#ffe29a');
const BLUE_CLOTH = tones('#1f3a66', '#3f6ea8', '#9cc8ec');
const WHITE_CLOTH = tones('#98a0b4', '#dfe4ea', '#ffffff');
const JADE_GLAZE = tones('#2c4450', '#4f7a84', '#a0ccc8');
const HERB_PURPLE = tones('#4a2f6a', '#8a62b4', '#d4b4f0');

/** Vẽ rồi viền mực. */
function draw(width: number, height: number, paint: (painter: Painter) => void) {
  return () => {
    const painter = new Painter(width, height, 1);
    paint(painter);
    painter.outline();
    return painter.toCanvas();
  };
}

// ---------- Đồ nhỏ ----------
function paintJar(painter: Painter, x: number, ground: number, radius: number, height: number, glaze: Tones) {
  const shade = (px: number, py: number) => {
    const v = (ground - py) / height;
    const width = radius * (v > 0.86 ? 0.66 : v > 0.78 ? 0.56 : Math.sin(0.62 + v * 2.05));
    const u = (px - x) / width;
    if (Math.abs(u) > 1 || v < 0) return NaN;
    const gleam = Math.hypot(u - 0.35, v - 0.55) < 0.17 ? 0.26 : 0;
    const neck = v > 0.76 && v < 0.8 ? 0.3 : 0;
    const band = Math.abs(v - 0.4) < 0.03 ? 0.14 : 0;
    return 0.62 + u * 0.22 - u * u * 0.3 + v * 0.1 + gleam - neck - band;
  };
  painter.shape(x - radius - 1, ground - height - 1, x + radius + 1, ground, glaze, shade).endPart(2);
}
export const drawJars = draw(58, 40, painter => {
  paintJar(painter, 20, 39, 13, 28, CLAY);
  paintJar(painter, 42, 39, 10, 18, JADE_GLAZE);
});
export const drawPottedFern = draw(76, 60, painter => {
  const random = seededRandom(8);
  paintJar(painter, 38, 59, 11, 15, CLAY);
  for (let i = 0; i < 15; i++) {
    const angle = -Math.PI / 2 + (i - 7) * 0.2 + (random() - 0.5) * 0.15;
    const reach = 20 + random() * 14;
    const tipX = 38 + Math.cos(angle) * reach;
    const rootX = 38 + (i - 7) * 0.5;
    painter
      .stroke(
        [
          [rootX, 45],
          [38 + Math.cos(angle) * reach * 0.6, 44 + Math.sin(angle) * reach * 0.85],
          [tipX, 44 + Math.sin(angle) * reach * 0.84 + 4],
        ],
        1.3,
        0.3,
        LEAVES,
        (t, side) => 0.34 + t * 0.3 + side * 0.16 + Math.cos(angle) * 0.12,
        0.8,
      )
      .endPart(1, 0);
  }
});
/** Đèn lồng treo, chỗ treo ở giữa mép trên. */
export const drawLantern = draw(24, 44, painter => {
  painter
    .stroke(
      [
        [12, 0],
        [12, 9],
      ],
      0.5,
      0.5,
      DARK_WOOD,
      () => 0.3,
    )
    .endPart(0, 0);
  const shade = (x: number, y: number) => {
    const u = (x - 12) / 9.4;
    const v = (y - 20) / 9.6;
    if (u * u + v * v > 1) return NaN;
    const wrap = Math.asin(Math.max(-1, Math.min(1, u / Math.sqrt(1 - v * v * 0.98))));
    const isRib = Math.abs(Math.sin(wrap * 3.5)) < 0.22;
    return 0.4 + (1 - u * u - v * v) * 0.5 - (isRib ? 0.2 : 0) + u * 0.1;
  };
  painter.shape(1, 9, 23, 31, RED_CLOTH, shade).endPart(1, 0);
  for (const top of [9, 28]) {
    for (let y = 0; y < 3; y++) {
      for (let x = -5; x <= 5; x++) {
        painter.putPixel(12 + x, top + y, GOLD, 0.5 + x * 0.05 - y * 0.1);
      }
    }
    painter.endPart(1, 0);
  }
  for (const x of [-2, 0, 2]) {
    painter.stroke(
      [
        [12 + x, 31],
        [12 + x * 1.2, 41 - Math.abs(x)],
      ],
      0.5,
      0.4,
      RED_CLOTH,
      t => 0.7 - t * 0.35,
    );
  }
});
/** Hai đôi dép và cây gậy cạnh cửa nhà Mộc Lão: một đôi lớn, một đôi nhỏ. */
export const drawDoorstep = draw(40, 48, painter => {
  painter.stroke(
    [
      [30, 47],
      [27, 22],
      [31, 4],
      [26, 1],
    ],
    1.6,
    1.4,
    WOOD,
    (t, side) => 0.5 + side * 0.24 + Math.sin(t * 20) * 0.08,
  );
  painter.endPart(1);
  for (const { x, size } of [
    { x: 4, size: 4.4 },
    { x: 11, size: 4.4 },
    { x: 18, size: 2.8 },
    { x: 23, size: 2.8 },
  ]) {
    painter.ellipse(x, 45, size * 0.7, 1.8, STRAW).endPart(1);
    painter.dotPixel(Math.round(x), 44, toneColor(RED_CLOTH, 3));
  }
});

// ---------- Đồ lớn ----------
export const drawWell = draw(92, 104, painter => {
  // mái che nhỏ trên hai cột
  paintTimber(painter, 14, 30, 6, 56, WOOD, 0.48);
  paintTimber(painter, 72, 30, 6, 56, WOOD, 0.48);
  painter.endPart(1, 0);
  paintTimber(painter, 14, 44, 64, 5, WOOD, 0.44);
  painter.endPart(1, 0);
  // trục quay, dây và thùng nước
  painter
    .stroke(
      [
        [46, 48],
        [46, 66],
      ],
      0.7,
      0.7,
      STRAW,
      () => 0.5,
    )
    .endPart(1, 0);
  paintBlock(painter, 40, 64, 13, 11, PALE_WOOD, 0.5, 4);
  for (let x = 40; x < 53; x++) {
    painter.putPixel(x, 67, IRON, 0.5);
    painter.putPixel(x, 72, IRON, 0.4);
  }
  painter.endPart(2);
  // thành giếng xây đá, miệng tối có ánh nước
  painter.shape(12, 72, 80, 84, STONE, (x, y) => {
    const distance = Math.hypot((x - 46) / 33, (y - 78) / 6);
    return distance > 1 ? NaN : distance > 0.8 ? 0.72 : y > 78 ? 0.1 : 0.02;
  });
  painter.endPart(1, 0);
  for (let row = 0; row < 3; row++) {
    let x = 12;
    let brick = 0;
    while (x < 80) {
      const width = Math.min(80 - x, 10 + Math.floor(hash2d(row, brick) * 7));
      paintBlock(painter, x, 80 + row * 8, width, 8, STONE, 0.5 + hash2d(brick, row + 9) * 0.14, row * 5 + brick);
      x += width;
      brick++;
    }
  }
  painter.endPart(1, 0);
  for (let x = 12; x < 80; x++) {
    const height = (noise(x * 0.12, 4) - 0.52) * 20;
    for (let up = 0; up < height; up++) {
      painter.putPixel(x, 103 - up, MOSS, 0.34 + hash2d(x, up) * 0.36);
    }
  }
  painter.endPart(1, 0);
  // mái rạ
  painter.shape(0, 4, 92, 34, STRAW, (x, y) => {
    const t = (y - 6) / 26;
    const half = 12 + t * 34;
    if (t < 0 || t > 1 - noise(x * 0.5, 3) * 0.12 || Math.abs(x - 46) > half) return NaN;
    const layer = (t * 4) % 1;
    return (
      0.5 +
      (x - 46) * 0.004 +
      (layer < 0.2 ? 0.18 : layer > 0.8 ? -0.22 : 0) +
      (hash2d(x, Math.floor(t * 4)) - 0.5) * 0.24
    );
  });
  painter.endPart(2);
  paintTimber(painter, 34, 3, 24, 5, WOOD, 0.6);
  painter.endPart(1);
});
/** Giàn phơi thuốc ba tầng nong tre, cao bằng một bậc nhảy ba ô. */
export const drawHerbRack = draw(108, 104, painter => {
  for (const x of [8, 94]) {
    paintTimber(painter, x, 6, 6, 98, WOOD, 0.46);
  }
  painter.endPart(1, 0);
  painter
    .stroke(
      [
        [11, 90],
        [97, 40],
      ],
      1.4,
      1.4,
      WOOD,
      (_, side) => 0.36 + side * 0.16,
    )
    .endPart(1, 0);
  const herbs = [LEAVES, HERB_PURPLE, STRAW, LEAVES, MOSS];
  for (const [level, y] of [8, 40, 70].entries()) {
    paintTimber(painter, 2, y, 104, 5, level ? WOOD : PALE_WOOD, 0.54);
    painter.endPart(2, 0);
    if (!level) continue;
    for (let i = 0; i < 3; i++) {
      const cx = 24 + i * 30;
      painter.ellipse(cx, y - 2, 13, 3.6, PALE_WOOD).endPart(1);
      const herb = herbs[(level * 2 + i) % herbs.length];
      for (let k = 0; k < 12; k++) {
        const x = cx - 9 + hash2d(k, i + level * 3) * 18;
        painter.ellipse(x, y - 4 - hash2d(k + 4, i) * 2.5, 2.2, 1.6, herb, k, hash2d(k, 8) * 0.24 - 0.1);
        painter.endPart(1, 0);
      }
    }
  }
});
/** Dây phơi: hai sào tre, dây võng. Áo phơi là hình rời để bay theo gió. */
export const drawClothesline = draw(150, 92, painter => {
  for (const x of [6, 140]) {
    paintTimber(painter, x, 4, 4, 88, PALE_WOOD, 0.46);
    painter.endPart(1, 0);
  }
  painter.stroke(
    [
      [8, 10],
      [75, 17],
      [142, 10],
    ],
    0.6,
    0.6,
    STRAW,
    () => 0.44,
  );
});
const hangingCloth = (cloth: Tones, trim: Tones) =>
  draw(40, 58, painter => {
    // áo dài tay phơi ngang, móc ở mép trên
    painter
      .cloth(
        (u, v) => [4 + u * 32, 2 + v * 14 + Math.sin(u * 9) * 0.8 * v],
        (u, v) => 0.6 + Math.cos(u * 26) * 0.12 - v * 0.14,
        (u, v) => (u < 0.08 || u > 0.92 ? trim : v > 0.9 ? trim : cloth),
        32,
        14,
      )
      .endPart(1, 0);
    painter
      .cloth(
        (u, v) => [11 + u * 18 + (u - 0.5) * v * 9, 2 + v * 48 + Math.sin(u * 12 + 1) * 1.4 * v],
        (u, v) => 0.56 + Math.cos(u * 17 + v * 2) * 0.17 + (u - 0.5) * 0.2,
        (_, v) => (v > 0.93 ? trim : cloth),
        22,
        50,
      )
      .endPart(1);
    painter.stroke(
      [
        [20, 2],
        [16, 16],
        [18, 26],
      ],
      1.2,
      1,
      trim,
      () => 0.6,
    );
  });
export const drawBlueRobe = hangingCloth(BLUE_CLOTH, WHITE_CLOTH);
export const drawWhiteRobe = hangingCloth(WHITE_CLOTH, BLUE_CLOTH);

/** Hàng rào tre đan, lặp theo đoạn 48 điểm ảnh. */
export const drawFence = draw(100, 46, painter => {
  for (const y of [16, 32]) {
    paintTimber(painter, 0, y, 100, 4, PALE_WOOD, 0.4);
  }
  painter.endPart(1, 0);
  for (let i = 0; i < 10; i++) {
    const x = 2 + i * 10;
    const top = 5 + Math.floor(hash2d(i, 3) * 6);
    paintTimber(painter, x, top, 5, 46 - top, PALE_WOOD, 0.46 + hash2d(i, 5) * 0.12);
    painter.putPixel(x + 2, top - 1, PALE_WOOD, 0.8);
    painter.endPart(1, 0);
  }
});
/** Đống củi và gốc cây chặt dở có cắm rìu. */
export const drawWoodpile = draw(112, 56, painter => {
  for (let row = 0; row < 3; row++) {
    for (let i = 0; i < 5 - row; i++) {
      const cx = 14 + i * 13 + row * 6.5;
      const cy = 49 - row * 11;
      painter
        .shape(cx - 7, cy - 7, cx + 7, cy + 7, PALE_WOOD, (x, y) => {
          const distance = Math.hypot(x - cx, y - cy);
          if (distance > 6.4) return NaN;
          if (distance > 5) return 0.16;
          return 0.62 - (Math.floor(distance * 1.4) % 2) * 0.16 + (x - cx) * 0.02;
        })
        .endPart(1);
    }
  }
  paintTimber(painter, 84, 36, 20, 20, WOOD, 0.46);
  painter.ellipse(94, 36, 10, 3.4, PALE_WOOD, 0, 0.06).endPart(1);
  painter
    .stroke(
      [
        [92, 34],
        [82, 12],
      ],
      1.4,
      1.3,
      PALE_WOOD,
      (_, side) => 0.5 + side * 0.2,
    )
    .endPart(1);
  painter.plate([88, 34, 99, 27, 101, 33, 96, 38], IRON, 2, 0.12).endPart(1);
});
/** Lò rèn của Đại Ngưu: lò gạch có ống khói, than đỏ, bễ da bên cạnh. */
export const drawForge = draw(136, 170, painter => {
  paintBlock(painter, 52, 2, 26, 74, CLAY, 0.4, 3, 0.2);
  for (let row = 0; row < 9; row++) {
    for (let i = 0; i < 3; i++) {
      paintBlock(
        painter,
        52 + i * 9 - (row % 2) * 4,
        4 + row * 8,
        9,
        8,
        CLAY,
        0.36 + hash2d(row, i) * 0.2,
        row + i,
        0.16,
      );
    }
  }
  paintBlock(painter, 46, 0, 38, 6, STONE, 0.6, 2);
  painter.endPart(1);
  // chụp lò loe xuống
  painter.plate([50, 74, 80, 74, 104, 112, 26, 112], CLAY, 5).endPart(2);
  for (let row = 0; row < 7; row++) {
    for (let i = 0; i < 9; i++) {
      const x = 22 + i * 10 - (row % 2) * 5;
      if (row > 0 && row < 5 && x > 38 && x < 84) continue;
      paintBlock(painter, x, 112 + row * 8, 10, 8, CLAY, 0.38 + hash2d(row + 20, i) * 0.2, row * 3 + i, 0.16);
    }
  }
  paintBlock(painter, 16, 108, 98, 7, STONE, 0.62, 6);
  painter.endPart(2);
  // miệng lò: than hồng, lửa liếm lên
  painter.shape(42, 118, 90, 152, EMBER, (x, y) => {
    const arch = Math.hypot((x - 66) / 23, Math.min(0, y - 134) / 15);
    if (arch > 1 || y > 151) return NaN;
    const flame = noise(x * 0.24, y * 0.16) * 0.5 + (y - 118) * 0.018;
    return arch > 0.9 ? 0.02 : flame;
  });
  painter.endPart(3, 0);
  for (let i = 0; i < 12; i++) {
    painter.ellipse(47 + i * 3.4, 150 - hash2d(i, 2) * 3, 3, 2.4, i % 3 ? IRON : EMBER, i).endPart(1, 0);
  }
  // bễ thổi
  paintTimber(painter, 104, 148, 30, 6, WOOD, 0.46);
  painter
    .cloth(
      (u, v) => [106 + v * 6 + u * (24 - v * 12), 148 - v * 24],
      (u, v) => 0.4 + Math.sin(v * 26) * 0.2 + u * 0.16,
      WOOD,
      24,
      24,
    )
    .endPart(1);
  paintTimber(painter, 108, 120, 22, 5, PALE_WOOD, 0.5);
  paintTimber(painter, 104, 154, 5, 16, WOOD, 0.44);
  paintTimber(painter, 128, 154, 5, 16, WOOD, 0.44);
});
/** Giá cắm binh khí tập luyện. */
export const drawWeaponRack = draw(96, 84, painter => {
  for (const x of [8, 82]) {
    paintTimber(painter, x, 20, 6, 64, WOOD, 0.46);
  }
  painter.endPart(1, 0);
  for (const [i, x] of [22, 36, 50, 64, 76].entries()) {
    painter.stroke(
      [
        [x, 82],
        [x + 3, 12],
      ],
      1.2,
      1.1,
      i % 2 ? PALE_WOOD : DARK_WOOD,
      (_, side) => 0.5 + side * 0.22,
    );
    painter.endPart(1);
    if (i % 2) {
      painter.plate([x, 14, x + 3, 0, x + 7, 14, x + 3, 19], IRON, 2, 0.14).endPart(1);
    } else {
      painter
        .stroke(
          [
            [x + 2, 34],
            [x + 3, 6],
          ],
          1.9,
          0.6,
          IRON,
          (_, side) => 0.6 + side * 0.26,
        )
        .endPart(1);
      paintBlock(painter, x - 2, 34, 10, 3, GOLD, 0.6);
      painter.endPart(1);
    }
  }
  paintTimber(painter, 4, 44, 88, 5, WOOD, 0.56);
  painter.endPart(2, 0);
  paintTimber(painter, 4, 70, 88, 5, WOOD, 0.5);
  painter.endPart(2, 0);
});
/** Cổng làng: hai cột gỗ, mái nhỏ, biển tên. */
export const drawVillageGate = draw(200, 216, painter => {
  for (const x of [30, 158]) {
    paintTimber(painter, x, 40, 12, 176, RED_CLOTH, 0.4);
    painter.endPart(1, 0);
    paintBlock(painter, x - 5, 198, 22, 18, STONE, 0.6, x);
    painter.endPart(1);
  }
  paintTimber(painter, 14, 58, 172, 9, WOOD, 0.5);
  painter.endPart(2, 0);
  paintTimber(painter, 22, 82, 156, 7, WOOD, 0.44);
  painter.endPart(2, 0);
  paintBlock(painter, 66, 62, 68, 26, DARK_WOOD, 0.4, 5, 0.1);
  painter.endPart(1);
  for (let word = 0; word < 3; word++) {
    for (let stroke = 0; stroke < 7; stroke++) {
      const x = 74 + word * 18;
      const isFlat = stroke < 4;
      const at = 66 + (isFlat ? stroke * 5 : 0);
      for (let i = 0; i < (isFlat ? 11 : 17); i++) {
        if (hash2d(stroke + word * 9, 3) < 0.22) continue;
        const [px, py] = isFlat ? [x + i, at] : [x + 1 + (stroke - 4) * 4, 66 + i];
        painter.dotPixel(px, py, toneColor(GOLD, 4));
      }
    }
  }
  const tiles = tones('#26405e', '#46698e', '#8fb8d2');
  painter.shape(0, 6, 200, 62, tiles, (x, y) => {
    const u = (x - 100) / 98;
    const t = (y - 22 + Math.abs(u) ** 5 * 16) / 34;
    if (t < 0 || t > 1 || Math.abs(u) > 0.5 + t * 0.5) return NaN;
    const column = ((u / (0.5 + t * 0.5) + 1) * 9) % 1;
    const row = (t * 3.6) % 1;
    const round = column < 0.62 ? 0.66 - (column / 0.62 - 0.7) ** 2 * 0.6 : 0.16;
    return (
      round +
      (row < 0.18 ? 0.14 : row > 0.84 ? -0.26 : 0) +
      (hash2d(Math.floor((u + 1) * 9), Math.floor(t * 3.6)) - 0.5) * 0.16
    );
  });
  painter.endPart(3);
  paintBlock(painter, 48, 14, 104, 10, tiles, 0.6, 3, 0.1);
  painter.endPart(2);
  for (const side of [-1, 1]) {
    painter
      .stroke(
        [
          [100 + side * 50, 20],
          [100 + side * 60, 12],
          [100 + side * 54, 4],
        ],
        4,
        1.2,
        tiles,
        (t, across) => 0.5 - across * side * 0.2 - t * 0.05,
      )
      .endPart(1);
  }
});
/** Chòi gỗ trẻ con trên ngọn cổ thụ, sàn nằm ở mép trên cùng của phần ván. */
export const TREEHOUSE = { w: 176, h: 74, deckY: 40 };
export const drawTreehouse = draw(TREEHOUSE.w, TREEHOUSE.h, painter => {
  const deck = TREEHOUSE.deckY;
  // chống chéo xuống thân cây
  for (const [from, to] of [
    [30, 74],
    [146, 102],
  ]) {
    painter
      .stroke(
        [
          [from, deck + 8],
          [to, deck + 33],
        ],
        2.6,
        2.2,
        WOOD,
        (_, side) => 0.42 + side * 0.2,
      )
      .endPart(1);
  }
  for (let i = 0; i < 11; i++) {
    paintTimber(painter, 8 + i * 15, deck, 14, 7, PALE_WOOD, 0.5 + hash2d(i, 1) * 0.12);
  }
  painter.endPart(1, 0);
  paintTimber(painter, 4, deck + 7, 168, 5, WOOD, 0.44);
  painter.endPart(2, 0);
  // lan can chỉ còn một bên, bên kia để leo
  for (const x of [10, 30, 50]) {
    paintTimber(painter, x, deck - 24, 4, 24, PALE_WOOD, 0.46);
  }
  painter
    .stroke(
      [
        [10, deck - 20],
        [32, deck - 22],
        [54, deck - 19],
      ],
      1.4,
      1.4,
      STRAW,
      () => 0.5,
    )
    .endPart(1);
  painter
    .stroke(
      [
        [10, deck - 10],
        [32, deck - 12],
        [54, deck - 9],
      ],
      1.1,
      1.1,
      STRAW,
      () => 0.42,
    )
    .endPart(1);
});
/** Còi trúc treo dưới chòi. */
export const drawBambooWhistle = draw(12, 34, painter => {
  painter
    .stroke(
      [
        [6, 0],
        [6, 14],
      ],
      0.5,
      0.5,
      RED_CLOTH,
      () => 0.5,
    )
    .endPart(1, 0);
  painter.stroke(
    [
      [6, 14],
      [6, 32],
    ],
    2.2,
    2,
    tones('#4a6a2c', '#8ab04c', '#dcee9c'),
    (t, side) => 0.5 + side * 0.26 - (Math.abs(t - 0.5) < 0.06 ? 0.3 : 0),
  );
});
export const drawHaystack = draw(92, 68, painter => {
  painter.shape(0, 0, 92, 68, STRAW, (x, y) => {
    const t = (67 - y) / 64;
    const half = 42 * Math.pow(Math.max(0, 1 - t), 0.56);
    if (t < 0 || Math.abs(x - 46) > half + (hash2d(y, 2) - 0.5) * 3) return NaN;
    const strand = noise(x * 0.5 + y * 0.12, y * 0.14);
    return 0.5 + (x - 46) * 0.006 + (strand - 0.5) * 0.5 - (t < 0.1 ? 0.16 : 0);
  });
  painter.endPart(1);
  painter.stroke(
    [
      [46, 8],
      [46, 0],
    ],
    1.4,
    1.2,
    WOOD,
    () => 0.5,
  );
});
/** Bức tường đất thấp đầu làng, chống đỡ đám trúc cạnh lối vào. */
export const drawMudWall = draw(150, 60, painter => {
  painter.shape(0, 0, 150, 60, PLASTER, (x, y) => {
    const top = 12 + noise(x * 0.06, 2) * 8;
    if (y < top) return NaN;
    return 0.5 - (y - top) * 0.004 + (noise(x * 0.1, y * 0.14) - 0.5) * 0.36 - (y > 52 ? 0.14 : 0);
  });
  painter.endPart(1);
  for (let i = 0; i < 11; i++) {
    const x = i * 14 - 2;
    painter
      .capsule(x, 12 + noise((x + 6) * 0.06, 2) * 8, 4, x + 14, 11 + noise((x + 14) * 0.06, 2) * 8, 4, CLAY)
      .endPart(1);
  }
});
/** Lều củi lợp ván phẳng, mái cao đúng một bậc nhảy ba ô. */
export const drawWoodshed = draw(108, 104, painter => {
  painter.shape(10, 14, 98, 103, DARK_WOOD, (_, y) => 0.12 + (y - 14) * 0.001).endPart(0, 0);
  for (let row = 0; row < 5; row++) {
    for (let i = 0; i < 6; i++) {
      const cx = 19 + i * 13.6 + (row % 2) * 4;
      const cy = 95 - row * 12;
      if (row === 4 && i > 2) continue;
      painter
        .shape(cx - 7, cy - 7, cx + 7, cy + 7, PALE_WOOD, (x, y) => {
          const distance = Math.hypot(x - cx, y - cy);
          if (distance > 6.6) return NaN;
          return distance > 5.2 ? 0.14 : 0.56 - (Math.floor(distance * 1.4) % 2) * 0.16 + (x - cx) * 0.02;
        })
        .endPart(1);
    }
  }
  for (const x of [6, 96]) {
    paintTimber(painter, x, 12, 7, 92, WOOD, 0.5);
    painter.endPart(2, 0);
  }
  for (let i = 0; i < 9; i++) {
    paintTimber(painter, i * 12, 8, 12, 6, PALE_WOOD, 0.5 + hash2d(i, 6) * 0.14);
  }
  painter.endPart(2, 0);
  paintTimber(painter, 2, 14, 104, 5, WOOD, 0.46);
  painter.endPart(2, 0);
});
