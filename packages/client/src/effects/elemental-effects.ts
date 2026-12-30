/** Hình của lửa, băng, sét, gió: những sự kiện 'effect' do chiêu Pháp Tu và đòn của quái báo ra. */
import { PHYSICS } from '@ctl/shared';
import type { Point } from '../art/drawing/math';
import { ELEMENT_BURST_FRAMES } from '../art/effects/element-effects';
import { ICE_SHARD_SHAPES } from '../art/effects/ice-effects';
import { BOLT_FRAMES, BOLT_SHAPES } from '../art/effects/lightning-effects';
import { randomAngle } from '../scene/scene-kit';
import { ELEMENT_COLORS } from './colors';
import type { EffectOptions } from './effect-system';
import type { SpellEffects } from './spell-effects';

const UPWARD = -Math.PI / 2;
/** Vết đen trên đất nhạt dần trong chừng này giây. */
const SCORCH_SECONDS = 2.2;

/** Đất cháy sém: vệt đen, vài sợi khói bốc lên. */
function scorchGround(spells: SpellEffects, x: number, y: number, radius: number, tint = 0x241418) {
  const { effects } = spells.stage;
  effects.play('groundShade', x, y + 1, {
    tint,
    scaleX: radius / 60,
    scaleY: 0.8,
    duration: SCORCH_SECONDS,
    fade: 'late',
    depth: 9,
  });
  for (let i = 0; i < 4 * effects.amount; i++) {
    effects.sprite('puff', x + (Math.random() - 0.5) * radius * 1.2, y - 3, {
      tint: 0x5c5058,
      vx: 6,
      vy: -22 - Math.random() * 16,
      scale: 0.5,
      endScale: 2.2,
      duration: 1 + Math.random() * 0.6,
      delay: 0.2 + Math.random() * 0.5,
      alpha: 0.4,
      depth: 27,
    });
  }
}
/** Mảnh vụn văng lên rồi rơi, mỗi mảnh xoay một kiểu. */
function throwPieces(
  spells: SpellEffects,
  effect: 'hotStone' | 'iceShard',
  { x, y }: Point,
  count: number,
  speed: number,
  options: EffectOptions & { shapes?: number } = {},
) {
  const { effects } = spells.stage;
  const { shapes = 1, ...rest } = options;
  for (let i = 0; i < Math.ceil(count * effects.amount); i++) {
    const angle = UPWARD + (Math.random() - 0.5) * 2.2;
    const force = speed * (0.5 + Math.random() * 0.6);
    const shape = i % shapes;
    effects.play(effect, x + (Math.random() - 0.5) * 24, y - 4 - Math.random() * 10, {
      fromFrame: shape,
      toFrame: shape + 1,
      vx: Math.cos(angle) * force,
      vy: Math.sin(angle) * force,
      gravity: 560,
      spin: (Math.random() - 0.5) * 18,
      duration: 0.6 + Math.random() * 0.4,
      fade: 'late',
      scale: 0.6 + Math.random() * 0.5,
      depth: 41,
      ...rest,
    });
  }
}

// ---------- Hỏa ----------
/** Sen lửa nở, đất gần đó cháy sém. */
function explodeFire(spells: SpellEffects, x: number, y: number, radius: number) {
  const { effects, shake } = spells.stage;
  effects.play('explosion', x, y, { scale: radius / 46 });
  spells.glow(x, y, 2.6, 0xff9040, 0.35);
  effects.burst('spark', x, y, 14, 210, { tint: 0xffc060, additive: true, duration: 0.55, gravity: 260 });
  for (let i = 0; i < 8 * effects.amount; i++) {
    effects.sprite('petal', x + (Math.random() - 0.5) * radius, y - Math.random() * radius * 0.5, {
      tint: i % 2 ? 0xff8a3c : 0xffd878,
      vx: (Math.random() - 0.5) * 50,
      vy: -30 - Math.random() * 40,
      gravity: 50,
      spin: 6,
      duration: 0.9,
    });
  }
  const floorY = effects.floorBelow(x, y);
  if (floorY - y < radius) {
    scorchGround(spells, x, floorY, radius * 0.8);
  }
  shake(0.34);
}

