/**
 * Ngư Tinh gác hàm lên mũi thuyền, chỉ thấy đầu và đuôi. Ngậm miệng thì vảy cứng, mở miệng là hở:
 * lấy sắt nung trong lò ném vào thì nó nghẹn, nằm im cho đánh.
 */
import { TILE } from '../../core/physics';
import type { Game } from '../../game/game';
import type { Mob } from '../entities';
import type { World } from '../world';
import { bossBehavior, placeHazard, rest, startAct, windUp } from './shared';
import type { MobBehavior } from './shared';

/** Số của từng đòn trong `attackIndex`. */
export const FISH_SPRAY = 0;
export const FISH_GAPE = 1;
const FISH_TAIL = 2;
export const FISH_CHOKE = 3;

const SPRAY_WIND_UP = 0.6;
const SPRAY_DELAY = 0.9;
const SPRAY_INTERVAL = 1.3;
/** Há miệng từng này giây rồi mới đớp. */
const GAPE_TIME = 3.4;
const GAPE_WIND_UP = 0.8;
const BITE_WIDTH = 190;
const TAIL_DELAY = 1.2;
const TAIL_WIDTH = 190;
/** Đuôi luôn quật xuống quanh chỗ lò rèn, để đứng mãi cạnh lò cũng không yên. */
const TAIL_COLUMN = 23;
const SPECIAL_INTERVAL = 5.5;
const CHOKE_SECONDS = 4.6;
const CHOKE_DAMAGE = 0.14;

const isGaping = ({ state, attackIndex }: Mob) => attackIndex === FISH_GAPE && (state === 'wind' || state === 'act');
export const canSwallow = (mob: Mob) => mob.def.ai === 'fishHead' && isGaping(mob);

/** Nuốt phải sắt nung: mất một mảng máu, bỏ dở cú đớp và nằm nghẹn. */
export function choke(player: Game, mob: Mob) {
  const { world } = player;
  world.hazards = world.hazards.filter(({ source }) => source !== mob);
  rest(mob, CHOKE_SECONDS);
  mob.attackIndex = FISH_CHOKE;
  mob.specialCooldown = SPECIAL_INTERVAL;
  world.emit({ type: 'effect', effect: 'boom', x: mob.body.x - mob.body.w / 2, y: mob.body.y - 20, radius: 60 });
  world.damageMob(mob, Math.round(mob.stats.hp * CHOKE_DAMAGE), true, false, player);
}

/** Ngậm miệng chờ nhịp sau. Không dùng `rest`, vì `rest` là lúc nằm nghẹn, hở cả đầu. */
function shutMouth(mob: Mob, seconds: number) {
  mob.state = 'chase';
  mob.stateTimer = seconds;
}

export const fishHead: MobBehavior = (world, mob, turn) => {
  // hàm gác lên mũi thuyền, lúc nào cũng nhìn vào bờ
  mob.face = -1;
  fight(world, mob, turn);
};

const fight = bossBehavior({
  arenaMargin: 0,
  roarTime: 1.6,
  firstSpecialAfter: 3,
  alwaysAwake: true,
  chase(world, mob, { dt }) {
    mob.specialCooldown -= dt;
    if (mob.stateTimer > 0) return;
    if (mob.specialCooldown <= 0) return startSpecial(world, mob);
    windUp(mob, SPRAY_WIND_UP, FISH_SPRAY);
  },
  release(world, mob) {
    if (mob.attackIndex === FISH_GAPE) return startAct(mob, GAPE_TIME - GAPE_WIND_UP);
    if (mob.attackIndex === FISH_SPRAY) {
      spray(world, mob);
    }
    shutMouth(mob, SPRAY_INTERVAL);
  },
  act(_world, mob) {
    if (mob.stateTimer <= 0) {
      shutMouth(mob, 0.9);
    }
  },
});

/** Hai chiêu lớn thay phiên nhau, há miệng trước. */
function startSpecial(world: World, mob: Mob) {
  const { body, homeY } = mob;
  mob.specialCooldown = SPECIAL_INTERVAL * (mob.enraged ? 0.75 : 1);
  mob.moveIndex = 1 - mob.moveIndex;
  world.emit({ type: 'effect', effect: 'omen', x: body.x - 30, y: body.y - body.h - 8 });
  if (mob.moveIndex) {
    windUp(mob, GAPE_WIND_UP, FISH_GAPE);
    const x = body.x - body.w / 2 - BITE_WIDTH / 2 + 30;
    placeHazard(world, mob, { kind: 'slam', x, y: homeY, w: BITE_WIDTH, h: 70, delay: GAPE_TIME, power: 1.6 });
    return;
  }
  windUp(mob, TAIL_DELAY, FISH_TAIL);
  const x = TAIL_COLUMN * TILE;
  placeHazard(world, mob, { kind: 'tail', x, y: homeY, w: TAIL_WIDTH, h: 60, delay: TAIL_DELAY, power: 1.25 });
}

/** Phun nước lên trời, rơi xuống quanh chỗ mỗi người đang đứng. */
function spray(world: World, mob: Mob) {
  for (const { motion, deadTimer } of world.players) {
    if (deadTimer > 0) continue;
    for (const [index, offset] of [0, -78, 78].entries()) {
      placeHazard(world, mob, {
        kind: 'spout',
        x: motion.x + offset + world.rng.range(-14, 14),
        y: mob.homeY,
        w: 46,
        h: 200,
        delay: SPRAY_DELAY + index * 0.18,
        power: 0.85,
      });
    }
  }
}
