/** Hình chiêu của Ảnh Tu: những sự kiện 'effect' do chiêu của Ảnh Tu báo ra. */
import type { Point } from '../art/drawing/math';
import { PARADE_FRAMES, PARADE_SHAPES, REAPER_RISEN_FRAME } from '../art/effects/ghost-effects';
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
/** Nửa phần hồn trôi về tay chậm hơn xích. */
const SOUL_SECONDS = 0.42;
/** Bóng Vô Thường cao chừng ba lần người. */
export const REAPER_SCALE = 0.76;

const isNear = (a: Point, b: Point, distance: number) =>
  Math.abs(a.x - b.x) < distance && Math.abs(a.y - b.y) < distance;
const handOf = ({ x, y }: Point): Point => ({ x, y: y - HAND_HEIGHT });

/** Bóng loang dưới chân và khói đen bốc lên ở chỗ một người biến đi hay hiện ra. */
export function openShade(spells: SpellEffects, { x, y }: Point, options: EffectOptions = {}) {
  const { effects } = spells.stage;
  effects.play('shadePool', x, y + 2, { depth: 33, ...options });
  effects.burst('dot', x, y - 14, 7, 80, { tint: 0x6a48b8, gravity: -40, duration: 0.5, scale: 0.7 });
}

/** Đoàn quỷ đi đêm băng ngang lớp nền, nối đuôi nhau trong khói mực. */
const PARADE = { count: 7, gap: 46, speed: 74, seconds: 2.6 };
export function paradeGhosts(spells: SpellEffects, { x, y }: Point, face: number, alpha: number) {
  const { effects } = spells.stage;
  const start = x - face * (PARADE.speed * PARADE.seconds * 0.5 + 40);
  for (const depth of [15.2, 15.8]) {
    effects.play('inkMist', x, y + 2, {
      scaleX: 1.9,
      scaleY: depth > 15.5 ? 1 : 1.5,
      vx: face * 16,
      duration: PARADE.seconds,
      fade: 'in',
      depth,
      alpha: 0.8 * alpha,
    });
  }
  for (let i = 0; i < PARADE.count; i++) {
    const shape = i % PARADE_SHAPES;
    effects.play('paradeGhost', start + face * (PARADE.count / 2 - i) * PARADE.gap, y - 4, {
      fromFrame: shape * PARADE_FRAMES,
      toFrame: (shape + 1) * PARADE_FRAMES,
      scaleX: face,
      scale: 1.05,
      vx: face * PARADE.speed,
      duration: PARADE.seconds,
      delay: i * 0.05,
      fade: 'in',
      depth: 15.5,
      alpha: 0.92 * alpha,
    });
  }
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
    // nửa phần hồn bị móc ra bay theo xích về tay
    effects.play('soul', x, y, {
      vx: (-spanX * 0.86) / SOUL_SECONDS,
      vy: (-spanY * 0.86) / SOUL_SECONDS,
      scaleX: -Math.sign(spanX) || 1,
      duration: SOUL_SECONDS,
      fade: 'late',
      depth: 33,
    });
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

/** Hai bóng đổi chỗ xong thì thân mới hiện ra. */
const SWAP_SECONDS = 0.12;

export const SHADOW_EFFECTS = {
  hook: throwHook,
  /** Chìm xuống ở chỗ cũ, trồi lên sau lưng kẻ địch cùng một nhát chém. */
  shadeStep(spells: SpellEffects, x: number, y: number, _radius: number, from: Point = { x, y }) {
    const { effects, after } = spells.stage;
    openShade(spells, from);
    openShade(spells, { x, y });
    const [dx, dy] = [x - from.x, y - from.y];
    for (const [start, direction] of [
      [from, 1],
      [{ x, y }, -1],
    ] as const) {
      for (let i = 0; i < 4; i++) {
        effects.play('shadowFigure', start.x, start.y + 2, {
          vx: (direction * dx) / SWAP_SECONDS,
          vy: (direction * dy) / SWAP_SECONDS,
          scaleX: Math.sign(direction * dx) || 1,
          delay: i * 0.024,
          duration: SWAP_SECONDS,
          fade: 'none',
          depth: 34 - i * 0.1,
          alpha: 0.95 - i * 0.24,
        });
      }
    }
    after(110, () => {
      const scaleX = Math.sign(from.x - x) || 1;
      effects.play('swordSweep', x + scaleX * 8, y - 17, { scaleX, scale: 0.86, tint: SHADE, depth: 34 });
    });
  },
  /** Xích trồi từ bóng từng kẻ, cùng căng một lúc rồi vắt qua đầu cả nhóm mà siết. */
  chains(spells: SpellEffects, x: number, y: number, radius: number) {
    const { effects, shake, after, kick, flash } = spells.stage;
    effects.play('groundShade', x, y + 1, {
      tint: 0x120a28,
      scaleX: radius / 58,
      scaleY: 1.1,
      duration: 1.1,
      fade: 'in',
      depth: 10,
    });
    for (let i = 0; i < 7; i++) {
      const side = i / 3 - 1;
      effects.play('chainPillar', x + side * radius * 0.92, y + 2, {
        scale: 0.92 + (i % 2) * 0.2,
        depth: i % 2 ? 36 : 28,
      });
    }
    effects.play('shadowChains', x, y + 2, { scale: radius / 84, delay: 0.16, depth: 36 });
    after(210, () => {
      kick(0, 4);
      shake(0.34);
      flash(0.1, 0xc8b0ff);
      spells.wave(x, y, radius, SHADE, 0.5);
      effects.burst('spark', x, y - 30, 14, 190, { tint: 0xe4d4ff, additive: true, duration: 0.45, gravity: 200 });
    });
    effects.burst('dot', x, y - 6, 12, 150, { tint: 0x7a58c8, duration: 0.6, gravity: 260, scale: 0.7 });
  },
  /** Bóng Vô Thường đã hiện từ lúc tụ chiêu, giờ vung lưỡi hái; `face` là hướng gặt. */
  reap(spells: SpellEffects, x: number, y: number, face: number) {
    const { effects, shake, flash, after, kick } = spells.stage;
    effects.play('reaper', x, y + 2, {
      scaleX: face,
      scale: REAPER_SCALE,
      fromFrame: REAPER_RISEN_FRAME,
      duration: 0.5,
      depth: 29,
    });
    // nền còn đen, một nét trăng trắng cắt ngang, rồi màu mới trở lại
    effects.play('moonSlash', x + face * 64, y - 34, {
      scaleX: face,
      scale: 1.1,
      delay: 0.09,
      duration: 0.5,
      depth: 42,
    });
    after(110, () => {
      kick(face * 6, 2);
      shake(0.7);
      flash(0.34, 0xf0e8ff);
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
  /** Tay quỷ thò từ lớp trước ra cào. */
  ghostClaw(spells: SpellEffects, x: number, y: number, face: number) {
    const { effects } = spells.stage;
    effects.play('ghostClaw', x, y, { scaleX: face, scale: 1.05, depth: 43 });
    effects.burst('dot', x, y, 4, 110, { tint: SHADE, gravity: -30, duration: 0.4, scale: 0.6 });
  },
};
