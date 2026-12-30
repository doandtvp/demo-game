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
    scale: 0.8,
    scaleX: face,
    originX: 0.84,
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

/** Mặt đất hóa gương sáu giây. Cứ 0,6 giây bóng kiếm chém trước, kiếm thật theo sau. */
function raiseSwordDomain(spells: SpellEffects, x: number, y: number, radius: number) {
  const { effects, after } = spells.stage;
  const scale = radius / 114;
  dropGreatSword(
    spells,
    { x, groundY: y + 2, height: 150, seconds: 0.14 },
    { scale: 1, holdSeconds: DOMAIN_SECONDS - DOMAIN_OPENS, delay: DOMAIN_OPENS - 0.14 },
  );
  effects.play('swordDomain', x, y, {
    delay: DOMAIN_OPENS,
    duration: DOMAIN_SECONDS - DOMAIN_OPENS,
    fade: 'late',
    depth: 8,
    scale,
  });
  for (let i = 0; i < RIM_SWORDS; i++) {
    plantRimSword(spells, x, y, radius, i);
  }
  for (let pulse = 1; pulse <= 9; pulse++) {
    after(600 * pulse - SHADOW_LEAD_MS, () => cutInMirror(spells, x, y, radius));
  }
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
function cutInMirror(spells: SpellEffects, x: number, y: number, radius: number) {
  const { effects, after } = spells.stage;
  for (let i = 0; i < 3; i++) {
    const side = Math.random() < 0.5 ? 1 : -1;
    effects.play('mirrorSlash', x + (Math.random() - 0.5) * radius, y - 8 - Math.random() * 26, {
      scaleX: side,
      scale: 0.7 + Math.random() * 0.45,
      rotation: (Math.random() - 0.5) * 1.1,
      delay: i * 0.05,
      depth: 36,
    });
  }
  after(SHADOW_LEAD_MS, () => {
    spells.wave(x, y, radius * 0.96, SKY, 0.45);
    spells.stage.pressGrass(x, y, radius, 0);
  });
}

// ---------- Kiếm Đan ----------
const GOLDEN_FALL = { height: 190, seconds: 0.14, scale: 0.78 };
/** Kiếm khổng lồ bổ dọc màn hình, đứng lại nửa giây trong lúc mặt đất rền thêm một nhịp. */
function dropGoldenSword(spells: SpellEffects, x: number, y: number, face: number) {
  const { effects, shake, flash, kick, after, pressGrass } = spells.stage;
  const { height, seconds, scale } = GOLDEN_FALL;
  effects.play('goldenSword', x, y + 2 - height, {
    duration: seconds,
    vy: height / seconds,
    fade: 'none',
    scale,
    depth: 41,
    onDone: () => effects.play('goldenSword', x, y + 2, { duration: 0.75, fade: 'late', scale, depth: 41 }),
  });
  after(seconds * 1000, () => {
    effects.play('goldenImpact', x, y + 2, { scale: 1.3, depth: 42 });
    effects.play('groundScar', x, y + 3, { tint: GOLD, scale: 2.4, scaleY: 0.6, depth: 9 });
    spells.wave(x, y, 104, GOLD, 0.5);
    spells.spray(x, y, 4, 80);
    spells.glow(x, y - 40, 5, GOLD, 0.5);
    pressGrass(x, y, 130, 0);
    kick(0, 6);
    shake(0.95);
    flash(0.2, 0xffe8a0);
  });
  after(seconds * 1000 + 250, () => {
    effects.play('goldenImpact', x + face * 14, y + 2, { scale: 0.85, depth: 40, alpha: 0.8 });
    spells.wave(x + face * 10, y, 128, 0xfff4c8, 0.5);
    shake(0.4);
    effects.burst('spark', x, y - 10, 18, 260, {
      tint: 0xffe8a0,
      additive: true,
      direction: UPWARD,
      spread: 2.8,
      lift: 0,
      duration: 0.6,
      gravity: 260,
    });
  });
}

export const SWORD_EFFECTS = {
  swords: rainSwords,
  domain: raiseSwordDomain,
  coreSword: dropGoldenSword,
};
