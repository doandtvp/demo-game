import { REAPER_RISEN_FRAME } from '../../art/effects/ghost-effects';
import { MOON_PHASES } from '../../art/effects/shadow-effects';
import { SHADE } from '../colors';
import { openShade, paradeGhosts, REAPER_SCALE } from '../shadow-effects';
import type { SpellEffects } from '../spell-effects';
import type { Cast, CastStyles } from './cast-kit';

/** Mực tóe dưới chân, trăng khuyết nhô lên từ vũng mực: dấu mở chiêu của Ảnh Tu. */
const sign = 'inkSign';
const PLAIN = 0xffffff;
export const ANH_TU_CASTS: CastStyles = {
  cau_hon: { color: PLAIN, circle: 'small', sign, play: castHook },
  don_anh: { color: SHADE, play: castVanish },
  nguyet_nha: { color: PLAIN, circle: 'big', sign, play: castMoonWhirl },
  di_hinh: { color: SHADE },
  toa_hon: { color: PLAIN, circle: 'big', sign, play: castShadowChains },
  vo_thuong: { color: PLAIN, circle: 'huge', sign, play: castReaper },
  bach_quy: { color: PLAIN, circle: 'huge', sign, play: castGhostParade },
};

function castHook(spells: SpellEffects, { at, face, alpha }: Cast) {
  const { effects, kick } = spells.stage;
  const { x, y } = at();
  kick(face * 2, 0);
  spells.dust(x - face * 7, y, -face, 1.1);
  effects.play('hit', face * 14, -17, { follow: at, tint: SHADE, scale: 0.5, alpha });
}

/** Người chảy thành vũng mực, chỉ còn đôi mắt nhìn lên. */
function castVanish(spells: SpellEffects, { at, alpha }: Cast) {
  const { effects, dim } = spells.stage;
  const { x, y } = at();
  dim(0.3, 0.5, 0x140a28);
  openShade(spells, { x, y }, { alpha, scale: 1.2 });
  effects.play('inkEyes', 0, 3, { follow: at, delay: 0.24, duration: 1.9, fade: 'late', depth: 33, alpha });
  for (let i = 0; i < 18 * effects.amount; i++) {
    const angle = (i / 18) * Math.PI * 2;
    effects.sprite('dot', x + Math.cos(angle) * 40, y - 16 + Math.sin(angle) * 30, {
      tint: i % 2 ? 0x2c1c58 : 0x8a5cd8,
      vx: -Math.cos(angle) * 110,
      vy: 40 - Math.sin(angle) * 84,
      scale: 1.4,
      duration: 0.34,
      delay: i * 0.012,
      alpha,
    });
  }
}

/** Hai lưỡi quay quanh người, mỗi nhát cắt trăng trên đầu đầy thêm một phần; nhát cuối là trăng tròn. */
const CUTS = { count: 5, firstMs: 100, gapMs: 130 };
function castMoonWhirl(spells: SpellEffects, { at, face, alpha }: Cast) {
  const { effects, after, dim, flash, kick } = spells.stage;
  dim(0.5, 1.1, 0x100a24);
  for (const [height, scale, depth, delay] of [
    [-15, 1, 33, 0.06],
    [-30, 0.62, 26, 0.14],
  ]) {
    effects.play('moonWhirl', 0, height, {
      follow: at,
      scaleX: face * scale * (depth > 30 ? 1 : -1),
      scaleY: scale,
      delay,
      duration: 0.72,
      fade: 'late',
      depth,
      alpha: (depth > 30 ? 1 : 0.55) * alpha,
    });
  }
  for (let cut = 0; cut < CUTS.count; cut++) {
    const isLast = cut === CUTS.count - 1;
    effects.play('moonPhase', 0, -78, {
      follow: at,
      fromFrame: Math.min(MOON_PHASES - 1, cut),
      toFrame: Math.min(MOON_PHASES - 1, cut) + 1,
      delay: (CUTS.firstMs + cut * CUTS.gapMs) / 1000,
      duration: isLast ? 0.7 : CUTS.gapMs / 1000,
      fade: isLast ? 'late' : 'none',
      depth: 25,
      alpha,
    });
    after(CUTS.firstMs + cut * CUTS.gapMs, () => {
      const { x, y } = at();
      const side = cut % 2 ? 1 : -1;
      effects.burst('spark', x + side * 54, y - 14, 5, 140, {
        tint: 0xe8d8ff,
        additive: true,
        gravity: 40,
        duration: 0.3,
      });
      spells.dust(x + side * 26, y, side, 0.9);
      if (isLast) {
        flash(0.14, 0xe4d8ff);
        kick(0, 3);
        effects.play('moonSlash', x, y - 10, { scaleX: face * 0.86, scaleY: 0.7, depth: 41, alpha });
        spells.wave(x, y, 90, SHADE, 0.4);
      }
    });
  }
}

