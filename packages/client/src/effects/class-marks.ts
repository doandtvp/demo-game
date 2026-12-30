/** Dấu ấn nhỏ của mỗi phái: vết để lại trên kẻ trúng đòn, và dấu chân lúc chạy. */
import type { ClassId } from '@ctl/shared';
import { scatterPlumes } from './archery-effects';
import { ROSE, VIOLET } from './colors';
import { throwStones } from './earth-effects';
import { scatterPetals } from './music-effects';
import type { SpellEffects } from './spell-effects';

/** `side` là hướng đòn đi tới, `scale` lớn dần từ đòn thường tới đòn kết liễu. */
type DrawWound = (spells: SpellEffects, x: number, y: number, side: number, scale: number) => void;
/** Chém rách, lửa bắn, đá vỡ, sao lóe, sóng âm, mực tóe: vẽ thêm vào chớp trúng đòn chung. */
export const CLASS_WOUNDS: Record<ClassId, DrawWound> = {
  kiem: ({ stage: { effects } }, x, y, side, scale) =>
    effects.play('slashBloom', x, y, {
      rotation: (Math.random() < 0.5 ? side : -side) * (0.35 + Math.random() * 0.6),
      scale: scale * 0.34,
      duration: 0.3,
      depth: 41,
    }),
  phap({ stage: { effects } }, x, y, side, scale) {
    effects.play('talismanSlip', x, y - 4, {
      tint: 0xf0d8ff,
      vx: side * 70,
      vy: -60,
      gravity: 160,
      spin: side * 9,
      scale: 0.6 + scale * 0.3,
      duration: 0.5,
      depth: 41,
    });
    effects.burst('glow', x, y, 6, 150 * scale, {
      tint: VIOLET,
      additive: true,
      scale: 0.16,
      gravity: 60,
      duration: 0.4,
    });
  },
  the: (spells, x, y, _side, scale) => throwStones(spells, { x, y: y + 6 }, 3 + scale * 3, 190, 10),
  cung(spells, x, y, side, scale) {
    spells.stage.effects.play('skyStar', x, y, {
      tint: 0xd8ffe0,
      scale: 0.7 * scale,
      rotation: 0.4,
      duration: 0.24,
      depth: 41,
    });
    scatterPlumes(spells, x, y + 14, 1 + scale, side);
  },
  cam(spells, x, y, side, scale) {
    for (let i = 0; i < 2; i++) {
      spells.stage.effects.play('shockwave', x + side * i * 8, y, {
        tint: i ? 0xffffff : ROSE,
        rotation: Math.PI / 2,
        scale: 0.3 * scale,
        duration: 0.28,
        delay: i * 0.05,
        depth: 41,
      });
    }
    scatterPetals(spells, x, y + 6, 2 + scale, side);
  },
  anh({ stage: { effects } }, x, y, side, scale) {
    effects.play('inkSplash', x, y, { scaleX: side * scale * 0.46, scaleY: scale * 0.46, depth: 41 });
    effects.burst('dot', x, y, 5, 130 * scale, { tint: 0x3a2470, gravity: 260, duration: 0.45, scale: 0.9 });
  },
};

type DrawFootstep = (spells: SpellEffects, x: number, y: number, face: number) => void;
/** Gót chân lúc chạy: bụi, linh quang, đất rung, lá, dải lụa, giọt mực. */
export const CLASS_FOOTSTEPS: Record<ClassId, DrawFootstep> = {
  kiem: (spells, x, y, face) => spells.dust(x - face * 6, y, -face, 0.62),
  // chân gần như không chạm đất nên không có bụi
  phap: ({ stage: { effects } }, x, y, face) =>
    effects.sprite('glow', x - face * 8, y - 1, {
      tint: VIOLET,
      additive: true,
      scaleX: 0.5,
      scaleY: 0.12,
      duration: 0.5,
      alpha: 0.7,
    }),
  the(spells, x, y, face) {
    spells.dust(x - face * 6, y, -face, 1);
    throwStones(spells, { x: x - face * 6, y }, 1, 110, 6);
    spells.stage.shake(0.035);
  },
  cung(spells, x, y, face) {
    spells.dust(x - face * 7, y, -face, 0.5);
    spells.stage.effects.sprite('leaf', x - face * 8, y - 3, {
      tint: 0xa8e08c,
      vx: -face * 40,
      vy: -36,
      gravity: 90,
      spin: 7,
      duration: 0.6,
    });
  },
  cam(spells, x, y, face) {
    for (const height of [10, 22]) {
      spells.stage.effects.sprite('glow', x - face * 14, y - height, {
        tint: height === 10 ? ROSE : 0xffffff,
        additive: true,
        scaleX: 0.8,
        scaleY: 0.07,
        duration: 0.4,
        alpha: 0.6,
      });
    }
    if (Math.random() < 0.5) scatterPetals(spells, x, y - 8, 1, -face);
  },
  anh({ stage: { effects } }, x, y, face) {
    for (let i = 0; i < 3; i++) {
      effects.sprite('dot', x - face * (4 + i * 5), y - 1 - Math.random() * 3, {
        tint: i % 2 ? 0x4c3090 : 0x1c1040,
        scaleX: 2.4 - i * 0.5,
        scaleY: 0.7,
        duration: 0.55,
        depth: 27,
        alpha: 0.85,
      });
    }
  },
};
