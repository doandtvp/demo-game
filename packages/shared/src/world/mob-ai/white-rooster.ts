/**
 * Gà gáy giả: hồn Ngư Tinh đậu quanh hải đăng. Nó gáy trọn một hồi thì đèn tắt, trời tối sầm và không đánh trúng nó được.
 * Đánh đau lúc nó đang lấy hơi thì tiếng gáy nghẹn lại; đèn đã tắt thì phải chạy tới thắp.
 */
import { hurtPlayer } from '../../game/combat';
import { TILE } from '../../core/physics';
import { findDevice, isLit, putOut } from '../devices';
import type { Device } from '../devices';
import type { Mob } from '../entities';
import { isWithin } from '../terrain';
import type { World } from '../world';
import { aimAngle, clamp, faceToward, fireMobShot, ramPlayers, rest, startAct, windUp } from './shared';
import type { MobBehavior, MobTurn } from './shared';

/** Số của từng đòn trong `attackIndex`. */
const VOLLEY = 0;
export const ROOSTER_DIVE = 1;
export const ROOSTER_CROW = 2;
export const ROOSTER_DARK = 3;

const HOVER_HEIGHT = 74;
/** Lúc gáy đậu thấp hơn, nhảy lên là chém tới. */
const PERCH_HEIGHT = 50;
const KEEP_DISTANCE = 105;
const VERTICAL_SPEED = 120;
const FALL_SPEED = 260;
const ATTACK_GAP = 1.1;
const VOLLEY_WIND_UP = 0.65;
const FEATHER_SPEED = 190;
const FEATHER_FAN = [-0.36, -0.18, 0, 0.18, 0.36];
const DIVE_WIND_UP = 0.6;
const DIVE_SPEED = 290;
const DIVE_SECONDS = 0.8;
const DIVE_REST = 1.5;
const FIRST_CROW_AFTER = 7;
const CROW_INTERVAL = 11;
const CROW_WIND_UP = 3;
/** Mất từng này phần máu giữa lúc lấy hơi thì nghẹn. */
const CROW_BREAK_DAMAGE = 0.05;
const STARTLED_SECONDS = 3.2;
const BLINDED_SECONDS = 2.4;
/** Trời tối thì mỗi giây ai cũng mất bấy nhiêu phần máu, cho tới khi có người thắp lại đèn. */
const DARK_DAMAGE = 0.02;
const DARK_VOLLEY_GAP = 2.6;

export const whiteRooster: MobBehavior = (world, mob, turn) => {
  const beacon = findDevice(world, 'beacon')!;
  if (mob.state === 'idle') {
    mob.aggressive = true;
    mob.state = 'chase';
    mob.stateTimer = ATTACK_GAP;
    mob.specialCooldown = FIRST_CROW_AFTER;
    return world.announceCry(mob, 'roar');
  }
  mob.specialCooldown -= turn.dt;
  if (mob.state === 'rest') return lieDown(mob, turn.dt);
  if (mob.state === 'wind') return holdBreath(world, mob, turn, beacon);
  if (mob.state === 'act') return ACTS[mob.attackIndex]?.(world, mob, turn, beacon);
  circle(world, mob, turn);
};

/** Bay vòng giữ khoảng cách, tới nhịp thì ra đòn; hết hồi thì bay tới đèn mà gáy. */
function circle(world: World, mob: Mob, { target, dx, speed, dt }: MobTurn) {
  const side = dx > 0 ? -1 : 1;
  flyToward(mob, target.motion.x + side * KEEP_DISTANCE, mob.homeY - HOVER_HEIGHT + sway(world, mob), speed, dt);
  faceToward(mob, dx);
  if (mob.stateTimer > 0) return;
  if (mob.specialCooldown <= 0) {
    mob.attackIndex = ROOSTER_CROW;
    return startAct(mob, 4);
  }
  mob.moveIndex = 1 - mob.moveIndex;
  if (mob.moveIndex) return windUp(mob, VOLLEY_WIND_UP, VOLLEY);
  windUp(mob, DIVE_WIND_UP, ROOSTER_DIVE);
}

type Act = (world: World, mob: Mob, turn: MobTurn, beacon: Device) => void;
const ACTS: Partial<Record<number, Act>> = {
  [ROOSTER_DIVE]: dive,
  [ROOSTER_CROW]: flyToBeacon,
  [ROOSTER_DARK]: haunt,
};

