import { TILE } from '@ctl/shared';
import { isTouch } from '../input/controls';
import type { WorldScene } from './world-scene';

/** Máy quay: đuổi theo người chơi, nhìn trước theo hướng chạy, rung và giật khi có va chạm. */
export class CameraRig {
  private x = 0;
  private y = 0;
  private lookAhead = 0;
  /** Độ rung từ 0 tới 1, tự tắt dần. */
  private trauma = 0;
  private recoilOffset = 0;
  private zoomKick = 0;
  constructor(private scene: WorldScene) {}

  jumpTo(x: number, y: number) {
    this.x = x;
    this.y = y;
    this.lookAhead = 0;
  }
  shake(strength: number) {
    this.trauma = Math.min(1, Math.max(this.trauma, strength));
  }
  recoil(offset: number) {
    this.recoilOffset = offset;
  }
  punchZoom(amount: number) {
    this.zoomKick = Math.max(this.zoomKick, amount);
  }

  update(dt: number) {
    this.follow(dt);
    this.trauma = Math.max(0, this.trauma - dt * 1.9);
    this.recoilOffset *= Math.exp(-dt * 12);
    this.zoomKick *= Math.exp(-dt * 11);

    const { zoom } = this.scene;
    const camera = this.scene.cameras.main;
    const center = this.clampToMap();
    const jitter = this.shakeOffset();
    const snap = (value: number) => Math.round(value * zoom) / zoom;
    camera
      .setScroll(
        snap(center.x + jitter.x + this.recoilOffset) - camera.width / 2,
        snap(center.y + jitter.y) - camera.height / 2,
      )
      .setZoom(zoom * (1 + this.zoomKick));
  }
  /** Đuổi theo mượt hai nấc: chạy thì nhìn xa hơn, đang nhảy thì trục dọc đuổi chậm lại. */
  private follow(dt: number) {
    const me = this.scene.gameState.motion;
    const isMoving = Math.abs(me.vx) > 20;
    const aheadGoal = me.face * (isMoving ? 34 : 16);
    this.lookAhead += (aheadGoal - this.lookAhead) * (1 - Math.exp(-dt * (isMoving ? 2.6 : 1.4)));
    this.x += (this.scene.playerX + this.lookAhead - this.x) * (1 - Math.exp(-dt * 9));
    const dy = this.scene.playerY - 34 - this.y;
    const isFast = me.onGround || me.flying || Math.abs(dy) > 46;
    this.y += dy * (1 - Math.exp(-dt * (isFast ? 7 : 2.2)));
  }
  /** Không để lộ ra ngoài mép bản đồ. Màn hình dọc thì chừa thêm chỗ cho các nút cảm ứng. */
  private clampToMap() {
    const { viewWidth, viewHeight } = this.scene;
    const { tiles } = this.scene.gameState.map;
    const mapWidth = tiles.w * TILE;
    const buttonsHeight = isTouch && viewHeight > viewWidth ? viewHeight * 0.17 : 0;
    const mapHeight = tiles.h * TILE + buttonsHeight;
    const halfWidth = viewWidth / 2;
    const halfHeight = viewHeight / 2;
    return {
      x: mapWidth < viewWidth ? mapWidth / 2 : Math.max(halfWidth, Math.min(mapWidth - halfWidth, this.x)),
      y:
        mapHeight < viewHeight
          ? mapHeight - halfHeight
          : Math.max(halfHeight, Math.min(mapHeight - halfHeight, this.y)),
    };
  }
  private shakeOffset() {
    const strength = this.trauma ** 2 * 9;
    const { clock } = this.scene;
    return {
      x: (Math.sin(clock * 71) + Math.sin(clock * 47 + 1)) * 0.5 * strength,
      y: (Math.sin(clock * 83 + 2) + Math.sin(clock * 59)) * 0.5 * strength,
    };
  }
}
