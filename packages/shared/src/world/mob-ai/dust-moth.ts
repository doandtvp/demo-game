/** Dạ Quang Điệp: rắc phấn làm chậm chân từ trên cao, rắc xong thì sà xuống ngang tầm đánh một lúc. */
import { drift } from './flyer';
import { clamp, faceToward, placeHazard, rest, windUp } from './shared';
import type { MobBehavior } from './shared';

const HOVER_HEIGHT = 82;
const LOW_HEIGHT = 30;
const VERTICAL_SPEED = 95;
const WIND_UP = 0.7;
const POWDER_DELAY = 0.55;
const POWDER_LINGER = 1.2;
const SLOW_SECONDS = 1.8;
const LOW_SECONDS = 1.7;

export const dustMoth: MobBehavior = (world, mob, turn) => {
  const { body, homeY } = mob;
  const { target, dx, dy, distance, speed, dt } = turn;
  const flyTo = (height: number) => {
    body.y += clamp(homeY - height - body.y, -VERTICAL_SPEED * dt, VERTICAL_SPEED * dt);
  };
  if (mob.state === 'wind') {
    if (mob.stateTimer > 0) return;
    placeHazard(world, mob, {
      kind: 'powder',
      x: target.motion.x,
      y: homeY,
      w: 60,
      h: 70,
      delay: POWDER_DELAY,
      power: 1,
      linger: POWDER_LINGER,
      lingerPower: 0.3,
      slowTime: SLOW_SECONDS,
    });
    return rest(mob, LOW_SECONDS);
  }
  if (mob.state === 'rest') {
    flyTo(LOW_HEIGHT);
    if (mob.stateTimer <= 0) {
      mob.state = 'chase';
      mob.stateTimer = 0.5;
    }
    return;
  }
  const sway = Math.sin(world.time * 2.4 + mob.seed * 9) * 6;
  if (!mob.aggressive) return drift(world, mob, turn, homeY - 56 + sway, 0.45, 50);
  mob.state = 'chase';
  faceToward(mob, dx);
  body.x += distance > 18 ? mob.face * speed * 1.2 * dt : 0;
  flyTo(HOVER_HEIGHT + sway);
  if (distance < mob.def.attackRange && Math.abs(dy) < 130 && mob.stateTimer <= 0) {
    windUp(mob, WIND_UP);
  }
};
