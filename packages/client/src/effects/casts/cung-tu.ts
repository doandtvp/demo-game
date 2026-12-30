import { drawConstellation, scatterPlumes } from '../archery-effects';
import { ICE, LEAF, WIND } from '../colors';
import type { SpellEffects } from '../spell-effects';
import { forwardAngle } from './cast-kit';
import type { Cast, CastStyles } from './cast-kit';

const SUN = 0xffc050;
const STARLIGHT = 0xa8c8ff;

/** Đôi cánh lông xòe lên từ mặt đất: dấu mở chiêu của Cung Tu. */
const sign = 'featherSign';
export const CUNG_TU_CASTS: CastStyles = {
  truy_hon: { color: 0xc8fff0, circle: 'small', sign, play: castSeekers },
  dinh_than: { color: 0xc0e4ff, circle: 'small', sign, play: castPin },
  xuyen_van: { color: 0xdcffc8, circle: 'big', sign, play: castPiercing },
  hoi_yen: { color: WIND, play: castSwallowStep },
  lac_tinh: { color: 0xd4e0ff, circle: 'big', sign, play: castStarfall },
  xa_nhat: { color: 0xffe0a0, circle: 'huge', sign, play: castSunShot },
  cuu_tinh: { color: 0xd4e0ff, circle: 'huge', sign, play: castNineStars },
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
/** Gió quanh đó bị hút về đầu mũi tên trong lúc kéo dây. */
function drawBreath(spells: SpellEffects, { at, face, alpha }: Cast, tint: number, seconds: number, count: number) {
  const { effects } = spells.stage;
  const flight = Math.min(0.34, seconds);
  for (let i = 0; i < count * effects.amount; i++) {
    const angle = Math.random() * Math.PI * 2;
    const distance = 40 + Math.random() * 44;
    effects.sprite('spark', face * 24 + Math.cos(angle) * distance, -17 + Math.sin(angle) * distance, {
      follow: at,
      tint: i % 2 ? tint : 0xffffff,
      additive: true,
      vx: (-Math.cos(angle) * distance) / flight,
      vy: (-Math.sin(angle) * distance) / flight,
      duration: flight,
      delay: Math.random() * Math.max(0, seconds - flight),
      fade: 'late',
      alpha,
    });
  }
}

/** Ba mũi tên rời dây là hóa én, mỗi con để rơi vài chiếc lông. */
function castSeekers(spells: SpellEffects, cast: Cast) {
  const { at, face, alpha } = cast;
  [0.12, 0.2, 0.28].forEach((delay, i) => {
    snapString(spells, cast, WIND, delay, 0.24);
    spells.stage.after(delay * 1000, () => {
      const { x, y } = at();
      scatterPlumes(spells, x + face * 24, y - 4 - i * 6, 3, face, alpha);
    });
  });
}

/** Hơi lạnh bám dọc thân tên, bùa phất rồi bắn. */
function castPin(spells: SpellEffects, cast: Cast) {
  const { at, face, alpha } = cast;
  const { effects, kick, after } = spells.stage;
  drawBreath(spells, cast, ICE, 0.14, 12);
  snapString(spells, cast, ICE, 0.14, 0.4);
  after(140, () => {
    kick(-face * 1.6, 0);
    effects.burst('spark', at().x + face * 24, at().y - 17, 10, 170, {
      tint: 0xe0f4ff,
      additive: true,
      direction: forwardAngle(face),
      spread: 0.9,
      lift: 0,
      gravity: 60,
      duration: 0.4,
      alpha,
    });
  });
}

/** Kéo căng thì gió dừng, buông ra thủng liền ba lớp mây dọc đường tên. */
function castPiercing(spells: SpellEffects, cast: Cast) {
  const { at, face, alpha } = cast;
  const { effects, after, kick, pressGrass, dim } = spells.stage;
  dim(0.24, 0.3);
  drawBreath(spells, cast, LEAF, 0.16, 16);
  snapString(spells, cast, LEAF, 0.16, 0.56);
  after(160, () => {
    const { x, y } = at();
    kick(-face * 4, 0);
    spells.dust(x - face * 8, y, -face, 1.4);
    pressGrass(x + face * 60, y, 120, face);
    for (let i = 0; i < 3; i++) {
      effects.play('cloudRing', x + face * (34 + i * 46), y - 18, {
        scaleX: face * (0.7 + i * 0.16),
        scaleY: 0.7 + i * 0.16,
        vx: face * 26,
        delay: i * 0.05,
        depth: 36,
        alpha,
      });
    }
    effects.burst('spark', x + face * 24, y - 17, 14, 240, {
      tint: 0xe0ffc8,
      additive: true,
      direction: forwardAngle(face),
      spread: 0.8,
      lift: 0,
      gravity: 0,
      duration: 0.3,
      alpha,
    });
  });
}

/** Lộn ngược ra sau trong một đám lông vũ, ba mũi bắn khi đầu còn chúc xuống. */
function castSwallowStep(spells: SpellEffects, cast: Cast) {
  const { at, face, alpha } = cast;
  const { effects, after } = spells.stage;
  const { x, y } = at();
  spells.dust(x + face * 6, y, face, 1.3);
  effects.play('shockwave', x, y, { tint: WIND, scale: 0.5, duration: 0.3, depth: 26, alpha });
  scatterPlumes(spells, x, y, 14, face, alpha);
  for (const delay of [0.1, 0.18, 0.26]) {
    snapString(spells, cast, WIND, delay, 0.24);
    after(delay * 1000, () => scatterPlumes(spells, at().x, at().y, 3, -face, alpha));
  }
}

/** Mũi tên bay vút lên mất hút; trời tối, sao sáng lên từng ngôi. */
const LOOSED_MS = 300;
function castStarfall(spells: SpellEffects, cast: Cast) {
  const { at, face, alpha } = cast;
  const { effects, after, dim } = spells.stage;
  dim(0.56, 1.9);
  drawBreath(spells, cast, STARLIGHT, LOOSED_MS / 1000, 12);
  after(LOOSED_MS, () => {
    const { x, y } = at();
    effects.play('starArrow', x + face * 4, y - 40, {
      rotation: -Math.PI / 2 + face * 0.18,
      vx: face * 110,
      vy: -620,
      duration: 0.4,
      fade: 'late',
      scale: 0.9,
      depth: 41,
      alpha,
    });
    effects.play('cloudRing', x + face * 8, y - 66, { rotation: -Math.PI / 2, scale: 0.6, depth: 36, alpha });
    spells.glow(x + face * 4, y - 34, 1, STARLIGHT, 0.3, alpha);
    for (let i = 0; i < 9; i++) {
      effects.play('skyStar', x + face * (20 + ((i * 37) % 150)), y - 120 - ((i * 23) % 46), {
        tint: i % 3 ? STARLIGHT : 0xffe9a0,
        scale: 0.42 + (i % 3) * 0.16,
        delay: i * 0.09,
        duration: 1.5 - i * 0.09,
        fade: 'late',
        depth: 27,
        alpha,
      });
    }
  });
}

/** Cảnh ngả vàng, mặt trời mọc ngay đầu mũi tên rồi buông dây. */
const SUN_SECONDS = 0.7;
function castSunShot(spells: SpellEffects, cast: Cast) {
  const { at, face, alpha } = cast;
  const { effects, after, shake, dim, flash, kick, pressGrass } = spells.stage;
  dim(0.62, SUN_SECONDS + 0.3, 0x7a3c06);
  drawBreath(spells, cast, SUN, SUN_SECONDS, 34);
  effects.play('sunDisc', face * 26, -17, {
    follow: at,
    scale: 0.12,
    endScale: 7,
    duration: SUN_SECONDS,
    fade: 'none',
    depth: 32,
    alpha,
  });
  effects.play('sunDisc', face * 26, -17, {
    follow: at,
    tint: 0xfff0c0,
    scale: 0.3,
    endScale: 5,
    duration: SUN_SECONDS,
    fade: 'in',
    depth: 27,
    alpha: 0.4 * alpha,
  });
  after(SUN_SECONDS * 1000, () => {
    const { x, y } = at();
    snapString(spells, cast, 0xffe0a0, 0, 0.95);
    spells.dust(x - face * 8, y, -face, 1.6);
    flash(0.3, 0xffe0a0);
    kick(-face * 7, 0);
    shake(0.5);
    pressGrass(x + face * 90, y, 170, face);
    for (let i = 0; i < 3; i++) {
      effects.play('cloudRing', x + face * (40 + i * 52), y - 18, {
        tint: 0xffd890,
        scaleX: face * (0.8 + i * 0.2),
        scaleY: 0.8 + i * 0.2,
        delay: i * 0.05,
        depth: 36,
        alpha,
      });
    }
  });
}

/** Chòm sao hiện trên đầu, mỗi mũi tên bắn đi là một ngôi sáng lên. */
function castNineStars(spells: SpellEffects, cast: Cast) {
  const { at, face, alpha } = cast;
  const { dim, after, kick } = spells.stage;
  dim(0.6, 1.4);
  drawConstellation(spells, at, face, alpha);
  for (let i = 0; i < 9; i++) {
    const delay = 0.15 + i * 0.09;
    snapString(spells, cast, i % 2 ? STARLIGHT : 0xffe9a0, delay, i === 8 ? 0.6 : 0.22);
    after(delay * 1000, () => kick(-face * (i === 8 ? 5 : 1), 0));
  }
}
