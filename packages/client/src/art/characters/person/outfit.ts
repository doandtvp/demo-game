/** Chất liệu của cả bộ đồ, tính một lần cho mọi khung hình. */
import { mixColor, rgb } from '../../drawing/colors';
import type { Ramp } from '../../drawing/colors';
import { dimTones, tones, tonesOf } from '../../drawing/tones';
import type { Tones } from '../../drawing/tones';
import type { BodyLook } from '../skeleton';

const GOLD = tones('#8a5a1c', '#d9a53a', '#ffe28a');
const JADE = tones('#1f7a5c', '#56c79a', '#c8ffe4');
const LINEN = tones('#a7a2b4', '#e4e0e6', '#ffffff');
const TASSEL = tones('#7c1c26', '#c8383c', '#ff8a70');
const METAL = tones('#3c4660', '#8492ae', '#e4ecf8');
const LEATHER = tones('#3a2218', '#7a4c30', '#b8845a');
const FUR = tones('#5c4636', '#a08468', '#e8d4b4');
const ROPE = tones('#7c6444', '#c4a878', '#f4e4c0');
const WHITE = rgb('#ffffff');
const DEEP_SHADOW = rgb('#3a2c40');

export interface Outfit {
  robe: Tones;
  robeBack: Tones;
  trim: Tones;
  trimBack: Tones;
  sash: Tones;
  skin: Tones;
  skinBack: Tones;
  hair: Tones;
  pants: Tones;
  pantsBack: Tones;
  boot: Tones;
  bootBack: Tones;
  socks: Tones;
  socksBack: Tones;
  /** Bóng tâm ma: không vàng ngọc, không lót trắng, da lông sắt thép đều ngả đỏ đen. */
  gold: Tones;
  jade: Tones;
  lining: Tones;
  tassel: Tones;
  metal: Tones;
  leather: Tones;
  fur: Tones;
  rope: Tones;
}
export function outfitOf({ robe, collar, sash, skin, hair, pants, boot, glint }: BodyLook): Outfit {
  const trimRamp: Ramp = [mixColor(collar, DEEP_SHADOW, 0.5), collar, mixColor(collar, WHITE, 0.6)];
  const base = {
    robe: tonesOf(robe),
    trim: tonesOf(trimRamp),
    sash: tonesOf(sash),
    skin: tonesOf(skin),
    hair: tonesOf(hair),
    pants: tonesOf(pants),
    boot: tonesOf(boot),
    socks: glint ? LINEN : tonesOf(robe),
  };
  return {
    ...base,
    robeBack: dimTones(base.robe, 0.7),
    trimBack: dimTones(base.trim, 0.8),
    skinBack: dimTones(base.skin, 0.82),
    pantsBack: dimTones(base.pants, 0.72),
    bootBack: dimTones(base.boot, 0.75),
    socksBack: dimTones(base.socks, 0.6),
    gold: glint ? GOLD : base.sash,
    jade: glint ? JADE : base.sash,
    lining: glint ? LINEN : base.trim,
    tassel: glint ? TASSEL : base.sash,
    metal: glint ? METAL : base.robe,
    leather: glint ? LEATHER : base.pants,
    fur: glint ? FUR : base.skin,
    rope: glint ? ROPE : base.sash,
  };
}
