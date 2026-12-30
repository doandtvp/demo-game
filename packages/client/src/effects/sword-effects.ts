/** Hình của các sự kiện 'effect' do chiêu Kiếm Tu báo ra, và những màn kiếm rơi, kiếm cắm dùng chung giữa các chiêu. */
import type { Shot } from '@ctl/shared';
import { GOLD, SKY } from './colors';
import type { SpellEffects } from './spell-effects';

const UPWARD = -Math.PI / 2;
/** Lam bạc: màu của vòng sóng và tia lửa quanh kiếm khí. */
const SILVER = 0xd8f4ff;
/** Đang có nhiều hạt hơn mức này thì kiếm rơi xuống không cắm lại nữa. */
const CROWDED = 380;

// ---------- Kiếm Khí Trảm ----------
const SCAR_LENGTH = 26;
/** Kiếm khí bay qua: bóng lưỡi nối đuôi nhau, cỏ rạp xuống, mặt đất còn một vệt sáng. */
export function trailSwordWave({ stage }: SpellEffects, { id, vx, visualOnly }: Shot, x: number, y: number) {
  const { effects } = stage;
  const face = Math.sign(vx);
  const alpha = visualOnly ? 0.16 : 0.32;
  const frame = Math.floor(Math.random() * 12);
  effects.play('swordWave', x - face * 7, y, {
    fromFrame: frame,
    toFrame: frame + 1,
    scale: 0.74,
    scaleX: face,
    originX: 0.88,
    duration: 0.17,
    depth: 33,
    alpha,
  });
  const floorY = effects.floorBelow(x, y);
  if (floorY - y > 40) return;
  stage.pressGrass(x, floorY, 22, face);
  // mỗi đoạn đất một vệt, không chồng lên nhau
  if (Math.floor(x / SCAR_LENGTH) !== Math.floor((x - vx * 0.03) / SCAR_LENGTH)) {
    effects.play('groundScar', x, floorY + 2, { tint: SKY, scale: 0.55, scaleY: 0.8, depth: 9, alpha: alpha * 2.4 });
    effects.burst('dot', x, floorY, 2, 60, {
      tint: 0xb8a070,
      gravity: 260,
      duration: 0.4,
      scale: 0.5,
      lift: 40 + (id % 3) * 10,
    });
  }
}

// ---------- Kiếm rơi ----------
interface FallingSword {
  x: number;
  groundY: number;
  height: number;
  /** Rơi trong bao nhiêu giây. */
  seconds: number;
}

/** Vạn Kiếm: lớp xa nhỏ và nhạt ở sau lưng mọi người, lớp gần rơi trước mặt rồi cắm lại. */
function rainSwords(spells: SpellEffects, x: number, y: number) {
  const { effects, shake } = spells.stage;
  for (let i = 0; i < 4 * effects.amount; i++) {
    const seconds = 0.2;
    const height = 150;
    effects.play('spiritSword', x + (Math.random() - 0.5) * 170, y - height - 6, {
      delay: Math.random() * 0.12,
      duration: seconds,
      vy: height / seconds,
      fade: 'none',
      scale: 0.5,
      alpha: 0.5,
      depth: 13,
    });
  }
  for (let i = 0; i < 5; i++) {
    dropSword(spells, {
      x: x - 54 + (i + Math.random()) * 21.6,
      groundY: y + (i % 2 ? 1 : 4),
      height: 124,
      seconds: 0.13,
    });
  }
  shake(0.2);
}
function dropSword(spells: SpellEffects, { x, groundY, height, seconds }: FallingSword) {
  const { effects, pressGrass } = spells.stage;
  effects.play('spiritSword', x, groundY - height, {
    delay: Math.random() * 0.09,
    duration: seconds,
    vy: height / seconds,
    fade: 'none',
    scale: 0.8,
    depth: 41,
    onDone: () => {
      if (effects.count >= CROWDED) return;
      effects.play('plantedSword', x, groundY, { scale: 0.8, depth: 26, scaleX: Math.random() < 0.5 ? 1 : -1 });
      effects.play('swordImpact', x, groundY, { scale: 0.3, duration: 0.28, depth: 40 });
      spells.dust(x, groundY, 0, 0.6);
      pressGrass(x, groundY, 18, 0);
    },
  });
}

