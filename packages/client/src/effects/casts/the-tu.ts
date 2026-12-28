import { AMBER, GOLD } from '../colors';
import type { SpellEffects } from '../spell-effects';
import { drawBeam, forwardAngle } from './cast-kit';
import type { Cast, CastStyles } from './cast-kit';

export const THE_TU_CASTS: CastStyles = {
  khai_son: { color: AMBER, circle: 'small', play: castGroundSplit },
  huyen_thiet: { color: 0xffc890, circle: 'big', play: castIronBody },
  chan_dia: { color: AMBER, play: castEarthLeap },
  man_nguu: { color: AMBER, play: castBullRush },
  toan_phong: { color: AMBER, circle: 'big', play: castAxeWhirl },
  khai_thien: { color: 0xff8a40, circle: 'huge', play: castSkyCleave },
  kim_cuong: { color: GOLD, circle: 'big', play: castDiamondBody },
};

function castGroundSplit(spells: SpellEffects, { at, face, alpha }: Cast) {
  const { x, y } = at();
  spells.stage.effects.play('axeCleave', x, y, { scaleX: face, scale: 0.72, delay: 0.1, alpha });
  spells.dust(x - face * 8, y, -face, 1.2);
  spells.stage.after(200, () => spells.spray(x + face * 24, y, 2, 40));
}

/** Ba vòng khí dâng dọc thân người, đá vụn quanh chân bị hút lên. */
function castIronBody(spells: SpellEffects, { at, alpha }: Cast) {
  const { effects } = spells.stage;
  const { x, y } = at();
  for (let i = 0; i < 3; i++) {
    effects.play('shockwave', 0, -i * 11, {
      follow: at,
      tint: AMBER,
      scale: 0.5,
      duration: 0.5,
      delay: 0.12 + i * 0.1,
      depth: 32,
      alpha,
    });
  }
  for (let i = 0; i < 14 * effects.amount; i++) {
    effects.sprite('dot', x + (Math.random() - 0.5) * 60, y - 2, {
      tint: i % 2 ? 0xc8a078 : 0x8a7060,
      vy: -60 - Math.random() * 70,
      gravity: 60,
      duration: 0.7,
      delay: Math.random() * 0.25,
      scale: 0.8,
      alpha,
    });
  }
}

function castEarthLeap(spells: SpellEffects, { at, alpha }: Cast) {
  const { x, y } = at();
  for (const side of [-1, 1]) {
    spells.dust(x + side * 6, y, side, 1.2);
  }
  spells.stage.effects.play('shockwave', x, y, { tint: AMBER, scale: 0.5, duration: 0.3, depth: 26, alpha });
}

/** Húc tới: khí dồn thành mũi trước mặt, bụi cuộn sau gót suốt quãng lướt. */
function castBullRush(spells: SpellEffects, { at, face, alpha }: Cast) {
  const { effects, after } = spells.stage;
  for (let step = 0; step < 4; step++) {
    effects.play('shieldBlock', face * 26, -15, {
      follow: at,
      tint: AMBER,
      scaleX: face,
      scale: 0.72,
      delay: 0.04 + step * 0.09,
      alpha,
    });
  }
  for (let step = 0; step < 7; step++) {
    after(step * 55, () => {
      const { x, y } = at();
      spells.dust(x - face * 10, y, -face, 1.2);
    });
  }
}

function castAxeWhirl(spells: SpellEffects, { at, face, alpha }: Cast) {
  const { effects, after } = spells.stage;
  effects.play('axeWhirl', 0, -13, {
    follow: at,
    scaleX: face,
    delay: 0.16,
    duration: 0.8,
    fade: 'late',
    depth: 33,
    alpha: 0.95 * alpha,
  });
  effects.play('axeWhirl', 0, -24, {
    follow: at,
    scaleX: face,
    scale: 0.62,
    delay: 0.22,
    duration: 0.68,
    fade: 'late',
    depth: 26,
    alpha: 0.6 * alpha,
  });
  for (let step = 0; step < 6; step++) {
    after(220 + step * 120, () => {
      const { x, y } = at();
      spells.dust(x + (step % 2 ? 22 : -22), y, step % 2 ? 1 : -1, 1.1);
    });
  }
}

/** Dồn sức: tia lửa từ dưới đất bay lên tụ vào lưỡi rìu đang giơ cao. */
function castSkyCleave(spells: SpellEffects, cast: Cast) {
  const { at, face, alpha } = cast;
  const { effects } = spells.stage;
  drawBeam(spells, { ...cast, alpha: 0.7 * alpha }, AMBER, 1, 0.6);
  effects.burst('spark', at().x - face * 10, at().y - 46, 12, 90, {
    tint: 0xffe0a8,
    additive: true,
    direction: forwardAngle(-face),
    spread: 6,
    lift: 0,
    gravity: 0,
    duration: 0.45,
  });
  for (let i = 0; i < 18 * effects.amount; i++) {
    effects.sprite('glow', (Math.random() - 0.5) * 50, -2, {
      follow: at,
      tint: i % 2 ? 0xff9040 : 0xffd080,
      additive: true,
      scale: 0.16,
      vy: -120 - Math.random() * 60,
      duration: 0.42,
      delay: Math.random() * 0.2,
      alpha,
    });
  }
}

/** Vận khí một nhịp rồi kim quang bung ra khắp người. */
function castDiamondBody(spells: SpellEffects, cast: Cast) {
  const { at, alpha } = cast;
  const { effects, after, shake } = spells.stage;
  drawBeam(spells, { ...cast, alpha: 0.75 * alpha }, GOLD, 0.9, 0.8);
  after(320, () => {
    const { x, y } = at();
    shake(0.4);
    spells.wave(x, y - 16, 74, GOLD, 0.45);
    spells.glow(x, y - 18, 2.4, GOLD, 0.4, alpha);
    for (let i = 0; i < 3; i++) {
      effects.play('shockwave', 0, -i * 12, { follow: at, tint: GOLD, scale: 0.56, delay: i * 0.08, depth: 32, alpha });
    }
    effects.burst('spark', x, y - 18, 18, 210, { tint: 0xfff0b0, additive: true, gravity: 120, duration: 0.5, alpha });
  });
}
