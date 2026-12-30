/** Dải bảy sắc độ của một chất liệu: chỗ tối ngả lạnh và đậm, chỗ sáng ngả ấm. */
import { mixColor, rgb, shadeColor } from './colors';
import type { Ramp } from './colors';

/** Số thứ tự của dải trong bảng chung, để bút vẽ chỉ phải ghi một số nhỏ cho mỗi điểm ảnh. */
export type Tones = number;
export const TONE_COUNT = 7;

const COOL_SHADOW = rgb('#1b1436');
const WARM_LIGHT = rgb('#fff6dc');
/** Dải số 0 để trống: điểm ảnh chưa vẽ gì. */
const TABLE: Uint32Array[] = [new Uint32Array(TONE_COUNT)];

function saturate(color: number, amount: number) {
  const [red, green, blue] = [color & 255, (color >> 8) & 255, (color >> 16) & 255];
  const gray = red * 0.3 + green * 0.59 + blue * 0.11;
  const push = (channel: number) => Math.max(0, Math.min(255, Math.round(gray + (channel - gray) * amount)));
  return ((color & 0xff000000) | (push(blue) << 16) | (push(green) << 8) | push(red)) >>> 0;
}
function register(colors: number[]): Tones {
  TABLE.push(Uint32Array.from(colors));
  return TABLE.length - 1;
}

const known = new Map<string, Tones>();
/** Nới ba sắc tối, giữa, sáng thành bảy. Cùng màu thì dùng chung một dải. */
export function tonesOf(ramp: Ramp): Tones {
  const key = ramp.join();
  let tones = known.get(key);
  if (tones === undefined) {
    tones = widen(ramp);
    known.set(key, tones);
  }
  return tones;
}
function widen([dark, middle, light]: Ramp): Tones {
  return register([
    mixColor(shadeColor(dark, 0.62), COOL_SHADOW, 0.3),
    mixColor(shadeColor(dark, 0.9), COOL_SHADOW, 0.12),
    saturate(mixColor(dark, middle, 0.38), 1.12),
    saturate(middle, 1.1),
    mixColor(middle, light, 0.45),
    light,
    mixColor(light, WARM_LIGHT, 0.6),
  ]);
}
export const tones = (dark: string, middle: string, light: string) => tonesOf([rgb(dark), rgb(middle), rgb(light)]);

const darkened = new Map<string, Tones>();
/** Cùng chất liệu nhưng nằm khuất sáng: tay chân phía sau, lớp lót. */
export function dimTones(source: Tones, factor = 0.72): Tones {
  const key = `${source}:${factor}`;
  let dim = darkened.get(key);
  if (dim === undefined) {
    dim = register([...TABLE[source]].map(color => mixColor(shadeColor(color, factor), COOL_SHADOW, 0.12)));
    darkened.set(key, dim);
  }
  return dim;
}

/** Màu của một sắc độ, 0 là tối nhất. */
export const toneColor = (source: Tones, level: number) => TABLE[source][Math.max(0, Math.min(TONE_COUNT - 1, level))];
