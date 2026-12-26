import { ramp, rgb } from '../drawing/colors';
import type { MobArt } from './mob-art';
import { drawWolf } from './wolf-body';

export const hacLang: MobArt = {
  w: 76,
  h: 48,
  walkDuration: 0.46,
  rushDuration: 0.3,
  gallops: true,
  draw: (raster, pose, centerX, groundY) =>
    drawWolf(
      raster,
      pose,
      centerX - 2,
      groundY,
      1,
      ramp('#34315a', '#565284', '#8580b4'),
      ramp('#242142', '#3a3762', '#565284'),
      ramp('#7672a4', '#aaa6d0', '#d4d0ec'),
      rgb('#ffd050'),
    ),
};