function holdBreath(world: World, mob: Mob, { target, dx }: MobTurn, beacon: Device) {
  if (mob.attackIndex === ROOSTER_CROW) return crow(world, mob, beacon);
  faceToward(mob, dx);
  if (mob.stateTimer > 0) return;
  if (mob.attackIndex === VOLLEY) {
    shootFeathers(world, mob, aimAngle(mob, target));
    mob.state = 'chase';
    mob.stateTimer = ATTACK_GAP;
    return;
  }
  mob.leapToX = target.motion.x + Math.sign(dx) * 20;
  mob.leapToY = Math.min(mob.homeY - 4, target.motion.y - 4);
  startAct(mob, DIVE_SECONDS);
}

function shootFeathers(world: World, mob: Mob, angle: number) {
  for (const tilt of FEATHER_FAN) {
    fireMobShot(world, mob, 'feather', angle + tilt, FEATHER_SPEED, { damage: mob.stats.atk * 0.8, radius: 5 });
  }
}

function dive(world: World, mob: Mob, { dt }: MobTurn) {
  const { body } = mob;
  flyToward(mob, mob.leapToX, mob.leapToY, DIVE_SPEED, dt, DIVE_SPEED);
  ramPlayers(world, mob, 1.15, ({ motion }) => isWithin(body, { x: motion.x, y: motion.y - 6 }, 24, 26));
  if (mob.stateTimer <= 0) {
    rest(mob, DIVE_REST);
  }
}

function flyToBeacon(world: World, mob: Mob, { speed, dt }: MobTurn, { prop }: Device) {
  const x = prop.x * TILE + 8;
  const y = mob.homeY - PERCH_HEIGHT;
  flyToward(mob, x, y, speed * 1.6, dt);
  if (!isWithin(mob.body, { x, y }, 10, 8) && mob.stateTimer > 0) return;
  mob.hpBeforeWindUp = mob.hp;
  windUp(mob, CROW_WIND_UP, ROOSTER_CROW);
  world.emit({ type: 'effect', effect: 'omen', x: mob.body.x, y: mob.body.y - mob.body.h - 10 });
}

function crow(world: World, mob: Mob, beacon: Device) {
  const { body, stats } = mob;
  if (mob.hpBeforeWindUp - mob.hp >= stats.hp * CROW_BREAK_DAMAGE) {
    mob.specialCooldown = CROW_INTERVAL;
    world.emit({ type: 'effect', effect: 'shatter', x: body.x, y: body.y - body.h / 2 });
    return rest(mob, STARTLED_SECONDS);
  }
  if (mob.stateTimer > 0) return;
  putOut(beacon, 0);
  world.emit({ type: 'effect', effect: 'crow', x: body.x, y: body.y - body.h });
  mob.attackIndex = ROOSTER_DARK;
  mob.behaviorTimer = 1;
  startAct(mob, DARK_VOLLEY_GAP);
}

/** Đèn tắt: lượn trong bóng tối, thỉnh thoảng phóng lông, tới khi có người thắp lại đèn thì lóa mắt rơi xuống. */
function haunt(world: World, mob: Mob, { target, dx, speed, dt }: MobTurn, beacon: Device) {
  if (isLit(beacon)) {
    mob.specialCooldown = CROW_INTERVAL;
    return rest(mob, BLINDED_SECONDS);
  }
  flyToward(mob, target.motion.x - Math.sign(dx) * KEEP_DISTANCE, mob.homeY - HOVER_HEIGHT, speed, dt);
  faceToward(mob, dx);
  if ((mob.behaviorTimer -= dt) <= 0) {
    mob.behaviorTimer = 1;
    for (const player of world.players) {
      hurtPlayer(player, player.stats.hp * DARK_DAMAGE, true);
    }
  }
  if (mob.stateTimer > 0) return;
  mob.stateTimer = DARK_VOLLEY_GAP;
  shootFeathers(world, mob, aimAngle(mob, target));
}

const sway = (world: World, { seed }: Mob) => Math.sin(world.time * 2 + seed * 9) * 7;

function flyToward({ body }: Mob, x: number, y: number, speed: number, dt: number, verticalSpeed = VERTICAL_SPEED) {
  body.x += clamp(x - body.x, -speed * dt, speed * dt);
  body.y += clamp(y - body.y, -verticalSpeed * dt, verticalSpeed * dt);
}

function lieDown(mob: Mob, dt: number) {
  const { body, homeY } = mob;
  body.y += clamp(homeY - body.y, 0, FALL_SPEED * dt);
  if (mob.stateTimer > 0) return;
  mob.state = 'chase';
  mob.stateTimer = ATTACK_GAP;
}
