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
/** Cánh hoa cuốn theo tiếng đàn rồi chao xuống. */
export function scatterPetals(spells: SpellEffects, x: number, y: number, count: number, direction: number, alpha = 1) {
  const { effects } = spells.stage;
  for (let i = 0; i < count * effects.amount; i++) {
    effects.play('plumPetal', x + (Math.random() - 0.5) * 24, y - Math.random() * 20, {
      vx: direction * (40 + Math.random() * 90) + (Math.random() - 0.5) * 40,
      vy: -30 - Math.random() * 50,
      gravity: 80,
      drag: 1.2,
      spin: (Math.random() - 0.5) * 8,
      scale: 0.7 + Math.random() * 0.6,
      duration: 0.9 + Math.random() * 0.4,
      fade: 'late',
      depth: 41,
      alpha,
    });
  }
}

export const MUSIC_EFFECTS = {
  /** Vòng nước nở ra dưới chân vừa lướt qua rồi vỡ thành sóng âm. */
  ripple(spells: SpellEffects, x: number, y: number, radius: number) {
    const { effects, after, pressGrass } = spells.stage;
    effects.play('waterStep', x, y + 2, { scale: radius / 44, depth: 27 });
    after(200, () => {
      spells.wave(x, y, radius, ROSE, 0.45);
      spells.wave(x, y, radius * 0.6, 0xffffff, 0.3);
      spells.glow(x, y - 8, 1.2, ROSE, 0.25);
      scatterPetals(spells, x, y - 6, 5, 0);
      floatNote(spells, x, y - 10);
      pressGrass(x, y, radius, 0);
    });
  },
  /** Bảy dây căng ngang trời, gảy dây nào dây ấy cắt xuống. */
  strings(spells: SpellEffects, x: number, y: number, radius: number) {
    const { effects, shake, after, kick } = spells.stage;
    effects.play('zitherStrings', x, y + 4, { scale: radius / 74, depth: 42 });
    spells.wave(x, y, radius, ROSE, 0.5);
    for (let i = 0; i < 7; i++) {
      after(60 + i * 110, () => {
        const hitX = x + (((i * 3) % 7) - 3) * radius * 0.24;
        effects.play('hit', hitX, y - 84 + i * 12, { tint: 0xffd8ea, scale: 0.7, depth: 43 });
        scatterPetals(spells, hitX, y - 20, 2, i % 2 ? 1 : -1);
        effects.burst('spark', hitX, y - 12 - Math.random() * 30, 5, 170, {
          tint: 0xffe0ee,
          additive: true,
          gravity: 120,
          duration: 0.35,
        });
        kick((i % 2 ? 1 : -1) * 1.4, 0);
        shake(0.1);
      });
    }
  },
  /** Cảnh dịu đi, nốt nhạc rơi chậm như tuyết. */
  lull(spells: SpellEffects, x: number, y: number, radius: number) {
    const { effects } = spells.stage;
    effects.play('groundShade', x, y + 1, {
      tint: 0x7c5cd8,
      scaleX: radius / 56,
      scaleY: 1.2,
      duration: 2,
      fade: 'in',
      depth: 9,
    });
    spells.wave(x, y, radius, VIOLET, 0.9);
    spells.glow(x, y - 16, 2.8, VIOLET, 0.9, 0.8);
    for (const side of [-0.6, 0, 0.6]) {
      effects.play('smoke', x + side * radius, y - 12, { tint: 0xb8a0f0, scale: 0.8, alpha: 0.5, depth: 36 });
    }
    for (let i = 0; i < 20 * effects.amount; i++) {
      const isNote = i % 2 === 0;
      effects.play(
        isNote ? 'musicNote' : 'plumPetal',
        x + (Math.random() * 2 - 1) * radius,
        y - 70 - Math.random() * 50,
        {
          tint: 0xd8c8ff,
          scale: 0.45 + Math.random() * 0.3,
          scaleX: Math.random() < 0.5 ? 1 : -1,
          vx: (Math.random() - 0.5) * 16,
          vy: 26 + Math.random() * 14,
          spin: isNote ? 0 : 1.4,
          duration: 2 + Math.random() * 0.8,
          delay: Math.random() * 0.8,
          fade: 'in',
          depth: 41,
        },
      );
    }
  },
  /** Sen nở, cỏ hoa mọc dưới chân người vừa được hồi máu. */
  bloom(spells: SpellEffects, x: number, y: number) {
    const { effects } = spells.stage;
    effects.play('springGrass', x, y + 2, { depth: 28 });
    effects.play('lotusBloom', x, y + 7, { depth: 36, scale: 0.86 });
    effects.play('lightBeam', x, y, { tint: LEAF, duration: 0.9, fade: 'in', scale: 0.62, depth: 26, alpha: 0.6 });
    spells.glow(x, y - 16, 1.7, LEAF, 0.6, 0.8);
    // cánh hoa tung sang hai bên, chừa khuôn mặt ra
    for (const side of [-1, 1]) scatterPetals(spells, x + side * 26, y - 4, 4, side);
  },
  /** Vùng tiên nhạc đứng yên tám giây: chín chuỗi ngọc rủ từ trời thành màn, mỗi giây ngân một nhịp. */
  sanctum(spells: SpellEffects, x: number, y: number, radius: number) {
    const { effects, shake, after } = spells.stage;
    effects.play('musicSanctum', x, y, { duration: SANCTUM_SECONDS, fade: 'late', depth: 8, scale: radius / 110 });
    effects.play('lightBeam', x, y, { tint: ROSE, duration: 1.2, fade: 'in', scale: 1.1, depth: 26, alpha: 0.7 });
    spells.glow(x, y - 20, 3.4, ROSE, 0.6);
    shake(0.3);
    for (let i = 0; i < 9; i++) {
      // chuỗi ở vành sau nằm sau lưng người, chuỗi vành trước che người
      const angle = ((i + 0.5) / 9) * Math.PI * 2;
      const isNear = Math.sin(angle) > 0;
      const drop = 0.34 + (i % 3) * 0.08;
      const strand = { scale: isNear ? 1 : 0.86, depth: isNear ? 36 : 25, alpha: isNear ? 0.95 : 0.75 };
      const [strandX, endY] = [x + Math.cos(angle) * radius * 0.94, y - 18 + Math.sin(angle) * 14];
      effects.play('jadeStrand', strandX, endY - 190, {
        ...strand,
        vy: 190 / drop,
        duration: drop,
        fade: 'none',
        onDone: () =>
          effects.play('jadeStrand', strandX, endY, { ...strand, duration: SANCTUM_SECONDS - drop, fade: 'late' }),
      });
    }
    for (let pulse = 0; pulse < SANCTUM_SECONDS; pulse++) {
      after(300 + pulse * 1000, () => {
        spells.wave(x, y, radius, pulse % 2 ? GOLD : ROSE, 0.7);
        for (let i = 0; i < 4 * effects.amount; i++) {
          const angle = randomAngle();
          floatNote(spells, x + Math.cos(angle) * radius * 0.85, y - 4 - Math.random() * 10, { duration: 1.1 });
          scatterPetals(spells, x + Math.cos(angle) * radius * 0.7, y - 90, 1, 0);
        }
      });
    }
  },
  /** Phượng hoàng bay lên từ thân đàn, cánh quét ngang màn, lông rơi thành lửa hồi sinh. */
  phoenix(spells: SpellEffects, x: number, y: number, radius: number) {
    const { effects, shake, flash, pressGrass } = spells.stage;
    effects.play('phoenix', x, y + 4, { depth: 29, vy: -26 });
    effects.play('lightBeam', x, y, { tint: 0xffc890, duration: 1, fade: 'in', scale: 1.3, depth: 26, alpha: 0.6 });
    effects.play('explosion', x, y - 24, { scale: 1.1, depth: 28 });
    spells.wave(x, y, radius, 0xffb070, 0.6);
    spells.wave(x, y, radius * 0.6, 0xffffff, 0.35);
    for (let i = 0; i < 18 * effects.amount; i++) {
      const angle = randomAngle();
      const distance = 30 + Math.random() * radius;
      effects.play('phoenixPlume', x + Math.cos(angle) * distance, y - 60 - Math.random() * 80, {
        scaleX: Math.random() < 0.5 ? 1 : -1,
        scale: 0.5 + Math.random() * 0.5,
        vx: Math.cos(angle) * 30,
        vy: 24 + Math.random() * 26,
        spin: (Math.random() - 0.5) * 2,
        duration: 1.7,
        delay: 0.2 + Math.random() * 0.5,
        fade: 'late',
        depth: 42,
      });
    }
    pressGrass(x, y, radius * 1.6, 0);
    shake(0.5);
    flash(0.22, 0xffd8c0);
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
