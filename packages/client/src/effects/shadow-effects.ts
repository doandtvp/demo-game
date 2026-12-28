/** Hình chiêu của Ảnh Tu: những sự kiện 'effect' do chiêu của Ảnh Tu báo ra. */
import type { Point } from '../art/drawing/math';
import { REAPER_RISEN_FRAME } from '../art/effects/shadow-effects';
import { SHADE } from './colors';
import type { EffectOptions } from './effect-system';
import type { SpellEffects } from './spell-effects';

/** Tay cầm xích cao hơn gót chân bấy nhiêu. */
const HAND_HEIGHT = 17;
/** Lưỡi nguyệt nha bay bấy nhiêu giây thì tới, khớp với lúc luật chơi tính trúng. */
const HOOK_SECONDS = 0.14;
const REEL_SECONDS = 0.2;
/** Giật về còn cách tay bấy nhiêu phần quãng đường. */
const REELED_GAP = 0.2;
const LINK_SPACING = 7;
/** Bóng Vô Thường cao chừng ba lần người. */
export const REAPER_SCALE = 0.7;

const isNear = (a: Point, b: Point, distance: number) =>
  Math.abs(a.x - b.x) < distance && Math.abs(a.y - b.y) < distance;
const handOf = ({ x, y }: Point): Point => ({ x, y: y - HAND_HEIGHT });

/** Bóng loang dưới chân và khói đen bốc lên ở chỗ một người biến đi hay hiện ra. */
export function openShade(spells: SpellEffects, { x, y }: Point, options: EffectOptions = {}) {
  const { effects } = spells.stage;
  effects.play('shadePool', x, y + 2, { depth: 33, ...options });
  effects.burst('dot', x, y - 14, 7, 80, { tint: 0x6a48b8, gravity: -40, duration: 0.5, scale: 0.7 });
}

/** Căng dây xích từ tay tới đầu móc, rồi giật về hoặc kéo chính mình theo. */
function throwHook(spells: SpellEffects, x: number, y: number, _radius: number, from: Point = { x, y }) {
  const { effects, after, playerPosition } = spells.stage;
  const hand = handOf(from);
  const [spanX, spanY] = [x - hand.x, y - hand.y];
  const rotation = Math.atan2(spanY, spanX);
  const count = Math.max(2, Math.round(Math.hypot(spanX, spanY) / LINK_SPACING));
  const isMine = isNear(playerPosition(), from, 14);
  const placeLinks = (
    step: number,
    options: (part: number) => { delay?: number; duration: number; vx?: number; vy?: number },
  ) => {
    for (let i = 1; i < count; i += step) {
      const part = i / count;
      effects.play('chainLink', hand.x + spanX * part, hand.y + spanY * part, {
        rotation,
        fromFrame: i % 2,
        toFrame: (i % 2) + 1,
        fade: 'none',
        depth: 31,
        ...options(part),
      });
    }
  };
  placeLinks(1, part => ({ delay: part * HOOK_SECONDS, duration: (1 - part) * HOOK_SECONDS + 0.02 }));
  effects.play('hookBlade', hand.x, hand.y, {
    vx: spanX / HOOK_SECONDS,
    vy: spanY / HOOK_SECONDS,
    duration: HOOK_SECONDS,
    rotation,
    fade: 'none',
    depth: 32,
  });
  after(HOOK_SECONDS * 1000, () => {
    effects.play('hit', x, y, { tint: SHADE, scale: 0.8 });
    effects.burst('spark', x, y, 6, 150, { tint: 0xe4d4ff, additive: true, gravity: 120, duration: 0.3 });
    // không giật nổi thì chính mình lao theo: dây ngắn dần từ phía mình
    const isPulled = isMine && !isNear(playerPosition(), from, 10);
    if (isPulled) {
      for (let i = 1; i < count; i++) {
        const part = i / count;
        const follow = () => {
          const start = handOf(playerPosition());
          return { x: start.x + (x - start.x) * part, y: start.y + (y - start.y) * part };
        };
        effects.play('chainLink', 0, 0, {
          follow,
          rotation,
          fromFrame: i % 2,
          toFrame: (i % 2) + 1,
          duration: REEL_SECONDS,
          fade: 'late',
          depth: 31,
        });
      }
      return;
    }
    const speed = (1 - REELED_GAP) / REEL_SECONDS;
    // dây thu ngắn lại nên bớt mắt xích cho khỏi dồn thành một thanh
    placeLinks(3, part => ({ duration: REEL_SECONDS, vx: -spanX * part * speed, vy: -spanY * part * speed }));
    effects.play('hookBlade', x, y, {
      vx: -spanX * speed,
      vy: -spanY * speed,
      duration: REEL_SECONDS,
      rotation,
      depth: 32,
    });
  });
}

export const SHADOW_EFFECTS = {
  hook: throwHook,
  /** Chìm xuống ở chỗ cũ, trồi lên sau lưng kẻ địch cùng một nhát chém. */
  shadeStep(spells: SpellEffects, x: number, y: number, _radius: number, from: Point = { x, y }) {
    const { effects, after } = spells.stage;
    openShade(spells, from);
    openShade(spells, { x, y });
    after(110, () => {
      const scaleX = Math.sign(from.x - x) || 1;
      effects.play('swordSweep', x + scaleX * 8, y - 17, { scaleX, scale: 0.86, tint: SHADE, depth: 34 });
    });
  },
  chains(spells: SpellEffects, x: number, y: number, radius: number) {
    const { effects, shake } = spells.stage;
    effects.play('shadowChains', x, y + 2, { scale: radius / 84, depth: 36 });
    spells.wave(x, y, radius, SHADE, 0.5);
    effects.burst('dot', x, y - 6, 12, 150, { tint: 0x7a58c8, duration: 0.6, gravity: 260, scale: 0.7 });
    shake(0.26);
  },
  /** Bóng Vô Thường đã hiện từ lúc tụ chiêu, giờ vung lưỡi hái; `face` là hướng gặt. */
  reap(spells: SpellEffects, x: number, y: number, face: number) {
    const { effects, shake, flash, after } = spells.stage;
    effects.play('reaper', x, y + 2, {
      scaleX: face,
      scale: REAPER_SCALE,
      fromFrame: REAPER_RISEN_FRAME,
      duration: 0.5,
      depth: 29,
    });
    after(110, () => {
      shake(0.7);
      flash(0.16, 0xc8a8ff);
      for (let step = 0; step < 6; step++) {
        const angle = -1 + step * 0.26;
        effects.burst('spark', x + face * Math.cos(angle) * 84, y - 46 + Math.sin(angle) * 60, 4, 170, {
          tint: step % 2 ? 0xe8d8ff : SHADE,
          additive: true,
          gravity: 60,
          duration: 0.45,
          delay: step * 0.02,
        });
      }
      spells.dust(x + face * 70, y, face, 1.3);
    });
  },
};
