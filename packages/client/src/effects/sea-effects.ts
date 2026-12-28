/** Hình của biển và đảo Dạ Minh: những sự kiện 'effect' do quái biển, Ngư Tinh và Cá Ông báo ra. */
import { TAIL_RAISE_FRAMES } from '../art/effects/sea-effects';
import { effectAnimation } from '../art/effects/effect-library';
import type { SpellEffects } from './spell-effects';

const UPWARD = -Math.PI / 2;

/** Nước hay dịch vị bắn lên dọc theo cả một khoảng rộng. */
function splashAlong({ stage }: SpellEffects, x: number, y: number, radius: number, tint: number, count: number) {
  for (let drop = 0; drop < count * stage.effects.amount; drop++) {
    stage.effects.sprite('dot', x + (Math.random() * 2 - 1) * radius, y, {
      tint,
      vy: -80 - Math.random() * 120,
      vx: (Math.random() - 0.5) * 60,
      gravity: 340,
      duration: 0.9,
      scale: 0.7,
      depth: 46,
    });
  }
}

export const SEA_EFFECTS = {
  flood(spells: SpellEffects, x: number, y: number, radius: number) {
    spells.stage.shake(0.8);
    splashAlong(spells, x, y - 30, radius, 0xc8f4ff, 40);
  },
  acid(spells: SpellEffects, x: number, y: number, radius: number) {
    spells.stage.shake(0.35);
    splashAlong(spells, x, y - 24, radius, 0xe4ff8a, 34);
  },
  powder(spells: SpellEffects, x: number, y: number, radius: number) {
    const { effects, findHazard } = spells.stage;
    const { w, h } = effectAnimation('powderCloud');
    effects.play('powderCloud', x, y + 2, {
      duration: Math.max(0.6, findHazard('powder', x)?.linger ?? 0),
      fade: 'late',
      depth: 36,
      scaleX: (radius * 2.2) / w,
      scaleY: (findHazard('powder', x)?.h ?? 80) / h,
    });
    spells.glow(x, y - 20, radius / 24, 0x9cf8c0, 0.5, 0.8);
  },
  spout(spells: SpellEffects, x: number, y: number, radius: number) {
    const { effects, shake } = spells.stage;
    effects.play('waterFall', x, y + 2, { depth: 36, scaleX: radius / 23 });
    effects.burst('dot', x, y - 6, 8, 150, {
      tint: 0xd8f6ff,
      direction: UPWARD,
      spread: 2.4,
      gravity: 320,
      duration: 0.5,
      scale: 0.7,
    });
    spells.wave(x, y, radius * 1.3, 0xa8e8ff, 0.35);
    shake(0.2);
  },
  /** Đuôi đã giơ sẵn trong phần báo trước, ở đây chỉ còn cú đập và lúc tuột đi. */
  tail(spells: SpellEffects, x: number, y: number, radius: number) {
    const { effects, shake } = spells.stage;
    effects.play('fishTail', x, y + 2, { fromFrame: TAIL_RAISE_FRAMES, duration: 0.7, fade: 'none', depth: 28 });
    spells.wave(x, y, radius * 1.2, 0xc8fff0, 0.5);
    spells.spray(x, y, 5, 90);
    splashAlong(spells, x, y - 6, radius, 0xc8f4ff, 18);
    shake(0.85);
  },
  /** Tiếng gáy lan ra từng vòng, rồi trời sập tối. */
  crow(spells: SpellEffects, x: number, y: number) {
    const { effects, shake, flash } = spells.stage;
    for (let ring = 0; ring < 4; ring++) {
      effects.play('soundWave', x, y, { tint: 0xf4fff0, scale: 1.1 + ring * 0.35, delay: ring * 0.12, depth: 41 });
    }
    effects.burst('petal', x, y + 10, 14, 120, { tint: 0xf8fff8, gravity: 40, duration: 1.4, drag: 2 });
    shake(0.6);
    flash(0.75, 0x05030c);
  },
  /** Cá Ông đội người lên. */
  whale(spells: SpellEffects, x: number, y: number) {
    const { effects, shake } = spells.stage;
    effects.play('whaleBack', x, y, { depth: 28, fade: 'none', scaleX: Math.random() < 0.5 ? 1 : -1 });
    splashAlong(spells, x, y - 4, 80, 0xd8f8ff, 34);
    spells.glow(x, y - 20, 3, 0x9fe8ff, 0.6);
    shake(0.4);
  },
};