/** Bóng tảng đá lớn dần trên đất, rồi đá mới lao chéo xuống. */
const FALL_SECONDS = 0.72;
const METEOR_WARNING = 0.95;
function callMeteor(spells: SpellEffects, x: number, y: number, radius: number) {
  const { effects } = spells.stage;
  const side = Math.random() < 0.5 ? 1 : -1;
  const [distanceX, distanceY] = [0.52 * 330, 0.854 * 330];
  effects.play('groundShade', x, y + 1, {
    tint: 0x180a10,
    scaleX: radius / 150,
    scaleY: 0.5,
    endScale: 2.6,
    duration: METEOR_WARNING,
    fade: 'none',
    depth: 10,
  });
  effects.play('runeCircle', x, y, {
    tint: 0xff7a3a,
    duration: 1,
    fade: 'in',
    scale: radius / 57,
    depth: 26,
    alpha: 0.8,
  });
  effects.play('meteor', x - side * distanceX, y - distanceY, {
    scaleX: side,
    vx: (side * distanceX) / FALL_SECONDS,
    vy: distanceY / FALL_SECONDS,
    delay: METEOR_WARNING - FALL_SECONDS,
    duration: FALL_SECONDS,
    fade: 'none',
    depth: 41,
  });
  for (let i = 0; i < 14 * effects.amount; i++) {
    effects.sprite('glow', x + (Math.random() - 0.5) * radius * 1.6, y - 2, {
      tint: i % 2 ? 0xff9040 : 0xffd070,
      additive: true,
      scale: 0.16,
      vy: -50 - Math.random() * 60,
      duration: 0.7,
      delay: Math.random() * 0.6,
    });
  }
}
/** Chạm đất trắng một khung, cột lửa hình nấm, đá nung văng khắp nơi. */
function hitMeteor(spells: SpellEffects, x: number, y: number, radius: number) {
  const { effects, shake, flash, kick, pressGrass } = spells.stage;
  flash(0.62, 0xfff4e0);
  kick(0, 7);
  shake(0.9);
  effects.play('meteorImpact', x, y + 2, { depth: 40, scale: radius / 72 });
  effects.play('groundFire', x, y + 2, { depth: 26, duration: 1.9, fade: 'late', scaleX: radius / 88 });
  spells.wave(x, y, radius * 1.3, 0xffd8a0, 0.5);
  spells.wave(x, y, radius * 0.8, 0xffffff, 0.3);
  scorchGround(spells, x, y, radius);
  throwPieces(spells, 'hotStone', { x, y }, 14, 330);
  effects.burst('spark', x, y - 12, 24, 280, {
    tint: 0xffc060,
    additive: true,
    duration: 0.8,
    gravity: 300,
    direction: UPWARD,
    spread: 2.8,
  });
  spells.spray(x, y, 4, 80);
  pressGrass(x, y, radius * 1.6, 0);
}

// ---------- Băng ----------
const ICE = { creepSeconds: 0.09, growSeconds: 0.26, holdSeconds: 0.62 };
/** Sương bò trước, băng mọc sau, đứng một nhịp rồi vỡ thành mảnh. */
function freezeGround(spells: SpellEffects, x: number, y: number) {
  const { effects, shake, after, dim, pressGrass } = spells.stage;
  dim(0.24, 0.8);
  effects.play('frostCreep', x, y + 2, { depth: 28 });
  pressGrass(x, y, 70, 0);
  effects.play('iceSpikes', x, y + 1, {
    depth: 27,
    delay: ICE.creepSeconds,
    duration: ICE.growSeconds,
    fade: 'none',
    onDone: () => {
      effects.play('iceSpikes', x, y + 1, { fromFrame: 9, duration: ICE.holdSeconds, fade: 'none', depth: 27 });
      shake(0.26);
      spells.wave(x, y, 74, 0xd8f4ff, 0.4);
    },
  });
  effects.burst('spark', x, y - 16, 14, 120, {
    tint: 0xe0f8ff,
    additive: true,
    duration: 0.8,
    gravity: 60,
    delay: 0.2,
  });
  // băng vỡ vụn khi hết tác dụng
  after((ICE.creepSeconds + ICE.growSeconds + ICE.holdSeconds) * 1000, () => {
    for (const offset of [-46, -16, 16, 46]) {
      throwPieces(spells, 'iceShard', { x: x + offset, y: y - 8 }, 5, 210, { shapes: ICE_SHARD_SHAPES });
    }
    effects.play('groundShade', x, y + 1, {
      tint: 0xa8e4ff,
      scaleX: 1.1,
      scaleY: 0.7,
      duration: 1.4,
      fade: 'late',
      depth: 9,
    });
    shake(0.14);
  });
}

