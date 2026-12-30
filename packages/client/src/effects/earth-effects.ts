/** Hình của đất đá: những sự kiện 'effect' do chiêu Thể Tu và cú dậm của quái báo ra. */
import type { Shot } from '@ctl/shared';
import type { Point } from '../art/drawing/math';
import { SLAB_FRAMES, SLAB_SHAPES, STONE_SHAPES } from '../art/effects/axe-effects';
import { AMBER, GOLD } from './colors';
import type { EffectOptions } from './effect-system';
import type { SpellEffects } from './spell-effects';

const UPWARD = -Math.PI / 2;

/** Đá văng lên rồi rơi. */
export function throwStones(spells: SpellEffects, { x, y }: Point, count: number, speed: number, width = 20) {
  const { effects } = spells.stage;
  for (let i = 0; i < Math.ceil(count * effects.amount); i++) {
    const angle = UPWARD + (Math.random() - 0.5) * 2;
    const force = speed * (0.5 + Math.random() * 0.6);
    const shape = i % STONE_SHAPES;
    effects.play('stoneChunk', x + (Math.random() - 0.5) * width, y - 4, {
      fromFrame: shape,
      toFrame: shape + 1,
      vx: Math.cos(angle) * force,
      vy: Math.sin(angle) * force,
      gravity: 620,
      spin: (Math.random() - 0.5) * 16,
      duration: 0.55 + Math.random() * 0.4,
      fade: 'late',
      scale: 0.55 + Math.random() * 0.6,
      depth: 41,
    });
  }
}
/** Một phiến đất bật lên tại chỗ, đứng một nhịp rồi lún xuống. */
export function raiseSlab(spells: SpellEffects, x: number, y: number, options: EffectOptions = {}) {
  const shape = Math.floor(Math.random() * SLAB_SHAPES);
  spells.stage.effects.play('stoneSlab', x, y + 2, {
    fromFrame: shape * SLAB_FRAMES,
    toFrame: (shape + 1) * SLAB_FRAMES,
    duration: 0.7,
    scaleX: Math.random() < 0.5 ? 1 : -1,
    depth: 28,
    ...options,
  });
}
/** Vết nứt chạy tới đâu, đá bật lên tới đó, cỏ hai bên rạp ra. */
let slabSpacing = 0;
export function trailGroundCrack(spells: SpellEffects, { vx }: Shot, x: number, y: number) {
  slabSpacing++;
  const direction = Math.sign(vx) || 1;
  const groundY = y + 8;
  if (slabSpacing % 3 === 0) {
    raiseSlab(spells, x - direction * 20, groundY, { scale: 0.7 + Math.random() * 0.5 });
    spells.stage.pressGrass(x, groundY, 26, direction);
  }
  if (slabSpacing % 2 === 0) {
    spells.dust(x - direction * 14, groundY, -direction, 0.8);
  }
}

/** Rìu giáng xuống làm đất vỡ: hẹp thì rạn, rộng thì thành hố, phiến đá dựng quanh miệng hố. */
const BIG_QUAKE = 60;
function breakGround(spells: SpellEffects, x: number, y: number, radius: number) {
  const { effects, shake, kick, pressGrass } = spells.stage;
  const isBig = radius > BIG_QUAKE;
  effects.play('crater', x, y + 2, {
    scaleX: radius / 74,
    scaleY: Math.min(1.1, radius / 74),
    duration: isBig ? 2.6 : 1.4,
    fade: 'late',
    depth: 10,
  });
  spells.wave(x, y, radius * 1.1, AMBER, 0.42);
  spells.glow(x, y - 6, radius / 40, AMBER, 0.28);
  spells.spray(x, y, isBig ? 4 : 2, 50);
  throwStones(spells, { x, y }, isBig ? 14 : 6, isBig ? 300 : 210, radius * 0.7);
  pressGrass(x, y, radius * 1.3, 0);
  if (isBig) {
    spells.wave(x, y, radius * 0.7, 0xfff0d0, 0.3);
    for (const side of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        raiseSlab(spells, x + side * (radius * 0.5 + i * 15), y, {
          delay: 0.03 + i * 0.05,
          scale: 1.15 - i * 0.2,
          scaleX: side,
        });
      }
    }
    kick(0, 6);
  }
  shake(isBig ? 0.7 : 0.26);
}

