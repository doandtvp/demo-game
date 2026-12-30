import type { WorldScene } from './world-scene';

/** Nằm trên cảnh vật, dưới quái và người, để chiêu và người nổi lên. */
const DEPTH = 14;
const COLOR = 0x0b1030;
/** Tối xuống nhanh, sáng lại chậm hơn; tính bằng phần mỗi giây. */
const DARKEN_SPEED = 9;
const LIGHTEN_SPEED = 2.4;

/** Cảnh tối lại một nhịp khi tung chiêu lớn. */
export class SceneDim {
  private readonly rect: Phaser.GameObjects.Rectangle;
  private strength = 0;
  private goal = 0;
  private secondsLeft = 0;
  private color = COLOR;
  constructor(private scene: WorldScene) {
    this.rect = scene.add.rectangle(0, 0, 10, 10, COLOR, 0).setScrollFactor(0).setDepth(DEPTH).setVisible(false);
  }
  /** Tối tới mức `strength` (0 tới 1) và giữ trong `seconds` giây; `color` để cảnh ngả màu của chiêu. */
  play(strength: number, seconds: number, color = COLOR) {
    this.color = color;
    this.goal = Math.max(this.goal, strength);
    this.secondsLeft = Math.max(this.secondsLeft, seconds);
  }
  layout() {
    const { scale, viewWidth, viewHeight } = this.scene;
    this.rect.setPosition(scale.width / 2, scale.height / 2).setSize(viewWidth + 24, viewHeight + 24);
  }
  update(dt: number) {
    this.secondsLeft -= dt;
    if (this.secondsLeft <= 0) {
      this.goal = 0;
    }
    const step = dt * (this.goal > this.strength ? DARKEN_SPEED : LIGHTEN_SPEED);
    this.strength += Math.max(-step, Math.min(step, this.goal - this.strength));
    this.rect.setVisible(this.strength > 0.01).setFillStyle(this.color, this.strength);
  }
}
