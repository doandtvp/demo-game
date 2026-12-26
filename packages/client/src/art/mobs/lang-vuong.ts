import { ramp, rgb } from '../drawing/colors';
import type { MobArt } from './mob-art';
import { drawWolf } from './wolf-body';

export const langVuong: MobArt = {
  w: 148,
  h: 100,
  walkDuration: 0.72,
  hasHowl: true,
  dissolveColor: '#ff5068',
  draw: (raster, pose, centerX, groundY) => {
    drawWolf(
      raster,
      pose,
      centerX - 6,
      groundY,
      2,
      ramp('#2c2848', '#4a4472', '#7a74a8'),
      ramp('#1a172e', '#302b50', '#4a4472'),
      ramp('#625c8e', '#958eC0', '#c4bee4'),
      rgb(pose.wind || pose.act || pose.howl ? '#ffe070' : '#ff4058'),
    );
  },
};