/** Cắm đầu xích xuống bóng của chính mình; xích trồi lên dưới chân địch là việc của luật chơi báo ra. */
function castShadowChains(spells: SpellEffects, { at, face, alpha }: Cast) {
  const { effects, after, dim } = spells.stage;
  dim(0.46, 0.9, 0x140a28);
  openShade(spells, at(), { alpha, scaleY: 0.6, depth: 28 });
  for (let i = 0; i < 5; i++) {
    effects.play('hookBlade', face * 6, -30, {
      follow: at,
      rotation: Math.PI / 2,
      vy: 260,
      duration: 0.12,
      delay: i * 0.02,
      scale: 0.6,
      alpha: alpha * (1 - i * 0.18),
    });
  }
  after(120, () => {
    const { x, y } = at();
    spells.spray(x, y, 2, 40);
    effects.play('groundShade', x + face * 60, y + 1, {
      tint: 0x1a0e38,
      scaleX: 1.6,
      scaleY: 0.6,
      duration: 0.6,
      fade: 'in',
      depth: 10,
      alpha,
    });
  });
}

/** Cảnh chìm gần hết vào mực, bóng Vô Thường tụ lại sau lưng; nhát gặt do sự kiện 'reap' vẽ tiếp. */
function castReaper(spells: SpellEffects, { at, face, alpha }: Cast) {
  const { effects, dim } = spells.stage;
  const { x, y } = at();
  dim(0.86, 0.72, 0x07050f);
  openShade(spells, { x: x - face * 22, y }, { alpha, depth: 28 });
  effects.play('moonPhase', -face * 8, -118, {
    follow: at,
    fromFrame: MOON_PHASES - 1,
    scale: 1.5,
    duration: 0.95,
    fade: 'in',
    depth: 15,
    alpha: 0.9 * alpha,
  });
  effects.play('reaper', 0, 2, {
    follow: at,
    scaleX: face,
    scale: REAPER_SCALE,
    toFrame: REAPER_RISEN_FRAME,
    duration: 0.42,
    fade: 'none',
    depth: 29,
    alpha,
  });
}

/** Trăng lên, đoàn quỷ đi ngang phía sau, lũ quỷ nhỏ chui từ vũng mực tản ra. */
function castGhostParade(spells: SpellEffects, { at, face, alpha }: Cast) {
  const { effects, after, shake, dim } = spells.stage;
  dim(0.72, 2.6, 0x0a0618);
  openShade(spells, at(), { alpha, depth: 28, scale: 1.3 });
  paradeGhosts(spells, at(), face, alpha);
  after(340, () => {
    const { x, y } = at();
    shake(0.3);
    spells.wave(x, y - 10, 100, SHADE, 0.5);
    for (let i = 0; i < 9; i++) {
      const angle = -Math.PI * ((i + 0.5) / 9);
      effects.play('orbitingGhost', x, y - 12, {
        vx: Math.cos(angle) * 130,
        vy: Math.sin(angle) * 90,
        scaleX: Math.cos(angle) < 0 ? -1 : 1,
        duration: 0.7,
        depth: 41,
        alpha: 0.85 * alpha,
      });
    }
  });
}
