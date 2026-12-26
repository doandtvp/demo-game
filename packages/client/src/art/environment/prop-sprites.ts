/** Đồ vật tương tác và vật rơi. */
import { paintAll, sprite } from '../drawing/sprite';

/** Tên có đuôi _done là hình sau khi đã hái, mở hay phá. */
const PROP_SPRITES = {
  herb: sprite(20, 18, pixels =>
    pixels
      .line(10, 16, 10, 8, '#4f8a46', 2)
      .triangle(9, 13, 2, 8, 8, 10, '#6fd05a')
      .triangle(11, 13, 18, 8, 12, 10, '#6fd05a')
      .ellipse(10, 6, 3, 3, '#9fe8ff')
      .pixel(10, 5, '#ffffff'),
  ),
  herb_done: sprite(20, 18, pixels => pixels.line(10, 16, 10, 13, '#4f8a46', 2)),
  bell: sprite(18, 26, pixels =>
    pixels
      .rect(8, 0, 1, 8, '#e8e0c8')
      .ellipse(9, 12, 5, 5, '#e0b24a')
      .rect(4, 13, 11, 3, '#c08c30')
      .rect(7, 9, 2, 3, '#fff0b0')
      .rect(9, 16, 1, 5, '#c8493f')
      .rect(7, 20, 5, 5, '#f4ead2'),
  ),
  lamp: sprite(22, 36, pixels =>
    pixels
      .rect(9, 20, 4, 12, '#5a5478')
      .rect(5, 31, 12, 3, '#7a72a8')
      .rect(5, 8, 12, 12, '#3a3558')
      .rect(7, 10, 8, 8, '#221e36')
      .triangle(3, 8, 19, 8, 11, 1, '#7a72a8'),
  ),
  lamp_on: sprite(22, 36, pixels =>
    pixels
      .rect(9, 20, 4, 12, '#5a5478')
      .rect(5, 31, 12, 3, '#7a72a8')
      .rect(5, 8, 12, 12, '#6a5a48')
      .rect(7, 10, 8, 8, '#ffd070')
      .rect(9, 11, 4, 6, '#fff8d8')
      .triangle(3, 8, 19, 8, 11, 1, '#b8a0e8'),
  ),
  stele: sprite(28, 38, pixels => {
    pixels
      .rect(5, 6, 18, 28, '#8a929c')
      .ellipse(14, 7, 8, 5, '#8a929c')
      .rect(5, 8, 3, 26, '#aab2bc')
      .rect(2, 33, 24, 4, '#6a727c');
    for (let k = 0; k < 4; k++) {
      pixels.rect(11, 10 + k * 5, 2, 3, '#4a525c').rect(16, 10 + k * 5, 2, 3, '#4a525c');
    }
    pixels.ellipse(7, 31, 3, 2, '#6f9a58');
  }),
  stele_ma: sprite(28, 38, pixels => {
    pixels.rect(5, 6, 18, 28, '#3a2a34').ellipse(14, 7, 8, 5, '#3a2a34').rect(2, 33, 24, 4, '#2a1c26');
    pixels
      .line(9, 12, 18, 16, '#ff4058')
      .line(18, 16, 10, 21, '#ff4058')
      .line(10, 21, 18, 27, '#ff4058')
      .ellipse(14, 9, 2, 2, '#ff9aa8');
  }),
  chest: sprite(26, 20, pixels =>
    pixels
      .rect(3, 8, 20, 10, '#8a5a34')
      .rect(3, 8, 20, 1, '#b98050')
      .rect(3, 3, 20, 6, '#a06a3e')
      .rect(5, 2, 16, 2, '#b98050')
      .rect(3, 8, 20, 2, '#e0b24a')
      .rect(11, 7, 4, 5, '#ffd870')
      .rect(3, 3, 2, 15, '#c08c30')
      .rect(21, 3, 2, 15, '#c08c30'),
  ),
  chest_done: sprite(26, 20, pixels =>
    pixels
      .rect(3, 10, 20, 8, '#6a4a30')
      .rect(3, 1, 20, 5, '#7a5638')
      .rect(5, 7, 16, 3, '#2a1c14')
      .rect(3, 10, 20, 1, '#9a7a3a'),
  ),
  board: sprite(40, 40, pixels => {
    pixels
      .rect(5, 8, 3, 30, '#6b4a2f')
      .rect(32, 8, 3, 30, '#6b4a2f')
      .rect(3, 10, 34, 20, '#8a6240')
      .rect(3, 10, 34, 2, '#b98a58')
      .triangle(1, 9, 39, 9, 20, 1, '#5f4231')
      .rect(7, 14, 9, 12, '#f4ead2')
      .rect(18, 13, 8, 10, '#ecdcb4')
      .rect(28, 15, 7, 11, '#f4ead2');
    for (let k = 0; k < 3; k++) {
      pixels.rect(9, 16 + k * 3, 5, 1, '#8a7050').rect(20, 15 + k * 3, 4, 1, '#8a7050');
    }
    pixels.rect(30, 18, 3, 3, '#c8493f').rect(11, 13, 1, 2, '#c8493f');
  }),
  cocoon: sprite(30, 40, pixels => {
    pixels
      .line(15, 0, 15, 8, '#e8dce0', 1)
      .line(4, 0, 12, 10, '#c8b8c0')
      .line(26, 0, 18, 10, '#c8b8c0')
      .ellipse(15, 22, 10, 15, '#b8a0a8')
      .ellipse(14, 20, 8, 12, '#e4d4d8')
      .ellipse(12, 16, 4, 6, '#ffffff');
    for (let k = 0; k < 6; k++) {
      pixels.line(6, 12 + k * 4, 24, 9 + k * 4, k % 2 ? '#a83848' : '#c8b0b8');
    }
    pixels.ellipse(17, 25, 3, 4, '#c8283c').ellipse(17, 24, 1, 2, '#ff8a90').rect(14, 37, 2, 3, '#c8283c');
  }),
  cocoon_done: sprite(30, 40, pixels => {
    pixels
      .line(15, 0, 15, 8, '#e8dce0', 1)
      .ellipse(15, 14, 7, 6, '#b8a0a8')
      .triangle(8, 14, 22, 14, 11, 26, '#c8b4bc')
      .triangle(12, 14, 22, 14, 20, 30, '#a08890')
      .ellipse(15, 15, 4, 3, '#3a2028');
  }),
  altar: sprite(64, 46, pixels => {
    pixels
      .rect(4, 38, 56, 7, '#7a72a0')
      .rect(10, 32, 44, 6, '#948cb8')
      .rect(18, 27, 28, 5, '#b4acd4')
      .rect(4, 38, 56, 1, '#b4acd4');
    for (const x of [8, 52]) {
      pixels
        .rect(x, 10, 5, 28, '#8a82b0')
        .rect(x - 1, 8, 7, 3, '#c8c0e4')
        .ellipse(x + 2, 5, 2, 3, '#a8e8ff');
    }
    pixels.ellipse(32, 20, 6, 6, '#6ad0ff').ellipse(32, 20, 3, 3, '#ffffff');
  }),
  jade: sprite(16, 18, pixels =>
    pixels.triangle(3, 8, 8, 1, 12, 7, '#58e6d8').triangle(3, 8, 12, 7, 9, 16, '#2faea4').line(7, 4, 6, 9, '#e8fffc'),
  ),
  ring: sprite(
    44,
    44,
    pixels => {
      for (let a = 0; a < 64; a++) {
        const k = (a / 64) * 6.283;
        pixels
          .rect(22 + Math.cos(k) * 18, 22 + Math.sin(k) * 18, 3, 3, a % 8 < 4 ? '#ffe6a0' : '#8ae0ff')
          .pixel(22 + Math.cos(k) * 14, 22 + Math.sin(k) * 14, '#ffffff');
      }
    },
    false,
  ),
  ring_done: sprite(
    44,
    44,
    pixels => {
      for (let a = 0; a < 40; a++) {
        const k = (a / 40) * 6.283;
        pixels.pixel(22 + Math.cos(k) * 18, 22 + Math.sin(k) * 18, 'rgba(255,255,255,.35)');
      }
    },
    false,
  ),
  gold: sprite(10, 10, pixels =>
    pixels.ellipse(5, 5, 3, 3, '#ffc840').rect(4, 4, 3, 3, '#b87820').pixel(5, 5, '#ffe890').pixel(3, 3, '#fff4c0'),
  ),
  stone: sprite(12, 12, pixels =>
    pixels.triangle(2, 6, 6, 1, 10, 6, '#7ad8ff').triangle(2, 6, 10, 6, 6, 11, '#3a90d8').pixel(5, 4, '#ffffff'),
  ),
  hp: sprite(12, 13, pixels =>
    pixels.rect(4, 1, 4, 3, '#c89a60').ellipse(6, 8, 4, 4, '#ff5a5a').pixel(4, 6, '#ffd0d0'),
  ),
  mp: sprite(12, 13, pixels =>
    pixels.rect(4, 1, 4, 3, '#c89a60').ellipse(6, 8, 4, 4, '#4a90ff').pixel(4, 6, '#d0e4ff'),
  ),
  item: sprite(14, 12, pixels =>
    pixels.ellipse(7, 7, 5, 4, '#b98a58').rect(5, 1, 4, 3, '#8a6240').rect(4, 4, 6, 1, '#c8493f'),
  ),
};

export type PropSpriteName = keyof typeof PROP_SPRITES;
export const drawPropSprites = () => paintAll(PROP_SPRITES);
