import { isFlying, TILE } from '@ctl/shared';
import { isTouch } from '../input/controls';
import type { WorldScene } from './world-scene';

/** Trùm bay gần chừng này thì máy quay ngước lên cho thấy nó, miễn là dưới chân người chơi còn hở từng ấy điểm ảnh. */
const LOOK_UP = { range: 260, spaceBelow: 46 };
/** Tâm khung hình bình thường cao hơn chân người chơi bấy nhiêu. */
const EYE_HEIGHT = 34;
/** Màn hình dọc: đứng sát đáy bản đồ mà không nâng đất lên chừng này thì hàng nút trên cùng che mất chân và bóng. */
const BUTTONS_SHARE = 0.23;
/** Người chơi chọn rung nhẹ thì còn bấy nhiêu phần. */
const CALM_SHAKE = 0.3;

/** Máy quay: đuổi theo người chơi, nhìn trước theo hướng chạy, rung và giật khi có va chạm. */
export class CameraRig {
  private x = 0;
  private y = 0;
  private lookAhead = 0;
  private lookUp = 0;
  /** Độ rung từ 0 tới 1, tự tắt dần. */
  private trauma = 0;
  private recoilX = 0;
  private recoilY = 0;
  private zoomKick = 0;
  constructor(private scene: WorldScene) {}

  jumpTo(x: number, y: number) {
    this.x = x;
    this.y = y;
    this.lookAhead = 0;
    this.lookUp = 0;
  }
  private get shakiness() {
    return this.scene.app.calmShake ? CALM_SHAKE : 1;
  }
  shake(strength: number) {
    this.trauma = Math.min(1, Math.max(this.trauma, strength * this.shakiness));
  }
  recoil(x: number, y = 0) {
    this.recoilX = x * this.shakiness;
    this.recoilY = y * this.shakiness;
  }
  punchZoom(amount: number) {
    this.zoomKick = Math.max(this.zoomKick, amount);
  }

  update(dt: number) {
    this.follow(dt);
    this.trauma = Math.max(0, this.trauma - dt * 1.9);
    this.recoilX *= Math.exp(-dt * 12);
    this.recoilY *= Math.exp(-dt * 12);
    this.zoomKick *= Math.exp(-dt * 11);

    const { zoom } = this.scene;
    const camera = this.scene.cameras.main;
    const center = this.clampToMap();
    const jitter = this.shakeOffset();
    const snap = (value: number) => Math.round(value * zoom) / zoom;
    camera
      .setScroll(
        snap(center.x + jitter.x + this.recoilX) - camera.width / 2,
        snap(center.y + jitter.y + this.recoilY) - camera.height / 2,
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
    this.lookUp += (this.heightToShow() - this.lookUp) * (1 - Math.exp(-dt * 2.2));
    const dy = this.scene.playerY - EYE_HEIGHT - this.lookUp - this.y;
    const isFast = me.onGround || me.flying || Math.abs(dy) > 46;
    this.y += dy * (1 - Math.exp(-dt * (isFast ? 7 : 2.2)));
  }
  /** Phải ngước lên bao nhiêu để thấy trọn thủ lĩnh hay trùm đang bay trên đầu. */
  private heightToShow() {
    const { playerX, playerY, viewHeight, gameState } = this.scene;
    const flyer = gameState.mobs.find(
      mob =>
        isFlying(mob) &&
        (mob.rank === 2 || mob.def.boss) &&
        mob.aggressive &&
        mob.state !== 'dead' &&
        Math.abs(mob.body.x - playerX) < LOOK_UP.range,
    );
    if (!flyer) return 0;
    const top = playerY - (flyer.body.y - flyer.body.h);
    return Math.max(0, Math.min(viewHeight / 2 - EYE_HEIGHT - LOOK_UP.spaceBelow, top - viewHeight * 0.33));
  }
  /** Không để lộ ra ngoài mép bản đồ. Màn hình dọc thì chừa thêm chỗ cho các nút cảm ứng. */
  private clampToMap() {
    const { viewWidth, viewHeight } = this.scene;
    const { tiles } = this.scene.gameState.map;
    const mapWidth = tiles.w * TILE;
    const buttonsHeight = isTouch && viewHeight > viewWidth ? viewHeight * BUTTONS_SHARE : 0;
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
