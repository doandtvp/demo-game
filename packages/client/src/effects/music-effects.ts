/** Hình của tiếng đàn: những sự kiện 'effect' do chiêu của Cầm Tu báo ra. */
import { randomAngle } from '../scene/scene-kit';
import { GOLD, LEAF, ROSE, VIOLET } from './colors';
import type { EffectOptions } from './effect-system';
import type { SpellEffects } from './spell-effects';

const SANCTUM_SECONDS = 8;

/** Một nốt nhạc bay lên rồi tan, lắc lư sang hai bên. */
function floatNote(spells: SpellEffects, x: number, y: number, options: EffectOptions = {}) {
  spells.stage.effects.play('musicNote', x, y, {
    scale: 0.55,
    scaleX: Math.random() < 0.5 ? 1 : -1,
    vx: (Math.random() - 0.5) * 30,
    vy: -34 - Math.random() * 26,
    duration: 0.8,
    fade: 'late',
    depth: 41,
    ...options,
  });
}

export const MUSIC_EFFECTS = {
  /** Vòng sóng âm vỡ ra từ chỗ chân vừa lướt qua. */
  ripple(spells: SpellEffects, x: number, y: number, radius: number) {
    spells.wave(x, y, radius, ROSE, 0.5);
    spells.stage.after(120, () => spells.wave(x, y, radius * 0.66, 0xffe0ee, 0.4));
    spells.stage.after(200, () => {
      spells.glow(x, y - 8, 1.2, ROSE, 0.25);
      floatNote(spells, x, y - 10);
    });
  },
  /** Bảy dây căng chéo rồi cắt xuống, mỗi dây một tia lửa. */
  strings(spells: SpellEffects, x: number, y: number, radius: number) {
    const { effects, shake, after } = spells.stage;
    effects.play('zitherStrings', x, y + 4, { scale: radius / 66, depth: 42 });
    spells.wave(x, y, radius, ROSE, 0.5);
    for (let i = 0; i < 7; i++) {
      after(70 + i * 110, () => {
        const hitX = x + (((i * 3) % 7) - 3) * radius * 0.24;
        effects.burst('spark', hitX, y - 12 - Math.random() * 30, 5, 170, {
          tint: 0xffe0ee,
          additive: true,
          gravity: 120,
          duration: 0.35,
        });
        shake(0.1);
      });
    }
  },
  /** Sương tím phủ xuống, nốt nhạc rơi chậm. */
  lull(spells: SpellEffects, x: number, y: number, radius: number) {
    const { effects } = spells.stage;
    effects.play('runeCircle', x, y, { tint: VIOLET, duration: 1.5, fade: 'in', scale: radius / 57, depth: 26 });
    spells.wave(x, y, radius, VIOLET, 0.9);
    spells.glow(x, y - 16, 2.8, VIOLET, 0.9, 0.8);
    for (const side of [-0.6, 0, 0.6]) {
      effects.play('smoke', x + side * radius, y - 12, { tint: 0xb8a0f0, scale: 0.8, alpha: 0.6, depth: 36 });
    }
    for (let i = 0; i < 8 * effects.amount; i++) {
      floatNote(spells, x + (Math.random() * 2 - 1) * radius, y - 50 - Math.random() * 26, {
        tint: 0xd8c8ff,
        vy: 26,
        duration: 1.3,
        delay: Math.random() * 0.4,
      });
    }
  },
  /** Sen nở dưới chân người vừa được hồi máu. */
  bloom(spells: SpellEffects, x: number, y: number) {
    const { effects } = spells.stage;
    effects.play('lotusBloom', x, y + 4, { depth: 36 });
    effects.play('lightBeam', x, y, { tint: LEAF, duration: 0.9, fade: 'in', scale: 0.62, depth: 26, alpha: 0.6 });
    spells.glow(x, y - 16, 1.7, LEAF, 0.6, 0.8);
    for (let i = 0; i < 9 * effects.amount; i++) {
      effects.sprite('leaf', x + (Math.random() - 0.5) * 40, y - 4 - Math.random() * 14, {
        tint: i % 3 ? 0xffb4d0 : 0xffffff,
        vx: (Math.random() - 0.5) * 24,
        vy: -30 - Math.random() * 34,
        spin: 4,
        duration: 1.1,
      });
    }
  },
  /** Vùng tiên nhạc đứng yên tám giây, mỗi giây ngân một nhịp. */
  sanctum(spells: SpellEffects, x: number, y: number, radius: number) {
    const { effects, shake, after } = spells.stage;
    effects.play('musicSanctum', x, y, { duration: SANCTUM_SECONDS, fade: 'late', depth: 8, scale: radius / 110 });
    effects.play('lightBeam', x, y, { tint: ROSE, duration: 1.2, fade: 'in', scale: 1.1, depth: 26, alpha: 0.7 });
    spells.glow(x, y - 20, 3.4, ROSE, 0.6);
    shake(0.3);
    for (let pulse = 0; pulse < SANCTUM_SECONDS; pulse++) {
      after(300 + pulse * 1000, () => {
        spells.wave(x, y, radius, pulse % 2 ? GOLD : ROSE, 0.7);
        for (let i = 0; i < 4 * effects.amount; i++) {
          const angle = randomAngle();
          floatNote(spells, x + Math.cos(angle) * radius * 0.85, y - 4 - Math.random() * 10, { duration: 1.1 });
        }
      });
    }
  },
};

/** Đang được tăng công: tia vàng và nốt nhạc bốc lên quanh người. Gọi mỗi khung hình. */
export function sparkleBoost(spells: SpellEffects, x: number, y: number, dt: number) {
  const { effects } = spells.stage;
  if (Math.random() > dt * 14) return;
  effects.sprite('spark', x + (Math.random() - 0.5) * 26, y - Math.random() * 8, {
    tint: GOLD,
    additive: true,
    vy: -50 - Math.random() * 30,
    duration: 0.55,
  });
  if (Math.random() < 0.14) {
    floatNote(spells, x + (Math.random() - 0.5) * 24, y - 26, { scale: 0.45, tint: GOLD });
  }
}
