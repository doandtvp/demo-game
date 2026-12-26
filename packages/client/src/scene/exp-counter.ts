import type { WorldScene } from './world-scene';

/** Gom exp nhận được trong chốc lát thành một con số, khỏi hiện dồn dập khi hạ cả bầy. */
export class ExpCounter {
  private pending = 0;
  private timer = 0;
  constructor(private scene: WorldScene) {}

  add(amount: number) {
    this.pending += amount;
    if (this.timer <= 0) {
      this.timer = 0.22;
    }
  }
  update(dt: number) {
    if (this.timer <= 0) return;
    this.timer -= dt;
    if (this.timer > 0) return;
    const { playerX, playerY, damageNumbers } = this.scene;
    damageNumbers.add(`+${this.pending} exp`, playerX - 22, playerY - 46, {
      size: 9,
      top: 0xf0dcff,
      bottom: 0xb88aff,
      duration: 1.1,
      peakScale: 1.1,
      isolated: true,
    });
    this.pending = 0;
  }
}
