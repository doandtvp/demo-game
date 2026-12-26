import type { Game } from '../../src';
import type { Input } from '../../src/game/input';

type Hazard = Game['hazards'][number];
const RUN_SPEED = 118;
/** Bước dò chỗ trống khi tìm đường ra khỏi vùng đỏ. */
const PROBE_STEP = 6;

/** Vùng đỏ sắp nổ ngay dưới chân. */
export function hazardUnderfoot({ hazards, motion }: Game): Hazard | undefined {
  return hazards.find(
    hazard =>
      hazard.kind !== 'bolt' &&
      !hazard.done &&
      hazard.timer < 1 &&
      Math.abs(hazard.x - motion.x) < hazard.w / 2 + 12 &&
      Math.abs(hazard.y - motion.y) < 60,
  );
}

/** Hướng ra khỏi vùng đỏ gần nhất, có tính cả những vùng đỏ bên cạnh. */
export function escapeDirection({ hazards, motion }: Game, hazard: Hazard): number {
  const heading = Math.sign(motion.vx);
  const distanceToEdge = (hazard.x - motion.x) * heading + hazard.w / 2 + 10;
  // đang chạy mà kịp ra thì cứ chạy tiếp
  if (Math.abs(motion.vx) > 60 && distanceToEdge / RUN_SPEED < hazard.timer) return heading;
  const isDangerous = (x: number) =>
    hazards.some(
      other =>
        !other.done && other.timer < 1 && Math.abs(other.x - x) < other.w / 2 + 12 && Math.abs(other.y - motion.y) < 60,
    );
  for (let distance = PROBE_STEP; distance < 40 * PROBE_STEP; distance += PROBE_STEP) {
    for (const side of [1, -1]) {
      if (!isDangerous(motion.x + side * distance)) return side;
    }
  }
  return motion.x >= hazard.x ? 1 : -1;
}

/** Có đạn bay sát đất đang lao tới thì nhảy qua. */
export function shouldJumpOverShot({ shots, motion }: Game): boolean {
  const isComing = shots.some(
    shot =>
      (shot.kind === 'gust' || shot.kind === 'moon') &&
      Math.abs(shot.x - motion.x) < 50 &&
      Math.sign(shot.vx) === Math.sign(motion.x - shot.x),
  );
  return isComing && motion.onGround;
}

/** Né sét trên Độ Kiếp Đài. Trả về true khi đang phải chạy. */
export function dodgeLightning({ hazards, motion }: Game, input: Input, maxX: number): boolean {
  const strikes = hazards.filter(hazard => !hazard.done && hazard.timer < 0.9);
  const isDangerous = (x: number) => strikes.some(strike => Math.abs(strike.x - x) < strike.w / 2 + 9);
  if (!isDangerous(motion.x)) return false;
  for (let step = 1; step < 30; step++) {
    for (const side of [1, -1]) {
      const x = motion.x + side * step * PROBE_STEP;
      if (x > 40 && x < maxX && !isDangerous(x)) {
        input.move = side;
        input.dash = Math.min(...strikes.map(strike => strike.timer)) < 0.25 && step > 3;
        return true;
      }
    }
  }
  return false;
}
/** Bước tới gần mục tiêu có giẫm vào chỗ sét sắp đánh không. */
export function isLightningAhead({ hazards, motion }: Game, targetX: number): boolean {
  const nextX = motion.x + Math.sign(targetX - motion.x) * 10;
  return hazards.some(hazard => !hazard.done && hazard.timer < 0.9 && Math.abs(hazard.x - nextX) < hazard.w / 2 + 9);
}
