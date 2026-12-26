import { TILE } from '@ctl/shared';
import type { Point } from '../art/drawing/math';
import { createLabel } from './scene-kit';
import type { SceneImage, SceneLabel } from './scene-kit';
import { particleTexture } from './texture-keys';
import type { WorldScene } from './world-scene';

/** Mũi tên chỉ đích: nảy trên đầu đích khi thấy được, bám mép màn hình khi đích ở xa. */
export class GuideArrow {
  private readonly goalArrow: SceneImage;
  private readonly edgeArrow: SceneImage;
  private readonly edgeLabel: SceneLabel;
  constructor(private scene: WorldScene) {
    this.goalArrow = scene.add.image(0, 0, particleTexture('guideArrow')).setDepth(60).setVisible(false);
    this.edgeArrow = scene.add.image(0, 0, particleTexture('guideArrow')).setDepth(60).setVisible(false);
    this.edgeLabel = createLabel(scene, '', 7, '#ffe9a8').setDepth(60).setVisible(false);
  }

  update() {
    const { app, gameState: game } = this.scene;
    const { waypoint } = app;
    this.goalArrow.setVisible(false);
    this.edgeArrow.setVisible(false);
    this.edgeLabel.setVisible(false);
    if (!waypoint || game.tribulation) return;
    const goal = { x: waypoint.x * TILE + (Number.isInteger(waypoint.x) ? 8 : 0), y: waypoint.y * TILE };
    if (this.isInView(goal)) {
      this.pointAtGoal(goal);
    } else {
      this.pointFromEdge(goal);
    }
  }
  private isInView(goal: Point) {
    const { viewWidth, viewHeight, viewCenter } = this.scene;
    return (
      Math.abs(goal.x - viewCenter.x) < viewWidth / 2 - 8 &&
      goal.y - 30 > viewCenter.y - viewHeight / 2 + 10 &&
      goal.y < viewCenter.y + viewHeight / 2 + 10
    );
  }
  private pointAtGoal(goal: Point) {
    const { waypoint, guide } = this.scene.app;
    // nhân vật và quái đã có dấu hiệu riêng trên đầu
    const isMarkedElsewhere = !waypoint!.portal && ['talk', 'kill', 'grind'].includes(guide?.action ?? '');
    if (isMarkedElsewhere) return;
    const height = waypoint!.portal || guide?.action === 'ui' ? 72 : 46;
    this.goalArrow.setVisible(true).setPosition(goal.x, goal.y - height + Math.sin(this.scene.clock * 5) * 3);
  }
  private pointFromEdge(goal: Point) {
    const { viewWidth, viewHeight, viewCenter, clock } = this.scene;
    const me = this.scene.gameState.motion;
    const halfWidth = viewWidth / 2;
    const halfHeight = viewHeight / 2;
    const dx = goal.x - viewCenter.x;
    const dy = goal.y - 20 - viewCenter.y;
    const reach = Math.min(
      (halfWidth - 22) / Math.max(1, Math.abs(dx)),
      (halfHeight * 0.5) / Math.max(1, Math.abs(dy)),
    );
    const y = viewCenter.y + dy * reach;
    const x = this.avoidHud(viewCenter.x + dx * reach, y);
    this.edgeArrow
      .setVisible(true)
      .setPosition(x + Math.sin(clock * 6) * 2 * Math.sign(dx), y)
      .setRotation(Math.atan2(dy, dx) - Math.PI / 2);
    this.edgeLabel
      .setVisible(true)
      .setText(`${Math.round(Math.hypot(goal.x - me.x, goal.y - me.y) / TILE)} bước`)
      .setPosition(x, y - 9);
  }
  /** Né bảng nhiệm vụ ở góc phải và ô nhân vật ở góc trái. */
  private avoidHud(x: number, y: number) {
    const { viewWidth, viewHeight, viewCenter, zoom } = this.scene;
    const pixelRatio = window.devicePixelRatio;
    const cssZoom = pixelRatio > 1 ? zoom / Math.min(2, pixelRatio) : zoom;
    const cssTop = (y - viewCenter.y + viewHeight / 2) * cssZoom;
    if (cssTop < 250) {
      x = Math.min(x, viewCenter.x + viewWidth / 2 - 285 / cssZoom);
    }
    if (cssTop < 135) {
      x = Math.max(x, viewCenter.x - viewWidth / 2 + 320 / cssZoom);
    }
    return x;
  }
}
