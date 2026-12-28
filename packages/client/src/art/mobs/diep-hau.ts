import { darkenRamp, ramp, rgb } from '../drawing/colors';
import { cosTurn, lerp, sinTurn, smooth } from '../drawing/math';
import { GOLD, INK, WHITE } from '../drawing/palette';
import type { Raster } from '../drawing/raster';
import type { MobArt, MobPose } from './mob-art';
import { drawTail } from './mob-parts';
import { drawFeelers, drawMothWing } from './moth-kit';
import type { WingLook } from './moth-kit';

const FUR = ramp('#8c7ca4', '#dcccec', '#ffffff');
const SILK = ramp('#3c8c84', '#7cd8bc', '#d8fff0');
const WINGS: WingLook = {
  fore: ramp('#3c2470', '#7048b4', '#c090f0'),
  hind: ramp('#1c5474', '#38a0a8', '#98f0d8'),
  spot: ramp('#d08434', '#ffe07c', '#ffffff'),
  vein: rgb('#ffe8b0'),
};
const FAR_WINGS: WingLook = {
  ...WINGS,
  fore: darkenRamp(WINGS.fore),
  hind: darkenRamp(WINGS.hind),
  vein: rgb('#b08cb8'),
};
const BURNT_WINGS: WingLook = {
  fore: ramp('#241826', '#4c3048', '#a8604c'),
  hind: ramp('#1c2430', '#38485a', '#7c6c60'),
  spot: ramp('#5c3c24', '#a86c34', '#ffb050'),
  vein: rgb('#ff8c3c'),
};

/**
 * Điệp Hậu: bướm chúa cánh tím, hai dải đuôi dài quét theo sau. `rush` là mê mẩn lao vào đèn,
 * `tail` là cháy cánh nằm bẹp dưới đất.
 */
export const diepHau: MobArt = {
  w: 112,
  h: 108,
  below: 16,
  scale: 0.8,
  walkDuration: 0.74,
  rushDuration: 0.26,
  flies: true,
  hasTail: true,
  dissolveColor: '#e0b8ff',
  draw(raster, pose, centerX, groundY) {
    if (pose.tail > 0) return drawGrounded(raster, pose, centerX, groundY);
    const open = wingAngle(pose);
    const sway = cosTurn(pose.stride + 0.18) * 2.6;
    const x = centerX + 6 + pose.act * 3 + pose.rush * 4 - pose.hurt * 5;
    const y = groundY - 24 - (pose.wind ? pose.wind * 5 : sway) + pose.act * 4;
    drawRibbons(raster, x - 14, y + 7, pose);
    drawMothWing(raster, x + 6, y - 4, open * 0.94, 38, FAR_WINGS);
    drawBody(raster, x, y, pose.rush * 0.16, pose);
    drawMothWing(raster, x, y - 3, open, 41, WINGS);
    if (pose.act > 0) {
      drawGust(raster, x, y, pose.act);
    }
  },
};

function wingAngle({ wind, act, rush, time, stride }: MobPose) {
  if (wind) return 0.78 + wind * 0.2 + sinTurn(time * 5) * 0.05;
  if (act) return lerp(0.9, -0.85, smooth(act * 2.6)) + sinTurn(time * 2) * 0.06;
  if (rush) return cosTurn(stride) * 0.7;
  return cosTurn(stride) * 0.88;
}

function drawBody(raster: Raster, x: number, y: number, tilt: number, { hurt, breath, rush }: MobPose) {
  const drop = tilt * 18;
  raster.beginPart().capsule(x - 3, y, 6.4, x - 22, y + 9 - drop + breath, 3, FUR);
  for (const ring of [5, 9, 13, 17]) {
    raster.line(x - 2 - ring, y - 4 + ring * 0.5, x - 4 - ring, y + 6 + ring * 0.34, SILK[1], 2);
  }
  for (const leg of [-2, 3, 8]) {
    raster
      .line(x + leg, y + 5, x + leg - 4, y + 12, rgb('#5c4c78'), 2)
      .line(x + leg - 4, y + 12, x + leg - 1, y + 15, rgb('#5c4c78'));
  }
  // cổ lông xù như khăn choàng
  raster.beginPart().ellipse(x + 4, y - 1, 8.6, 7.6, FUR);
  raster.beginPart().ellipse(x + 8, y + 2.6, 5, 4.6, SILK);
  drawHead(raster, x + 14, y - 4 + drop * 0.6, hurt > 0.4, rush > 0 ? 1 : 0);
}