/** Thanh kiếm lớn bổ xuống rồi đứng lại `holdSeconds` giây. */
export function dropGreatSword(
  spells: SpellEffects,
  { x, groundY, height, seconds }: FallingSword,
  { scale, holdSeconds, delay = 0, depth = 17 }: { scale: number; holdSeconds: number; delay?: number; depth?: number },
) {
  const { effects, after, shake, kick, pressGrass } = spells.stage;
  effects.play('greatSword', x, groundY - height, {
    delay,
    duration: seconds,
    vy: height / seconds,
    fade: 'none',
    scale,
    depth: 41,
    onDone: () => effects.play('greatSword', x, groundY, { duration: holdSeconds, fade: 'late', scale, depth }),
  });
  after((delay + seconds) * 1000, () => {
    effects.play('swordImpact', x, groundY, { scale: scale * 1.05, depth: 42 });
    spells.wave(x, groundY, 86 * scale, SILVER, 0.5);
    spells.spray(x, groundY, 3, 50 * scale);
    pressGrass(x, groundY, 80 * scale, 0);
    shake(0.55 * scale);
    kick(0, 4 * scale);
  });
}

// ---------- Kiếm Vực ----------
const DOMAIN_SECONDS = 6;
/** Kiếm lớn cắm xuống sau ngần này giây thì vực mới mở. */
const DOMAIN_OPENS = 0.34;
/** Nhát chém trong gương: bóng lướt trước lưỡi thật chừng này. */
const SHADOW_LEAD_MS = 150;
const RIM_SWORDS = 9;
/** Vòng kiếm treo trên đầu, tới cuối thì cùng lao xuống. */
const CROWN = { count: 12, height: 88, fallSeconds: 0.16 };

