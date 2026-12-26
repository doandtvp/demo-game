import { CLASSES, PHYSICS } from '@ctl/shared';
import type { ClassId } from '@ctl/shared';
import type { Point } from '../art/drawing/math';
import { randomAngle } from '../scene/scene-kit';
import { EMBER, GOLD, SKY, VIOLET, WIND } from './colors';
import type { SpellEffects } from './spell-effects';

/** Hình lúc một người tung chiêu: vòng trận dưới chân rồi tới phần riêng của từng chiêu. */
interface Cast {
  classId: ClassId;
  /** Số thứ tự chiêu trong bảng kỹ năng của phái. */
  skill: number;
  at: () => Point;
  face: number;
  /** Độ đậm; chiêu của người khác vẽ nhạt hơn. */
  alpha: number;
}
type CastEffect = (spells: SpellEffects, cast: Cast) => void;
interface CastStyle {
  color: number;
  /** Cỡ vòng trận dưới chân; chiêu lướt thì không có. */
  circle?: 'small' | 'big' | 'huge';
  play?: CastEffect;
}
const CIRCLE_SCALES = { small: 0.46, big: 0.72, huge: 0.95 };

const CAST_STYLES: Record<string, CastStyle> = {
  // Kiếm Tu
  kiem_khi: { color: SKY, circle: 'small', play: castSwordWave },
  ho_the: { color: SKY, circle: 'big', play: castSwordGuard },
  van_kiem: { color: SKY, circle: 'big', play: castSwordRain },
  truy_anh: { color: SKY, play: castShadowChase },
  ngu_kiem: { color: SKY, circle: 'big', play: castFlyingSwords },
  kiem_vuc: { color: 0xbfe8ff, circle: 'huge', play: castSwordDomain },
  // Pháp Tu
  hoa_cau: { color: EMBER, circle: 'small', play: castFireball },
  bang_phuoc: { color: 0x9fe0ff, circle: 'big', play: castIceSeal },
  loi_tran: { color: VIOLET, circle: 'big', play: castThunderArray },
  long_quyen: { color: WIND, circle: 'big', play: castTornado },
  thuan_di: { color: VIOLET },
  thien_hoa: { color: 0xff8a40, circle: 'huge', play: castHeavenFire },
};

const forwardAngle = (face: number) => (face > 0 ? 0 : Math.PI);

export function playCast(spells: SpellEffects, cast: Cast) {
  const style = CAST_STYLES[CLASSES[cast.classId].skills[cast.skill].id];
  if (style.circle) {
    drawCastingCircle(spells, cast, style.color, style.circle);
  }
  style.play?.(spells, cast);
}

/** Vòng trận sáng dưới chân, linh khí từ quanh tụ về người. */
function drawCastingCircle(spells: SpellEffects, { at, alpha }: Cast, tint: number, size: 'small' | 'big' | 'huge') {
  const { effects } = spells.stage;
  const { x, y } = at();
  const isBig = size !== 'small';
  effects.play('runeCircle', 0, 0, {
    follow: at,
    tint,
    duration: isBig ? 1.1 : 0.5,
    fade: 'in',
    scale: CIRCLE_SCALES[size],
    depth: 26,
    alpha,
  });
  spells.wave(x, y, isBig ? 50 : 32, tint, 0.45);
  spells.glow(x, y - 16, 0.9, tint, 0.3, 0.7 * alpha);
  for (let i = 0; i < (isBig ? 16 : 8) * effects.amount; i++) {
    const angle = randomAngle();
    const distance = 34 + Math.random() * 26;
    effects.sprite('spark', x + Math.cos(angle) * distance, y - 18 + Math.sin(angle) * distance * 0.8, {
      tint,
      additive: true,
      vx: -Math.cos(angle) * distance * 2.6,
      vy: -Math.sin(angle) * distance * 2,
      duration: 0.34,
      alpha,
      fade: 'late',
      delay: Math.random() * 0.12,
    });
  }
}

/** Cột sáng bao quanh người trong lúc niệm chiêu lớn. */
function drawBeam(spells: SpellEffects, { at, alpha }: Cast, tint: number, scale: number, duration: number) {
  spells.stage.effects.play('lightBeam', 0, 0, { follow: at, tint, duration, fade: 'in', scale, depth: 26, alpha });
}

// ---------- Kiếm Tu ----------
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

// ---------- Pháp Tu ----------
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
