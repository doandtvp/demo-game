/** Màn đen phủ cảnh lúc vừa sang vùng mới, vén lên khi hình trước mắt đã vẽ xong. */
import type { WorldScene } from './world-scene';

const DEPTH = 80;
const LIFT_SECONDS = 0.4;
/** Chờ lâu hơn mức này thì cứ vén, thà thiếu vài hình còn hơn bắt người chơi nhìn màn đen. */
const LONGEST_WAIT = 7;

export class Curtain {
  private rect: Phaser.GameObjects.Rectangle;
  private waited = 0;
  private opacity = 0;
  constructor(private scene: WorldScene) {
    this.rect = scene.add.rectangle(0, 0, 10, 10, 0x0f1a1c, 1).setScrollFactor(0).setDepth(DEPTH).setVisible(false);
  }
  drop() {
    this.opacity = 1;
    this.waited = 0;
  }
  update(dt: number, isReady: boolean) {
    if (this.opacity <= 0) {
      this.rect.setVisible(false);
      return;
    }
    this.waited += dt;
    if (isReady || this.waited > LONGEST_WAIT) {
      this.opacity -= dt / LIFT_SECONDS;
    }
    const { scale, viewWidth, viewHeight } = this.scene;
    this.rect
      .setVisible(true)
      .setPosition(scale.width / 2, scale.height / 2)
      .setSize(viewWidth + 12, viewHeight + 12)
      .setFillStyle(0x0f1a1c, Math.max(0, this.opacity));
  }
}
