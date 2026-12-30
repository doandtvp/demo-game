import type { Shot } from '@ctl/shared';
import type { EffectId } from '../art/effects/effect-library';
import { trailGroundCrack } from './earth-effects';
import type { SpellEffects } from './spell-effects';
import { trailSwordWave } from './sword-effects';
import { AMBER, BLOOD, ICE, LEAF, ROSE, SKY, VIOLET, WIND } from './colors';

/** Kiểu dáng từng loại đạn. */
export interface ShotLook {
  effect: EffectId;
  trailColor: number;
  scale?: number;
  scaleY?: number;
  offsetY?: number;
  /** false: giữ nguyên hình, chỉ lật trái phải thay vì xoay theo hướng bay. */
  rotates?: false;
  hitColor?: number;
  origin?: [number, number];
  /** Bay cong: lệch khỏi đường thẳng nhiều nhất ngần này rồi nhập lại, chỉ là hình. */
  curve?: number;
  /** Đuôi là dải sáng liền thay vì từng đốm. */
  hasRibbon?: true;
  /** Dấu vết riêng để lại dọc đường, thay cho đuôi chung. */
  trail?: (spells: SpellEffects, shot: Shot, x: number, y: number) => void;
}
export const SHOT_LOOKS: Record<Shot['kind'], ShotLook> = {
  orb: { effect: 'spiritOrb', trailColor: VIOLET, hitColor: VIOLET, origin: [0.62, 0.5] },
  slash: { effect: 'swordWave', trailColor: SKY, scale: 0.8, origin: [0.88, 0.5], trail: trailSwordWave },
  fire: { effect: 'fireball', trailColor: 0xff8a38, origin: [0.68, 0.5] },
  venom: { effect: 'venomShot', trailColor: 0xa0f060, hitColor: 0xa0f060, origin: [0.63, 0.5] },
  gust: { effect: 'gust', trailColor: 0xa894e8, rotates: false, offsetY: 9, origin: [0.75, 0.93] },
  dark: { effect: 'darkOrb', trailColor: 0xff4a6a, hitColor: 0xff6a80, origin: [0.6, 0.5] },
  lance: {
    effect: 'flyingSword',
    trailColor: 0xa8e4ff,
    scale: 0.66,
    hitColor: SKY,
    origin: [0.8, 0.5],
    curve: 17,
    hasRibbon: true,
  },
  fox: { effect: 'foxfire', scale: 0.62, trailColor: 0xff8ac0, hitColor: 0xff9ad0 },
  web: { effect: 'webShot', trailColor: 0xf0e4ec, scale: 0.9, rotates: false, hitColor: 0xffffff, origin: [0.5, 0.5] },
  blood: { effect: 'bloodShot', trailColor: BLOOD, scale: 0.8, hitColor: BLOOD },
  // trăng khuyết vẽ thấp đúng bằng tầm nó đánh trúng, để nhìn là biết nhảy qua được
  moon: {
    effect: 'crescent',
    trailColor: BLOOD,
    scale: 0.62,
    scaleY: 0.36,
    offsetY: -2,
    rotates: false,
    hitColor: BLOOD,
    origin: [0.84, 0.5],
  },
  crack: { effect: 'groundCrack', trailColor: AMBER, rotates: false, offsetY: 8, trail: trailGroundCrack },
  arrow: { effect: 'spiritArrow', trailColor: LEAF, hitColor: LEAF },
  seeker: { effect: 'seekerArrow', trailColor: WIND, hitColor: WIND, curve: 26 },
  pin: { effect: 'pinArrow', trailColor: ICE, hitColor: ICE },
  pierce: { effect: 'pierceArrow', trailColor: LEAF, hitColor: LEAF },
  sun: { effect: 'sunArrow', trailColor: 0xffb040, hitColor: 0xffd070 },
  star: { effect: 'starArrow', trailColor: 0xa8c8ff, hitColor: 0xffe9a0 },
  note: { effect: 'musicNote', trailColor: ROSE, scale: 0.8, rotates: false, hitColor: ROSE, origin: [0.58, 0.5] },
  wave: { effect: 'soundBlade', trailColor: ROSE, hitColor: ROSE, origin: [0.82, 0.5] },
  iron: { effect: 'ironShot', trailColor: 0xff8a38, hitColor: 0xffc070, origin: [0.7, 0.5] },
  feather: { effect: 'featherShot', trailColor: 0xb8f0e4, hitColor: 0xe8fff8, origin: [0.68, 0.5] },
  bubble: { effect: 'bubbleShot', trailColor: 0x8ce8f0, rotates: false, hitColor: 0xd4fcff, origin: [0.66, 0.5] },
  // nốt thấp và nốt cao phải phân biệt được bằng mắt nên hình không cao quá vùng trúng
  flute: { effect: 'fluteNote', trailColor: BLOOD, scale: 0.8, rotates: false, hitColor: BLOOD, origin: [0.7, 0.5] },
  pearl: { effect: 'pearlShot', trailColor: 0xa8f4ff, hitColor: 0xd8fcff },
  shard: { effect: 'coralShard', trailColor: 0xff8a70, scale: 0.8, hitColor: 0xffb090 },
};