function drawHead(raster: Raster, x: number, y: number, isHurt: boolean, trance: number) {
  raster.beginPart().ellipse(x, y, 5.6, 5.4, FUR);
  drawFeelers(raster, x + 1, y - 4, 17, 0, rgb('#ffe8b8'));
  // vương miện ba chấu
  raster
    .beginPart()
    .polygon(
      [
        x - 5,
        y - 4,
        x - 5.6,
        y - 10,
        x - 2.4,
        y - 6.6,
        x - 0.6,
        y - 12,
        x + 1.6,
        y - 6.8,
        x + 4,
        y - 9.4,
        x + 4,
        y - 4,
      ],
      GOLD,
      1,
    );
  raster
    .beginPart()
    .ellipse(
      x + 2,
      y + 0.4,
      3,
      3.2,
      trance ? [rgb('#e08a30'), rgb('#ffd060'), WHITE] : [INK, rgb('#3c1c5c'), rgb('#9468c4')],
    );
  if (isHurt) {
    raster.line(x, y - 1.4, x + 4, y + 2, WHITE);
  } else {
    raster.box(x + 2, y - 1.6, 1.6, 1.6, WHITE);
  }
}

function drawRibbons(raster: Raster, x: number, y: number, { time, stride, rush }: MobPose) {
  for (const [k, length] of [5.4, 4.4].entries()) {
    drawTail(
      raster,
      x + k * 5,
      y + k * 2,
      2.5 - rush * 0.5 - k * 0.2,
      6,
      length,
      2.2,
      0.6,
      SILK,
      i => sinTurn(time + stride * 0.5 - i * 0.13 + k * 0.3) * 0.2,
    );
  }
}

/** Gió tạt xuống dưới hai cánh. */
function drawGust(raster: Raster, x: number, y: number, act: number) {
  const fade = 1 - act;
  for (let streak = 0; streak < 7; streak++) {
    const left = x - 34 + streak * 11;
    const top = y + 8 + act * 16 + ((streak * 7) % 11);
    raster.line(left, top, left - 3, top + 9 * fade + 2, rgb('#e8fff4', 0.8 * fade), 2);
  }
}

/** Nằm sấp, hai cánh cháy sém xòe ra đất, thỉnh thoảng rướn lên không nổi. */
function drawGrounded(raster: Raster, pose: MobPose, centerX: number, groundY: number) {
  const struggle = Math.max(0, sinTurn(pose.time * 3)) * 0.16;
  const x = centerX + 6;
  const y = groundY - 7 - struggle * 6;
  drawMothWing(raster, x + 6, y - 2, 0.3 + struggle, 36, { ...BURNT_WINGS, fore: darkenRamp(BURNT_WINGS.fore) }, 1);
  raster.beginPart().capsule(x - 3, y, 6, x - 22, y + 4, 3, FUR);
  for (const ring of [5, 9, 13, 17]) {
    raster.line(x - 2 - ring, y - 5 + ring * 0.2, x - 3 - ring, y + 5, SILK[0], 2);
  }
  raster.beginPart().ellipse(x + 4, y - 1, 8.4, 7, FUR);
  const headY = y + 0.6 - struggle * 16;
  raster.beginPart().ellipse(x + 14, headY, 5.6, 5.2, FUR);
  drawFeelers(raster, x + 15, headY - 4, 15, 0.7, rgb('#b89c80'));
  raster.line(x + 14, headY - 1, x + 18, headY + 2, INK).line(x + 18, headY - 1, x + 14, headY + 2, INK);
  drawMothWing(raster, x, y - 2, 0.34 + struggle, 40, BURNT_WINGS, 1);
  for (let ember = 0; ember < 9; ember++) {
    const rise = (pose.time * 2 + ember * 0.23) % 1;
    const emberX = x - 34 + ((ember * 13) % 47);
    raster.box(emberX, y - 6 - rise * 24, 2, 2, rgb(rise < 0.4 ? '#ffb040' : '#6c5c68', 1 - rise * 0.7));
  }
}