/** Khai Thiên: trời nứt đôi, cây rìu linh khí khổng lồ bổ xuống, đất vỡ thành hàng phía trước. */
const CLEAVE = { ahead: 74, fallSeconds: 0.13 };
function cleaveSky(spells: SpellEffects, x: number, y: number, face: number) {
  const { effects, shake, flash, after, kick, pressGrass } = spells.stage;
  const landX = x + face * CLEAVE.ahead;
  effects.play('axeCleave', x, y + 2, { scaleX: face, scale: 1.12, depth: 41 });
  effects.play('skySplit', landX, y + 2, { duration: 0.6, depth: 14.5 });
  effects.play('giantAxe', x + face * 4, y - 14, {
    scaleX: face,
    rotation: -face * 0.7,
    spin: (face * 2.2) / CLEAVE.fallSeconds,
    duration: CLEAVE.fallSeconds,
    fade: 'none',
    depth: 40,
  });
  after(CLEAVE.fallSeconds * 1000, () => {
    effects.play('giantAxe', x + face * 4, y - 14, { scaleX: face, rotation: face * 1.5, duration: 0.34, depth: 40 });
    shake(0.95);
    kick(face * 4, 6);
    flash(0.26, 0xffe8c0);
    effects.play('crater', landX, y + 2, { scale: 1.1, duration: 2.6, fade: 'late', depth: 10 });
    spells.wave(landX, y, 86, AMBER, 0.45);
    spells.wave(landX, y, 50, 0xffffff, 0.28);
    throwStones(spells, { x: landX, y }, 16, 340, 60);
    pressGrass(landX, y, 130, face);
    for (let step = 0; step < 6; step++) {
      const groundX = x + face * (24 + step * 21);
      raiseSlab(spells, groundX, y, { delay: step * 0.035, scale: 1.3 - Math.abs(step - 3) * 0.16, scaleX: face });
      effects.burst('spark', groundX, y - 4, 4, 220, {
        tint: 0xffe0a8,
        additive: true,
        direction: UPWARD,
        spread: 1,
        lift: 0,
        duration: 0.5,
        gravity: 260,
        delay: step * 0.03,
      });
    }
  });
}

/** Tượng vàng nổ tung: vầng sáng, mảnh vàng bay tứ phía. */
function shatterStatue(spells: SpellEffects, x: number, y: number, radius: number) {
  const { effects, shake, flash, kick } = spells.stage;
  effects.play('shatter', x, y + 2, { depth: 42, scale: radius / 76 });
  effects.play('crater', x, y + 2, { scale: radius / 76, duration: 2, fade: 'late', depth: 10 });
  for (let i = 0; i < 26 * effects.amount; i++) {
    const angle = -Math.PI * Math.random();
    const force = 150 + Math.random() * 260;
    effects.play('orbitingPlate', x + (Math.random() - 0.5) * 40, y - 20 - Math.random() * 70, {
      vx: Math.cos(angle) * force,
      vy: Math.sin(angle) * force * 0.8,
      gravity: 480,
      spin: (Math.random() - 0.5) * 22,
      scale: 0.7 + Math.random() * 0.9,
      duration: 0.7 + Math.random() * 0.4,
      fade: 'late',
      depth: 43,
    });
  }
  spells.wave(x, y, radius * 1.2, GOLD, 0.5);
  spells.wave(x, y - 30, radius * 0.8, 0xffffff, 0.3);
  spells.spray(x, y, 4, 70);
  kick(0, 5);
  shake(0.9);
  flash(0.3, 0xffe8b0);
}

export const EARTH_EFFECTS = { quake: breakGround, cleave: cleaveSky, shatter: shatterStatue };
