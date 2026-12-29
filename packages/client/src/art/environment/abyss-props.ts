/** Đồ vật ở Trầm Thiên Cung và trong ký ức: vỏ sò hứng lệ, miệng lửa, Sò Thần, mảnh trời rơi, đứa trẻ phát sáng. */
import { mixHex } from '../drawing/colors';
import type { PixelCanvas } from '../drawing/pixel-canvas';
import { sprite } from '../drawing/sprite';

/** Vỏ sò mở ngửa trên mỏm đá; hứng được lệ thì giữa lòng có viên ngọc sáng. */
function drawShell(pixels: PixelCanvas, hasPearl: boolean) {
  pixels.ellipse(20, 31, 14, 4, '#4a5a78').ellipse(19, 30, 12, 3, '#6c7e9c');
  for (let rib = -4; rib <= 4; rib++) {
    const tipX = 20 + rib * 4.4;
    const tipY = 6 + Math.abs(rib) * 1.7;
    pixels
      .triangle(20 + rib * 1.4 - 2, 27, 20 + rib * 1.4 + 2, 27, tipX, tipY, rib % 2 ? '#e8a4b8' : '#c87c98')
      .line(20 + rib * 1.2, 26, tipX, tipY + 2, rib % 2 ? '#ffe0e4' : '#f0b8c4')
      .rect(tipX - 2, tipY, 4, 3, '#fff0ec');
  }
  pixels.ellipse(20, 27, 13, 4, '#a4607c').ellipse(20, 26, 11, 3, hasPearl ? '#fff0f8' : '#5c3a58');
  if (hasPearl) {
    pixels.ellipse(20, 22, 6, 6, '#8ad4f0').ellipse(20, 21, 5, 5, '#d8f6ff').ellipse(18, 19, 2, 2, '#ffffff');
  }
}

/** Miệng lửa ngầm: ống khói đá đen, lửa xanh ở gốc và vàng ở ngọn vì cháy dưới nước. */
function drawVent(pixels: PixelCanvas) {
  for (const [x, height, half] of [
    [12, 20, 9],
    [40, 24, 10],
    [26, 34, 13],
  ]) {
    pixels
      .triangle(x - half, 57, x + half, 57, x, 57 - height * 1.5, '#2c3040')
      .triangle(x - half + 2, 57, x, 57, x - 1, 57 - height * 1.4, '#4c5268')
      .rect(x - 4, 57 - height, 8, 3, '#666e88');
  }
  pixels
    .line(20, 54, 25, 38, '#ff7a30')
    .line(30, 55, 28, 42, '#ffb050')
    .triangle(18, 24, 34, 24, 26, 2, '#3c8ce0')
    .triangle(20, 24, 32, 24, 27, 5, '#ff8c38')
    .triangle(22, 24, 30, 24, 26, 10, '#ffd870')
    .ellipse(26, 23, 3, 2, '#fffbe0');
}

/** Sò Thần: to bằng gian nhà, hé miệng một khe, trong khe có ánh sáng đổi màu. */
function drawGiantClam(pixels: PixelCanvas) {
  const [dark, body, light] = ['#3c4a78', '#7484b0', '#c4d4ec'];
  for (let x = 4; x < 116; x++) {
    const share = (x - 60) / 56;
    const arch = Math.sqrt(Math.max(0, 1 - share * share));
    const ridge = Math.abs(Math.sin(x * 0.28));
    const lip = Math.sin(x * 0.28) * 4;
    const color = mixHex(mixHex(dark, body, ridge), light, Math.max(0, ridge - 0.7) * 2);
    pixels
      .rect(x, 46 - arch * 40 + lip * 0.3, 1, arch * 40 - 6, color)
      .rect(x, 52 + lip * 0.4, 1, arch * 20 + 4, mixHex(color, '#141c3c', 0.24))
      .rect(x, 40 + lip * 0.5, 1, 13, '#221c48')
      .rect(x, 43 + lip * 0.5, 1, 7, ['#8af0e8', '#f4b8e8', '#fff0c0'][Math.floor(x / 9) % 3])
      .rect(x, 45 + lip * 0.5, 1, 3, '#ffffff');
  }
  for (const [x, y] of [
    [24, 26],
    [48, 12],
    [82, 16],
    [98, 34],
    [36, 62],
    [78, 66],
  ]) {
    pixels.ellipse(x, y, 4, 2, '#4fa884').pixel(x + 1, y - 1, '#a4ecb0');
  }
}

/** Mảnh trời dựng đứng như tấm gương, bên trong vẫn là ban ngày; có bóng một người đứng quay lưng. */
function drawSkyShard(pixels: PixelCanvas) {
  const edgeAt = (y: number) => {
    const share = y / 104;
    return { left: 22 - share * 12 + (y % 23 < 9 ? 3 : 0), right: 46 + share * 14 - (y % 31 < 12 ? 4 : 0) };
  };
  for (let y = 3; y < 104; y++) {
    const { left, right } = edgeAt(y);
    pixels
      .rect(left, y, right - left, 1, mixHex('#2f7cd0', '#d8f2f8', y / 104))
      .rect(left, y, 2, 1, '#ffffff')
      .rect(right - 2, y, 2, 1, '#7ab4e0');
  }
  for (const [x, y, size] of [
    [30, 22, 7],
    [42, 44, 8],
    [24, 66, 7],
    [44, 84, 9],
  ]) {
    pixels.ellipse(x, y, size, 2, '#eefaff').ellipse(x + 2, y - 2, size * 0.5, 2, '#ffffff');
  }
  // người trong gương: áo giáp cũ, tóc buộc cao
  pixels
    .ellipse(35, 57, 3, 4, '#5474a8')
    .rect(34, 50, 2, 4, '#5474a8')
    .triangle(27, 92, 43, 92, 35, 58, '#5474a8')
    .rect(29, 62, 12, 4, '#6c8cbc')
    .line(41, 60, 43, 84, '#4a689c');
  pixels.triangle(6, 105, 18, 105, 11, 94, '#8ec4e8').triangle(52, 105, 64, 105, 60, 90, '#8ec4e8');
}

/** Đứa trẻ quấn tã nằm trong vạt lúa rạp, hai bàn tay sáng như đèn. */
function drawGlowingChild(pixels: PixelCanvas) {
  for (let k = 0; k < 12; k++) {
    pixels.line(24, 25, 4 + k * 3.7, 22 - Math.abs(k - 5.5) * 0.5, k % 2 ? '#a8c088' : '#6c9c78');
  }
  pixels
    .ellipse(24, 20, 11, 5, '#8a7ca0')
    .ellipse(24, 19, 10, 4, '#d4c8dc')
    .line(18, 16, 30, 22, '#a898b8')
    .ellipse(14, 17, 4, 4, '#f4cfb0')
    .rect(11, 14, 6, 2, '#3a2c3c')
    .pixel(13, 18, '#4a3038')
    .pixel(16, 18, '#4a3038')
    .ellipse(23, 12, 3, 3, '#ffe88c')
    .ellipse(30, 13, 3, 3, '#ffe88c')
    .pixel(23, 12, '#ffffff')
    .pixel(30, 13, '#ffffff');
}

export const ABYSS_PROPS = {
  shell: sprite(40, 36, pixels => drawShell(pixels, false)),
  shell_on: sprite(40, 36, pixels => drawShell(pixels, true)),
  vent: sprite(52, 58, drawVent),
  giant_clam: sprite(120, 80, drawGiantClam),
  sky_shard: sprite(70, 106, drawSkyShard),
  glowing_child: sprite(48, 27, drawGlowingChild),
};
