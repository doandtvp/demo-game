import { ramp, rgb } from '../drawing/colors';
import { INK } from '../drawing/palette';
import type { MobArt } from './mob-art';

export const mocNhan: MobArt = {
  w: 52,
  h: 48,
  walkDuration: 1,
  wobbles: true,
  draw: (raster, pose, centerX, groundY) => {
    const tilt = pose.hurt ? Math.sin(pose.hurt * 11) * (1 - pose.hurt) * 0.42 : pose.breath * 0.012;
    const wood = ramp('#7d5836', '#b58654', '#dcb27c');
    const darkWood = ramp('#4c3422', '#7a5638', '#a07a50');
    const bodyPoint = (x: number, y: number): [number, number] => [
      centerX + x * Math.cos(tilt) - y * Math.sin(tilt),
      groundY + x * Math.sin(tilt) + y * Math.cos(tilt),
    ];
    raster
      .beginPart()
      .capsule(centerX - 8, groundY - 1, 1.6, centerX + 8, groundY - 1, 1.6, darkWood)
      .capsule(centerX, groundY - 2, 1.8, ...bodyPoint(0, -14), 1.8, darkWood);
    raster.beginPart().capsule(...bodyPoint(-13, -20), 1.6, ...bodyPoint(13, -20), 1.6, darkWood);
    for (const x of [-13, 13]) {
      raster.beginPart().ellipse(...bodyPoint(x, -20), 2.6, 2.6, wood);
    }
    raster.beginPart().ellipse(...bodyPoint(0, -17), 6.6, 8.4, wood);
    for (const y of [-21, -17, -13]) {
      raster.line(...bodyPoint(-5, y), ...bodyPoint(5, y), darkWood[1]);
    }
    raster.line(...bodyPoint(-3, -23), ...bodyPoint(4, -11), rgb('#d8c8a0'), 1);
    raster
      .beginPart()
      .capsule(...bodyPoint(-4, -26), 1.4, ...bodyPoint(4, -26), 1.4, ramp('#8f2f2c', '#cf4a40', '#f0806c'));
    raster.line(
      ...bodyPoint(-4, -26),
      bodyPoint(-4, -26)[0] - 6,
      bodyPoint(-4, -26)[1] + 4 + pose.breath,
      rgb('#cf4a40'),
      1,
    );
    raster.beginPart().ellipse(...bodyPoint(0, -32), 6, 5.8, wood);
    raster
      .line(...bodyPoint(-3, -33), ...bodyPoint(-1, -31), INK)
      .line(...bodyPoint(-1, -33), ...bodyPoint(-3, -31), INK)
      .line(...bodyPoint(2, -33), ...bodyPoint(4, -31), INK)
      .line(...bodyPoint(4, -33), ...bodyPoint(2, -31), INK)
      .line(...bodyPoint(-1, -29), ...bodyPoint(2, -29), INK);
  },
};
