/** Cảnh quái ngã xuống. Con càng mạnh thì nổ càng lớn và khung hình khựng càng lâu. */
import * as Phaser from 'phaser';
import { MOBS } from '@ctl/shared';
import type { EventOf, MobId, Rank } from '@ctl/shared';
import { GOLD } from '../effects/colors';
import { leaderTint } from './mob-views';
import { randomAngle } from './scene-kit';
import type { WorldScene } from './world-scene';

type DeathTier = 'normal' | 'elite' | 'leader' | 'boss';
interface DeathStyle {
  sparks: number;
  sparkSpeed: number;
  waveRadius: number;
  waveTime: number;
  /** Số đốm linh khí bay về người chơi. */
  motes: number;
  shake: number;
  freezeMs: number;
}
const DEATH_STYLES: Record<DeathTier, DeathStyle> = {
  normal: { sparks: 9, sparkSpeed: 130, waveRadius: 30, waveTime: 0.4, motes: 4, shake: 0, freezeMs: 0 },
  elite: { sparks: 24, sparkSpeed: 130, waveRadius: 30, waveTime: 0.4, motes: 8, shake: 0.5, freezeMs: 70 },
  leader: { sparks: 36, sparkSpeed: 190, waveRadius: 74, waveTime: 0.7, motes: 11, shake: 0.8, freezeMs: 120 },
  boss: { sparks: 50, sparkSpeed: 240, waveRadius: 110, waveTime: 0.9, motes: 14, shake: 1, freezeMs: 160 },
};
const RANK_TIERS: Record<Rank, DeathTier> = { 0: 'normal', 1: 'elite', 2: 'leader' };

/** Người bị mộng du: đánh hết máu là tỉnh dậy bỏ chạy về thuyền chứ không chết. */
const SLEEPWALKER: MobId = 'thuy_thu_mong_du';

export function playMobDeath(scene: WorldScene, event: EventOf<'die'>) {
  const { mobId, mobType, x, y, rank } = event;
  const { effects, spells, camera } = scene;
  if (mobType === SLEEPWALKER) {
    scene.damageNumbers.add('Tỉnh!', x, y - 34, { size: 10, top: 0xffffff, bottom: 0x9cf0d8, duration: 1.1 });
  }
  if (MOBS[mobType].illusion) {
    scene.illusions.crack(mobId);
    return;
  }
  const tier = MOBS[mobType].boss ? 'boss' : RANK_TIERS[rank];
  const style = DEATH_STYLES[tier];
  collapseBody(scene, mobId);
  effects.burst('spark', x, y - 12, style.sparks, style.sparkSpeed, {
    tint: rank === 2 ? leaderTint(mobType, GOLD) : rank ? GOLD : 0xd8c8ff,
    additive: true,
    duration: 0.6,
    gravity: 60,
  });
  spells.wave(x, y, style.waveRadius, tier === 'normal' ? 0xc8b8ff : GOLD, style.waveTime);
  releaseMotes(scene, x, y, style.motes);
  if (style.shake) {
    camera.shake(style.shake);
    scene.app.freezeMs = style.freezeMs;
  }
  if (tier === 'boss') {
    scene.flash.play(0.9, 0xffffff);
    explode(scene, x, y, {
      count: 6,
      width: 80,
      height: 30,
      bottom: 20,
      interval: 0.13,
      scale: () => 0.8 + Math.random() * 0.5,
    });
  } else if (tier === 'leader') {
    scene.flash.play(0.35, 0xffe0a0);
    const tint = leaderTint(mobType, GOLD);
    effects.play('lightBeam', x, y, { tint, duration: 1.1, fade: 'in', scale: 1.2, depth: 26 });
    explode(scene, x, y, { count: 3, width: 46, height: 24, bottom: 12, interval: 0.12, scale: () => 0.7 });
  }
}

/** Thân quái diễn nốt đoạn ngã rồi mới biến mất. */
function collapseBody(scene: WorldScene, mobId: number) {
  const view = scene.mobs.release(mobId);
  if (!view) return;
  const { sprite, sheet } = view;
  if (!sheet) return sprite.destroy();
  const { firstFrame, frameCount, duration } = sheet.clips.die;
  let frame = 0;
  scene.time.addEvent({
    delay: (duration * 1000) / frameCount,
    repeat: frameCount - 1,
    callback: () => {
      if (!sprite.active) return;
      frame++;
      if (frame >= frameCount) {
        sprite.destroy();
      } else {
        sprite.setFrame(firstFrame + frame, false, false);
      }
    },
  });
  sprite.setFrame(firstFrame, false, false).clearTint().setTintMode(Phaser.TintModes.MULTIPLY).setAlpha(1);
  scene.ground.adopt(sprite);
}

/** Linh khí tản ra rồi bay về người chơi. */
function releaseMotes(scene: WorldScene, x: number, y: number, count: number) {
  for (let i = 0; i < count; i++) {
    const angle = randomAngle();
    scene.effects.sprite('mote', x, y - 12, {
      scale: 1,
      vx: Math.cos(angle) * 90,
      vy: Math.sin(angle) * 60 - 60,
      drag: 3,
      duration: 1.6,
      delay: i * 0.03,
      fade: 'none',
      homeTo: () => ({ x: scene.playerX, y: scene.playerY - 16 }),
    });
  }
}

interface ExplosionSpread {
  count: number;
  width: number;
  height: number;
  /** Tiếng nổ thấp nhất cách mặt đất ngần này. */
  bottom: number;
  interval: number;
  scale: () => number;
}
/** Nhiều vụ nổ nối nhau quanh thân. */
function explode({ effects }: WorldScene, x: number, y: number, spread: ExplosionSpread) {
  for (let i = 0; i < spread.count; i++) {
    effects.play(
      'explosion',
      x + (Math.random() - 0.5) * spread.width,
      y - spread.bottom - Math.random() * spread.height,
      {
        delay: i * spread.interval,
        scale: spread.scale(),
      },
    );
  }
}