// ---------- Lôi ----------
interface LightningStyle {
  boltScale: number;
  boltTime: number;
  zapScale: number;
  glowScale: number;
  waveRadius: number;
  shake: number;
  flash: number;
}
const OWN_THUNDER: LightningStyle = {
  boltScale: 0.85,
  boltTime: 0.26,
  zapScale: 0.9,
  glowScale: 1.8,
  waveRadius: 34,
  shake: 0.24,
  flash: 0.06,
};
const HOSTILE_BOLT: LightningStyle = {
  boltScale: 1.15,
  boltTime: 0.34,
  zapScale: 1,
  glowScale: 2.8,
  waveRadius: 50,
  shake: 0.42,
  flash: 0.16,
};
const BOLT_HEIGHT = 280;
function strikeLightning(spells: SpellEffects, x: number, y: number, style: LightningStyle) {
  const { effects, shake, flash } = spells.stage;
  const firstFrame = Math.floor(Math.random() * BOLT_SHAPES) * BOLT_FRAMES;
  const scaleX = Math.random() < 0.5 ? 1 : -1;
  // đụn mây đen lóe sáng ở gốc tia sét
  effects.play('cloudBank', x - 34, y - BOLT_HEIGHT * style.boltScale + 6, {
    tint: 0x6a5c94,
    scale: 0.9,
    duration: 0.5,
    fade: 'in',
    depth: 42,
    alpha: 0.9,
  });
  effects.play('lightningBolt', x, y + 1, {
    fromFrame: firstFrame,
    toFrame: firstFrame + BOLT_FRAMES,
    depth: 43,
    scale: style.boltScale,
    scaleX,
    fade: 'none',
    duration: style.boltTime,
  });
  effects.play('lightningStrike', x, y + 2, { depth: 42, scale: style.zapScale });
  spells.glow(x, y - 8, style.glowScale, 0xa890ff, 0.3);
  spells.wave(x, y, style.waveRadius, 0xd8ccff, 0.35);
  effects.burst('spark', x, y - 4, 10, 190, {
    tint: 0xe8e0ff,
    additive: true,
    direction: UPWARD,
    spread: 2.4,
    lift: 0,
    duration: 0.45,
    gravity: 320,
  });
  scorchGround(spells, x, y, 22 * style.zapScale, 0x1c1430);
  shake(style.shake);
  flash(style.flash, 0xd8ccff);
}
/** Sét đánh xuống rồi đất còn cháy một lúc: đừng đứng lại chỗ cũ. */
function igniteGround(spells: SpellEffects, x: number, y: number, radius: number) {
  const { effects, findHazard } = spells.stage;
  strikeLightning(spells, x, y, { ...HOSTILE_BOLT, zapScale: radius / 17, flash: 0.08, shake: 0.24 });
  effects.play('groundFire', x, y + 2, {
    duration: Math.max(0.6, findHazard('fire', x)?.linger ?? 0),
    fade: 'late',
    depth: 26,
    scaleX: radius / 76,
    scaleY: 0.9,
  });
}

// ---------- Phong ----------
/** Lốc đi từ sát người ra xa, cuốn lá và bụi theo, cỏ dọc đường rạp xuống. */
function sendTornado(spells: SpellEffects, x: number, y: number, direction: number) {
  const { effects, shake, after, pressGrass } = spells.stage;
  const speed = direction * 104;
  effects.play('tornado', x + direction * 16, y + 2, {
    vx: speed,
    delay: 0.1,
    duration: 1.75,
    fade: 'late',
    depth: 36,
    alpha: 0.96,
  });
  for (let step = 0; step < 8; step++) {
    after(140 + step * 190, () => {
      const centerX = x + direction * (18 + step * 19);
      spells.dust(centerX, y, step % 2 ? 1 : -1, 1.1);
      pressGrass(centerX, y, 40, step % 2 ? 1 : -1);
      for (let i = 0; i < 4 * effects.amount; i++) {
        const angle = randomAngle();
        effects.sprite('leaf', centerX, y - 20 - Math.random() * 80, {
          tint: i % 2 ? 0x9fe070 : 0xe8c878,
          vx: speed,
          vy: -34,
          spin: 10,
          duration: 0.8,
          orbit: { radiusX: 44, radiusY: 9, angle, speed: 9, shrink: 1.5 },
        });
      }
    });
  }
  shake(0.2);
}

