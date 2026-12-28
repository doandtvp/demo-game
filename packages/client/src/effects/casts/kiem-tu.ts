import { PHYSICS } from '@ctl/shared';
import { GOLD, SKY } from '../colors';
import type { SpellEffects } from '../spell-effects';
import { drawBeam, forwardAngle } from './cast-kit';
import type { Cast, CastStyles } from './cast-kit';

export const KIEM_TU_CASTS: CastStyles = {
  kiem_khi: { color: SKY, circle: 'small', play: castSwordWave },
  ho_the: { color: SKY, circle: 'big', play: castSwordGuard },
  van_kiem: { color: SKY, circle: 'big', play: castSwordRain },
  truy_anh: { color: SKY, play: castShadowChase },
  ngu_kiem: { color: SKY, circle: 'big', play: castFlyingSwords },
  kiem_vuc: { color: 0xbfe8ff, circle: 'huge', play: castSwordDomain },
  kiem_dan: { color: GOLD, circle: 'huge', play: castCoreSword },
};

function castSwordWave(spells: SpellEffects, { at, face, alpha }: Cast) {
  const { effects } = spells.stage;
  const { x, y } = at();
  spells.dust(x - face * 6, y, -face, 1.2);
  effects.play('swordSweep', x + face * 8, y - 18, {
    tint: SKY,
    scaleX: face,
    scale: 0.92,
    delay: 0.11,
    duration: 0.22,
    alpha,
  });
  effects.burst('spark', x + face * 16, y - 16, 8, 170, {
    tint: 0xd8f6ff,
    additive: true,
    direction: forwardAngle(face),
    spread: 1,
    lift: 0,
    gravity: 0,
    duration: 0.3,
  });
}

function castSwordGuard(spells: SpellEffects, { at, alpha }: Cast) {
  for (let i = 0; i < 3; i++) {
    spells.stage.effects.play('shockwave', 0, -i * 11, {
      follow: at,
      tint: SKY,
      scale: 0.5,
      duration: 0.5,
      delay: i * 0.1,
      depth: 32,
      alpha,
    });
  }
}

function castSwordRain(spells: SpellEffects, cast: Cast) {
  const { at, face, alpha } = cast;
  const { x, y } = at();
  drawBeam(spells, { ...cast, alpha: 0.8 * alpha }, SKY, 0.8, 0.7);
  // trận đồ trên trời, nơi mưa kiếm rơi xuống
  spells.stage.effects.play('runeCircle', x + face * 62, y - 132, {
    tint: SKY,
    duration: 1.15,
    fade: 'in',
    scale: 1.15,
    depth: 39,
    alpha,
  });
}

/** Truy Ảnh: vệt kiếm căng dọc đường lướt, nhát chém nở ở cuối đường. */
function castShadowChase(spells: SpellEffects, { at, face, alpha }: Cast) {
  const { effects, after } = spells.stage;
  const { x, y } = at();
  const length = PHYSICS.dash * 0.36;
  for (const side of [-1, 1]) {
    spells.dust(x - face * 6, y, side, 1.1);
  }
  effects.play('swordStreak', x + face * length * 0.55, y - 15, {
    scaleX: face * ((length * 1.2) / 168),
    duration: 0.4,
    delay: 0.06,
    depth: 34,
    alpha,
  });
  effects.play('swordStreak', x + face * length * 0.5, y - 25, {
    scaleX: face * 0.55,
    scaleY: 0.4,
    duration: 0.3,
    delay: 0.13,
    depth: 33,
    alpha: 0.8 * alpha,
  });
  for (let i = 0; i < 14 * effects.amount; i++) {
    effects.sprite('spark', x + face * Math.random() * length, y - 6 - Math.random() * 26, {
      tint: SKY,
      additive: true,
      vx: face * (60 + Math.random() * 120),
      duration: 0.4,
      delay: Math.random() * 0.34,
      alpha,
    });
  }
  after(330, () => {
    const end = at();
    effects.play('swordSweep', end.x + face * 14, end.y - 18, {
      scaleX: face * 1.15,
      scale: 1.15,
      tint: GOLD,
      duration: 0.22,
      alpha,
    });
    effects.burst('spark', end.x + face * 12, end.y - 16, 10, 210, {
      tint: 0xffe8b0,
      additive: true,
      direction: forwardAngle(face),
      spread: 1.4,
      lift: 0,
      gravity: 0,
      duration: 0.32,
    });
  });
}

function castFlyingSwords(spells: SpellEffects, { at, face, alpha }: Cast) {
  const { effects } = spells.stage;
  effects.play('runeCircle', -face * 10, -44, {
    follow: at,
    tint: SKY,
    duration: 0.95,
    fade: 'in',
    scale: 0.62,
    scaleY: 2.4,
    depth: 27,
    alpha,
  });
  for (let i = 0; i < 6; i++) {
    effects.play('hit', -face * 10 + face * (i % 3) * 9, -34 - (i % 2) * 12, {
      follow: at,
      tint: SKY,
      scale: 0.42,
      delay: 0.14 + i * 0.09,
      depth: 34,
      alpha,
    });
  }
}

function castSwordDomain(spells: SpellEffects, cast: Cast) {
  drawBeam(spells, { ...cast, alpha: 0.8 * cast.alpha }, 0xcfeaff, 1.25, 1);
}

/** Kim đan rời khỏi người, lơ lửng trên đầu lớn dần tới lúc hóa kiếm. */
function castCoreSword(spells: SpellEffects, cast: Cast) {
  const { at, alpha } = cast;
  const { effects } = spells.stage;
  drawBeam(spells, { ...cast, alpha: 0.7 * alpha }, GOLD, 0.8, 0.7);
  effects.sprite('glow', 0, -58, {
    follow: at,
    tint: GOLD,
    additive: true,
    scale: 0.2,
    endScale: 5,
    duration: 0.5,
    fade: 'late',
    alpha,
  });
  for (let i = 0; i < 18 * effects.amount; i++) {
    const angle = (i / 18) * Math.PI * 2;
    effects.sprite('spark', Math.cos(angle) * 46, -58 + Math.sin(angle) * 46, {
      follow: at,
      tint: 0xffe8a8,
      additive: true,
      vx: -Math.cos(angle) * 110,
      vy: -Math.sin(angle) * 110,
      duration: 0.4,
      delay: (i % 6) * 0.03,
      fade: 'late',
      alpha,
    });
  }
}
