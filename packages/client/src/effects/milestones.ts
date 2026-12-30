/** Bốn mốc lớn của người tu hành: lên cấp, đột phá, độ kiếp, ngã xuống rồi hồi lại. */
import type { Point } from '../art/drawing/math';
import { BOLT_FRAMES, BOLT_SHAPES } from '../art/effects/lightning-effects';
import { GOLD } from './colors';
import type { EffectOptions } from './effect-system';
import type { SpellEffects } from './spell-effects';

const JADE_LIGHT = 0xb8fff0;
const THUNDER = 0xc8b4ff;
const SOUL = 0x9fe8ff;
const UP = -Math.PI / 2;

/** Đốm linh khí từ quanh đó bay xoáy vào người. */
function drawInSpirit(spells: SpellEffects, at: () => Point, tints: readonly number[], count: number, seconds = 0.6) {
  const { effects } = spells.stage;
  for (let i = 0; i < count * effects.amount; i++) {
    const reach = 60 + Math.random() * 60;
    effects.sprite('glow', 0, -18, {
      follow: at,
      tint: tints[i % tints.length],
      additive: true,
      scale: 0.14 + Math.random() * 0.1,
      duration: seconds,
      delay: Math.random() * 0.3,
      fade: 'in',
      depth: 41,
      orbit: { radiusX: reach, radiusY: reach * 0.6, angle: Math.random() * Math.PI * 2, speed: 3.4, shrink: 0 },
    });
  }
}
/** Đốm sáng bốc thẳng lên quanh người. */
function liftSparks(spells: SpellEffects, at: () => Point, tint: number, count: number, width = 70) {
  const { effects } = spells.stage;
  for (let i = 0; i < count * effects.amount; i++) {
    effects.sprite('spark', (Math.random() - 0.5) * width, -Math.random() * 6, {
      follow: at,
      tint,
      additive: true,
      vy: -50 - Math.random() * 90,
      duration: 1.2,
      delay: Math.random() * 0.7,
    });
  }
}

/** Lên cấp: linh khí tụ vào, hai dải vàng cuốn từ chân lên quá đầu rồi bung thành hào quang. */
export function showLevelUp(spells: SpellEffects, at: () => Point) {
  const { effects, after, flash, shake, pressGrass } = spells.stage;
  drawInSpirit(spells, at, [GOLD, 0xffffff], 18, 0.34);
  effects.play('spiritCoil', 0, 2, { follow: at, tint: 0xffe28c, delay: 0.1, scale: 1.06, depth: 33 });
  effects.play('lightBeam', 0, 2, { follow: at, tint: GOLD, duration: 1.3, fade: 'in', depth: 26, alpha: 0.7 });
  after(420, () => {
    const { x, y } = at();
    flash(0.24, 0xfff0c0);
    shake(0.25);
    effects.play('sunHalo', 0, -34, {
      follow: at,
      tint: GOLD,
      scale: 0.4,
      endScale: 2.2,
      spin: 1.1,
      duration: 0.9,
      fade: 'late',
      depth: 25,
    });
    for (let i = 0; i < 2; i++) {
      effects.play('shockwave', x, y, {
        tint: i ? 0xffffff : GOLD,
        scale: 1.3,
        duration: 0.7,
        delay: i * 0.14,
        depth: 26,
      });
    }
    pressGrass(x, y, 90, 0);
    liftSparks(spells, at, GOLD, 26);
  });
}

type Breakthrough = (spells: SpellEffects, at: () => Point) => void;
/** Lên Trúc Cơ: đắp nền cho đời tu. Bệ ngọc ba bậc trồi lên dưới chân, bốn cột quấn mây dựng quanh. */
const layFoundation: Breakthrough = (spells, at) => {
  const { effects, after, dim, shake, flash, kick, pressGrass } = spells.stage;
  const { x, y } = at();
  dim(0.5, 2.4, 0x0c2c34);
  drawInSpirit(spells, at, [JADE_LIGHT, 0xffffff, 0x78d8c8], 30);
  const dais = { depth: 24, alpha: 0.96 };
  effects.play('jadeDais', x, y + 22, {
    ...dais,
    vy: -70,
    duration: 0.3,
    fade: 'none',
    onDone: () => effects.play('jadeDais', x, y + 1, { ...dais, duration: 2.1, fade: 'late' }),
  });
  spells.spray(x, y, 3, 70);
  shake(0.6);
  [-46, 46, -74, 74].forEach((offset, i) => {
    after(260 + i * 130, () => {
      const isNear = i < 2;
      const pillar = { scale: isNear ? 1 : 0.8, depth: isNear ? 25 : 23, alpha: isNear ? 1 : 0.85 };
      const footY = y + (isNear ? 3 : -2);
      effects.play('jadePillar', x + offset, footY + 46, {
        ...pillar,
        vy: -46 / 0.12,
        duration: 0.12,
        fade: 'none',
        onDone: () =>
          effects.play('jadePillar', x + offset, footY, { ...pillar, duration: 1.9 - i * 0.13, fade: 'late' }),
      });
      spells.dust(x + offset, y, Math.sign(offset), 1.2);
      kick(0, 2);
      shake(0.3);
    });
  });
  after(860, () => {
    flash(0.6, 0xe0fff4);
    shake(0.7);
    effects.play('spiritCoil', 0, 2, { follow: at, tint: JADE_LIGHT, scale: 1.3, depth: 33 });
    effects.play('lightBeam', 0, 2, { follow: at, tint: JADE_LIGHT, duration: 1.7, fade: 'in', scale: 1.7, depth: 26 });
    effects.play('sunHalo', 0, -38, {
      follow: at,
      tint: JADE_LIGHT,
      scale: 0.7,
      endScale: 1.7,
      spin: 0.7,
      duration: 1.5,
      fade: 'late',
      depth: 22,
    });
    for (let i = 0; i < 3; i++) spells.wave(x, y, 90 + i * 50, i % 2 ? 0xffffff : JADE_LIGHT, 0.6 + i * 0.16);
    pressGrass(x, y, 180, 0);
    liftSparks(spells, at, JADE_LIGHT, 40, 150);
  });
};