// ---------- Thuấn di ----------
/** Người tan thành bùa giấy; bùa tung ra rồi bay tới chỗ mới ráp lại. */
const SLIPS = { count: 16, seconds: 1, arriveMs: 300 };
function openRift(spells: SpellEffects, x: number, y: number, direction: number) {
  const { effects, after, playerPosition } = spells.stage;
  const me = playerPosition();
  const isMine = Math.abs(me.x - x) < 14 && Math.abs(me.y - y) < 14;
  const landing = () => (isMine ? playerPosition() : { x: x + direction * PHYSICS.dash * 0.34, y });
  for (let i = 0; i < SLIPS.count * effects.amount; i++) {
    const height = (i / SLIPS.count) * 34;
    const angle = randomAngle();
    effects.play('talismanSlip', x + (Math.random() - 0.5) * 14, y - 2 - height, {
      vx: Math.cos(angle) * 90 - direction * 40,
      vy: Math.sin(angle) * 60 - 20,
      drag: 2,
      spin: (Math.random() - 0.5) * 10,
      scale: 0.7,
      duration: SLIPS.seconds,
      fade: 'none',
      depth: 41,
      homeTo: () => ({ x: landing().x, y: landing().y - height }),
    });
  }
  effects.play('talismanSign', x, y, { tint: 0xd8b8ff, scale: 0.62, duration: 0.34, depth: 33 });
  after(SLIPS.arriveMs, () => {
    const spot = landing();
    effects.play('talismanSign', spot.x, spot.y, {
      tint: 0xd8b8ff,
      scale: 0.8,
      fromFrame: 5,
      duration: 0.4,
      depth: 33,
    });
    spells.wave(spot.x, spot.y, 34, 0xd8b8ff, 0.35);
    effects.burst('spark', spot.x, spot.y - 16, 12, 130, {
      tint: 0xe8d0ff,
      additive: true,
      gravity: 0,
      duration: 0.45,
    });
  });
}

// ---------- Ngũ hành ----------
const BURST_SCALE = 1.34;
const LAST_ELEMENT = 4;
function burstElement(spells: SpellEffects, x: number, y: number, index: number) {
  const { effects, shake, kick, pressGrass } = spells.stage;
  const tint = ELEMENT_COLORS[index];
  const fromFrame = index * ELEMENT_BURST_FRAMES;
  effects.play('elementBurst', x, y + 2, {
    fromFrame,
    toFrame: fromFrame + ELEMENT_BURST_FRAMES,
    duration: 0.46,
    scale: BURST_SCALE,
    depth: 41,
  });
  spells.glow(x, y - 24, 2.6, tint, 0.3);
  spells.wave(x, y, 82, tint, 0.4);
  pressGrass(x, y, 90, 0);
  kick(0, 2);
  shake(0.2);
  if (index === LAST_ELEMENT) {
    stampSeal(spells, x, y);
  }
}
/** Đủ năm hệ thì hợp thành một ấn lớn, xoay chậm dần rồi đóng xuống đất. */
const SEAL = { delayMs: 260, seconds: 0.36 };
function stampSeal(spells: SpellEffects, x: number, y: number) {
  const { effects, after, shake, flash, dim } = spells.stage;
  dim(0.5, 0.8);
  after(SEAL.delayMs, () => {
    effects.play('fiveSeal', x, y - 52, {
      tint: 0xfff0c0,
      scale: 1.5,
      endScale: 0.62,
      spin: 7,
      vy: 60,
      duration: SEAL.seconds,
      fade: 'none',
      depth: 43,
    });
    after(SEAL.seconds * 1000, () => {
      effects.play('fiveSeal', x, y - 2, {
        tint: 0xffe8a0,
        scaleX: 1.3,
        scaleY: 0.36,
        duration: 1.1,
        fade: 'late',
        depth: 26,
      });
      ELEMENT_COLORS.forEach((tint, i) => {
        spells.wave(x, y, 60 + i * 18, tint, 0.4 + i * 0.05);
        effects.burst('spark', x, y - 10, 5, 240, {
          tint,
          additive: true,
          direction: UPWARD,
          spread: 2.6,
          duration: 0.6,
        });
      });
      flash(0.24, 0xfff0d0);
      shake(0.6);
    });
  });
}

export const ELEMENTAL_EFFECTS = {
  boom: explodeFire,
  ice: freezeGround,
  thunder: (spells: SpellEffects, x: number, y: number) => strikeLightning(spells, x, y, OWN_THUNDER),
  bolt: (spells: SpellEffects, x: number, y: number, radius: number) =>
    strikeLightning(spells, x, y, { ...HOSTILE_BOLT, zapScale: radius / 17 }),
  fire: igniteGround,
  tornado: sendTornado,
  blink: openRift,
  field(spells: SpellEffects, x: number, y: number, radius: number) {
    const { effects, shake } = spells.stage;
    effects.play('lightningField', x, y + 2, { depth: 36, scale: radius / 52 });
    spells.glow(x, y - 16, 2.2, 0xb090ff, 0.35);
    shake(0.3);
    effects.burst('spark', x, y - 16, 16, 200, { tint: 0xe8dcff, additive: true, gravity: 0, duration: 0.5 });
    for (let i = 0; i < 6 * effects.amount; i++) {
      effects.play('talismanSlip', x + (Math.random() - 0.5) * 50, y - 10 - Math.random() * 40, {
        tint: 0xc8a8ff,
        vy: 20,
        spin: 4,
        scale: 0.6,
        duration: 0.7,
        depth: 37,
      });
    }
  },
  meteor: callMeteor,
  impact: hitMeteor,
  elementBurst: burstElement,
};
