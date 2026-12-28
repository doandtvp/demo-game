/** Hình của thần thông Kim Đan: những sự kiện 'effect' do chiêu thứ bảy của sáu phái báo ra. */
import { ELEMENT_BURST_FRAMES } from '../art/effects/core-skill-effects';
import { randomAngle } from '../scene/scene-kit';
import { ELEMENT_COLORS, GOLD, SHADE } from './colors';
import type { SpellEffects } from './spell-effects';

const ELEMENT_BURST_SECONDS = 0.46;

export const CORE_SKILL_EFFECTS = {
  coreSword(spells: SpellEffects, x: number, y: number, face: number) {
    const { effects, shake, flash, after } = spells.stage;
    effects.play('coreSword', x, y + 3, { depth: 42 });
    after(130, () => {
      shake(0.95);
      flash(0.2, 0xffe8a0);
      spells.wave(x, y, 96, GOLD, 0.5);
      spells.spray(x, y, 4, 80);
    });
    after(260, () => {
      spells.wave(x + face * 10, y, 120, 0xfff4c8, 0.5);
      effects.burst('spark', x, y - 10, 22, 260, {
        tint: 0xffe8a0,
        additive: true,
        direction: -Math.PI / 2,
        spread: 2.8,
        lift: 0,
        duration: 0.6,
        gravity: 260,
      });
    });
  },
  /** `index` là hệ thứ mấy trong vòng tương sinh. */
  elementBurst(spells: SpellEffects, x: number, y: number, index: number) {
    const { effects, shake } = spells.stage;
    const tint = ELEMENT_COLORS[index];
    const fromFrame = index * ELEMENT_BURST_FRAMES;
    effects.play('elementBurst', x, y + 2, {
      fromFrame,
      toFrame: fromFrame + ELEMENT_BURST_FRAMES,
      duration: ELEMENT_BURST_SECONDS,
      fade: 'late',
      depth: 41,
    });
    effects.play('runeCircle', x, y, { tint, duration: 0.5, fade: 'in', scale: 1.45, depth: 26 });
    spells.glow(x, y - 24, 2.6, tint, 0.3);
    spells.wave(x, y, 82, tint, 0.4);
    shake(0.2);
  },
  shatter(spells: SpellEffects, x: number, y: number, radius: number) {
    const { effects, shake, flash } = spells.stage;
    effects.play('shatter', x, y + 2, { depth: 42, scale: radius / 96 });
    effects.play('groundSlam', x, y + 2, { depth: 27, scale: radius / 80, tint: 0xffe0a0 });
    spells.wave(x, y, radius * 1.2, GOLD, 0.5);
    spells.spray(x, y, 4, 70);
    shake(0.9);
    flash(0.22, 0xffe8b0);
  },
  phoenix(spells: SpellEffects, x: number, y: number, radius: number) {
    const { effects, shake, flash } = spells.stage;
    effects.play('phoenix', x, y + 4, { depth: 29, scale: 0.8 });
    effects.play('lightBeam', x, y, { tint: 0xffc890, duration: 1, fade: 'in', scale: 1.3, depth: 26, alpha: 0.7 });
    spells.wave(x, y, radius, 0xffb070, 0.6);
    for (let i = 0; i < 26 * effects.amount; i++) {
      const angle = randomAngle();
      const distance = 30 + Math.random() * radius;
      effects.sprite('leaf', x + Math.cos(angle) * distance, y - 40 - Math.random() * 70, {
        tint: i % 3 ? 0xff9a60 : 0xffe8b0,
        vx: Math.cos(angle) * 30,
        vy: 18 + Math.random() * 26,
        spin: 5,
        duration: 1.3,
        delay: Math.random() * 0.3,
      });
    }
    shake(0.4);
    flash(0.16, 0xffd8c0);
  },
  ghostClaw(spells: SpellEffects, x: number, y: number, face: number) {
    const { effects } = spells.stage;
    effects.play('ghostClaw', x, y, { scaleX: face, scale: 0.9, depth: 41 });
    effects.burst('dot', x, y, 4, 110, { tint: SHADE, gravity: -30, duration: 0.4, scale: 0.6 });
  },
};
