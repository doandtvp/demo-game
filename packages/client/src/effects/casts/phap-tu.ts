import { ELEMENT_ORB_FRAMES } from '../../art/effects/talisman-effects';
import { ELEMENT_COLORS, EMBER, VIOLET, WIND } from '../colors';
import type { SpellEffects } from '../spell-effects';
import { forwardAngle } from './cast-kit';
import type { Cast, CastStyles } from './cast-kit';

/** Bùa vẽ giữa không trung, chữ viết xong thì lóe lên rồi cháy: dấu mở chiêu của Pháp Tu. */
const sign = 'talismanSign';
export const PHAP_TU_CASTS: CastStyles = {
  hoa_cau: { color: EMBER, circle: 'small', sign, play: castFireball },
  bang_phuoc: { color: 0x9fe0ff, circle: 'big', sign, play: castIceSeal },
  loi_tran: { color: VIOLET, circle: 'big', sign, play: castThunderArray },
  long_quyen: { color: WIND, circle: 'big', sign, play: castTornado },
  thuan_di: { color: VIOLET },
  thien_hoa: { color: 0xff8a40, circle: 'huge', sign, play: castHeavenFire },
  ngu_hanh: { color: 0xfff0c0, circle: 'huge', sign, play: castFiveElements },
};

/** Lửa rời tay sau chừng này giây, đúng như luật chơi. */
const FIRE_LEAVES = 0.12;
/** Lửa xoáy vào lòng tay rồi mới ném. */
function castFireball(spells: SpellEffects, { at, face, alpha }: Cast) {
  const { effects, after, kick } = spells.stage;
  effects.play('fireGather', face * 17, -19, {
    follow: at,
    scaleX: face,
    duration: FIRE_LEAVES + 0.03,
    fade: 'none',
    depth: 42,
    alpha,
  });
  after(FIRE_LEAVES * 1000, () => {
    const { x, y } = at();
    kick(face * 2, 0);
    spells.dust(x - face * 8, y, -face, 0.9);
    effects.burst('spark', x + face * 20, y - 18, 14, 190, {
      tint: 0xffb060,
      additive: true,
      direction: forwardAngle(face),
      spread: 1.1,
      lift: 0,
      gravity: -60,
      duration: 0.35,
    });
  });
}

/** Hơi lạnh tỏa từ đầu trượng, vụn băng xoay quanh tay. */
function castIceSeal(spells: SpellEffects, { at, face, alpha }: Cast) {
  const { effects } = spells.stage;
  const { x, y } = at();
  effects.play('frostCreep', x, y + 2, { scale: 0.5, depth: 28, alpha });
  for (let i = 0; i < 5; i++) {
    effects.play('iceShard', face * 14, -24, {
      follow: at,
      fromFrame: i % 3,
      toFrame: (i % 3) + 1,
      scale: 0.7,
      duration: 0.42,
      fade: 'in',
      spin: 9,
      depth: 34,
      alpha,
      orbit: { radiusX: 22, radiusY: 8, angle: i * 1.26, speed: face * 11, shrink: 0.2 },
    });
  }
}

/** Ném một xấp bùa lên trời, trời tối lại, sét theo chỗ bùa mà xuống. */
function castThunderArray(spells: SpellEffects, { at, face, alpha }: Cast) {
  const { effects, dim } = spells.stage;
  const { x, y } = at();
  dim(0.56, 1.7);
  for (let i = 0; i < 5; i++) {
    effects.play('talismanSlip', x + face * 10, y - 26, {
      tint: 0xd8c4ff,
      vx: face * (60 + i * 46),
      vy: -330 + i * 14,
      drag: 1.6,
      spin: 5,
      duration: 0.62,
      delay: i * 0.04,
      fade: 'late',
      scale: 0.8,
      depth: 42,
      alpha,
    });
  }
  effects.burst('spark', x + face * 12, y - 30, 12, 160, { tint: VIOLET, additive: true, gravity: 0, duration: 0.4 });
}

