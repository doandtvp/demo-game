import { REAPER_RISEN_FRAME } from '../../art/effects/shadow-effects';
import { SHADE } from '../colors';
import { openShade, REAPER_SCALE } from '../shadow-effects';
import type { SpellEffects } from '../spell-effects';
import type { Cast, CastStyles } from './cast-kit';

export const ANH_TU_CASTS: CastStyles = {
  cau_hon: { color: SHADE, play: castHook },
  don_anh: { color: SHADE, play: castVanish },
  nguyet_nha: { color: SHADE, play: castMoonWhirl },
  di_hinh: { color: SHADE },
  toa_hon: { color: SHADE, circle: 'small', play: castShadowChains },
  vo_thuong: { color: SHADE, circle: 'huge', play: castReaper },
  bach_quy: { color: SHADE, circle: 'huge', play: castGhostParade },
};

function castHook(spells: SpellEffects, { at, face, alpha }: Cast) {
  const { x, y } = at();
  spells.dust(x - face * 7, y, -face, 1.1);
  spells.stage.effects.play('hit', face * 14, -17, { follow: at, tint: SHADE, scale: 0.5, alpha });
}

/** Bóng nuốt lấy người: vũng bóng dưới chân, tàn sáng bị hút vào giữa. */
function castVanish(spells: SpellEffects, { at, alpha }: Cast) {
  const { effects } = spells.stage;
  const { x, y } = at();
  openShade(spells, { x, y }, { alpha });
  for (let i = 0; i < 14 * effects.amount; i++) {
    const angle = (i / 14) * Math.PI * 2;
    effects.sprite('spark', x + Math.cos(angle) * 40, y - 16 + Math.sin(angle) * 30, {
      tint: i % 2 ? SHADE : 0xe8d8ff,
      additive: true,
      vx: -Math.cos(angle) * 110,
      vy: -Math.sin(angle) * 84,
      duration: 0.34,
      delay: i * 0.012,
      alpha,
    });
  }
}

/** Vòng trăng quay theo hai lưỡi suốt năm nhát cắt, thêm một vòng mờ chậm hơn phía trên. */
function castMoonWhirl(spells: SpellEffects, { at, face, alpha }: Cast) {
  const { effects, after } = spells.stage;
  effects.play('moonWhirl', 0, -15, {
    follow: at,
    scaleX: face,
    delay: 0.06,
    duration: 0.72,
    fade: 'late',
    depth: 33,
    alpha,
  });
  effects.play('moonWhirl', 0, -28, {
    follow: at,
    scaleX: -face,
    scale: 0.6,
    delay: 0.14,
    duration: 0.58,
    fade: 'late',
    depth: 26,
    alpha: 0.55 * alpha,
  });
  for (let cut = 0; cut < 5; cut++) {
    after(100 + cut * 130, () => {
      const { x, y } = at();
      const side = cut % 2 ? 1 : -1;
      effects.burst('spark', x + side * 54, y - 14, 4, 130, {
        tint: 0xe8d8ff,
        additive: true,
        gravity: 40,
        duration: 0.3,
      });
      spells.dust(x + side * 26, y, side, 0.9);
    });
  }
}

/** Cắm đầu xích xuống bóng của chính mình; xích trồi lên dưới chân địch là việc của luật chơi báo ra. */
function castShadowChains(spells: SpellEffects, { at, alpha }: Cast) {
  openShade(spells, at(), { alpha, scaleY: 0.6, depth: 28 });
  spells.stage.after(120, () => {
    const { x, y } = at();
    spells.spray(x, y, 2, 40);
  });
}

/** Bóng Vô Thường tụ lại sau lưng trong lúc niệm; nhát gặt do sự kiện 'reap' vẽ tiếp. */
function castReaper(spells: SpellEffects, { at, face, alpha }: Cast) {
  const { x, y } = at();
  openShade(spells, { x: x - face * 22, y }, { alpha, depth: 28 });
  spells.stage.effects.play('reaper', 0, 2, {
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

/** Vũng bóng mở rộng dưới chân, lũ quỷ chui lên tản ra bốn phía. */
function castGhostParade(spells: SpellEffects, { at, alpha }: Cast) {
  const { effects, after, shake } = spells.stage;
  openShade(spells, at(), { alpha, depth: 28 });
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
