/** Hình nhỏ cho hạt, vầng sáng, dấu nhiệm vụ. */
import { hexWithAlpha } from '../drawing/colors';
import { PixelCanvas } from '../drawing/pixel-canvas';
import { paintAll, sprite } from '../drawing/sprite';

/** Đốm sáng tròn mờ dần ra mép. */
const glow = (size: number, color: string) => () => {
  const pixels = new PixelCanvas(size, size);
  const middle = size / 2;
  const gradient = pixels.context.createRadialGradient(middle, middle, 0, middle, middle, middle);
  gradient.addColorStop(0, hexWithAlpha(color, 1));
  gradient.addColorStop(0.35, hexWithAlpha(color, 0.45));
  gradient.addColorStop(1, hexWithAlpha(color, 0));
  pixels.context.fillStyle = gradient;
  pixels.context.fillRect(0, 0, size, size);
  return pixels.canvas;
};

const PARTICLE_SPRITES = {
  glow: glow(64, '#ffffff'),
  glowGold: glow(64, '#ffd070'),
  glowBlue: glow(64, '#70c0ff'),
  mote: sprite(
    9,
    9,
    pixels =>
      pixels
        .ellipse(4, 4, 4, 4, 'rgba(150,100,255,.35)')
        .ellipse(4, 4, 2, 2, '#c8a8ff')
        .rect(4, 3, 1, 3, '#ffffff')
        .rect(3, 4, 3, 1, '#ffffff'),
    false,
  ),
  spark: sprite(5, 5, pixels => pixels.rect(2, 0, 1, 5, '#ffffff').rect(0, 2, 5, 1, '#ffffff'), false),
  dot: sprite(3, 3, pixels => pixels.rect(0, 0, 3, 3, '#ffffff'), false),
  /** Cụm khói: khối tròn hai sắc, mép dưới tối hơn. */
  puff: sprite(
    13,
    12,
    pixels =>
      pixels
        .ellipse(6, 7, 5, 4, '#d8d8dc')
        .ellipse(4, 5, 3, 3, '#f0f0f2')
        .ellipse(8, 5, 4, 3, '#ffffff')
        .ellipse(6, 4, 3, 2, '#ffffff'),
    false,
  ),
  petal: sprite(5, 4, pixels => pixels.ellipse(2, 2, 2, 1, '#ffffff'), false),
  leaf: sprite(
    7,
    4,
    pixels => pixels.triangle(0, 2, 3, 0, 6, 2, '#ffffff').triangle(0, 2, 3, 3, 6, 2, '#ffffff'),
    false,
  ),
  questMark: sprite(12, 18, pixels =>
    pixels.rect(4, 1, 4, 10, '#ffd24a').rect(4, 1, 1, 10, '#fff4b0').rect(4, 13, 4, 4, '#ffd24a'),
  ),
  questDone: sprite(14, 18, pixels =>
    pixels
      .rect(3, 1, 8, 3, '#7dffb0')
      .rect(9, 3, 3, 5, '#7dffb0')
      .rect(6, 7, 4, 4, '#7dffb0')
      .rect(6, 13, 4, 4, '#7dffb0')
      .rect(2, 3, 3, 2, '#7dffb0'),
  ),
  guideArrow: sprite(16, 14, pixels =>
    pixels.triangle(1, 2, 14, 2, 8, 12, '#ffd24a').triangle(4, 3, 11, 3, 8, 8, '#fff4b0'),
  ),
  flightSword: sprite(48, 10, pixels =>
    pixels
      .rect(2, 4, 9, 2, '#6b4a2f')
      .rect(11, 1, 2, 8, '#ffd070')
      .rect(13, 3, 28, 4, '#bfe8ff')
      .rect(13, 4, 28, 1, '#ffffff')
      .triangle(41, 2, 41, 7, 47, 5, '#bfe8ff'),
  ),
  beam: () => {
    const pixels = new PixelCanvas(8, 128);
    const gradient = pixels.context.createLinearGradient(0, 0, 0, 128);
    gradient.addColorStop(0, 'rgba(255,255,255,0)');
    gradient.addColorStop(1, 'rgba(255,255,255,.9)');
    pixels.context.fillStyle = gradient;
    pixels.context.fillRect(0, 0, 8, 128);
    return pixels.canvas;
  },
  vignette: () => {
    const pixels = new PixelCanvas(256, 256);
    const gradient = pixels.context.createRadialGradient(128, 128, 26, 128, 128, 128);
    gradient.addColorStop(0, 'rgba(6,4,14,0)');
    gradient.addColorStop(0.55, 'rgba(8,5,20,.22)');
    gradient.addColorStop(1, 'rgba(8,5,20,.6)');
    pixels.context.fillStyle = gradient;
    pixels.context.fillRect(0, 0, 256, 256);
    return pixels.canvas;
  },
  /** Màn đêm: chỉ còn thấy vài bước quanh mình. */
  night: () => {
    const pixels = new PixelCanvas(512, 512);
    const gradient = pixels.context.createRadialGradient(256, 256, 30, 256, 256, 256);
    gradient.addColorStop(0, 'rgba(4,3,14,0)');
    gradient.addColorStop(0.12, 'rgba(4,3,14,.3)');
    gradient.addColorStop(0.3, 'rgba(4,3,14,.8)');
    gradient.addColorStop(0.5, 'rgba(4,3,14,.94)');
    gradient.addColorStop(1, 'rgba(4,3,14,.97)');
    pixels.context.fillStyle = gradient;
    pixels.context.fillRect(0, 0, 512, 512);
    return pixels.canvas;
  },
  shadow: () => {
    const pixels = new PixelCanvas(24, 7);
    pixels.ellipse(12, 3, 11, 3, 'rgba(12,8,24,.55)').ellipse(12, 3, 7, 2, 'rgba(12,8,24,.6)');
    return pixels.canvas;
  },
  sunRay: () => {
    const pixels = new PixelCanvas(64, 200);
    const across = pixels.context.createLinearGradient(0, 0, 64, 0);
    across.addColorStop(0, 'rgba(255,255,255,0)');
    across.addColorStop(0.5, 'rgba(255,255,255,.8)');
    across.addColorStop(1, 'rgba(255,255,255,0)');
    pixels.context.fillStyle = across;
    pixels.context.fillRect(0, 0, 64, 200);
    pixels.context.globalCompositeOperation = 'destination-in';
    const downward = pixels.context.createLinearGradient(0, 0, 0, 200);
    downward.addColorStop(0, '#fff');
    downward.addColorStop(1, 'rgba(255,255,255,0)');
    pixels.context.fillStyle = downward;
    pixels.context.fillRect(0, 0, 64, 200);
    return pixels.canvas;
  },
};

export type ParticleName = keyof typeof PARTICLE_SPRITES;
export const drawParticleSprites = () => paintAll(PARTICLE_SPRITES);
