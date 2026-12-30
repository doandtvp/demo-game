import { AMBER, GOLD } from '../colors';
import { raiseSlab, throwStones } from '../earth-effects';
import type { SpellEffects } from '../spell-effects';
import { forwardAngle } from './cast-kit';
import type { Cast, CastStyles } from './cast-kit';

/** Đất rạn, phiến đá bật lên quanh chân: dấu mở chiêu của Thể Tu. */
const sign = 'earthSign';
export const THE_TU_CASTS: CastStyles = {
  khai_son: { color: 0xffe0c0, circle: 'small', sign, play: castGroundSplit },
  huyen_thiet: { color: 0xe0e8f8, circle: 'big', sign, play: castIronBody },
  chan_dia: { color: AMBER, play: castEarthLeap },
  man_nguu: { color: AMBER, play: castBullRush },
  toan_phong: { color: 0xffe0c0, circle: 'big', sign, play: castAxeWhirl },
  khai_thien: { color: 0xffc8a0, circle: 'huge', sign, play: castSkyCleave },
  kim_cuong: { color: 0xffe8a8, circle: 'huge', sign, play: castDiamondBody },
};

function castGroundSplit(spells: SpellEffects, { at, face, alpha }: Cast) {
  const { effects, after, kick } = spells.stage;
  const { x, y } = at();
  effects.play('axeCleave', x, y, { scaleX: face, scale: 0.72, delay: 0.1, alpha });
  spells.dust(x - face * 8, y, -face, 1.2);
  after(200, () => {
    const spot = { x: x + face * 26, y };
    spells.spray(spot.x, y, 2, 40);
    throwStones(spells, spot, 7, 220);
    raiseSlab(spells, spot.x, y, { scale: 1.2, scaleX: face });
    kick(face * 2, 3);
  });
}

/** Chuông sắt úp xuống người, ngân ba hồi; đá vụn quanh chân bị hút lên. */
function castIronBody(spells: SpellEffects, { at, alpha }: Cast) {
  const { effects, after, shake } = spells.stage;
  const { x, y } = at();
  effects.play('ironBell', 0, -70, {
    follow: at,
    vy: 430,
    duration: 0.17,
    toFrame: 1,
    fade: 'none',
    scale: 0.9,
    depth: 34,
    alpha,
  });
  after(170, () => {
    shake(0.26);
    for (let i = 0; i < 3; i++) {
      effects.play('ironBell', 0, 3, {
        follow: at,
        delay: i * 0.16,
        scale: 0.9 + i * 0.12,
        depth: 34,
        alpha: alpha * (1 - i * 0.28),
      });
      effects.play('shockwave', 0, -6, {
        follow: at,
        tint: 0xd0dcf0,
        scale: 0.6 + i * 0.24,
        delay: i * 0.16,
        depth: 32,
        alpha,
      });
    }
    effects.burst('spark', at().x, at().y - 20, 14, 200, {
      tint: 0xf0f6ff,
      additive: true,
      gravity: 160,
      duration: 0.45,
      alpha,
    });
  });
  for (let i = 0; i < 10 * effects.amount; i++) {
    effects.play('stoneChunk', x + (Math.random() - 0.5) * 70, y - 2, {
      fromFrame: i % 3,
      toFrame: (i % 3) + 1,
      vy: -70 - Math.random() * 70,
      gravity: 60,
      spin: 5,
      scale: 0.5 + Math.random() * 0.4,
      duration: 0.7,
      delay: Math.random() * 0.25,
      alpha,
    });
  }
}

/** Đạp nát chỗ đứng mà bật lên; bóng dưới đất co lại rồi lớn dần khi rơi xuống. */
const LEAP_SECONDS = 0.4;
function castEarthLeap(spells: SpellEffects, { at, face, alpha }: Cast) {
  const { effects, after } = spells.stage;
  const { x, y } = at();
  for (const side of [-1, 1]) {
    spells.dust(x + side * 6, y, side, 1.2);
    raiseSlab(spells, x + side * 14, y, { scale: 0.8, scaleX: side, alpha });
  }
  throwStones(spells, { x, y }, 6, 200);
  effects.play('shockwave', x, y, { tint: AMBER, scale: 0.5, duration: 0.3, depth: 26, alpha });
  after(LEAP_SECONDS * 520, () => {
    // lơ lửng một nhịp ở đỉnh: linh khí tụ vào lưỡi rìu
    effects.sprite('glow', face * 14, -46, {
      follow: at,
      tint: AMBER,
      additive: true,
      scale: 0.3,
      endScale: 4,
      duration: 0.18,
      fade: 'late',
      alpha,
    });
    effects.play('axeCleave', 0, 4, {
      follow: at,
      scaleX: face,
      scale: 0.9,
      delay: 0.07,
      duration: 0.24,
      depth: 41,
      alpha,
    });
  });
}

