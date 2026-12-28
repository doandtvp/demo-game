import { ICE, LEAF, WIND } from '../colors';
import type { SpellEffects } from '../spell-effects';
import { drawBeam, forwardAngle } from './cast-kit';
import type { Cast, CastStyles } from './cast-kit';

const SUN = 0xffc050;
const STARLIGHT = 0xa8c8ff;

export const CUNG_TU_CASTS: CastStyles = {
  truy_hon: { color: WIND, circle: 'small', play: castSeekers },
  dinh_than: { color: ICE, circle: 'small', play: (spells, cast) => snapString(spells, cast, ICE, 0.14) },
  xuyen_van: { color: LEAF, circle: 'small', play: castPiercing },
  hoi_yen: { color: WIND, play: castSwallowStep },
  lac_tinh: { color: LEAF, circle: 'big', play: castStarfall },
  xa_nhat: { color: SUN, circle: 'huge', play: castSunShot },
  cuu_tinh: { color: STARLIGHT, circle: 'big', play: castNineStars },
};

/** Dây cung bật: tia lóe ở tay cầm cung và một vòng khí dội ra. */
function snapString(spells: SpellEffects, { at, face, alpha }: Cast, tint: number, delay: number, scale = 0.34) {
  const { effects } = spells.stage;
  effects.play('hit', face * 20, -17, { follow: at, tint, scale: 0.6, delay, alpha });
  effects.play('shockwave', face * 22, -17, {
    follow: at,
    tint,
    rotation: Math.PI / 2,
    scale,
    duration: 0.28,
    delay,
    alpha,
  });
}

function castSeekers(spells: SpellEffects, cast: Cast) {
  for (const delay of [0.12, 0.2, 0.28]) {
    snapString(spells, cast, WIND, delay, 0.22);
  }
}

function castPiercing(spells: SpellEffects, cast: Cast) {
  const { at, face } = cast;
  snapString(spells, cast, LEAF, 0.16, 0.5);
  spells.stage.after(160, () => {
    const { x, y } = at();
    spells.dust(x - face * 8, y, -face, 1.3);
    spells.stage.effects.burst('spark', x + face * 24, y - 17, 12, 220, {
      tint: 0xe0ffc8,
      additive: true,
      direction: forwardAngle(face),
      spread: 0.8,
      lift: 0,
      gravity: 0,
      duration: 0.3,
    });
  });
}

/** Lùi như chim én: lông vũ và gió xoáy ở chỗ vừa rời đi. */
function castSwallowStep(spells: SpellEffects, cast: Cast) {
  const { at, face, alpha } = cast;
  const { effects } = spells.stage;
  const { x, y } = at();
  spells.dust(x + face * 6, y, face, 1.3);
  effects.play('shockwave', x, y, { tint: WIND, scale: 0.44, duration: 0.3, depth: 26, alpha });
  for (let i = 0; i < 12 * effects.amount; i++) {
    effects.sprite('leaf', x + (Math.random() - 0.5) * 24, y - 6 - Math.random() * 28, {
      tint: i % 3 ? 0xc8ffe4 : 0xffffff,
      vx: face * (20 + Math.random() * 50),
      vy: -10 - Math.random() * 30,
      gravity: 40,
      spin: 7,
      duration: 0.7,
      alpha,
    });
  }
  for (const delay of [0.1, 0.18, 0.26]) {
    snapString(spells, cast, WIND, delay, 0.22);
  }
}

/** Một mũi tên bay vút lên trời, cột sáng theo sau. */
function castStarfall(spells: SpellEffects, cast: Cast) {
  const { at, face, alpha } = cast;
  const { effects, after } = spells.stage;
  drawBeam(spells, { ...cast, alpha: 0.5 * alpha }, LEAF, 0.7, 0.6);
  after(300, () => {
    const { x, y } = at();
    effects.play('pierceArrow', x + face * 4, y - 40, {
      rotation: -Math.PI / 2 + face * 0.18,
      vx: face * 110,
      vy: -620,
      duration: 0.4,
      fade: 'late',
      scale: 0.8,
      depth: 41,
      alpha,
    });
    spells.glow(x + face * 4, y - 34, 1, LEAF, 0.3, alpha);
  });
}

/** Ánh nắng từ khắp nơi tụ về đầu mũi tên, buông dây thì lóe một vòng lớn. */
function castSunShot(spells: SpellEffects, cast: Cast) {
  const { at, face, alpha } = cast;
  const { effects, after, shake } = spells.stage;
  for (let i = 0; i < 26 * effects.amount; i++) {
    const angle = Math.random() * Math.PI * 2;
    const distance = 40 + Math.random() * 40;
    const flight = 0.4;
    effects.sprite('spark', face * 22 + Math.cos(angle) * distance, -16 + Math.sin(angle) * distance, {
      follow: at,
      tint: i % 2 ? SUN : 0xfff0c0,
      additive: true,
      vx: (-Math.cos(angle) * distance) / flight,
      vy: (-Math.sin(angle) * distance) / flight,
      duration: flight,
      delay: Math.random() * 0.3,
      fade: 'late',
      alpha,
    });
  }
  effects.sprite('glow', face * 22, -16, {
    follow: at,
    tint: SUN,
    additive: true,
    scale: 0.3,
    endScale: 3.4,
    duration: 0.7,
    fade: 'late',
    alpha: 0.7 * alpha,
  });
  after(700, () => {
    const { x, y } = at();
    snapString(spells, cast, 0xffe0a0, 0, 0.9);
    spells.dust(x - face * 8, y, -face, 1.5);
    shake(0.35);
  });
}

/** Vòng sao dựng đứng trước mặt, mỗi mũi tên đi qua lại dội một nhịp. */
function castNineStars(spells: SpellEffects, cast: Cast) {
  const { at, face, alpha } = cast;
  spells.stage.effects.play('runeCircle', face * 26, -18, {
    follow: at,
    tint: STARLIGHT,
    rotation: Math.PI / 2,
    scale: 0.5,
    duration: 1.1,
    fade: 'in',
    depth: 32,
    alpha,
  });
  for (let i = 0; i < 9; i++) {
    snapString(spells, cast, i % 2 ? STARLIGHT : 0xffe9a0, 0.15 + i * 0.09, i === 8 ? 0.5 : 0.2);
  }
}