/** Lên Kim Đan: cảnh tối sầm, chín luồng khí xoáy vào ngực kết thành một viên đan vàng rồi chiếu sáng cả vùng. */
const CORE_HEIGHT = 22;
const formGoldenCore: Breakthrough = (spells, at) => {
  const { effects, dim, shake, flash, pressGrass } = spells.stage;
  dim(0.82, 1.7, 0x120804);
  for (let i = 0; i < 9; i++) {
    for (let bead = 0; bead < 5; bead++) {
      effects.sprite('glow', 0, -CORE_HEIGHT, {
        follow: at,
        tint: bead ? 0xffb840 : 0xfff4c0,
        additive: true,
        scale: 0.36 - bead * 0.05,
        duration: 0.86,
        delay: bead * 0.035 + i * 0.03,
        fade: 'none',
        depth: 41,
        orbit: { radiusX: 150, radiusY: 84, angle: (i / 9) * Math.PI * 2, speed: 4.6, shrink: 0 },
      });
    }
  }
  drawInSpirit(spells, at, [GOLD, 0xffffff], 26, 0.9);
  effects.play('innerCore', 0, -CORE_HEIGHT, {
    follow: at,
    scale: 0.14,
    endScale: 4.4,
    duration: 1.1,
    delay: 0.3,
    fade: 'none',
    depth: 42,
    onDone: () => {
      const { x, y } = at();
      flash(1, 0xfff4d0);
      shake(1);
      effects.play('innerCore', 0, -CORE_HEIGHT, {
        follow: at,
        scale: 0.62,
        endScale: 0.3,
        duration: 1.3,
        fade: 'late',
        depth: 42,
      });
      // hai vầng hào quang xoay ngược nhau, tia sáng tỏa tám hướng
      for (const [scale, spin, delay] of [
        [0.6, 0.9, 0],
        [0.9, -0.6, 0.1],
      ]) {
        effects.play('sunHalo', 0, -CORE_HEIGHT, {
          follow: at,
          tint: GOLD,
          scale,
          endScale: 2.1,
          spin,
          delay,
          duration: 1.6,
          fade: 'late',
          depth: 25,
        });
      }
      for (let i = 0; i < 8; i++) {
        effects.play('lightBeam', 0, -CORE_HEIGHT, {
          follow: at,
          tint: i % 2 ? 0xfff0b0 : GOLD,
          rotation: (i / 8) * Math.PI * 2 + 0.2,
          spin: 0.16,
          duration: 1.3,
          fade: 'in',
          scale: 0.9,
          depth: 24,
          alpha: 0.5,
        });
      }
      for (let i = 0; i < 4; i++) spells.wave(x, y, 80 + i * 50, i % 2 ? 0xffffff : GOLD, 0.6 + i * 0.14);
      effects.burst('spark', x, y - CORE_HEIGHT, 60, 280, { tint: GOLD, additive: true, duration: 1.5, gravity: 40 });
      liftSparks(spells, at, GOLD, 34, 170);
      pressGrass(x, y, 220, 0);
    },
  });
};
/** Vị trí trong bảng là cảnh giới vừa rời đi, như bảng độ kiếp. */
const BREAKTHROUGHS: readonly Breakthrough[] = [layFoundation, formGoldenCore];
export function showBreakthrough(spells: SpellEffects, at: () => Point, fromRealm: number) {
  (BREAKTHROUGHS[fromRealm] ?? formGoldenCore)(spells, at);
}

