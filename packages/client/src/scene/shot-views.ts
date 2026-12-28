import { TICK_SECONDS } from '@ctl/shared';
import type { Shot } from '@ctl/shared';
import { effectAnimation } from '../art/effects/effect-library';
import { SHOT_LOOKS } from '../effects/shot-looks';
import type { SceneImage } from './scene-kit';
import type { WorldScene } from './world-scene';

/** Hình của đạn đang bay. Kiểu dáng từng loại nằm ở effects/shot-looks.ts. */
interface ShotView {
  image: SceneImage;
  time: number;
  trailTimer: number;
  kind: Shot['kind'];
}
/** Đuôi của các loại chém là vệt sáng dài thay vì đốm tròn, cao bằng ngần này. */
const BLADE_HEIGHTS: Partial<Record<Shot['kind'], number>> = { slash: 44, moon: 24 };
const RISING_TRAILS: Shot['kind'][] = ['fire', 'fox', 'sun'];
const SHOT_DEPTH = 35;
/** Thứ chạy sát đất để lại bụi ở độ cao này so với tâm của nó. */
const DUST_TRAILS: Partial<Record<Shot['kind'], number>> = { gust: 9, crack: 8 };

export class ShotViews {
  private views = new Map<number, ShotView>();
  constructor(private scene: WorldScene) {}

  clear() {
    for (const { image } of this.views.values()) {
      image.destroy();
    }
    this.views.clear();
  }
  update(dt: number) {
    const { shots } = this.scene.gameState;
    for (const shot of shots) {
      const view = this.views.get(shot.id) ?? this.create(shot);
      this.draw(shot, view, dt);
    }
    const liveIds = new Set(shots.map(shot => shot.id));
    for (const [id, { image, kind }] of this.views) {
      if (liveIds.has(id)) continue;
      const { hitColor } = SHOT_LOOKS[kind];
      if (hitColor !== undefined) {
        this.scene.effects.play('hit', image.x, image.y, { scale: 0.6, tint: hitColor });
      }
      image.destroy();
      this.views.delete(id);
    }
  }
  private create(shot: Shot): ShotView {
    const look = SHOT_LOOKS[shot.kind];
    const animation = effectAnimation(look.effect);
    const image = this.scene.add
      .image(shot.x, shot.y, this.scene.effects.textureOf(look.effect), 0)
      .setOrigin(look.origin?.[0] ?? animation.originX, look.origin?.[1] ?? animation.originY)
      .setAlpha(shot.visualOnly ? 0.6 : 1);
    const view = { image, time: 0, trailTimer: 0, kind: shot.kind };
    this.views.set(shot.id, view);
    return view;
  }
  private draw(shot: Shot, view: ShotView, dt: number) {
    const look = SHOT_LOOKS[shot.kind];
    const animation = effectAnimation(look.effect);
    const { alpha } = this.scene.app;
    const scale = look.scale ?? 1;
    view.time += dt;
    const x = shot.x + shot.vx * alpha * TICK_SECONDS;
    const y = shot.y + shot.vy * alpha * TICK_SECONDS;
    const growth = Math.min(1, 0.4 + view.time * 7);
    const frame = Math.floor((view.time / animation.duration) * animation.frameCount) % animation.frameCount;
    view.image
      .setPosition(x, y + (look.offsetY ?? 0))
      .setFrame(frame, false, false)
      .setDepth(this.scene.darkness.warningDepth(SHOT_DEPTH));
    if (look.rotates === false) {
      view.image.setScale((shot.vx < 0 ? -1 : 1) * growth * scale, growth * (look.scaleY ?? scale));
    } else {
      const isBigOrb = shot.kind === 'orb' && shot.radius > 7;
      view.image.setRotation(Math.atan2(shot.vy, shot.vx)).setScale(growth * scale * (isBigOrb ? 1.4 : 1));
    }
    view.trailTimer -= dt;
    if (view.trailTimer <= 0) {
      view.trailTimer = 0.028 / this.scene.effects.amount;
      this.leaveTrail(shot, x, y);
    }
  }
  private leaveTrail(shot: Shot, x: number, y: number) {
    const dustHeight = DUST_TRAILS[shot.kind];
    if (dustHeight) {
      const direction = Math.sign(shot.vx);
      this.scene.spells.dust(x - direction * 8, y + dustHeight, -direction, 0.7);
      return;
    }
    const bladeHeight = BLADE_HEIGHTS[shot.kind];
    this.scene.effects.sprite(
      bladeHeight ? 'spark' : 'glow',
      x - shot.vx * 0.02,
      y + (Math.random() - 0.5) * (bladeHeight ?? 7),
      {
        tint: SHOT_LOOKS[shot.kind].trailColor,
        additive: true,
        scale: bladeHeight ? 1 : 0.2 + shot.radius * 0.012,
        endScale: 0.3,
        duration: 0.32,
        vx: shot.vx * 0.1,
        vy: RISING_TRAILS.includes(shot.kind) ? -22 : 0,
        depth: 34,
        alpha: shot.visualOnly ? 0.5 : 0.9,
      },
    );
  }
}
