import { drawLinks } from '../../drawing/chain';
import { darkenRamp, ramp, rgb } from '../../drawing/colors';
import { CRESCENT_LENGTH, drawCrescentBlade } from '../../drawing/crescent-blade';
import { lerp } from '../../drawing/math';
import { WHITE } from '../../drawing/palette';
import type { WeaponArt } from './weapon-kit';

const crescentSize = (tier: number) => 1 + Math.min(4, tier) * 0.03;
const FRAME_IRON = rgb('#5c546c');
const CHAIN_IRON = ramp('#4a4458', '#8c86a0', '#d8d4e6');
const GEMS: Partial<Record<number, number>> = { 2: rgb('#ff6a7a'), 4: rgb('#ffd060'), 5: rgb('#d8fff8') };
/** Phóng hết xích thì lưỡi rời tay bao xa. */
const CHAIN_REACH = 14;

/** Song nguyệt nha: mỗi nắm tay một lưỡi, phóng ra bằng xích. */
export const TWIN_CRESCENTS: WeaponArt = {
  reach: tier => CRESCENT_LENGTH * crescentSize(tier),
  trailLength: 16,
  chainReach: CHAIN_REACH,
  isPaired: true,
  floating: { height: 20, angle: Math.PI },
  paint({ raster, weapon, at: fromHand, lift, pull }) {
    const { tier, blade } = weapon;
    const size = crescentSize(tier);
    const away = pull * CHAIN_REACH;
    const at = (along: number, across = 0) => fromHand(along * size + away, across * size);
    if (away > 3) {
      const [handX, handY] = fromHand(0);
      const [ringX, ringY] = at(-0.4);
      const pointAt = (t: number) => ({ x: lerp(handX, ringX, t), y: lerp(handY, ringY, t) });
      drawLinks(raster, pointAt, Math.round(away / 4), CHAIN_IRON, 0.8);
    }
    const isCharged = lift > 0.5;
    drawCrescentBlade(raster, at, {
      edge: isCharged ? WHITE : blade[2],
      steel: isCharged ? blade[0] : darkenRamp(blade, 0.62)[0],
      ridge: blade[1],
      frame: FRAME_IRON,
    });
    const gem = GEMS[tier];
    if (gem) {
      raster.dot(...at(3.6, -3.4), gem).dot(...at(3.6, 3.4), gem);
    }
  },
};
