import { randomAngle } from '../../scene/scene-kit';
import { ELEMENT_COLORS, EMBER, VIOLET, WIND } from '../colors';
import type { SpellEffects } from '../spell-effects';
import { drawBeam, forwardAngle } from './cast-kit';
import type { Cast, CastStyles } from './cast-kit';

export const PHAP_TU_CASTS: CastStyles = {
  hoa_cau: { color: EMBER, circle: 'small', play: castFireball },
  bang_phuoc: { color: 0x9fe0ff, circle: 'big', play: castIceSeal },
  loi_tran: { color: VIOLET, circle: 'big', play: castThunderArray },
  long_quyen: { color: WIND, circle: 'big', play: castTornado },
  thuan_di: { color: VIOLET },
  thien_hoa: { color: 0xff8a40, circle: 'huge', play: castHeavenFire },
  ngu_hanh: { color: 0xfff0c0, circle: 'huge', play: castFiveElements },
};

function castFireball(spells: SpellEffects, { at, face }: Cast) {
  const { effects } = spells.stage;
  const { x, y } = at();
  effects.play('fireball', face * 16, -20, {
    follow: at,
    duration: 0.16,
    scale: 0.5,
    endScale: 1.8,
    scaleX: face,
    fade: 'none',
  });
  effects.burst('spark', x + face * 18, y - 18, 12, 150, {
    tint: 0xffb060,
    additive: true,
    direction: forwardAngle(face),
    spread: 1.2,
    lift: 0,
    gravity: -60,
    duration: 0.35,
  });
}

function castIceSeal(spells: SpellEffects, { at }: Cast) {
  const { x, y } = at();
  for (const side of [-1, 1]) {
    spells.dust(x + side * 8, y, side);
  }
}

function castThunderArray(spells: SpellEffects, cast: Cast) {
  drawBeam(spells, { ...cast, alpha: 0.7 * cast.alpha }, VIOLET, 0.7, 1.1);
}

function castTornado(spells: SpellEffects, { at, face, alpha }: Cast) {
  const { effects } = spells.stage;
  const { x, y } = at();
  for (const side of [-1, 1]) {
    spells.dust(x + side * 8, y, side, 1.1);
  }
  effects.play('swordSweep', x + face * 12, y - 22, {
    scaleX: face,
    tint: WIND,
    scale: 1.05,
    delay: 0.3,
    duration: 0.24,
    alpha,
  });
  for (let i = 0; i < 12 * effects.amount; i++) {
    const angle = randomAngle();
    effects.sprite('leaf', x + Math.cos(angle) * 26, y - 14 + Math.sin(angle) * 14, {
      tint: 0xa8f0c0,
      vx: face * 90 - Math.cos(angle) * 60,
      vy: -30 - Math.random() * 40,
      spin: 9,
      duration: 0.7,
      alpha,
    });
  }
}

function castHeavenFire(spells: SpellEffects, cast: Cast) {
  const { effects } = spells.stage;
  drawBeam(spells, { ...cast, alpha: 0.75 * cast.alpha }, 0xff9a50, 1.1, 1.2);
  for (let i = 0; i < 20 * effects.amount; i++) {
    effects.sprite('glow', (Math.random() - 0.5) * 44, -4 - Math.random() * 10, {
      follow: cast.at,
      tint: i % 2 ? 0xff8a30 : 0xffd060,
      additive: true,
      scale: 0.16,
      vy: -70 - Math.random() * 60,
      duration: 0.8,
      delay: Math.random() * 0.6,
      alpha: cast.alpha,
    });
  }
}

/** Năm viên linh khí hiện thành vòng quanh người, tới lượt hệ nào nổ thì viên ấy bay đi. */
function castFiveElements(spells: SpellEffects, { at, face, alpha }: Cast) {
  const { effects } = spells.stage;
  ELEMENT_COLORS.forEach((tint, i) => {
    const angle = (i / ELEMENT_COLORS.length) * Math.PI * 2 - Math.PI / 2;
    const [x, y] = [Math.cos(angle) * 30, -26 + Math.sin(angle) * 28];
    const wait = 0.2 + i * 0.3;
    effects.sprite('glow', x, y, {
      follow: at,
      tint,
      additive: true,
      scale: 0.36,
      duration: wait,
      fade: 'late',
      alpha,
    });
    effects.burst('spark', at().x + x, at().y + y, 6, 60, {
      tint,
      additive: true,
      direction: forwardAngle(face),
      spread: 1.4,
      vx: face * 260,
      gravity: 0,
      duration: 0.3,
      delay: wait,
      alpha,
    });
  });
}
