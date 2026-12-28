/**
 * Ngao Đảo: nằm im giả làm hòn đảo có rương báu. Mai đánh không thủng nên phải đứng trước mặt mà đánh đầu.
 * Cứ một lúc nó lại lặn: nước tràn cả rạn, rồi nó trồi lên đúng chỗ người chơi.
 */
import type { World } from '../world';
import type { Mob } from '../entities';
import { clamp, placeHazard, rest, startAct, strikeInFront, turnSlowly, walk, walkerBehavior, windUp } from './shared';
import type { MobBehavior } from './shared';

/** Số của từng đòn trong `attackIndex`. */
const BITE = 0;
export const ISLAND_DIVE = 1;
export const ISLAND_EMERGE = 2;
const TURN_TIME = 1.1;
const WAKE_TIME = 1.1;
const BITE_WIND_UP = 0.75;
/** Vươn cổ tới được bục xác thuyền: leo lên đó chỉ tránh được nước. */
const BITE_HEIGHT = 58;
const DIVE_INTERVAL = 12;
const FIRST_DIVE_AFTER = 7;
/** Chìm dần trong bấy lâu, nước rịn lên theo; lặn hẳn thêm một lúc nữa sóng mới ập tới. */
const SINK_TIME = 1.9;
const FLOOD_DELAY = SINK_TIME + 1;
const FLOOD_LINGER = 0.8;
/** Thấp hơn bục xác thuyền, nên đứng trên bục là khô. */
const FLOOD_HEIGHT = 40;
const EMERGE_WARNING = 0.9;
/** Vừa trồi lên còn choáng nước, nằm im cho đánh. */
const EMERGE_REST = 1.7;

const fight = walkerBehavior({
  chase(world, mob, { dx, dy, distance, speed, dt }) {
    if (mob.specialCooldown <= 0) return startDive(world, mob);
    const isFacing = turnSlowly(mob, dx, dt, TURN_TIME);
    const reach = mob.body.w / 2 + mob.def.attackRange;
    // người chơi trèo hẳn lên mai thì lùi lại cho họ rơi ra trước mặt
    if (distance < mob.body.w * 0.4) return walkAway(world, mob, dx, speed, dt);
    mob.patrolDirection = 0;
    if (isFacing && distance < reach && Math.abs(dy) < BITE_HEIGHT) return windUp(mob, BITE_WIND_UP, BITE);
    walk(world, mob, isFacing && distance > reach * 0.8 ? mob.face * speed : 0, dt, mob.minX, mob.maxX);
  },
  release(world, mob) {
    if (mob.attackIndex === ISLAND_DIVE) return startAct(mob, FLOOD_DELAY - SINK_TIME + FLOOD_LINGER);
    strikeInFront(world, mob, mob.def.attackRange, 1.15, BITE_HEIGHT);
    rest(mob, 1.2);
  },
  act(world, mob, { target }) {
    if (mob.stateTimer > 0) return;
    if (mob.attackIndex === ISLAND_EMERGE) {
      mob.specialCooldown = DIVE_INTERVAL;
      return rest(mob, EMERGE_REST);
    }
    const { body, homeY } = mob;
    body.x = mob.prevX = clamp(target.motion.x, mob.minX, mob.maxX);
    mob.attackIndex = ISLAND_EMERGE;
    mob.stateTimer = EMERGE_WARNING;
    placeHazard(world, mob, {
      kind: 'slam',
      x: body.x,
      y: homeY,
      w: body.w,
      h: FLOOD_HEIGHT,
      delay: EMERGE_WARNING,
      power: 1.3,
    });
  },
});

/** Đã chọn phía nào thì đi hẳn về phía ấy, chạm mép rạn mới quay đầu; không thì cứ nhích qua nhích lại tại chỗ. */
function walkAway(world: World, mob: Mob, dx: number, speed: number, dt: number) {
  mob.patrolDirection ||= dx > 0 ? -1 : 1;
  if (!walk(world, mob, mob.patrolDirection * speed * 1.6, dt, mob.minX, mob.maxX)) {
    mob.patrolDirection = mob.patrolDirection > 0 ? -1 : 1;
  }
}

function startDive(world: World, mob: Mob) {
  windUp(mob, SINK_TIME, ISLAND_DIVE);
  world.emit({ type: 'effect', effect: 'omen', x: mob.body.x, y: mob.body.y - mob.body.h - 10 });
  placeHazard(world, mob, {
    kind: 'flood',
    x: (mob.minX + mob.maxX) / 2,
    y: mob.homeY,
    w: mob.maxX - mob.minX + mob.body.w,
    h: FLOOD_HEIGHT,
    delay: FLOOD_DELAY,
    power: 1.2,
    linger: FLOOD_LINGER,
  });
}

export const islandTurtle: MobBehavior = (world, mob, turn) => {
  if (!mob.aggressive && mob.state !== 'act') {
    mob.state = 'idle';
    return walk(world, mob, 0, turn.dt);
  }
  // đếm cả lúc đang cắn hay đang nghỉ, không thì ai đứng yên trước mặt sẽ chẳng bao giờ thấy nó lặn
  mob.specialCooldown -= turn.dt;
  if (mob.state !== 'idle') return fight(world, mob, turn);
  mob.specialCooldown = FIRST_DIVE_AFTER;
  mob.attackIndex = BITE;
  rest(mob, WAKE_TIME);
  world.announceCry(mob, 'roar');
};
