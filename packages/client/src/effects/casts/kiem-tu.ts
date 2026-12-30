import { PHYSICS } from '@ctl/shared';
import { GOLD, SKY } from '../colors';
import type { SpellEffects } from '../spell-effects';
import { dropGreatSword } from '../sword-effects';
import { forwardAngle } from './cast-kit';
import type { Cast, CastStyles } from './cast-kit';

/** Nét thẳng, lam bạc: dấu mở chiêu là một đường kiếm quang ngang mặt đất, sương tách đôi. */
const sign = 'swordSign';
export const KIEM_TU_CASTS: CastStyles = {
  kiem_khi: { color: SKY, circle: 'small', sign, play: castSwordWave },
  ho_the: { color: SKY, circle: 'big', sign, play: castSwordGuard },
  van_kiem: { color: SKY, circle: 'big', sign, play: castSwordRain },
  truy_anh: { color: SKY, play: castShadowChase },
  ngu_kiem: { color: SKY, circle: 'big', sign, play: castFlyingSwords },
  kiem_vuc: { color: 0xbfe8ff, circle: 'huge', sign, play: castSwordDomain },
  kiem_dan: { color: GOLD, circle: 'huge', sign, play: castCoreSword },
};

/** Kiếm khí rời lưỡi kiếm sau chừng này giây, đúng như luật chơi. */
const WAVE_LEAVES = 0.1;
function castSwordWave(spells: SpellEffects, { at, face, alpha }: Cast) {
  const { effects, after, kick } = spells.stage;
  const { x, y } = at();
  spells.dust(x - face * 6, y, -face, 1.2);
  effects.play('swordSweep', x + face * 8, y - 18, {
    tint: SKY,
    scaleX: face,
    scale: 0.92,
    delay: WAVE_LEAVES,
    alpha,
  });
  after(WAVE_LEAVES * 1000, () => {
    kick(face * 2.4, 0);
    effects.burst('spark', x + face * 16, y - 16, 8, 190, {
      tint: 0xd8f6ff,
      additive: true,
      direction: forwardAngle(face),
      spread: 0.8,
      lift: 0,
      gravity: 0,
      duration: 0.3,
    });
  });
}

/** Kiếm quanh người là do hình của người chơi lo; ở đây mỗi thanh hiện ra thì lóe một cái. */
function castSwordGuard(spells: SpellEffects, { at, alpha }: Cast) {
  for (let i = 0; i < 6; i++) {
    const angle = i * 1.047;
    spells.stage.effects.play('hit', Math.cos(angle) * 28, -16 + Math.sin(angle) * 9, {
      follow: at,
      tint: SKY,
      scale: 0.36,
      delay: 0.2 + i * 0.08,
      depth: 34,
      alpha,
    });
  }
}

/** Mưa kiếm rơi quanh chỗ cách người bấy nhiêu, từ khoảng trời mở cao ngần này. */
const RAIN = { ahead: 62, skyHeight: 138, lastSword: 0.74 };
function castSwordRain(spells: SpellEffects, { at, face, alpha }: Cast) {
  const { effects, after, dim } = spells.stage;
  const { x, y } = at();
  const centerX = x + face * RAIN.ahead;
  const skyY = y - RAIN.skyHeight;
  dim(0.3, 1);
  const hole = { depth: 38, scale: 1.05, alpha };
  effects.play('skyLight', centerX, skyY, {
    ...hole,
    onDone: () => effects.play('skyLight', centerX, skyY, { ...hole, fromFrame: 7, duration: 0.85, fade: 'late' }),
  });
  for (const side of [-1, 1]) {
    effects.play('cloudBank', centerX + side * 3, skyY, {
      scaleX: side,
      vx: side * 230,
      drag: 4.2,
      duration: 1.3,
      fade: 'in',
      depth: 39,
      alpha,
    });
  }
  // thanh cuối cắm lại một nhịp
  after(RAIN.lastSword * 1000, () =>
    dropGreatSword(
      spells,
      { x: centerX, groundY: y + 2, height: 130, seconds: 0.12 },
      { scale: 0.68, holdSeconds: 0.8, depth: 26 },
    ),
  );
}

