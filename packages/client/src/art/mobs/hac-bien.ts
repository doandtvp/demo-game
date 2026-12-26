import { darkenRamp, ramp, rgb } from '../drawing/colors';
import { cosTurn, lerp, sinTurn } from '../drawing/math';
import { GOLD, WHITE } from '../drawing/palette';
import type { MobArt } from './mob-art';
import { drawTail } from './mob-parts';

export const hacBien: MobArt = {
  w: 72,
  h: 56,
  walkDuration: 0.42,
  flies: true,
  draw: (raster, pose, centerX, groundY) => {
    const isLeader = pose.isLeader;
    const bd = isLeader ? ramp('#2a1826', '#4c2c40', '#7c4c62') : ramp('#3a2e60', '#5c4a90', '#8a76bc');
    const mb = isLeader ? ramp('#5c0e24', '#a01e38', '#e04c5c') : ramp('#33285a', '#4c3d7c', '#6e5ca4');
    const bn = isLeader ? rgb('#e0b860') : rgb('#a08ccc');
    const fl = pose.wind ? -0.85 + sinTurn(pose.time * 3) * 0.12 : pose.act ? 0.55 : cosTurn(pose.stride);
    const y =
      groundY - 14 - cosTurn(pose.stride + 0.08) * (pose.wind || pose.act ? 0 : 1.6) - pose.wind * 2 + pose.hurt * 2;
    const x = centerX;
    for (const d of [-1, 1]) {
      const sh: [number, number] = [x + d * 3.5, y - 2];
      const el: [number, number] = [x + d * 11, y - 5 + fl * 6 - 2];
      const tip: [number, number] = [x + d * (22 - Math.abs(fl) * 3), y - 1 + fl * 13];
      const t2: [number, number] = [x + d * 15, y + 6 + fl * 7];
      const t3: [number, number] = [x + d * 8, y + 7 + fl * 2.4];
      const ramp = d < 0 ? darkenRamp(mb, 0.86) : mb;
      raster
        .beginPart()
        .polygon(
          [
            ...sh,
            ...el,
            ...tip,
            lerp(tip[0], t2[0], 0.6),
            lerp(tip[1], t2[1], 0.6) - 2.4,
            ...t2,
            lerp(t2[0], t3[0], 0.5),
            lerp(t2[1], t3[1], 0.5) - 2,
            ...t3,
            x + d * 3,
            y + 4,
          ],
          ramp,
          0.6,
        );
      raster
        .line(...sh, ...el, bn)
        .line(...el, ...tip, bn)
        .line(...el, ...t2, mb[2])
        .line(...el, ...t3, mb[2])
        .dot(el[0], el[1] - 1, WHITE);
      if (isLeader) {
        raster.beginPart().polygon([el[0] - 1.4, el[1], el[0] + 1.4, el[1], el[0] + d * 2, el[1] - 7], GOLD, 0.5);
        raster
          .beginPart()
          .polygon([tip[0] - d * 1, tip[1] - 1, tip[0] - d * 1, tip[1] + 1.4, tip[0] + d * 5, tip[1] + 2], GOLD, 0.5);
        raster.line(
          lerp(el[0], tip[0], 0.4),
          lerp(el[1], tip[1], 0.4) + 3,
          lerp(el[0], tip[0], 0.6),
          lerp(el[1], tip[1], 0.6) + 5,
          rgb('#ff8a90'),
        );
        raster
          .dot(lerp(el[0], t2[0], 0.6) + d * 2, lerp(el[1], t2[1], 0.6), rgb('#ffd070'))
          .dot(lerp(el[0], t2[0], 0.6) + d * 3, lerp(el[1], t2[1], 0.6) + 1, rgb('#ffd070'));
      }
    }
    if (isLeader) {
      drawTail(raster, x, y + 5, 1.7, 6, 2.2, 1.3, 0.5, bd, i => sinTurn(pose.time + i * 0.14) * 0.3);
    }
    raster
      .beginPart()
      .ellipse(x, y + 1, 5.4, 6.2, bd)
      .ellipse(x, y + 3.4, 3.4, 3.2, ramp('#6e5ca4', '#947fc4', '#b8a6de'));
    for (const d of [-1, 1]) {
      raster
        .beginPart()
        .polygon([x + d * 1, y - 3.4, x + d * 5, y - 2, x + d * (4.6 + pose.breath * 0.3), y - 9.5 + pose.act * 2], bd)
        .line(x + d * 3.4, y - 4, x + d * 4, y - 7, rgb('#d08aa8'));
      raster.line(x + d * 2, y + 7, x + d * 2.4, y + 9 + pose.act * 2, bn);
    }
    if (isLeader) {
      // cổ lông trắng, sừng và vương miện
      raster.beginPart();
      for (let k = 0; k < 7; k++) {
        const a = 0.25 + k * 0.44;
        raster.polygon(
          [
            x + Math.cos(a) * 3.4 - 1.4,
            y + 2.4 + Math.sin(a) * 1.4,
            x + Math.cos(a) * 3.4 + 1.4,
            y + 2.4 + Math.sin(a) * 1.4,
            x + Math.cos(a) * 7.6,
            y + 3.4 + Math.sin(a) * 4.6,
          ],
          ramp('#a89ab0', '#e4d8e8', '#ffffff'),
          0.7,
        );
      }
      raster.beginPart().ellipse(x, y + 4.6, 1.7, 1.9, ramp('#a01028', '#ff4a5e', '#ffd8d8'));
      raster
        .beginPart()
        .polygon(
          [
            x - 4.4,
            y - 3.4,
            x - 5.4,
            y - 8,
            x - 2.2,
            y - 5.6,
            x,
            y - 10.4,
            x + 2.2,
            y - 5.6,
            x + 5.4,
            y - 8,
            x + 4.4,
            y - 3.4,
          ],
          GOLD,
          0.8,
        )
        .dot(x, y - 5, rgb('#ff4050'));
    }
    const e = rgb(pose.wind || pose.act ? '#ffd040' : '#ff5a78');
    raster
      .box(x - 3, y - 1.4, 2, 2, e)
      .box(x + 2, y - 1.4, 2, 2, e)
      .dot(x - 3, y - 1.4, WHITE)
      .dot(x + 2, y - 1.4, WHITE);
    if (pose.wind || pose.act) {
      raster
        .box(x - 1, y + 2, 3, 2 + pose.act, rgb('#7a1c38'))
        .dot(x - 1, y + 2, WHITE)
        .dot(x + 1, y + 2, WHITE);
    } else {
      raster.dot(x - 1, y + 2.4, WHITE).dot(x + 1, y + 2.4, WHITE);
    }
  },
};
