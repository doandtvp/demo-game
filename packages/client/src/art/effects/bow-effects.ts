/** Các loại linh tiễn của Cung Tu. */
import { ramp, rgb } from '../drawing/colors';
import type { Ramp } from '../drawing/colors';
import { noise, TAU } from '../drawing/math';
import { WHITE } from '../drawing/palette';
import type { Raster } from '../drawing/raster';
import { FIRE_STOPS, ICE_STOPS, LEAF_STOPS, paintField, WIND_STOPS } from './color-field';
import { createAnimation } from './effect-animation';

interface ArrowStyle {
  w: number;
  h: number;
  /** Đuôi sáng dày bao nhiêu. */
  tail: number;
  stops: Parameters<typeof paintField>[2];
  head: Ramp;
  headLength: number;
  fletching: string;
  /** Vẽ thêm lên mũi tên; tipX là đầu mũi. */
  heatAround?: (fromTip: number, side: number, t: number) => number;
  paint?: (raster: Raster, tipX: number, middle: number, t: number) => void;
}

const arrowEffect = (style: ArrowStyle) =>
  createAnimation(
    { w: style.w, h: style.h, frameCount: 6, duration: 0.2, loop: true, originX: 1 - 12 / style.w },
    (raster, i) => {
      const { w, h, tail, stops, head, headLength, fletching, heatAround, paint } = style;
      const t = i / 6;
      const middle = h / 2;
      const tipX = w - 3;
      paintField(
        raster,
        (x, y) => {
          const along = x / (tipX - 6);
          const side = y - middle;
          const stream =
            along > 1
              ? 0
              : (along - Math.abs(side) / (tail * (0.3 + along * 0.7))) *
                (0.6 + noise(x * 0.14 - t * 6, y * 0.4, 99) * 0.6);
          return Math.max(stream, heatAround?.(tipX - x, side, t) ?? 0);
        },
        stops,
      );
      const shaftStart = tipX - headLength - 18;
      raster.line(shaftStart, middle, tipX - headLength, middle, rgb('#fff4d8'), 2);
      for (const side of [-1, 1]) {
        raster
          .line(shaftStart, middle, shaftStart - 4, middle + side * 3, rgb(fletching))
          .line(shaftStart + 3, middle, shaftStart - 1, middle + side * 3, rgb(fletching));
      }
      raster
        .beginPart()
        .polygon(
          [
            ...[tipX - headLength, middle - headLength * 0.42],
            ...[tipX, middle],
            ...[tipX - headLength, middle + headLength * 0.42],
            ...[tipX - headLength * 0.7, middle],
          ],
          head,
          0.7,
        );
      paint?.(raster, tipX, middle, t);
    },
  );

const LEAF_HEAD = ramp('#3c9c58', '#b8f8a0', '#ffffff');

/** Tên thường. */
export const spiritArrowEffect = () =>
  arrowEffect({ w: 58, h: 14, tail: 4, stops: LEAF_STOPS, head: LEAF_HEAD, headLength: 6, fletching: '#8fe07a' });

/** Tên tự đuổi: lông chim én, đuôi gió. */
export const seekerArrowEffect = () =>
  arrowEffect({
    w: 52,
    h: 18,
    tail: 6,
    stops: WIND_STOPS,
    head: ramp('#2c8878', '#c8fff0', '#ffffff'),
    headLength: 6,
    fletching: '#ffffff',
    paint(raster, tipX, middle, t) {
      const flap = Math.sin(t * TAU) * 2;
      for (const side of [-1, 1]) {
        raster.line(tipX - 12, middle, tipX - 20, middle + side * (5 + flap), rgb('#d8fff0'));
      }
    },
  });

/** Tên ghim chân: buộc lá bùa, đầu tên kết băng lam. */
export const pinArrowEffect = () =>
  arrowEffect({
    w: 64,
    h: 20,
    tail: 5,
    stops: ICE_STOPS,
    head: ramp('#2c6cc0', '#a8e4ff', '#ffffff'),
    headLength: 8,
    fletching: '#8fd8ff',
    paint(raster, tipX, middle, t) {
      const sway = Math.sin(t * TAU) * 1.4;
      raster
        .beginPart()
        .polygon(
          [tipX - 17, middle + 1, tipX - 11, middle + 1, tipX - 14 + sway, middle + 9, tipX - 20 + sway, middle + 8],
          ramp('#c8a850', '#ffe9a0', '#fffbe0'),
          0.8,
        )
        .line(tipX - 14, middle + 3, tipX - 17 + sway, middle + 7, rgb('#d04838'));
    },
  });

/** Tên xuyên vân: đầu tên rẽ khí thành hình nón. */
export const pierceArrowEffect = () =>
  arrowEffect({
    w: 108,
    h: 44,
    tail: 7,
    stops: LEAF_STOPS,
    head: LEAF_HEAD,
    headLength: 11,
    fletching: '#e8ffd0',
    heatAround(fromTip, side, t) {
      if (fromTip < -2 || fromTip > 50) return 0;
      const cone = 1 - Math.abs(Math.abs(side) - fromTip * 0.38 - 1) / (1.6 + fromTip * 0.05);
      return cone * (1 - fromTip / 52) * (0.8 + noise(fromTip * 0.2 + t * 8, side * 0.3) * 0.4);
    },
  });

/** Tên xạ nhật: mang theo cả một quầng mặt trời. */
export const sunArrowEffect = () =>
  arrowEffect({
    w: 132,
    h: 60,
    tail: 15,
    stops: FIRE_STOPS,
    head: ramp('#e87820', '#ffe890', '#ffffff'),
    headLength: 14,
    fletching: '#ffd870',
    heatAround(fromTip, side, t) {
      const angle = Math.atan2(side, fromTip - 22);
      const flare = 1 + 0.09 * Math.sin(angle * 11 + t * TAU);
      return 1.12 - Math.hypot((fromTip - 22) / 24, side / 22) / flare;
    },
    paint(raster, tipX, middle) {
      raster.line(tipX - 40, middle, tipX - 6, middle, WHITE, 2);
    },
  });

/** Mũi tên cắm dưới chân, vòng phù chú giữ con quái lại. */
export const pinSealEffect = () =>
  createAnimation({ w: 60, h: 44, frameCount: 12, duration: 1, loop: true, originY: 34 / 44 }, (raster, i) => {
    const t = i / 12;
    const groundY = 34;
    for (const [radius, color, dash] of [
      [26, '#a8e4ff', 12],
      [19, '#ffffff', 20],
    ] as const) {
      for (let k = 0; k < 240; k++) {
        const angle = (k / 240) * TAU + (t * TAU) / 6;
        if (k % dash < dash * 0.66) {
          raster.dot(30 + Math.cos(angle) * radius, groundY + Math.sin(angle) * radius * 0.28, rgb(color));
        }
      }
    }
    for (const [x, lean] of [
      [16, 5],
      [44, -5],
    ]) {
      raster
        .line(x, groundY + 2, x - lean, groundY - 18, rgb('#fff4d8'), 2)
        .line(x - lean, groundY - 18, x - lean - 3, groundY - 22, rgb('#8fd8ff'))
        .line(x - lean, groundY - 18, x - lean + 3, groundY - 22, rgb('#8fd8ff'));
      raster.line(x, groundY + 1, 30, groundY - 5 - Math.sin(t * TAU) * 1.5, rgb('#8fd8ff', 0.9));
    }
  });
