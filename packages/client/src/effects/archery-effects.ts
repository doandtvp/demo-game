/** Hình của mưa tên sao và những thứ chiêu Cung Tu dùng chung. */
import { STAR_CHART } from '../art/effects/bow-effects';
import type { SpellEffects } from './spell-effects';

const STARLIGHT = 0xbcd4ff;

/** Lông vũ tung ra rồi chao xuống. */
export function scatterPlumes(spells: SpellEffects, x: number, y: number, count: number, direction: number, alpha = 1) {
  const { effects } = spells.stage;
  for (let i = 0; i < count * effects.amount; i++) {
    effects.play('plume', x + (Math.random() - 0.5) * 26, y - 6 - Math.random() * 30, {
      tint: i % 3 ? 0xd8fff0 : 0xffffff,
      scaleX: Math.random() < 0.5 ? 1 : -1,
      scale: 0.5 + Math.random() * 0.45,
      vx: direction * (30 + Math.random() * 70) + (Math.random() - 0.5) * 60,
      vy: -60 - Math.random() * 50,
      gravity: 70,
      drag: 1.6,
      spin: (Math.random() - 0.5) * 5,
      duration: 0.9 + Math.random() * 0.5,
      fade: 'late',
      depth: 41,
      alpha,
    });
  }
}

/** Lạc Tinh Vũ: mỗi loạt năm vì sao lóe trên trời rồi rơi chéo xuống, cắm lại trên đất một lúc. */
const FALL = { seconds: 0.16, slant: 0.24, height: 150, count: 5, crowd: 380 };
function rainArrows(spells: SpellEffects, x: number, y: number, radius: number) {
  const { effects, shake, dim, pressGrass } = spells.stage;
  const drift = FALL.height * Math.tan(FALL.slant);
  dim(0.42, 0.5);
  for (let i = 0; i < FALL.count; i++) {
    const landX = x + (((i + Math.random()) / FALL.count) * 2 - 1) * radius;
    const rotation = Math.PI / 2 - FALL.slant;
    const delay = Math.random() * 0.1;
    effects.play('skyStar', landX - drift, y - FALL.height, {
      tint: STARLIGHT,
      scale: 0.7,
      delay: Math.max(0, delay - 0.05),
      duration: 0.2,
      depth: 42,
    });
    effects.play('starArrow', landX - drift, y - FALL.height, {
      rotation,
      delay,
      duration: FALL.seconds,
      vx: drift / FALL.seconds,
      vy: FALL.height / FALL.seconds,
      fade: 'none',
      depth: 41,
      onDone: () => {
        if (effects.count >= FALL.crowd) return;
        effects.play('spiritArrow', landX, y + 3, { rotation, duration: 0.7, fade: 'late', depth: 26, alpha: 0.9 });
        effects.play('skyStar', landX, y - 4, { tint: STARLIGHT, scale: 0.9, duration: 0.24, depth: 42 });
        effects.burst('spark', landX, y - 4, 4, 130, {
          tint: i % 2 ? STARLIGHT : 0xffe9a0,
          additive: true,
          gravity: 240,
          duration: 0.4,
        });
        spells.dust(landX, y, 0, 0.6);
      },
    });
  }
  pressGrass(x, y, radius * 1.2, 0);
  shake(0.14);
}

/** Chòm chín sao trên đầu: hiện lần lượt, nét nối chạy theo, xong thì đứng sáng một lúc. */
export function drawConstellation(
  spells: SpellEffects,
  at: () => { x: number; y: number },
  face: number,
  alpha: number,
) {
  const { effects } = spells.stage;
  const chart = { follow: at, tint: 0xffffff, scaleX: face, depth: 27, alpha };
  effects.play('constellation', face * 30, -84, {
    ...chart,
    duration: 0.86,
    fade: 'none',
    onDone: () =>
      effects.play('constellation', face * 30, -84, { ...chart, fromFrame: STAR_CHART.length - 1, duration: 0.7 }),
  });
}

export const ARCHERY_EFFECTS = { arrows: rainArrows };
