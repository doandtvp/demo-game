/** Hình lúc tung chiêu của mọi phái. Hình của từng chiêu nằm trong casts/, mỗi phái một file. */
import { CLASSES } from '@ctl/shared';
import { randomAngle } from '../scene/scene-kit';
import { ANH_TU_CASTS } from './casts/anh-tu';
import { CAM_TU_CASTS } from './casts/cam-tu';
import type { Cast, CastStyles } from './casts/cast-kit';
import { CUNG_TU_CASTS } from './casts/cung-tu';
import { KIEM_TU_CASTS } from './casts/kiem-tu';
import { PHAP_TU_CASTS } from './casts/phap-tu';
import { THE_TU_CASTS } from './casts/the-tu';
import type { SpellEffects } from './spell-effects';

const CIRCLE_SCALES = { small: 0.46, big: 0.72, huge: 0.95 };
const SIGN_SCALES = { small: 0.6, big: 0.9, huge: 1.25 };

const CAST_STYLES: CastStyles = {
  ...KIEM_TU_CASTS,
  ...PHAP_TU_CASTS,
  ...THE_TU_CASTS,
  ...CUNG_TU_CASTS,
  ...CAM_TU_CASTS,
  ...ANH_TU_CASTS,
};

export function playCast(spells: SpellEffects, cast: Cast) {
  const style = CAST_STYLES[CLASSES[cast.classId].skills[cast.skill].id];
  if (style.circle && style.sign) {
    const { x, y } = cast.at();
    const scale = SIGN_SCALES[style.circle];
    spells.stage.effects.play(style.sign, x, y, { tint: style.color, scale, depth: 26, alpha: cast.alpha });
  } else if (style.circle) {
    drawCastingCircle(spells, cast, style.color, style.circle);
  }
  style.play?.(spells, cast);
}

/** Vòng trận sáng dưới chân, linh khí từ quanh tụ về người. */
function drawCastingCircle(spells: SpellEffects, { at, alpha }: Cast, tint: number, size: 'small' | 'big' | 'huge') {
  const { effects } = spells.stage;
  const { x, y } = at();
  const isBig = size !== 'small';
  effects.play('runeCircle', 0, 0, {
    follow: at,
    tint,
    duration: isBig ? 1.1 : 0.5,
    fade: 'in',
    scale: CIRCLE_SCALES[size],
    depth: 26,
    alpha,
  });
  spells.wave(x, y, isBig ? 50 : 32, tint, 0.45);
  spells.glow(x, y - 16, 0.9, tint, 0.3, 0.7 * alpha);
  for (let i = 0; i < (isBig ? 16 : 8) * effects.amount; i++) {
    const angle = randomAngle();
    const distance = 34 + Math.random() * 26;
    effects.sprite('spark', x + Math.cos(angle) * distance, y - 18 + Math.sin(angle) * distance * 0.8, {
      tint,
      additive: true,
      vx: -Math.cos(angle) * distance * 2.6,
      vy: -Math.sin(angle) * distance * 2,
      duration: 0.34,
      alpha,
      fade: 'late',
      delay: Math.random() * 0.12,
    });
  }
}