function flashBolt(spells: SpellEffects, { x, y }: Point, shape: number, options: EffectOptions) {
  const fromFrame = (shape % BOLT_SHAPES) * BOLT_FRAMES;
  spells.stage.effects.play('lightningBolt', x, y, {
    fromFrame,
    toFrame: fromFrame + BOLT_FRAMES,
    duration: 0.3,
    fade: 'none',
    ...options,
  });
}
/** Mây kiếp kéo từ hai phía tới che đỉnh đầu, chớp chạy trong mây. */
export function gatherThunderclouds(spells: SpellEffects, at: () => Point) {
  const { effects, after, dim, flash, shake } = spells.stage;
  const { x, y } = at();
  dim(0.6, 1.5, 0x100a24);
  shake(0.5);
  for (let i = 0; i < 6; i++) {
    const side = i % 2 ? 1 : -1;
    effects.play('cloudBank', x + side * (190 - i * 13), y - 128 + (i % 3) * 13, {
      tint: i % 3 ? 0x584878 : 0x3c3060,
      scaleX: side,
      vx: -side * (250 - i * 20),
      drag: 1.6,
      duration: 1.9,
      fade: 'late',
      depth: 24 + (i % 3) * 0.1,
      alpha: 0.95,
    });
  }
  for (let i = 0; i < 4; i++) {
    after(420 + i * 210, () => {
      const boltX = x + (i % 2 ? 1 : -1) * (40 + i * 26);
      // tia chớp nằm ngang, chạy luồn trong mây chứ chưa đánh xuống
      flashBolt(spells, { x: boltX + 40, y: y - 112 }, i, { rotation: Math.PI / 2, scale: 0.5, depth: 25 });
      spells.glow(boltX, y - 112, 3.4, THUNDER, 0.2);
      if (i % 2) flash(0.24, 0xe0d0ff);
    });
  }
}

/** Kiếp lôi đánh gục: sét đen giáng xuống, khói cháy bốc lên từ người. */
export function showTribulationLost(spells: SpellEffects, at: () => Point) {
  const { effects, dim, flash, shake } = spells.stage;
  const { x, y } = at();
  flash(0.6, 0x400818);
  dim(0.72, 1.8, 0x14040c);
  shake(0.8);
  flashBolt(spells, { x, y: y + 1 }, 1, { tint: 0xf0a0c0, scale: 1.2, depth: 43 });
  effects.play('lightningStrike', x, y, { tint: 0xc06890, depth: 41 });
  effects.play('crater', x, y + 2, { scaleX: 0.8, scaleY: 0.7, depth: 10, duration: 2.4, fade: 'late' });
  for (let i = 0; i < 5; i++) {
    effects.play('smoke', x + (i - 2) * 9, y - 26 - Math.random() * 14, {
      tint: 0x4c4058,
      vy: -24 - Math.random() * 16,
      delay: 0.2 + i * 0.2,
      scale: 0.36,
      alpha: 0.8,
      depth: 41,
    });
  }
}

/** Ngã xuống: cảnh nhạt màu, hồn phách rời thân bay lên. */
export function showDeath(spells: SpellEffects, at: () => Point) {
  const { effects, dim } = spells.stage;
  dim(0.5, 2.4, 0x18141c);
  for (let i = 0; i < 16 * effects.amount; i++) {
    effects.sprite('glow', (Math.random() - 0.5) * 34, -4 - Math.random() * 10, {
      follow: at,
      tint: i % 3 ? SOUL : 0xffffff,
      additive: true,
      scale: 0.12 + Math.random() * 0.12,
      vx: (Math.random() - 0.5) * 14,
      vy: -26 - Math.random() * 34,
      duration: 1.8,
      delay: 0.3 + Math.random() * 0.8,
      fade: 'in',
      depth: 41,
    });
  }
}
/** Hồi sinh: hồn phách tụ về thành dải sáng cuốn quanh thân, một cột sáng đỡ người đứng dậy. */
export function showRevival(spells: SpellEffects, at: () => Point) {
  const { effects, after } = spells.stage;
  drawInSpirit(spells, at, [SOUL, 0xffffff], 26, 0.7);
  effects.play('lightBeam', 0, 2, { follow: at, tint: SOUL, duration: 1.4, fade: 'in', scale: 0.9, depth: 26 });
  effects.play('spiritCoil', 0, 2, { follow: at, tint: 0xc8f4ff, delay: 0.24, depth: 33 });
  after(620, () => {
    const { x, y } = at();
    spells.wave(x, y, 70, SOUL, 0.6);
    spells.glow(x, y - 18, 2.4, SOUL, 0.5);
    effects.burst('spark', x, y - 18, 18, 130, {
      tint: 0xe0fbff,
      additive: true,
      direction: UP,
      spread: 2,
      duration: 0.8,
      gravity: 60,
    });
  });
}
