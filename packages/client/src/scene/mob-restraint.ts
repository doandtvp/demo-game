/** Dấu hiệu một con quái đang bị giữ: khối băng, sao quay trên đầu, tên cắm dưới chân,
 * chữ z bay lên, hay xích quấn chéo thân. */
import type { HoldKind, Mob } from '@ctl/shared';
import type { EffectId } from '../art/effects/effect-library';
import { effectAnimation } from '../art/effects/effect-library';
import type { MobView } from './mob-views';
import { loopFrame } from './scene-kit';
import type { WorldScene } from './world-scene';

interface RestraintLook {
  effect: EffectId;
  /** Phần bề cao của hình ứng với chỗ đặt. */
  originY: number;
  /** Bề ngang và bề cao, tính theo thân con quái. */
  size: (width: number, height: number) => [number, number];
  /** Đặt lệch bao nhiêu so với gót chân. */
  offsetY: (height: number) => number;
}
const RESTRAINT_LOOKS: Record<HoldKind, RestraintLook> = {
  ice: {
    effect: 'iceBlock',
    originY: 38 / 40,
    size: (width, height) => [width * 1.9 + 14, height * 1.35 + 12],
    offsetY: () => 2,
  },
  stun: {
    effect: 'dizzyStars',
    originY: 0.5,
    size: width => [width * 0.6 + 26, width * 0.27 + 12],
    offsetY: height => -height - 4,
  },
  pin: {
    effect: 'pinSeal',
    originY: 34 / 44,
    size: width => [width * 1.3 + 26, width * 0.95 + 19],
    offsetY: () => 1,
  },
  sleep: {
    effect: 'sleep',
    originY: 1,
    size: () => [38, 32],
    offsetY: height => -height + 4,
  },
  chain: {
    effect: 'chainBind',
    originY: 46 / 52,
    size: (width, height) => [width * 1.25 + 14, height * 0.95 + 14],
    offsetY: () => 1,
  },
};

export function drawRestraint(scene: WorldScene, mob: Mob, view: MobView) {
  if (mob.rootTimer <= 0 || mob.def.boss) {
    view.restraint?.setVisible(false);
    return;
  }
  const { effect, originY, size, offsetY } = RESTRAINT_LOOKS[mob.heldBy];
  const { duration, frameCount } = effectAnimation(effect);
  view.restraint ??= scene.add.image(0, 0, scene.effects.textureOf(effect), 0).setDepth(21);
  view.restraint
    .setTexture(scene.effects.textureOf(effect), loopFrame(scene.clock, duration / frameCount, frameCount))
    .setOrigin(0.5, originY)
    .setVisible(true)
    .setPosition(view.x, view.y + offsetY(mob.body.h))
    .setDisplaySize(...size(mob.body.w, mob.body.h))
    .setAlpha(0.85);
}
