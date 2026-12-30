/** Màu và độ trong của thân quái theo việc nó đang chịu: bị giữ, vỡ thế thủ, cháy, nổi cuồng, hay chỉ là bóng ảo. */
import * as Phaser from 'phaser';
import type { Mob } from '@ctl/shared';
import type { SceneImage } from './scene-kit';

/** Bóng của trùm cũ: trong mờ, ngả tím. */
const ECHO_TINT = 0xc8a0ff;
const ECHO_ALPHA = 0.62;

export function bodyAlpha({ def, state }: Mob) {
  if (def.illusion === 'echo') return ECHO_ALPHA;
  return def.ai === 'blink' && state === 'act' ? 0.35 : 1;
}

/** sunlight: màu nắng của vùng, nhuốm lên thân lúc bình thường. */
export function tintMob(sprite: SceneImage, mob: Mob, isWhite: boolean, sunlight: number) {
  if (isWhite) {
    sprite.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);
    return;
  }
  sprite.setTintMode(Phaser.TintModes.MULTIPLY);
  if (mob.def.illusion === 'echo') {
    sprite.setTint(ECHO_TINT);
  } else if (mob.rootTimer > 0 && mob.heldBy === 'ice') {
    sprite.setTint(0x9fdcff);
  } else if (mob.brokenTimer > 0) {
    sprite.setTint(0xffd0a0);
  } else if (mob.slowTimer > 0) {
    sprite.setTint(0xb8e0ff);
  } else if (mob.burn.timer > 0) {
    sprite.setTint(0xffb080);
  } else if (mob.rank === 1) {
    sprite.setTint(0xffe2a8);
  } else if (mob.def.boss && mob.enraged) {
    sprite.setTint(0xffa8a8);
  } else {
    sprite.setTint(sunlight);
  }
}
