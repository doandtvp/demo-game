/** Hạt và vệt sáng bám theo thân quái: cháy, chảy máu, vỡ thế thủ, nổi giận, khí của thủ lĩnh, và nét riêng của từng loại. */
import type { Mob, MobAi } from '@ctl/shared';
import { GOLD } from '../effects/colors';
import { fightingStyle, isDisguised } from './mob-animation';
import { leaderTint } from './mob-views';
import type { MobView } from './mob-views';
import { leaveGhost, loopFrame } from './scene-kit';
import type { WorldScene } from './world-scene';

/** Miệng Giao Long tính từ gót chân, lúc đang phun. */
const DRAGON_MOUTH = { x: 62, y: -46 };
/** Quái lao đi để lại tàn ảnh màu này. */
const GHOST_TINTS: Partial<Record<MobAi, number>> = { blood: 0xff4058, guard: 0x8affe0, charge: 0xd8c8ff };

export function leakStatusParticles({ effects }: WorldScene, mob: Mob, { x, y }: MobView, dt: number) {
  const { body, rank, type } = mob;
  if (mob.burn.timer > 0 && Math.random() < dt * 16) {
    effects.sprite('glow', x + (Math.random() - 0.5) * body.w, y - Math.random() * body.h, {
      tint: Math.random() < 0.5 ? 0xff8a30 : 0xffc850,
      additive: true,
      scale: 0.18,
      vy: -42,
      duration: 0.45,
    });
  }
  if (mob.bleed.timer > 0 && Math.random() < dt * 12) {
    effects.sprite('dot', x + (Math.random() - 0.5) * body.w * 0.7, y - body.h * (0.3 + Math.random() * 0.4), {
      tint: Math.random() < 0.5 ? 0xd02038 : 0x8c1024,
      scale: 0.6,
      gravity: 300,
      duration: 0.5,
    });
  }
  // hở thế thủ: mảnh giáp vỡ rơi ra
  if (mob.brokenTimer > 0 && Math.random() < dt * 14) {
    effects.sprite('dot', x + (Math.random() - 0.5) * body.w * 1.2, y - body.h * (0.4 + Math.random() * 0.6), {
      tint: Math.random() < 0.5 ? 0xffc070 : 0xfff0d0,
      vx: (Math.random() - 0.5) * 60,
      vy: -30,
      gravity: 260,
      duration: 0.6,
      scale: 0.8,
    });
  }
  if (rank && !isDisguised(mob) && Math.random() < dt * (rank === 2 ? 16 : 7)) {
    effects.sprite('spark', x + (Math.random() - 0.5) * body.w * 1.6, y - Math.random() * body.h, {
      tint: rank === 2 ? leaderTint(type, GOLD) : GOLD,
      additive: true,
      vy: -26,
      duration: 0.7,
    });
  }
  if (mob.def.boss && mob.enraged && Math.random() < dt * 26) {
    effects.sprite('glow', x + (Math.random() - 0.5) * body.w * 1.4, y - 8 - Math.random() * body.h, {
      tint: 0xff3048,
      additive: true,
      scale: 0.26,
      vy: -40,
      duration: 0.7,
      depth: 18,
    });
  }
}

/** Sát khí đỏ bốc lên từ tâm ma. */
export function leakDemonAura({ effects }: WorldScene, { x, y }: MobView, dt: number) {
  if (Math.random() < dt * 14) {
    effects.sprite('glow', x + (Math.random() - 0.5) * 18, y - Math.random() * 30, {
      tint: 0xff3050,
      additive: true,
      scale: 0.2,
      vy: -24,
      duration: 0.7,
    });
  }
}

export function playMobEffects(scene: WorldScene, mob: Mob, view: MobView, dt: number) {
  const ai = fightingStyle(mob);
  if (ai === 'dragon') {
    breatheIce(scene, mob, view, dt);
  }
  if (mob.state !== 'act') return;
  const { stateTime } = view.animation;
  if (ai === 'spin' && stateTime % 0.12 < dt) {
    spinWind(scene, mob, view);
  }
  const ghostTint = GHOST_TINTS[ai];
  if (ghostTint && stateTime % 0.06 < dt) {
    leaveGhost(scene, view.sprite, { tint: ghostTint, depth: 18, alpha: 0.4, duration: 240 });
  }
}

/** Khôi lỗi xoay tít: gió quét quanh thân, bụi bắn hai bên. */
function spinWind({ effects, spells }: WorldScene, { body }: Mob, { x, y, animation }: MobView) {
  effects.play('swordSweep', x, y - body.h * 0.5, {
    scaleX: animation.stateTime % 0.24 < 0.12 ? 1 : -1,
    tint: 0xffe0a0,
    scale: body.w / 34,
    scaleY: 0.6,
    duration: 0.16,
    alpha: 0.75,
  });
  spells.dust(x, y, Math.random() < 0.5 ? 1 : -1, 0.8);
}

/** Giao Long: hít hơi băng vào miệng lúc lấy đà rồi phun ra thành luồng. */
function breatheIce(scene: WorldScene, mob: Mob, view: MobView, dt: number) {
  const { effects, camera, clock } = scene;
  const { x, y } = view;
  const { face } = mob;
  const isBreathing = mob.state === 'act';
  if (isBreathing) {
    view.breath ??= scene.add
      .image(0, 0, effects.textureOf('iceBreath'), 0)
      .setDepth(35)
      .setOrigin(0, 30 / 92);
  }
  view.breath?.setVisible(isBreathing);
  if (isBreathing && view.breath) {
    const growth = Math.min(1, view.animation.stateTime / 0.18);
    view.breath
      .setPosition(x + face * DRAGON_MOUTH.x, y + DRAGON_MOUTH.y)
      .setScale(face * growth * 0.8, (0.5 + growth * 0.5) * 0.95)
      .setRotation(face * 0.16)
      .setFrame(loopFrame(clock, 0.032, 10), false, false);
    if (Math.random() < dt * 40) {
      effects.sprite('spark', x + face * (80 + Math.random() * 110), y - 4 - Math.random() * 14, {
        tint: 0xd8f8ff,
        additive: true,
        vx: face * 80,
        vy: -30,
        duration: 0.5,
      });
    }
    camera.shake(0.12);
  }
  const isInhaling = mob.state === 'wind' && mob.attackIndex === 1;
  if (isInhaling && Math.random() < dt * 50) {
    const angle = (Math.random() - 0.5) * 1.6;
    const distance = 46 + Math.random() * 30;
    const offsetX = Math.cos(angle) * distance;
    const offsetY = Math.sin(angle) * distance;
    effects.sprite('spark', x + face * (DRAGON_MOUTH.x + offsetX), y + DRAGON_MOUTH.y + offsetY, {
      tint: 0x9ff0ff,
      additive: true,
      vx: -face * offsetX * 2.6,
      vy: -offsetY * 2.6,
      duration: 0.36,
      fade: 'late',
      depth: 36,
    });
  }
}
