import { darkenRamp, ramp, rgb } from '../drawing/colors';
import { cosTurn, hash2d, sinTurn } from '../drawing/math';
import { INK, WHITE } from '../drawing/palette';
import type { Raster } from '../drawing/raster';
import type { MobArt, MobPose } from './mob-art';
import { drawFeelers, drawMothWing } from './moth-kit';
import type { WingLook } from './moth-kit';

const FUR = ramp('#7d9c92', '#c8e6d4', '#ffffff');
const WINGS: WingLook = {
  fore: ramp('#1d5862', '#35988e', '#8ceccc'),
  hind: ramp('#23486c', '#4486a4', '#94dce4'),
  spot: ramp('#c8883c', '#ffdc78', '#fffde8'),
  vein: rgb('#d4ffc4'),
};
const FAR_WINGS: WingLook = {
  ...WINGS,
  fore: darkenRamp(WINGS.fore),
  hind: darkenRamp(WINGS.hind),
  vein: rgb('#7cc4a8'),
};
const POWDER = [rgb('#f4ffd0'), rgb('#a4f8c4')];

/** Dạ Quang Điệp: bướm đêm to bằng con ngỗng, cánh dạ quang, giũ ra phấn làm nặng chân. */
export const daQuangDiep: MobArt = {
  w: 76,
  h: 74,
  below: 10,
  walkDuration: 0.52,
  flies: true,
  dissolveColor: '#b4ffc8',
  draw(raster, pose, centerX, groundY) {
    const isShaking = pose.wind > 0 || pose.act > 0;
    const open = pose.wind
      ? 0.86 + sinTurn(pose.time * 6) * 0.14
      : pose.act
        ? 0.7 - pose.act * 1.3 + sinTurn(pose.time * 3) * 0.1
        : cosTurn(pose.stride) * 0.9;
    const x = centerX + pose.act * 2 - pose.hurt * 4;
    const y = groundY - 15 - (isShaking ? pose.wind * 3 : cosTurn(pose.stride + 0.2) * 1.8);
    drawMothWing(raster, x + 4, y - 3, open * 0.94, 23, FAR_WINGS);
    drawBody(raster, x, y, pose);
    drawMothWing(raster, x, y - 2, open, 25, WINGS);
    if (isShaking) {
      drawPowder(raster, x - 6, y, pose);
    }
  },
};

function drawBody(raster: Raster, x: number, y: number, { hurt, breath }: MobPose) {
  // bụng khoanh sọc chúc xuống
  raster.beginPart().capsule(x - 2, y, 4, x - 13, y + 6 + breath * 0.5, 2.2, FUR);
  for (const ring of [4, 7, 10]) {
    raster.line(x - 1 - ring, y - 2 + ring * 0.5, x - 2 - ring, y + 4 + ring * 0.4, FUR[0]);
  }
  for (const leg of [0, 3, 6]) {
    raster
      .line(x + leg - 1, y + 3, x + leg - 3, y + 8, rgb('#4c6a68'))
      .line(x + leg - 3, y + 8, x + leg - 1, y + 10, rgb('#4c6a68'));
  }
  raster.beginPart().ellipse(x + 3, y - 0.6, 5.4, 4.8, FUR);
  raster.beginPart().ellipse(x + 9, y - 2.6, 3.8, 3.6, FUR);
  drawFeelers(raster, x + 10, y - 5, 10, 0, rgb('#e8ffd8'));
  raster.beginPart().ellipse(x + 10.6, y - 2.4, 2, 2.2, [INK, rgb('#2a1c3c'), rgb('#6a4c8c')]);
  if (hurt > 0.4) {
    raster.line(x + 9.4, y - 3.4, x + 12, y - 1.4, WHITE);
  } else {
    raster.dot(x + 11, y - 3.4, WHITE);
  }
}

function drawPowder(raster: Raster, x: number, y: number, { time }: MobPose) {
  for (let grain = 0; grain < 13; grain++) {
    const fall = (time * 1.7 + hash2d(grain, 1)) % 1;
    const size = grain % 3 ? 1 : 2;
    raster.box(x - 18 + hash2d(grain, 2) * 36, y + 2 + fall * 24, size, size, POWDER[grain % 2]);
  }
}
