/** Quỷ Đăng: lững lờ bay lại gần, phồng lên rồi nổ. Nổ xong tự tàn. */
import { createHazard } from '../entities';
import type { Mob } from '../entities';
import type { World } from '../world';
import { drift } from './flyer';
import { ALWAYS_HIT, CHEST_HEIGHT, clamp, faceToward, finishRest, rest, strikePlayer, windUp } from './shared';
import type { MobBehavior } from './shared';

const FUSE_TIME = 0.75;
const BLAST_RADIUS = 54;

export const bomber: MobBehavior = (world, mob, turn) => {
  const { body } = mob;
  const { target, dx, dy, distance, speed, dt } = turn;
  if (mob.state === 'wind') {
    body.vx = 0;
    if (mob.stateTimer <= 0) {
      explode(world, mob);
    }
    return;
  }
  if (mob.state === 'rest') {
    body.y += (mob.homeY - 30 - body.y) * Math.min(1, dt * 2);
    return finishRest(mob);
  }
  const bob = Math.sin(world.time * 2 + mob.homeY) * 5;
  if (!mob.aggressive) return drift(world, mob, turn, mob.homeY - 34 + bob, 0.4, 50);
  mob.state = 'chase';
  faceToward(mob, dx);
  body.x += distance > 12 ? mob.face * speed * 1.25 * dt : 0;
  body.y += clamp(target.motion.y - 8 + bob - body.y, -70 * dt, 70 * dt);
  if (distance < 34 && Math.abs(dy) < 40) {
    windUp(mob, FUSE_TIME);
    // chỉ để báo trước; sát thương tính trong explode
    world.hazards.push(
      createHazard({
        id: world.nextId(),
        source: mob,
        kind: 'blast',
        x: body.x,
        y: mob.homeY > target.motion.y + 20 ? target.motion.y : Math.max(body.y, target.motion.y),
        w: BLAST_RADIUS * 2,
        h: 0,
        timer: FUSE_TIME,
      }),
    );
  }
};

function explode(world: World, mob: Mob) {
  const x = mob.body.x;
  const y = mob.body.y - 12;
  world.emit({ type: 'effect', effect: 'boom', x, y, radius: BLAST_RADIUS });
  for (const player of world.players) {
    const { motion } = player;
    if (
      player.isMobActive(mob) &&
      Math.abs(motion.x - x) < BLAST_RADIUS + 2 &&
      Math.abs(motion.y - CHEST_HEIGHT - y) < BLAST_RADIUS
    ) {
      strikePlayer(mob, player, 1.1, ALWAYS_HIT);
    }
  }
  mob.hp = Math.min(mob.hp, mob.stats.hp * 0.35);
  rest(mob, 2.4);
}
