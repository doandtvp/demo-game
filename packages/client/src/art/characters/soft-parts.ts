/** Tóc, vạt áo, dải lụa: những dây mềm bay theo gió và quán tính. */
import type { Point } from '../drawing/math';
import type { PoseClip } from './pose';
import { solveJoints } from './skeleton';

type Wind = readonly [x: number, y: number];
interface ChainPoint extends Point {
  prevX: number;
  prevY: number;
}
const RELAX_ROUNDS = 4;

/** Dây mềm mô phỏng bằng các hạt nối nhau, đầu dây neo vào bộ xương. */
class SoftChain {
  points: ChainPoint[] = [];
  constructor(
    private segments: number,
    private segmentLength: number,
    private gravity: number,
    private drag: number,
    private restDirection: Point,
  ) {}
  step(anchorX: number, anchorY: number, wind: Wind, dt: number) {
    if (!this.points.length) {
      this.hangFrom(anchorX, anchorY);
    }
    this.points[0].x = anchorX;
    this.points[0].y = anchorY;
    this.move(wind, dt);
    for (let round = 0; round < RELAX_ROUNDS; round++) {
      this.keepLength();
    }
  }
  private hangFrom(anchorX: number, anchorY: number) {
    for (let i = 0; i <= this.segments; i++) {
      const x = anchorX + this.restDirection.x * i * this.segmentLength;
      const y = anchorY + this.restDirection.y * i * this.segmentLength;
      this.points.push({ x, y, prevX: x, prevY: y });
    }
  }
  /** Càng xa đầu neo càng ăn gió. */
  private move([windX, windY]: Wind, dt: number) {
    const keptSpeed = Math.pow(this.drag, dt * 60);
    for (let i = 1; i < this.points.length; i++) {
      const point = this.points[i];
      const windFactor = 0.6 + (i / this.segments) * 0.6;
      const stepX = (point.x - point.prevX) * keptSpeed;
      const stepY = (point.y - point.prevY) * keptSpeed;
      point.prevX = point.x;
      point.prevY = point.y;
      point.x += stepX + windX * dt * dt * windFactor;
      point.y += stepY + (this.gravity + windY * windFactor) * dt * dt;
    }
  }
  /** Kéo từng cặp hạt về đúng khoảng cách. Hạt neo đứng yên nên hạt thứ hai chịu cả phần. */
  private keepLength() {
    for (let i = 1; i < this.points.length; i++) {
      const upper = this.points[i - 1];
      const lower = this.points[i];
      const dx = lower.x - upper.x;
      const dy = lower.y - upper.y;
      const distance = Math.hypot(dx, dy) || 1;
      const excess = (distance - this.segmentLength) / distance;
      if (i === 1) {
        lower.x -= dx * excess;
        lower.y -= dy * excess;
      } else {
        upper.x += dx * excess * 0.5;
        upper.y += dy * excess * 0.5;
        lower.x -= dx * excess * 0.5;
        lower.y -= dy * excess * 0.5;
      }
    }
  }
}

export interface SoftParts {
  hair: Point[];
  ribbon: Point[];
  robeTail: Point[];
  sash: Point[];
}
const DEFAULT_WIND: Wind = [-24, 0];
const STEPS_PER_FRAME = 5;
/** Đoạn lặp thì chạy vài vòng trước cho khung cuối nối êm vào khung đầu. */
const WARM_UP_LOOPS = 3;
/** Đoạn chạy một lần thì đứng yên ở tư thế đầu cho dây rủ xuống. */
const WARM_UP_STEPS = 40;

class SoftPartsSimulation {
  private hair = new SoftChain(4, 3.1, 520, 0.9, { x: -0.25, y: 0.97 });
  private ribbon = new SoftChain(4, 2.7, 260, 0.91, { x: -0.6, y: 0.8 });
  private robeTail = new SoftChain(3, 3.6, 620, 0.88, { x: -0.2, y: 0.98 });
  private sash = new SoftChain(3, 2.3, 520, 0.88, { x: 0.05, y: 1 });
  private dt: number;
  constructor(
    private clip: PoseClip,
    private originX: number,
    private originY: number,
  ) {
    this.dt = clip.duration / clip.frameCount / STEPS_PER_FRAME;
  }
  step(progress: number) {
    const { clip, dt } = this;
    const pose = clip.pose(progress);
    const { head, hip } = solveJoints(pose, this.originX, this.originY);
    const wind = clip.wind?.(progress) ?? DEFAULT_WIND;
    const cos = Math.cos(pose.spin);
    const sin = Math.sin(pose.spin);
    const offsetFrom = (joint: Point, x: number, y: number): [number, number] => [
      joint.x + x * cos - y * sin,
      joint.y + x * sin + y * cos,
    ];
    this.hair.step(...offsetFrom(head, -5, -1.5), wind, dt);
    this.ribbon.step(...offsetFrom(head, -4.6, -6), [wind[0] * 1.5, wind[1]], dt);
    this.robeTail.step(...offsetFrom(hip, -3.2, 0), wind, dt);
    this.sash.step(...offsetFrom(hip, 1.6, 0), wind, dt);
  }
  /** Dải lụa buộc tóc bay tự do, những dây còn lại không rủ quá mặt đất. */
  snapshot(): SoftParts {
    const aboveGround = ({ points }: SoftChain) => points.map(({ x, y }) => ({ x, y: Math.min(y, this.originY) }));
    return {
      hair: aboveGround(this.hair),
      ribbon: this.ribbon.points.map(({ x, y }) => ({ x, y })),
      robeTail: aboveGround(this.robeTail),
      sash: aboveGround(this.sash),
    };
  }
}

/** Chạy thử cả đoạn hoạt ảnh để lấy chuyển động của vải và tóc ở từng khung. */
export function simulateSoftParts(clip: PoseClip, originX: number, originY: number): SoftParts[] {
  const simulation = new SoftPartsSimulation(clip, originX, originY);
  const playFrame = (frame: number) => {
    for (let step = 1; step <= STEPS_PER_FRAME; step++) {
      const fraction = (clip.loop ? step : step - 1) / STEPS_PER_FRAME;
      simulation.step((frame + fraction) / clip.frameCount);
    }
  };
  if (clip.loop) {
    for (let frame = 0; frame < WARM_UP_LOOPS * clip.frameCount; frame++) {
      playFrame(frame % clip.frameCount);
    }
  } else {
    for (let step = 0; step < WARM_UP_STEPS; step++) {
      simulation.step(0);
    }
  }
  return Array.from({ length: clip.frameCount }, (_, frame) => {
    playFrame(frame);
    return simulation.snapshot();
  });
}