/** Trượng khuấy một vòng, gió cuốn lá quanh người rồi mới thành lốc. */
function castTornado(spells: SpellEffects, { at, face, alpha }: Cast) {
  const { effects, pressGrass } = spells.stage;
  const { x, y } = at();
  for (const side of [-1, 1]) {
    spells.dust(x + side * 8, y, side, 1.1);
  }
  pressGrass(x, y, 60, 0);
  for (let i = 0; i < 16 * effects.amount; i++) {
    effects.sprite('leaf', 0, -8 - (i % 8) * 5, {
      follow: at,
      tint: i % 3 ? 0xa8f0c0 : 0xe8d088,
      spin: 9,
      vy: -24,
      duration: 0.6,
      delay: (i % 4) * 0.03,
      alpha,
      orbit: { radiusX: 30, radiusY: 8, angle: i * 0.8, speed: face * 12, shrink: 1.5 },
    });
  }
  effects.play('swordSweep', x + face * 12, y - 22, {
    scaleX: face,
    tint: WIND,
    scale: 1.05,
    delay: 0.24,
    duration: 0.24,
    alpha,
  });
}

/** Bùa quây thành vòng quanh người rồi cùng bốc cháy bay lên gọi thiên thạch. */
function castHeavenFire(spells: SpellEffects, { at, face, alpha }: Cast) {
  const { effects, dim } = spells.stage;
  dim(0.5, 1.5, 0x2c0c10);
  for (let i = 0; i < 8; i++) {
    effects.play('talismanSlip', 0, -18, {
      follow: at,
      tint: 0xffc890,
      vy: -46,
      scale: 0.86,
      duration: 0.95,
      fade: 'in',
      depth: 34,
      alpha,
      orbit: { radiusX: 32, radiusY: 10, angle: (i / 8) * Math.PI * 2, speed: face * 6.4, shrink: 0.3 },
    });
  }
  for (let i = 0; i < 26 * effects.amount; i++) {
    effects.sprite('glow', (Math.random() - 0.5) * 50, -4 - Math.random() * 10, {
      follow: at,
      tint: i % 2 ? 0xff8a30 : 0xffd060,
      additive: true,
      scale: 0.17,
      vy: -90 - Math.random() * 80,
      duration: 0.8,
      delay: Math.random() * 0.6,
      alpha,
    });
  }
}

/** Năm hạt năm chất liệu quay quanh người; tới lượt hệ nào nổ thì hạt ấy bay đi. */
const ORBS = { firstBurst: 0.25, interval: 0.3, leaveEarly: 0.1 };
function castFiveElements(spells: SpellEffects, { at, face, alpha }: Cast) {
  const { effects, dim } = spells.stage;
  dim(0.3, 1.9);
  ELEMENT_COLORS.forEach((tint, i) => {
    const wait = ORBS.firstBurst + i * ORBS.interval - ORBS.leaveEarly;
    const angle = (i / ELEMENT_COLORS.length) * Math.PI * 2 - Math.PI / 2;
    const fromFrame = i * ELEMENT_ORB_FRAMES;
    const speed = face * 3.4;
    const orbit = { radiusX: 38, radiusY: 15, angle, speed };
    effects.play('elementOrb', 0, -26, {
      follow: at,
      fromFrame,
      toFrame: fromFrame + ELEMENT_ORB_FRAMES,
      duration: wait,
      fade: 'none',
      scale: 0.8,
      depth: 42,
      alpha,
      orbit,
      onDone: () => {
        const { x, y } = at();
        const left = angle + speed * wait;
        effects.play('elementOrb', x + Math.cos(left) * orbit.radiusX, y - 26 + Math.sin(left) * orbit.radiusY, {
          fromFrame,
          toFrame: fromFrame + ELEMENT_ORB_FRAMES,
          vx: face * 520,
          vy: 40,
          duration: 0.16,
          fade: 'late',
          scale: 0.7,
          depth: 42,
          alpha,
        });
        effects.burst('spark', x + Math.cos(left) * 30, y - 26, 6, 130, {
          tint,
          additive: true,
          direction: forwardAngle(face),
          spread: 1.2,
          gravity: 0,
          duration: 0.3,
          alpha,
        });
      },
    });
  });
}
