/** Cột bọt khí nâng người lên cao ở Trầm Thiên Cung. */
import { TILE } from '@ctl/shared';
import type { MapDef } from '@ctl/shared';
import { effectAnimation } from '../art/effects/effect-library';
import { cropImage, loopFrame } from './scene-kit';
import type { SceneImage } from './scene-kit';
import type { WorldScene } from './world-scene';

/** Sau quái và người, trước nền đất. */
const COLUMN_DEPTH = 8;
/** Cứ bấy lâu một bọt lớn trồi lên khỏi ngọn cột rồi vỡ, cho biết cột cao tới đâu. */
const POPS_PER_SECOND = 3;

interface LiftView {
  x: number;
  width: number;
  topY: number;
  images: SceneImage[];
}

export class LiftViews {
  private lifts: LiftView[] = [];
  constructor(private scene: WorldScene) {}

  build({ tiles }: MapDef) {
    for (const { images } of this.lifts) {
      for (const image of images) {
        image.destroy();
      }
    }
    this.lifts = (tiles.lifts ?? []).map(({ x0, x1, top, bottom }) => {
      const width = (x1 - x0 + 1) * TILE;
      const view: LiftView = { x: x0 * TILE + width / 2, width, topY: top * TILE, images: [] };
      const { w, h } = effectAnimation('bubbleColumn');
      const texture = this.scene.effects.textureOf('bubbleColumn');
      for (let y = bottom * TILE; y > view.topY; y -= h) {
        const image = this.scene.add.image(view.x, y, texture, 0).setOrigin(0.5, 1).setDepth(COLUMN_DEPTH);
        image.setScale((width + 8) / w, 1);
        view.images.push(image);
      }
      return view;
    });
  }

  update(dt: number) {
    if (!this.lifts.length) return;
    const { clock, viewLeft, viewWidth, viewTop, viewHeight, effects } = this.scene;
    const { frameCount, duration, w, h } = effectAnimation('bubbleColumn');
    const frame = loopFrame(clock, duration / frameCount, frameCount);
    for (const { x, width, topY, images } of this.lifts) {
      const isNear = x > viewLeft - width && x < viewLeft + viewWidth + width;
      for (const image of images) {
        const isVisible = isNear && image.y > viewTop && image.y - h < viewTop + viewHeight;
        image.setVisible(isVisible);
        if (isVisible) {
          image.setFrame(frame, false, false);
          const overflow = topY - (image.y - h);
          if (overflow > 0) {
            cropImage(image, 0, overflow, w, h - overflow);
          }
        }
      }
      if (isNear && Math.random() < dt * POPS_PER_SECOND) {
        effects.sprite('dot', x + (Math.random() - 0.5) * width, topY + 6, {
          tint: 0xd4fcff,
          vy: -30 - Math.random() * 30,
          duration: 0.6,
          scale: 0.6,
          depth: COLUMN_DEPTH,
        });
      }
    }
  }
}
