/** Đồ vật trong cảnh: nhà, cây, đồ treo đung đưa, quầng sáng đèn, khói bếp và lớp tiền cảnh. */
import type { Glow, Landscape, ObjectLayer, SceneObject, Smoke } from '../../art/landscape/landscape';
import type { MapDef } from '@ctl/shared';
import { PRIORITY } from '../bakery';
import type { TextureOrders } from '../texture-orders';
import type { SceneImage } from '../scene-kit';
import { particleTexture, sceneryKey } from '../texture-keys';
import type { WorldScene } from '../world-scene';

const DEPTHS: Record<ObjectLayer, number> = { behind: 1, front: 5, foreground: 36 };
const GLOW_DEPTH = 6;
/** Tiền cảnh trôi nhanh hơn mặt đất bấy nhiêu phần. */
const FOREGROUND_LEAD = 0.3;
/** Gốc tiền cảnh khuất dưới mép màn hình bấy nhiêu. */
const FOREGROUND_DEPTH = 8;
/** Tiền cảnh tới gần người chơi thì mờ đi để không che trận đánh. */
const FADE_REACH = { x: 58, y: 44 };
const FADED_ALPHA = 0.25;
/** Hình ở ngoài khung nhìn quá chừng này thì khỏi vẽ. */
const CULL_MARGIN = 24;
const PUFFS_PER_SECOND = 2.6;
/** Cỡ quầng sáng trong kho hình, tính bằng đơn vị game. */
const GLOW_TEXTURE_RADIUS = 32;

interface ObjectView {
  object: SceneObject;
  image: SceneImage;
  phase: number;
}

export class SceneObjects {
  private objects: ObjectView[] = [];
  private glows: { glow: Glow; image: SceneImage }[] = [];
  private smokes: Smoke[] = [];
  constructor(
    private scene: WorldScene,
    private orders: TextureOrders,
  ) {}

  build(map: MapDef, { objects, glows, smokes }: Landscape) {
    const { scene } = this;
    const startX = scene.gameState.motion.x;
    objects.forEach((object, i) => {
      const { key: name, x, y, originX = 0.5, originY = 1, layer = 'behind', isFlipped = false } = object;
      const isInSight = Math.abs(x - startX) < scene.viewWidth;
      const key = scene.sceneryTextures.markUsed(sceneryKey(map.id, name));
      const order = { kind: 'scenery', map: map.id, key: name } as const;
      this.orders.request(key, order, isInSight ? PRIORITY.scenery : PRIORITY.nearby, () => {
        const image = scene.add
          .image(x, y, key)
          .setOrigin(isFlipped ? 1 - originX : originX, originY)
          .setFlipX(isFlipped)
          // khai trước nằm dưới
          .setDepth(DEPTHS[layer] + i * 0.001);
        this.objects.push({ object, image, phase: x * 0.021 + (i % 5) * 0.4 });
      });
    });
    this.glows = glows.map(glow => ({
      glow,
      image: scene.add
        .image(glow.x, glow.y, particleTexture('glow'))
        .setDepth(GLOW_DEPTH)
        .setBlendMode('ADD')
        .setTint(glow.tint),
    }));
    this.smokes = smokes;
  }
  destroy() {
    for (const { image } of [...this.objects, ...this.glows]) {
      image.destroy();
    }
    this.objects = [];
    this.glows = [];
    this.smokes = [];
  }

  update(dt: number, gust: number) {
    for (const view of this.objects) {
      this.placeObject(view, gust);
    }
    const { clock } = this.scene;
    for (const { glow, image } of this.glows) {
      const flutter = Math.sin(clock * 9 + glow.x) * 0.6 + Math.sin(clock * 23 + glow.y) * 0.4;
      image
        .setScale((glow.radius / GLOW_TEXTURE_RADIUS) * (1 + flutter * glow.flicker * 0.2))
        .setAlpha(0.42 * (1 + flutter * glow.flicker));
    }
    for (const smoke of this.smokes) {
      if (Math.random() < dt * PUFFS_PER_SECOND && this.isNearView(smoke.x, 60)) {
        this.puff(smoke);
      }
    }
  }
  private placeObject({ object, image, phase }: ObjectView, gust: number) {
    const { viewCenter, viewTop, viewHeight, playerX, playerY, clock } = this.scene;
    const isForeground = object.layer === 'foreground';
    const x = isForeground ? object.x + (object.x - viewCenter.x) * FOREGROUND_LEAD : object.x;
    const isVisible = this.isNearView(x, image.width + CULL_MARGIN);
    image.setVisible(isVisible);
    if (!isVisible) return;
    const { sway } = object;
    const swing = sway ? Math.sin((clock / sway.seconds) * Math.PI * 2 + phase) * (0.6 + gust * 0.4) : 0;
    // tiền cảnh mọc từ dưới chân màn hình lên, nên không bao giờ lộ gốc trên màn hình cao
    const y = isForeground ? Math.max(object.y, viewTop + viewHeight + FOREGROUND_DEPTH) : object.y;
    image.setPosition(x + swing * (sway?.shift ?? 0), y).setRotation(swing * (sway?.turn ?? 0));
    if (isForeground) {
      const middleX = x + (0.5 - image.originX) * image.width;
      const middleY = y + (0.5 - image.originY) * image.height;
      const isCovering =
        Math.abs(middleX - playerX) < FADE_REACH.x + image.width * 0.3 &&
        Math.abs(middleY - (playerY - 20)) < FADE_REACH.y + image.height * 0.3;
      image.alpha += ((isCovering ? FADED_ALPHA : 1) - image.alpha) * 0.12;
    }
  }
  private isNearView(x: number, margin: number) {
    const { viewLeft, viewWidth } = this.scene;
    return x > viewLeft - margin && x < viewLeft + viewWidth + margin;
  }
  private puff({ x, y, tint }: Smoke) {
    this.scene.effects.sprite('puff', x + (Math.random() - 0.5) * 3, y, {
      tint,
      vx: 4 + Math.random() * 5,
      vy: -11 - Math.random() * 6,
      scale: 0.45 + Math.random() * 0.3,
      endScale: 2.8,
      alpha: 0.62,
      duration: 3.4,
      depth: 3,
    });
  }
}
