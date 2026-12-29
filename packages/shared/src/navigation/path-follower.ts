/** Đi theo một đường đã tìm được, trả về phím bấm từng nhịp. */
import { PHYSICS, TICK_SECONDS } from '../core/physics';
import type { Motion, MoveInput, TileMap } from '../core/physics';
import { columnCenter, inputForEdge, standingNode } from './nav-graph';
import type { PathStep } from './nav-graph';

/** Đi theo một đường đã tìm. Gọi mỗi nhịp để lấy phím cần bấm. */
export class PathFollower {
  index = 0;
  private started = false;
  private leftGround = false;
  private stuckTicks = 0;
  private lastX = 0;
  private lastY = 0;
  constructor(public steps: PathStep[]) {}
  get done() {
    return this.index >= this.steps.length;
  }
  /** null nghĩa là bị kẹt hoặc lệch đường, cần tìm lại. */
  next(tiles: TileMap, motion: Motion): MoveInput | null {
    if (this.done) return { move: 0, jump: false, down: false };
    const step = this.steps[this.index];
    this.stuckTicks =
      Math.abs(motion.x - this.lastX) + Math.abs(motion.y - this.lastY) < 0.05 ? this.stuckTicks + 1 : 0;
    this.lastX = motion.x;
    this.lastY = motion.y;
    if (this.stuckTicks > 45) return null;
    if (step.kind === 'fly') {
      const dx = step.targetX - motion.x;
      const dy = step.targetY - motion.y;
      const last = this.index === this.steps.length - 1;
      if (Math.hypot(dx, dy) < (last ? 5 : 9)) {
        this.index++;
        return this.next(tiles, motion);
      }
      const lim = PHYSICS.fly * TICK_SECONDS;
      return { move: clampToUnit(dx / lim), moveY: clampToUnit(dy / (lim * 0.9)), jump: false, down: false };
    }
    const at = standingNode(tiles, motion);
    if (step.kind === 'walk') {
      if (!motion.onGround) return { move: 0, jump: false, down: false };
      if (at === step.to) {
        this.index++;
        return this.next(tiles, motion);
      }
      if (at !== step.from) return null;
      return inputForEdge(motion, step, false);
    }
    if (!this.started) {
      if (!motion.onGround) return { move: 0, jump: false, down: false };
      if (at !== step.from) return null;
      const startX = columnCenter(step.from % tiles.w);
      if (Math.abs(motion.x - startX) > 0.4) {
        return inputForEdge(motion, { kind: 'walk', targetX: startX, targetY: motion.y }, false);
      }
      this.started = true;
      this.leftGround = false;
      return inputForEdge(motion, step, true);
    }
    if (!motion.onGround) {
      this.leftGround = true;
    } else if (this.leftGround) {
      this.started = false;
      this.index++;
      return at === step.to ? this.next(tiles, motion) : null;
    }
    return inputForEdge(motion, step, false);
  }
}

const clampToUnit = (value: number) => Math.max(-1, Math.min(1, value));
