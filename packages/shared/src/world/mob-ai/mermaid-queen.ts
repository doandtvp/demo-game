/**
 * Giao Nhân Hậu: bà khóc thì lệ rơi xuống những vỏ sò quanh sân, đọng lại thành ngọc sáng.
 * Nhặt ngọc ném trả thì bà mất một mảng máu và lặng đi một lúc, nên gần như không phải đánh.
 */
import { TILE } from '../../core/physics';
import type { Game } from '../../game/game';
import { lightUp } from '../devices';
import type { Mob } from '../entities';
import type { World } from '../world';
import { faceToward, fireMobShot, placeHazard, rest, strikeInFront, walk, walkerBehavior, windUp } from './shared';
import type { MobBehavior } from './shared';

/** Số của từng đòn trong `attackIndex`. */
const SWEEP = 0;
export const QUEEN_WEEP = 1;
const QUEEN_WAVE = 2;
/** Vừa nhận lại lệ của mình: lặng đi, hở người. */
export const QUEEN_SOOTHED = 3;

const SWEEP_WIND_UP = 0.65;
const SPECIAL_INTERVAL = 4.6;
const TEAR_DELAY = 1.2;
const TEAR_WIDTH = 46;
/** Mỗi lần khóc, lệ rơi xuống bấy nhiêu vỏ sò gần người bà đang nhắm. */
const TEARS_PER_CRY = 3;
/** Ngọc sáng được bấy lâu rồi tan lại thành nước. */
const PEARL_SECONDS = 12;
const WAVE_WIND_UP = 0.8;
const WAVE_SPEED = 165;
const RETURNED_TEAR_DAMAGE = 0.06;
const SOOTHED_SECONDS = 1.8;

const fight = walkerBehavior({
  chase(world, mob, { target, dx, dy, distance, speed, dt }) {
    faceToward(mob, dx);
    if (mob.specialCooldown <= 0 && mob.body.onGround) return startSpecial(world, mob, target);
    const reach = mob.def.attackRange + mob.body.w / 2;
    if (distance < reach && Math.abs(dy) < 40) return windUp(mob, SWEEP_WIND_UP, SWEEP);
    walk(world, mob, mob.face * speed * 1.2, dt);
  },
  release(world, mob) {
    if (mob.attackIndex === QUEEN_WEEP) return rest(mob, 0.9);
    if (mob.attackIndex === QUEEN_WAVE) {
      sendWaves(world, mob);
      return rest(mob, 1.2);
    }
    strikeInFront(world, mob, mob.def.attackRange, 1.1, 40);
    rest(mob, 1);
  },
});

export const mermaidQueen: MobBehavior = (world, mob, turn) => {
  mob.specialCooldown -= turn.dt;
  fight(world, mob, turn);
};

/** Khóc trước, rồi tới sóng, cứ thế thay phiên. */
function startSpecial(world: World, mob: Mob, target: Game) {
  mob.specialCooldown = SPECIAL_INTERVAL;
  mob.moveIndex = 1 - mob.moveIndex;
  world.emit({ type: 'effect', effect: 'omen', x: mob.body.x, y: mob.body.y - mob.body.h - 10 });
  if (!mob.moveIndex) return windUp(mob, WAVE_WIND_UP, QUEEN_WAVE);
  windUp(mob, TEAR_DELAY, QUEEN_WEEP);
  weep(world, mob, target);
}

function weep(world: World, mob: Mob, { motion, latency }: Game) {
  const centerOf = (column: number) => column * TILE + TILE / 2;
  const shells = world.devices
    .filter(({ kind }) => kind === 'shell')
    .sort((a, b) => Math.abs(centerOf(a.prop.x) - motion.x) - Math.abs(centerOf(b.prop.x) - motion.x))
    .slice(0, TEARS_PER_CRY);
  for (const shell of shells) {
    const place = { x: centerOf(shell.prop.x), y: shell.prop.y * TILE };
    placeHazard(world, mob, { kind: 'tear', ...place, w: TEAR_WIDTH, h: 120, delay: TEAR_DELAY, power: 1 });
    world.schedule(TEAR_DELAY + latency, () => mob.state !== 'dead' && lightUp(shell, PEARL_SECONDS));
  }
}

/** Sóng nước chạy sát đất về hai phía: nhảy qua. */
function sendWaves(world: World, mob: Mob) {
  for (const angle of [0, Math.PI]) {
    for (const speed of [WAVE_SPEED, WAVE_SPEED * 0.6]) {
      fireMobShot(world, mob, 'gust', angle, speed, { y: mob.homeY - 12, radius: 9, life: 2.4 });
    }
  }
}

/** Trả lệ lại cho bà: mất một mảng máu, bỏ dở đòn đang vận. */
export function returnTear(player: Game, mob: Mob) {
  const { world } = player;
  const { x, y, h } = mob.body;
  rest(mob, SOOTHED_SECONDS);
  mob.attackIndex = QUEEN_SOOTHED;
  world.emit({ type: 'effect', effect: 'soothe', x, y: y - h / 2 });
  world.damageMob(mob, Math.round(mob.stats.hp * RETURNED_TEAR_DAMAGE), true, false, player);
}