/** Bóng trâu rừng bao quanh người húc tới, bụi rẽ thành hai sừng. */
function castBullRush(spells: SpellEffects, { at, face, alpha }: Cast) {
  const { effects, after, kick } = spells.stage;
  effects.play('spiritBull', face * 8, 4, {
    follow: at,
    scaleX: face,
    scale: 0.86,
    duration: 0.46,
    fade: 'in',
    depth: 33,
    alpha: 0.95 * alpha,
  });
  kick(-face * 2, 0);
  for (let step = 0; step < 8; step++) {
    after(step * 48, () => {
      const { x, y } = at();
      spells.dust(x - face * 14, y, -face, 1.3);
      if (step % 2) {
        raiseSlab(spells, x - face * 18, y, { scale: 0.62, alpha });
      }
      // hai luồng bụi rẽ trước đầu trâu như cặp sừng
      for (const height of [16, 34]) {
        effects.play('dust', x + face * 44, y - height, {
          vx: face * 40,
          vy: -30 - height,
          scale: 0.8,
          depth: 34,
          alpha: 0.7 * alpha,
        });
      }
    });
  }
  after(380, () => {
    const { x, y } = at();
    kick(face * 6, 0);
    effects.play('hit', x + face * 46, y - 22, { tint: 0xffd090, scale: 1.4, alpha });
    spells.wave(x + face * 40, y, 54, AMBER, 0.35);
    throwStones(spells, { x: x + face * 40, y }, 8, 240);
  });
}

/** Con quay rìu: gió hút lá và bụi vào giữa. */
function castAxeWhirl(spells: SpellEffects, { at, face, alpha }: Cast) {
  const { effects, after, pressGrass } = spells.stage;
  for (const [height, scale, depth, delay] of [
    [-12, 1, 33, 0.16],
    [-26, 0.62, 26, 0.22],
  ]) {
    effects.play('axeWhirl', 0, height, {
      follow: at,
      scaleX: face * scale,
      scaleY: scale,
      delay,
      duration: 1,
      fade: 'late',
      depth,
      alpha: (depth > 30 ? 0.95 : 0.6) * alpha,
    });
  }
  for (let i = 0; i < 26 * effects.amount; i++) {
    effects.sprite(i % 3 ? 'leaf' : 'dot', 0, -4 - Math.random() * 34, {
      follow: at,
      tint: i % 3 ? 0xc8d878 : 0xd8b890,
      spin: 9,
      duration: 0.7,
      delay: 0.14 + Math.random() * 0.6,
      fade: 'in',
      alpha,
      orbit: { radiusX: 110, radiusY: 26, angle: Math.random() * 6.3, speed: face * 7, shrink: 0.2 },
    });
  }
  for (let step = 0; step < 6; step++) {
    after(180 + step * 130, () => {
      const { x, y } = at();
      const side = step % 2 ? 1 : -1;
      spells.dust(x + side * 30, y, -side, 1.1);
      pressGrass(x, y, 90, side);
    });
  }
}

/** Dồn sức: bóng rìu khổng lồ dựng lên sau lưng, lớn dần; tia lửa từ đất bay lên tụ vào lưỡi. */
function castSkyCleave(spells: SpellEffects, { at, face, alpha }: Cast) {
  const { effects, dim } = spells.stage;
  dim(0.6, 0.9, 0x1c0c14);
  effects.play('giantAxe', -face * 6, -2, {
    follow: at,
    scaleX: face,
    rotation: -face * 0.5,
    spin: -face * 0.4,
    scale: 0.4,
    endScale: 2.4,
    duration: 0.45,
    fade: 'in',
    depth: 27,
    alpha: 0.9 * alpha,
  });
  effects.burst('spark', at().x - face * 10, at().y - 46, 12, 90, {
    tint: 0xffe0a8,
    additive: true,
    direction: forwardAngle(-face),
    spread: 6,
    lift: 0,
    gravity: 0,
    duration: 0.45,
  });
  for (let i = 0; i < 22 * effects.amount; i++) {
    effects.sprite('glow', (Math.random() - 0.5) * 60, -2, {
      follow: at,
      tint: i % 2 ? 0xff9040 : 0xffd080,
      additive: true,
      scale: 0.17,
      vy: -140 - Math.random() * 80,
      duration: 0.42,
      delay: Math.random() * 0.2,
      alpha,
    });
  }
}

/** Vận khí một nhịp, tượng vàng dựng lên sau lưng (do hình người chơi lo), kim quang bung ra khắp người. */
function castDiamondBody(spells: SpellEffects, { at, alpha }: Cast) {
  const { effects, after, shake, dim, flash } = spells.stage;
  dim(0.5, 0.9, 0x241808);
  for (let i = 0; i < 12; i++) {
    effects.play('orbitingPlate', 0, -20, {
      follow: at,
      duration: 0.34,
      fade: 'late',
      scale: 0.9,
      depth: 33,
      alpha,
      orbit: { radiusX: 74, radiusY: 34, angle: (i / 12) * Math.PI * 2, speed: 7, shrink: 0.12 },
    });
  }
  after(320, () => {
    const { x, y } = at();
    shake(0.45);
    flash(0.16, 0xffe8a0);
    spells.wave(x, y, 84, GOLD, 0.45);
    spells.glow(x, y - 18, 2.6, GOLD, 0.4, alpha);
    for (let i = 0; i < 3; i++) {
      effects.play('shockwave', 0, -i * 14, { follow: at, tint: GOLD, scale: 0.6, delay: i * 0.08, depth: 32, alpha });
    }
    effects.burst('spark', x, y - 18, 20, 220, { tint: 0xfff0b0, additive: true, gravity: 120, duration: 0.5, alpha });
  });
}
