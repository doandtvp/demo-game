import type { WorldScene } from './world-scene';

/** Người chơi chọn chớp nhẹ thì còn bấy nhiêu phần. */
const CALM_FLASH = 0.25;

/** Lớp màu phủ kín màn hình rồi tan nhanh. */
export class ScreenFlash {
  private readonly rect: Phaser.GameObjects.Rectangle;
  private strength = 0;
  private color = 0xffffff;
  constructor(private scene: WorldScene) {
    this.rect = scene.add.rectangle(0, 0, 10, 10, 0xffffff, 0).setScrollFactor(0).setDepth(90);
  }
  play(strength: number, color: number) {
    this.strength = strength * (this.scene.app.calmFlash ? CALM_FLASH : 1);
    this.color = color;
  }
  /** Như play, nhưng không đè lên một lần chớp mạnh hơn. */
  playIfStronger(strength: number, color: number) {
    if (strength > this.strength) {
      this.play(strength, color);
    }
  }
  layout() {
    const { scale, viewWidth, viewHeight } = this.scene;
    this.rect.setPosition(scale.width / 2, scale.height / 2).setSize(viewWidth + 12, viewHeight + 12);
  }
  update(dt: number) {
    this.strength = Math.max(0, this.strength - dt * 2.6);
    this.rect.setFillStyle(this.color, Math.min(1, this.strength));
  }
}