/** Mặt đất hóa gương sáu giây, màn sáng dựng quanh vành, vòng kiếm xoay trên đầu. Hết giờ thì cả vòng cùng giáng xuống. */
function raiseSwordDomain(spells: SpellEffects, x: number, y: number, radius: number) {
  const { effects, after } = spells.stage;
  const scale = radius / 114;
  const openSeconds = DOMAIN_SECONDS - DOMAIN_OPENS;
  dropGreatSword(
    spells,
    { x, groundY: y + 2, height: 150, seconds: 0.14 },
    { scale: 1, holdSeconds: openSeconds, delay: DOMAIN_OPENS - 0.14 },
  );
  const plate = { delay: DOMAIN_OPENS, duration: openSeconds, fade: 'late' as const, scale };
  effects.play('swordDomain', x, y, { ...plate, depth: 8 });
  // mặt gương thứ hai treo trên trời, mờ như bóng nước
  effects.play('swordDomain', x, y - CROWN.height - 22, { ...plate, depth: 15, scale: scale * 0.8, alpha: 0.34 });
  effects.play('lightCurtain', x, y + 21 * scale, { ...plate, depth: 16, alpha: 0.85 });
  effects.play('lightCurtain', x, y + 21 * scale, { ...plate, depth: 35, scaleX: -1, scaleY: 0.5, alpha: 0.6 });
  for (let i = 0; i < RIM_SWORDS; i++) {
    plantRimSword(spells, x, y, radius, i);
  }
  crownWithSwords(spells, x, y, radius);
  for (let pulse = 1; pulse <= 9; pulse++) {
    after(600 * pulse - SHADOW_LEAD_MS, () => cutInMirror(spells, x, y, radius));
  }
  scatterGlints(spells, x, y, radius);
  after(DOMAIN_SECONDS * 1000 - 260, () => shatterMirror(spells, x, y, radius));
}
/** Kiếm nhỏ cắm quanh vành, mỗi thanh có bóng soi dưới mặt gương. */
function plantRimSword({ stage: { effects } }: SpellEffects, x: number, y: number, radius: number, index: number) {
  const angle = ((index + 0.5) / RIM_SWORDS) * Math.PI * 2;
  const isInFront = Math.sin(angle) > 0;
  const swordX = x + Math.cos(angle) * radius * 0.93;
  const swordY = y + Math.sin(angle) * radius * 0.18;
  const common = { delay: DOMAIN_OPENS + index * 0.04, duration: DOMAIN_SECONDS - 0.9, fade: 'late' as const };
  const scale = isInFront ? 0.84 : 0.7;
  effects.play('orbitingSword', swordX, swordY - 21 * scale, { ...common, scale, depth: isInFront ? 34 : 9 });
  effects.play('orbitingSword', swordX, swordY + 18 * scale, {
    ...common,
    scale,
    scaleY: -0.7,
    alpha: 0.28,
    depth: 8.6,
  });
}
/** Vòng kiếm xoay chậm trên không, mỗi thanh mũi chúc xuống; hai vòng ngược chiều nhau. */
function crownWithSwords({ stage: { effects } }: SpellEffects, x: number, y: number, radius: number) {
  for (let i = 0; i < CROWN.count; i++) {
    const isInner = i % 2 === 1;
    effects.play('orbitingSword', x, y - CROWN.height + (isInner ? 14 : 0), {
      delay: DOMAIN_OPENS + 0.1 + i * 0.05,
      duration: DOMAIN_SECONDS - DOMAIN_OPENS - 0.36 - i * 0.05,
      fade: 'none',
      scale: isInner ? 0.62 : 0.8,
      depth: isInner ? 16.5 : 35.5,
      alpha: isInner ? 0.7 : 0.95,
      orbit: {
        radiusX: radius * (isInner ? 0.5 : 0.84),
        radiusY: radius * (isInner ? 0.07 : 0.13),
        angle: (i / CROWN.count) * Math.PI * 2,
        speed: isInner ? -1.5 : 1,
      },
    });
  }
}
function scatterGlints({ stage: { effects } }: SpellEffects, x: number, y: number, radius: number) {
  for (let glint = 0; glint < 26 * effects.amount; glint++) {
    const depth = Math.random() * 1.6 - 0.8;
    const reach = radius * 0.8 * Math.sqrt(1 - depth * depth);
    effects.sprite('dot', x + (Math.random() - 0.5) * 2 * reach, y + depth * radius * 0.19, {
      tint: 0xffffff,
      scaleX: 3 + Math.random() * 5,
      scaleY: 0.25,
      vx: 14,
      alpha: 0.5,
      fade: 'in',
      delay: DOMAIN_OPENS + Math.random() * 4,
      duration: 1.2,
      depth: 8.5,
    });
  }
}
/** Mỗi nhịp năm nhát đan nhau trong gương, và hai thanh kiếm rơi xuống chỗ bất kỳ. */
function cutInMirror(spells: SpellEffects, x: number, y: number, radius: number) {
  const { effects, after, pressGrass } = spells.stage;
  const turn = Math.random() * 0.5;
  for (let i = 0; i < 5; i++) {
    const side = i % 2 ? 1 : -1;
    effects.play('mirrorSlash', x + (Math.random() - 0.5) * radius * 0.9, y - 6 - i * 9, {
      scaleX: side,
      scale: 0.75 + Math.random() * 0.45,
      rotation: side * (0.12 + turn + i * 0.13),
      delay: i * 0.045,
      depth: 36,
    });
  }
  for (let i = 0; i < 2; i++) {
    dropSword(spells, { x: x + (Math.random() - 0.5) * radius * 1.5, groundY: y + 3, height: 96, seconds: 0.12 });
  }
  after(SHADOW_LEAD_MS, () => {
    spells.wave(x, y, radius * 0.96, SKY, 0.45);
    pressGrass(x, y, radius, 0);
  });
}
/** Hết giờ: cả vòng kiếm cùng giáng, gương vỡ thành những vết sáng tỏa ra. */
function shatterMirror(spells: SpellEffects, x: number, y: number, radius: number) {
  const { effects, after, shake, kick, flash } = spells.stage;
  for (let i = 0; i < CROWN.count; i++) {
    const angle = (i / CROWN.count) * Math.PI * 2;
    dropSword(spells, {
      x: x + Math.cos(angle) * radius * 0.8,
      groundY: y + 2 + Math.sin(angle) * 10,
      height: CROWN.height,
      seconds: CROWN.fallSeconds,
    });
  }
  after(CROWN.fallSeconds * 1000 + 40, () => {
    effects.play('swordImpact', x, y + 2, { scale: 1.5, depth: 42 });
    for (let i = 0; i < 6; i++) {
      effects.play('slashBloom', x, y - 26, { rotation: (i / 6) * Math.PI, scale: 1.1, delay: i * 0.025, depth: 41 });
    }
    spells.wave(x, y, radius * 1.5, SILVER, 0.6);
    spells.spray(x, y, 4, 80);
    shake(0.8);
    kick(0, 5);
    flash(0.14, 0xd8f4ff);
  });
}

