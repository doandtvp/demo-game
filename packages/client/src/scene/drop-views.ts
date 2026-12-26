import { QUALITIES } from '@ctl/shared';
import type { Drop } from '@ctl/shared';
import { GOLD, parseHexColor } from '../effects/colors';
import { loopFrame } from './scene-kit';
import type { SceneImage } from './scene-kit';
import { effectTexture, propTexture } from './texture-keys';
import type { WorldScene } from './world-scene';

/** Đồ rơi trên mặt đất. Trang bị từ phẩm Lương trở lên có cột sáng theo màu phẩm chất. */
interface DropView {
  image: SceneImage;
  ray: SceneImage | null;
  time: number;
}

export class DropViews {
  private views = new Map<number, DropView>();
  constructor(private scene: WorldScene) {}

  clear() {
    for (const { image, ray } of this.views.values()) {
      image.destroy();
      ray?.destroy();
    }
    this.views.clear();
  }
  update(dt: number) {
    const { drops } = this.scene.gameState;
    for (const drop of drops) {
      this.draw(drop, this.views.get(drop.id) ?? this.create(drop), dt);
    }
    const liveIds = new Set(drops.map(drop => drop.id));
    for (const [id, { image, ray }] of this.views) {
      if (liveIds.has(id)) continue;
      this.scene.effects.play('hit', image.x, image.y, { scale: 0.4, tint: GOLD });
      image.destroy();
      ray?.destroy();
      this.views.delete(id);
    }
  }
  private create(drop: Drop): DropView {
    const { add } = this.scene;
    const quality = drop.item?.quality ?? 0;
    const color = parseHexColor(QUALITIES[quality].color);
    const image = add.image(0, 0, propTexture(drop.kind)).setDepth(22);
    if (drop.item) {
      image.setTint(color);
    }
    const ray =
      quality > 0
        ? add
            .image(0, 0, effectTexture('lightBeam'), 0)
            .setDepth(21)
            .setOrigin(0.5, 1)
            .setTint(color)
            .setScale(0.3 + quality * 0.08, 0.22 + quality * 0.1)
        : null;
    const view = { image, ray, time: 0 };
    this.views.set(drop.id, view);
    return view;
  }
  private draw({ id, kind, body }: Drop, view: DropView, dt: number) {
    const { clock } = this.scene;
    view.time += dt;
    const growth = Math.min(1, view.time / 0.16);
    const isResting = body.onGround || body.vy === 0;
    const y = body.y - 4 + (isResting ? Math.sin(clock * 4 + id) * 1.4 : 0);
    const isCoin = kind === 'gold';
    // đồng tiền xoay tròn: bề ngang co giãn theo hình cos
    view.image
      .setPosition(body.x, y)
      .setScale(growth * (isCoin ? Math.cos(clock * 5 + id) || 0.2 : 1), growth)
      .setRotation(isCoin ? 0 : Math.max(-1, Math.min(1, body.vx * 0.01)));
    view.ray
      ?.setPosition(body.x, body.y + 1)
      .setAlpha(growth * (0.55 + Math.sin(clock * 3 + id) * 0.15))
      .setFrame(loopFrame(clock, 0.05, 12), false, false);
    if (Math.random() < dt * 0.9) {
      this.scene.effects.sprite('spark', body.x + (Math.random() - 0.5) * 8, y - 3, {
        additive: true,
        duration: 0.35,
        fade: 'in',
        tint: 0xfff4c8,
      });
    }
  }
}
