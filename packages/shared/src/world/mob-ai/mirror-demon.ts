/**
 * Kẻ canh đầu ruộng trong ký ức: đánh nó đau bao nhiêu thì mình đau bấy nhiêu, máu hai bên luôn bằng nhau.
 * Đứng yên không đánh nữa thì nó cũng ngừng, ngồi xuống đối diện, rồi tan đi.
 */
import type { Game } from '../../game/game';
import type { Mob } from '../entities';
import type { World } from '../world';
import { heartDemon } from './heart-demon';
import { faceToward, walk } from './shared';
import type { MobBehavior } from './shared';

/** Số trong `attackIndex` khi nó đã thôi đánh: đứng dậy dọa một cái là `wind`, còn lại là đang ngồi. */
export const MIRROR_CALM = 3;

/** Đứng yên từng này giây thì hai bên cùng ngồi xuống. */
const SIT_AFTER = 1.2;
/** Ngồi thêm từng này giây nữa thì nó tan đi. */
const PEACE_SECONDS = 7;
/** Đang ngồi thì nó vung tay dọa một lần: đừng tin. */
const FEINT_AT = SIT_AFTER + 3;
const FEINT_SECONDS = 1.1;
/** Nó đi tới cách mình chừng này rồi mới ngồi. */
const SITTING_DISTANCE = 62;

export const mirrorDemon: MobBehavior = (world, mob, turn) => {
  const { target, dt } = turn;
  mob.hp = Math.max(1, Math.round((mob.stats.hp * target.character.hp) / target.stats.hp));
  if (target.stillTime < SIT_AFTER) {
    if (isCalm(mob)) {
      mob.attackIndex = 0;
      mob.state = 'chase';
    }
    return heartDemon(world, mob, turn);
  }
  if (!isCalm(mob)) {
    withdrawAttacks(world, mob);
  }
  if (target.stillTime > SIT_AFTER + PEACE_SECONDS) return fade(world, mob);
  sitWith(world, mob, turn.dx, turn.speed, dt, target.stillTime);
};

const isCalm = ({ attackIndex }: Mob) => attackIndex === MIRROR_CALM;

/** Người chơi đang ngồi đối diện với nó. */
export const isSittingInPeace = ({ stillTime, mobs }: Game) =>
  stillTime >= SIT_AFTER && mobs.some(({ def, state }) => def.ai === 'mirror' && state !== 'dead');

/** Thôi đánh: đòn đang rơi, đạn đang bay cũng tan. */
function withdrawAttacks(world: World, mob: Mob) {
  mob.attackIndex = MIRROR_CALM;
  world.hazards = world.hazards.filter(({ source }) => source !== mob);
  world.shots = world.shots.filter(({ source }) => source !== mob);
}

function sitWith(world: World, mob: Mob, dx: number, speed: number, dt: number, stillTime: number) {
  const gap = Math.abs(dx) - SITTING_DISTANCE;
  const isFeinting = stillTime > FEINT_AT && stillTime < FEINT_AT + FEINT_SECONDS;
  if (isFeinting && mob.state !== 'wind') {
    world.emit({ type: 'effect', effect: 'omen', x: mob.body.x, y: mob.body.y - mob.body.h });
  }
  const mustWalk = Math.abs(gap) > 6 && !isFeinting;
  mob.state = isFeinting ? 'wind' : mustWalk ? 'chase' : 'rest';
  mob.stateTimer = 1;
  walk(world, mob, mustWalk ? Math.sign(dx) * Math.sign(gap) * speed : 0, dt, 40, Infinity);
  faceToward(mob, dx);
}

function fade(world: World, mob: Mob) {
  world.emit({ type: 'effect', effect: 'soothe', x: mob.body.x, y: mob.body.y - mob.body.h / 2 });
  world.damageMob(mob, mob.hp, false, false);
}