// ---------- Kiếm Đan ----------
const GOLDEN_FALL = { height: 190, seconds: 0.14, scale: 0.78 };
const GOLDEN_LIGHT = 0xffe0a0;
/** Tiểu kiếm mọc lên hai bên, cách nhau và trễ hơn nhau chừng này. */
const DAGGERS = { perSide: 6, spacing: 21, staggerMs: 42, rise: 40 };
/** Kiếm khổng lồ theo cột sáng bổ dọc màn hình, đất nứt vàng, tiểu kiếm mọc lan ra hai bên, rồi đất rền thêm một nhịp. */
function dropGoldenSword(spells: SpellEffects, x: number, y: number, face: number) {
  const { effects, after } = spells.stage;
  const { height, seconds, scale } = GOLDEN_FALL;
  effects.play('skyRay', x, y + 4, { tint: GOLDEN_LIGHT, duration: 1, fade: 'in', scaleX: 1.25, depth: 16 });
  for (const side of [-1, 1]) {
    effects.play('cloudBank', x + side * 2, y - 168, {
      tint: GOLDEN_LIGHT,
      scaleX: side,
      vx: side * 190,
      drag: 3.6,
      duration: 1.1,
      fade: 'in',
      depth: 39,
    });
  }
  effects.play('goldenSword', x, y + 2 - height, {
    duration: seconds,
    vy: height / seconds,
    fade: 'none',
    scale,
    depth: 41,
    onDone: () => effects.play('goldenSword', x, y + 2, { duration: 0.95, fade: 'late', scale, depth: 41 }),
  });
  after(seconds * 1000, () => landGoldenSword(spells, x, y));
  after(seconds * 1000 + 250, () => quakeAfterSword(spells, x + face * 12, y));
  after(seconds * 1000 + 640, () => scatterGold(spells, x, y));
}
function landGoldenSword(spells: SpellEffects, x: number, y: number) {
  const { effects, shake, flash, kick, after, pressGrass } = spells.stage;
  effects.play('goldenImpact', x, y + 2, { scale: 1.45, depth: 42 });
  effects.play('goldenCrack', x, y + 3, { scale: 1.1, depth: 9 });
  spells.wave(x, y, 104, GOLD, 0.5);
  spells.wave(x, y - 60, 60, GOLDEN_LIGHT, 0.4);
  spells.spray(x, y, 4, 80);
  spells.glow(x, y - 40, 5, GOLD, 0.5);
  effects.burst('dot', x, y - 4, 16, 260, {
    tint: 0x9a7050,
    direction: UPWARD,
    spread: 2.4,
    gravity: 620,
    duration: 0.8,
  });
  for (let i = 1; i <= DAGGERS.perSide; i++) {
    after(60 + i * DAGGERS.staggerMs, () => {
      for (const side of [-1, 1]) {
        raiseDagger(spells, x + side * (14 + i * DAGGERS.spacing), y, side, 1 - i * 0.06);
      }
    });
  }
  pressGrass(x, y, 130, 0);
  kick(0, 6);
  shake(0.95);
  flash(0.22, 0xffe8a0);
}
/** Một thanh kiếm vàng nhỏ đâm từ dưới đất lên, ngả dần ra ngoài. */
function raiseDagger(spells: SpellEffects, x: number, y: number, side: number, scale: number) {
  const { effects } = spells.stage;
  effects.play('goldenDagger', x, y + 22, {
    rotation: Math.PI + side * 0.2,
    scale,
    vy: -DAGGERS.rise * 5.4,
    drag: 5.4,
    duration: 0.72,
    fade: 'late',
    depth: 40,
  });
  effects.play('goldenImpact', x, y + 2, { scale: 0.34 * scale, duration: 0.3, depth: 41 });
  spells.dust(x, y, side, 0.6);
}
function quakeAfterSword(spells: SpellEffects, x: number, y: number) {
  const { effects, shake } = spells.stage;
  effects.play('goldenImpact', x, y + 2, { scale: 0.9, depth: 40, alpha: 0.85 });
  spells.wave(x, y, 140, 0xfff4c8, 0.55);
  shake(0.45);
}
/** Kiếm lớn rã thành bụi vàng bay lên. */
function scatterGold({ stage: { effects } }: SpellEffects, x: number, y: number) {
  for (let i = 0; i < 34 * effects.amount; i++) {
    effects.sprite('spark', x + (Math.random() - 0.5) * 22, y - Math.random() * 170, {
      tint: i % 3 ? 0xffd870 : 0xfff8d8,
      additive: true,
      vx: (Math.random() - 0.5) * 70,
      vy: -20 - Math.random() * 60,
      duration: 0.7 + Math.random() * 0.6,
      delay: Math.random() * 0.25,
    });
  }
}

export const SWORD_EFFECTS = {
  swords: rainSwords,
  domain: raiseSwordDomain,
  coreSword: dropGoldenSword,
};
