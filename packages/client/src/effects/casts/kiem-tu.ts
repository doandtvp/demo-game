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

/** Truy Ảnh: một nét mực quệt dọc đường lướt, đứng lại rồi vết chém mới nở. */
function castShadowChase(spells: SpellEffects, { at, face, alpha }: Cast) {
  const { effects, after, kick, dim } = spells.stage;
  const { x, y } = at();
  const length = PHYSICS.dash * 0.36;
  dim(0.34, 0.5);
  for (const side of [-1, 1]) {
    spells.dust(x - face * 6, y, side, 1.1);
  }
  effects.play('inkStroke', x, y - 15, {
    scaleX: face * ((length + 26) / 142),
    delay: 0.05,
    depth: 29,
    alpha,
  });
  after(360, () => {
    const centerX = x + face * length * 0.5;
    effects.play('slashBloom', centerX, y - 15, { scaleX: face * 0.86, depth: 41, alpha });
    effects.play('slashBloom', centerX + face * 22, y - 19, {
      scaleX: face * 0.5,
      scaleY: 0.7,
      rotation: face * -0.62,
      delay: 0.07,
      depth: 40,
      alpha,
    });
    effects.play('groundScar', centerX, y + 2, { tint: SKY, scale: 1.5, scaleY: 0.6, depth: 9, alpha });
    spells.stage.pressGrass(centerX, y, length * 0.6, face);
    kick(face * 3.4, 0);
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

/** Tối lại một nhịp, kim đan rời miệng bay lên, lớn dần tới lúc hóa kiếm. */
const CORE_RISE = { seconds: 0.4, height: 40 };
function castCoreSword(spells: SpellEffects, { at, face, alpha }: Cast) {
  const { effects, dim } = spells.stage;
  dim(0.62, 0.75);
  effects.play('goldenCore', face * 6, -22, {
    follow: at,
    vy: -CORE_RISE.height / CORE_RISE.seconds,
    scale: 0.32,
    endScale: 2.8,
    duration: CORE_RISE.seconds,
    fade: 'none',
    depth: 43,
    alpha,
  });
  effects.sprite('glow', face * 6, -22, {
    follow: at,
    tint: GOLD,
    additive: true,
    vy: -CORE_RISE.height / CORE_RISE.seconds,
    scale: 0.4,
    endScale: 5,
    duration: CORE_RISE.seconds,
    fade: 'late',
    depth: 35,
    alpha: 0.8 * alpha,
  });
  for (let i = 0; i < 18 * effects.amount; i++) {
    const angle = (i / 18) * Math.PI * 2;
    effects.sprite('spark', face * 6 + Math.cos(angle) * 48, -54 + Math.sin(angle) * 48, {
      follow: at,
      tint: 0xffe8a8,
      additive: true,
      vx: -Math.cos(angle) * 120,
      vy: -Math.sin(angle) * 120,
      duration: 0.38,
      delay: (i % 6) * 0.03,
      fade: 'late',
      alpha,
    });
  }
}
