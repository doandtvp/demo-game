/** Phông nền nhiều lớp phía sau bản đồ. Lớp càng xa trôi càng chậm. */
import type * as Phaser from 'phaser';
import type { MapDef } from '@ctl/shared';
import { TILE } from '@ctl/shared';
import type { Landscape, SkyMark, Strip } from '../../art/landscape/landscape';
import { SKY_KEY } from '../../art/bakery/orders';
import { PRIORITY } from '../bakery';
import { sceneryKey } from '../texture-keys';
import type { TextureOrders } from '../texture-orders';
import type { SceneImage } from '../scene-kit';
import type { WorldScene } from '../world-scene';

const SKY_DEPTH = -100;
/** Trục dọc trôi ít hơn trục ngang, kẻo nhảy một cái là núi tụt xuống. */
const VERTICAL_SHARE = 0.55;

interface StripView {
  strip: Strip;
  image: Phaser.GameObjects.TileSprite;
}

export class BackdropStrips {
  private sky: Phaser.GameObjects.TileSprite | null = null;
  private marks: { mark: SkyMark; image: SceneImage }[] = [];
  private strips: StripView[] = [];
  private mapBottom = 0;
  constructor(
    private scene: WorldScene,
    private orders: TextureOrders,
  ) {}

  build(map: MapDef, { skyMarks, strips }: Landscape) {
    const { scene } = this;
    this.mapBottom = map.tiles.h * TILE;
    this.request(map, SKY_KEY, key => {
      this.sky = this.addTiles(key, SKY_DEPTH);
    });
    for (const mark of skyMarks) {
      this.request(map, mark.key, key => {
        const image = scene.add
          .image(0, 0, key)
          .setScrollFactor(0)
          .setDepth(SKY_DEPTH + 1);
        this.marks.push({ mark, image });
      });
    }
    strips.forEach((strip, i) => {
      this.request(map, strip.key, key => {
        this.strips.push({ strip, image: this.addTiles(key, SKY_DEPTH + 2 + i) });
      });
    });
  }
  private request(map: MapDef, name: string, onReady: (key: string) => void) {
    const key = this.scene.sceneryTextures.markUsed(sceneryKey(map.id, name));
    this.orders.request(key, { kind: 'scenery', map: map.id, key: name }, PRIORITY.scenery, () => onReady(key));
  }
  destroy() {
    this.sky?.destroy();
    this.sky = null;
    for (const { image } of [...this.marks, ...this.strips]) {
      image.destroy();
    }
    this.marks = [];
    this.strips = [];
  }
  private addTiles(key: string, depth: number) {
    const { height } = this.scene.textures.getFrame(key)!;
    return this.scene.add.tileSprite(0, 0, 100, height, key).setOrigin(0).setScrollFactor(0).setDepth(depth);
  }

  update() {
    if (!this.sky) return;
    const { scene } = this;
    const { viewLeft, viewTop, viewWidth, viewHeight, screenLeft, screenTop, clock, zoom } = scene;
    // làm tròn theo điểm màn hình, nếu không lớp nào cũng rung rinh khi máy quay trôi
    const snap = (value: number) => Math.round(value * zoom) / zoom;
    const lowestTop = Math.max(viewTop, this.mapBottom - viewHeight);
    const lifted = lowestTop - viewTop;
    this.sky.setPosition(screenLeft - 2, screenTop - 2).setSize(viewWidth + 4, viewHeight + 4);
    // trời co giãn theo màn hình, để dải chân trời luôn nằm đúng chỗ trên máy cao lẫn máy dẹt
    this.sky.tileScaleY = (viewHeight + 4) / this.sky.frame.height;
    for (const { mark, image } of this.marks) {
      image.setPosition(snap(screenLeft + viewWidth * mark.x), snap(screenTop + viewHeight * mark.y + lifted * 0.02));
    }
    for (const { strip, image } of this.strips) {
      const y = strip.baseline - lowestTop + lifted * strip.scroll * VERTICAL_SHARE - image.height;
      image.setPosition(screenLeft - 2, snap(screenTop + y)).setSize(viewWidth + 4, image.height);
      image.tilePositionX = snap(viewLeft * strip.scroll - clock * (strip.drift ?? 0));
    }
  }
}
