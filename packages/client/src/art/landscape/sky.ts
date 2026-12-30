/** Trời, mặt trời, mây. Kích thước trong file này tính bằng điểm ảnh, tức nửa đơn vị game. */
import { rgb, withAlpha } from '../drawing/colors';
import { noise, seededRandom, smooth } from '../drawing/math';
import { Painter } from '../drawing/painter';
import { tones } from '../drawing/tones';
import { ditherAt, paintPixels } from '../drawing/dither';

/** Bề ngang nhỏ thôi vì lặp lại được; bội của 4 cho khớp nhịp rải hạt. */
const SKY_WIDTH = 16;
const SKY_HEIGHT = 720;

/** Trời gồm vài dải màu từ đỉnh xuống chân trời, ranh giới rải hạt. */
export function drawGradientSky(colors: string[]) {
  const stops = colors.map(color => rgb(color));
  return paintPixels(SKY_WIDTH, SKY_HEIGHT, (px, py) => {
    const along = Math.min(0.999, py / SKY_HEIGHT) * (stops.length - 1);
    const index = Math.floor(along);
    const blend = smooth((along - index - 0.3) / 0.4);
    return stops[blend > ditherAt(px, py) ? index + 1 : index];
  });
}

/** Mặt trời có ba vòng quầng, quầng ngoài nhạt nhất. */
export function drawSunDisc(core: string, halo: string, radius = 29) {
  const size = radius * 6;
  const middle = size / 2;
  const rings = [
    { reach: radius * 2.9, alpha: 0.09 },
    { reach: radius * 2.1, alpha: 0.13 },
    { reach: radius * 1.5, alpha: 0.2 },
  ];
  const haloColor = rgb(halo);
  return paintPixels(size, size, (px, py) => {
    const distance = Math.hypot(px + 0.5 - middle, py + 0.5 - middle);
    if (distance < radius) return rgb(core);
    const alpha = rings.reduce((sum, ring) => sum + (distance < ring.reach ? ring.alpha : 0), 0);
    return alpha ? withAlpha(haloColor, alpha) : 0;
  });
}

/** Mây ghép từ nhiều cụm tròn, đáy phẳng ngả lam, đỉnh trắng ấm. */
export function drawPuffyCloud(
  width: number,
  height: number,
  seed: number,
  colors = ['#9dc3d8', '#dcecf0', '#ffffff'],
) {
  const random = seededRandom(seed);
  const painter = new Painter(width, height, 1);
  const ramp = tones(colors[0], colors[1], colors[2]);
  const puffs = Array.from({ length: 11 }, (_, i) => {
    const t = i / 10;
    const hump = Math.sin(t * Math.PI);
    return {
      x: 18 + t * (width - 36),
      y: height - 10 - hump * height * 0.42 * (0.6 + random() * 0.5),
      radius: 9 + hump * height * 0.26,
    };
  }).sort((a, b) => a.y - b.y);
  for (const { x: cx, y: cy, radius } of puffs) {
    const shade = (x: number, y: number) => {
      const isBelowBase = y > height - 7 - noise(x * 0.12, seed) * 5;
      if (isBelowBase || Math.hypot(x - cx, y - cy) > radius) return NaN;
      const facing = ((x - cx) * 0.3 - (y - cy) * 0.75) / radius;
      return 0.62 + facing * 0.42 - (y > height - 16 ? 0.16 : 0);
    };
    painter.shape(cx - radius - 1, cy - radius - 1, cx + radius + 1, height - 6, ramp, shade, 0).endPart(0, 0);
  }
  return painter.toCanvas();
}
