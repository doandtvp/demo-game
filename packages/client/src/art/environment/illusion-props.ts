/** Đồ vật trong ảo cảnh của Tả Sứ: mỗi cảnh hai kiểu, một trong sáu món là chính hắn.
 * Chọn những món không có sẵn trong phần trang trí của cảnh đó. */
import type { PixelCanvas } from '../drawing/pixel-canvas';
import { sprite } from '../drawing/sprite';

/** Măng đá trong hang sói. */
function drawStalagmite(pixels: PixelCanvas) {
  for (const [x, height, half] of [
    [9, 22, 6],
    [28, 26, 7],
    [18, 44, 9],
  ]) {
    const top = 47 - height;
    pixels
      .triangle(x - half, 47, x + half, 47, x, top, '#40344c')
      .triangle(x - half, 47, x + 1, 47, x, top, '#6e5c7c')
      .triangle(x - half + 2, 47, x - 1, 47, x - 1, top + 5, '#9482a4');
    for (let ring = top + 10; ring < 46; ring += 8) {
      pixels.rect(x - 2, ring, 4, 1, '#544460');
    }
  }
  pixels.ellipse(18, 46, 15, 2, '#544460').rect(17, 6, 1, 4, '#cbbcd8');
}

/** Đống xương dưới sọ sói. */
function drawBonePile(pixels: PixelCanvas) {
  pixels
    .ellipse(19, 43, 17, 4, '#5e4e58')
    .line(5, 42, 24, 36, '#d8ccb0', 3)
    .line(33, 42, 14, 35, '#efe6cc', 3)
    .line(8, 36, 30, 33, '#b8aa90', 3);
  for (const [x, y] of [
    [5, 42],
    [33, 42],
    [8, 36],
    [30, 33],
  ]) {
    pixels.ellipse(x, y, 2, 2, '#fff8e4');
  }
  pixels
    .triangle(9, 15, 16, 14, 9, 5, '#d8ccb0')
    .triangle(29, 15, 22, 14, 29, 5, '#d8ccb0')
    .ellipse(19, 20, 11, 9, '#efe6cc')
    .ellipse(17, 17, 7, 5, '#fff8e4')
    .rect(14, 25, 11, 8, '#d8ccb0')
    .ellipse(14, 21, 3, 3, '#2a1c2a')
    .ellipse(24, 21, 3, 3, '#2a1c2a')
    .rect(18, 26, 3, 2, '#2a1c2a');
  for (let tooth = 0; tooth < 4; tooth++) {
    pixels.rect(14 + tooth * 3, 32, 2, 3, '#ffffff');
  }
}

/** Bia mộ kiếm: tấm đá khắc chữ, dây son buộc ngang, dưới chân có rêu sáng. */
function drawTombstone(pixels: PixelCanvas) {
  pixels
    .rect(5, 42, 28, 5, '#3c4a5e')
    .rect(5, 42, 28, 1, '#8c9cb4')
    .rect(10, 12, 18, 30, '#6c7c94')
    .ellipse(19, 12, 9, 7, '#6c7c94')
    .rect(10, 12, 4, 30, '#a8b8cc')
    .rect(25, 12, 3, 30, '#4c5a70')
    .ellipse(17, 9, 4, 3, '#a8b8cc');
  for (let stroke = 0; stroke < 4; stroke++) {
    pixels
      .rect(17, 14 + stroke * 7, 5, 1, '#26303e')
      .rect(19, 13 + stroke * 7, 1, 5, '#26303e')
      .rect(16 + (stroke % 2) * 4, 17 + stroke * 7, 2, 1, '#26303e');
  }
  pixels
    .rect(10, 32, 18, 2, '#c03c50')
    .line(24, 34, 27, 41, '#c03c50')
    .line(22, 34, 23, 40, '#8c2438')
    .ellipse(9, 41, 4, 2, '#4cb8a4')
    .ellipse(29, 42, 3, 2, '#4cb8a4');
}

/** Lư hương đồng ba chân, ba nén nhang còn cháy. */
function drawCenser(pixels: PixelCanvas) {
  for (const [x, top] of [
    [15, 7],
    [19, 3],
    [23, 8],
  ]) {
    pixels.rect(x, top, 1, 20 - top, '#b07848').rect(x, top, 1, 2, '#ff7a4a');
  }
  pixels
    .rect(9, 38, 4, 9, '#7c5420')
    .rect(26, 38, 4, 9, '#7c5420')
    .rect(18, 40, 4, 7, '#a8742c')
    .ellipse(19, 32, 14, 10, '#a8742c')
    .ellipse(15, 29, 7, 5, '#e0b050')
    .rect(6, 20, 27, 4, '#c08c38')
    .rect(6, 20, 27, 1, '#ffe08c')
    .rect(3, 15, 3, 12, '#a8742c')
    .rect(33, 15, 3, 12, '#a8742c')
    .rect(3, 15, 6, 2, '#e0b050')
    .rect(30, 15, 6, 2, '#e0b050')
    .ellipse(19, 33, 4, 4, '#5c3c18')
    .ellipse(19, 33, 2, 2, '#4cb8a4');
}

/** Cột đá gãy ở Cổ Chiến Trường. */
function drawBrokenPillar(pixels: PixelCanvas) {
  pixels
    .rect(6, 42, 26, 5, '#5c5048')
    .rect(6, 42, 26, 1, '#a4947e')
    .rect(10, 12, 18, 30, '#7c6e60')
    .rect(10, 12, 5, 30, '#b4a48c')
    .rect(24, 12, 4, 30, '#584c42')
    .triangle(10, 13, 20, 13, 13, 4, '#b4a48c')
    .triangle(18, 13, 28, 13, 26, 8, '#7c6e60')
    .line(17, 14, 21, 24, '#3c322c')
    .line(21, 24, 17, 33, '#3c322c')
    .rect(10, 36, 18, 2, '#584c42')
    .ellipse(33, 45, 4, 2, '#7c6e60')
    .ellipse(4, 45, 3, 2, '#94846e');
}

/** Đèn đá cũ, trong lòng còn đốm lửa ma. */
function drawStoneLantern(pixels: PixelCanvas) {
  pixels
    .rect(8, 43, 22, 4, '#544a46')
    .rect(15, 29, 8, 14, '#80746a')
    .rect(15, 29, 3, 14, '#b0a292')
    .rect(10, 26, 18, 3, '#6a5e56')
    .rect(11, 14, 16, 12, '#8c8074')
    .rect(11, 14, 4, 12, '#b8aa98')
    .rect(15, 16, 8, 8, '#2c1a24')
    .ellipse(19, 21, 2, 3, '#f05068')
    .rect(18, 20, 2, 2, '#ffd0c0')
    .triangle(4, 14, 34, 14, 19, 5, '#5c524c')
    .triangle(8, 12, 19, 12, 19, 6, '#8c8074')
    .ellipse(19, 4, 2, 3, '#80746a');
}

export const ILLUSION_PROPS = {
  illusion_stalagmite: sprite(38, 48, drawStalagmite),
  illusion_bones: sprite(38, 48, drawBonePile),
  illusion_tombstone: sprite(38, 48, drawTombstone),
  illusion_censer: sprite(38, 48, drawCenser),
  illusion_pillar: sprite(38, 48, drawBrokenPillar),
  illusion_lantern: sprite(38, 48, drawStoneLantern),
};
