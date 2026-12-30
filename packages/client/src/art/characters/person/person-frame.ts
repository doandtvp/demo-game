/** Một người ở một thời điểm: tư thế, các khớp và cách đổi tọa độ. Mọi phần của bộ vẽ người đều nhận cái này. */
import type { Spot } from '../../drawing/curves';
import type { Point } from '../../drawing/math';
import type { Painter } from '../../drawing/painter';
import type { Pose } from '../pose';
import { solveJoints } from '../skeleton';
import type { BodyLook, FullJoints } from '../skeleton';
import type { SoftParts } from '../soft-parts';
import type { Outfit } from './outfit';
import type { PersonScene, PersonStyle } from './person-style';

interface FrameSource {
  painter: Painter;
  look: BodyLook;
  outfit: Outfit;
  style: PersonStyle;
  pose: Pose;
  soft: SoftParts;
  originX: number;
  originY: number;
  weaponReach: number;
  progress: number;
}

export class PersonFrame implements PersonScene {
  readonly painter: Painter;
  readonly look: BodyLook;
  readonly outfit: Outfit;
  readonly style: PersonStyle;
  readonly pose: Pose;
  readonly soft: SoftParts;
  readonly joints: FullJoints;
  readonly progress: number;
  readonly originX: number;
  readonly originY: number;
  /** Người to ngang thêm bao nhiêu. */
  readonly wide: number;
  /** Hông, tính từ gót chân, chưa xoay. */
  readonly hip: Spot;
  readonly cos: number;
  readonly sin: number;
  private readonly pivotY: number;
  constructor(source: FrameSource) {
    const { pose, look, originX, originY } = source;
    this.painter = source.painter;
    this.look = look;
    this.outfit = source.outfit;
    this.style = source.style;
    this.pose = pose;
    this.soft = source.soft;
    this.progress = source.progress;
    this.originX = originX;
    this.originY = originY;
    this.joints = solveJoints(pose, originX, originY, source.weaponReach);
    this.wide = look.wide ?? 0;
    this.pivotY = pose.y - 16.2;
    this.cos = Math.cos(pose.spin);
    this.sin = Math.sin(pose.spin);
    this.hip = [pose.x, pose.y - 12.2];
  }

  /** Điểm trên người, tính từ gót chân. */
  at(x: number, y: number): Spot {
    const { x: px, y: py } = this.joints.at(x, y);
    return [px, py];
  }
  /** Ngược lại: từ chỗ trên hình về tọa độ người, để tính áo khi đang lộn vòng. */
  toBody({ x, y }: Point): Spot {
    const dx = x - this.originX - this.pose.x;
    const dy = y - this.originY - this.pivotY;
    return [this.pose.x + dx * this.cos + dy * this.sin, this.pivotY - dx * this.sin + dy * this.cos];
  }
  onSpine = (height: number, forward: number): Spot => {
    const { lean } = this.pose;
    const [hipX, hipY] = this.hip;
    return this.at(
      hipX + Math.sin(lean) * height + Math.cos(lean) * forward,
      hipY - Math.cos(lean) * height + Math.sin(lean) * forward,
    );
  };
  onHead = (x: number, y: number): Spot => {
    const { head } = this.joints;
    return [head.x + x * this.cos - y * this.sin, head.y + x * this.sin + y * this.cos];
  };
}