/** Những nhát chém ẩn trong nét mực: ở phần nào của đường lướt, nghiêng bao nhiêu, dài ngắn. */
const HIDDEN_CUTS = [
  { at: 0.12, turn: -0.75, size: 0.5 },
  { at: 0.34, turn: 0.55, size: 0.62 },
  { at: 0.5, turn: -0.3, size: 0.56 },
  { at: 0.66, turn: 0.85, size: 0.6 },
  { at: 0.86, turn: -0.6, size: 0.66 },
  { at: 1.02, turn: 0.2, size: 0.5 },
];
/** Người dừng lại sau chừng này mili giây thì các vết chém mới nở. */
const CHASE_STOPS_MS = 360;
/** Truy Ảnh: mực tóe chỗ xuất phát, một nét quệt dọc đường lướt; đứng lại rồi sáu vết chém mới lần lượt nở, chốt bằng một đường ngang. */
function castShadowChase(spells: SpellEffects, { at, face, alpha }: Cast) {
  const { effects, after, kick, dim, flash } = spells.stage;
  const { x, y } = at();
  const length = PHYSICS.dash * 0.36;
  const along = (part: number) => x + face * length * part;
  dim(0.5, 0.75);
  for (const side of [-1, 1]) {
    spells.dust(x - face * 6, y, side, 1.1);
  }
  effects.play('inkSplash', x, y - 15, { scaleX: face, depth: 29, alpha });
  effects.play('inkStroke', x, y - 15, { scaleX: face * ((length + 26) / 142), delay: 0.05, depth: 29, alpha });
  effects.play('inkStroke', x, y - 27, {
    scaleX: face * ((length + 6) / 142),
    scaleY: 0.42,
    delay: 0.1,
    depth: 28,
    alpha: 0.7 * alpha,
  });
  for (let i = 0; i < 16 * effects.amount; i++) {
    effects.sprite('petal', along(Math.random()), y - 4 - Math.random() * 30, {
      tint: i % 3 ? 0x22305c : 0xbfe8ff,
      vx: face * (30 + Math.random() * 60),
      vy: -10 - Math.random() * 30,
      gravity: 40,
      spin: 6,
      duration: 0.9,
      delay: Math.random() * 0.35,
      alpha,
    });
  }
  after(CHASE_STOPS_MS, () => {
    HIDDEN_CUTS.forEach(({ at: part, turn, size }, i) => {
      effects.play('slashBloom', along(part), y - 15 - (i % 3) * 5, {
        scaleX: face * size,
        scaleY: size,
        rotation: face * turn,
        delay: i * 0.04,
        depth: 40,
        alpha,
      });
    });
    effects.play('inkSplash', along(1), y - 15, { scaleX: -face, scale: 0.8, depth: 29, alpha });
  });
  after(CHASE_STOPS_MS + HIDDEN_CUTS.length * 40 + 60, () => {
    // đường chốt: một sợi sáng ngang dài gấp đôi quãng lướt
    effects.play('slashBloom', along(0.5), y - 16, { scaleX: face * 1.7, scaleY: 0.62, depth: 41, alpha });
    effects.play('groundScar', along(0.5), y + 2, { tint: SKY, scale: 1.6, scaleY: 0.6, depth: 9, alpha });
    spells.wave(along(0.5), y, length * 0.62, SKY, 0.4);
    spells.stage.pressGrass(along(0.5), y, length * 0.7, face);
    kick(face * 4, 0);
    flash(0.1, 0xd8f0ff);
  });
}

/** Sáu kiếm xòe sau lưng như đuôi công, lần lượt rời đi đúng lúc luật chơi thả phi kiếm. */
const FAN = { count: 6, firstLaunch: 0.16, interval: 0.09, radius: 25 };
function castFlyingSwords(spells: SpellEffects, { at, face, alpha }: Cast) {
  const { effects } = spells.stage;
  for (let i = 0; i < FAN.count; i++) {
    const angle = -Math.PI / 2 - face * (i * 0.4 - 0.4);
    const swordX = -face * 5 + Math.cos(angle) * FAN.radius;
    const swordY = -20 + Math.sin(angle) * FAN.radius;
    const launch = FAN.firstLaunch + i * FAN.interval;
    const delay = i * 0.015;
    effects.play('orbitingSword', swordX, swordY, {
      follow: at,
      // hình gốc chúc mũi xuống
      rotation: angle - Math.PI / 2,
      delay,
      duration: launch - delay,
      fade: 'none',
      scale: 0.9,
      depth: 28,
      alpha,
    });
    effects.play('hit', swordX, swordY, { follow: at, tint: SKY, scale: 0.34, delay: launch, depth: 34, alpha });
  }
}

function castSwordDomain(spells: SpellEffects) {
  spells.stage.dim(0.36, 1.1);
}

/** Tối lại một nhịp, trận đồ vàng mở sau lưng, kim đan rời miệng bay lên giữa vòng tiểu kiếm đang khép lại. */
const CORE_RISE = { seconds: 0.4, height: 42, daggers: 8 };
function castCoreSword(spells: SpellEffects, { at, face, alpha }: Cast) {
  const { effects, dim } = spells.stage;
  const { seconds, height, daggers } = CORE_RISE;
  dim(0.66, 0.95);
  effects.play('goldenArray', -face * 4, -46, {
    follow: at,
    scale: 0.5,
    endScale: 2.1,
    spin: face * 1.6,
    duration: 0.62,
    fade: 'in',
    depth: 27,
    alpha: 0.9 * alpha,
  });
  effects.play('goldenArray', 0, 0, {
    follow: at,
    scale: 0.5,
    scaleY: 0.24,
    endScale: 1.7,
    duration: 0.8,
    fade: 'in',
    depth: 26,
    alpha: 0.8 * alpha,
  });
  const rising = { follow: at, vy: -height / seconds, duration: seconds };
  effects.play('goldenCore', face * 6, -22, { ...rising, scale: 0.32, endScale: 2.8, fade: 'none', depth: 43, alpha });
  effects.sprite('glow', face * 6, -22, {
    ...rising,
    tint: GOLD,
    additive: true,
    scale: 0.4,
    endScale: 5,
    fade: 'late',
    depth: 35,
    alpha: 0.8 * alpha,
  });
  for (let i = 0; i < daggers; i++) {
    effects.play('goldenDagger', face * 6, -28, {
      ...rising,
      fade: 'in',
      scale: 0.7,
      depth: 42,
      alpha,
      orbit: { radiusX: 46, radiusY: 20, angle: (i / daggers) * Math.PI * 2, speed: face * 9, shrink: 0.1 },
    });
  }
  for (let i = 0; i < 18 * effects.amount; i++) {
    const angle = (i / 18) * Math.PI * 2;
    effects.sprite('spark', face * 6 + Math.cos(angle) * 54, -54 + Math.sin(angle) * 54, {
      follow: at,
      tint: 0xffe8a8,
      additive: true,
      vx: -Math.cos(angle) * 135,
      vy: -Math.sin(angle) * 135,
      duration: 0.38,
      delay: (i % 6) * 0.03,
      fade: 'late',
      alpha,
    });
  }
}
