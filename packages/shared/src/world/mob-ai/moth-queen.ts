/**
 * Điệp Hậu: bay cao quá tầm kiếm, rắc phấn và quạt gió xuống. Thấy đèn mồi sáng là lao vào,
 * cháy cánh rồi rơi xuống đất cho đánh một lúc. Hết choáng thì vùng dậy quạt gió ngay từ dưới đất.
 */
import { TILE } from '../../core/physics';
import { isLit, putOut } from '../devices';
import type { Device } from '../devices';
import type { Mob } from '../entities';
import type { World } from '../world';
import { drift } from './flyer';
import { clamp, faceToward, finishRest, fireMobShot, placeHazard, rest, startAct, windUp } from './shared';
import type { MobBehavior, MobTurn } from './shared';

/** Số của từng đòn trong `attackIndex`. */
const DUST = 0;
const MOTH_GALE = 1;
export const MOTH_LURED = 2;

const HOVER_HEIGHT = 112;
const CLIMB_SPEED = 90;
const FALL_SPEED = 230;
const DUST_WIND_UP = 0.5;
const DUST_DELAY = 1;
const DUST_LINGER = 2.4;
const DUST_WIDTH = 66;
/** Khoảng cách giữa ba đám phấn: đủ một lối hẹp để len ra. */
const DUST_GAP = 92;
const GALE_WIND_UP = 0.9;
const GALE_SPEED = 185;
/** Quạt xong thì tụt xuống ngang tầm nhảy một lúc. */
const DIP_HEIGHT = 48;
const DIP_SECONDS = 1.6;
const ATTACK_GAP = 1.2;
const LURE_RANGE = 660;
const LURE_SPEED = 235;
/** Bóng đèn treo cao hơn mặt đất bấy nhiêu. */
const LAMP_HEIGHT = 30;
const BURN_DAMAGE = 0.04;
/** Cháy cánh thì nằm đất bấy lâu; đèn thì bấy lâu mới thắp lại được. */
const GROUNDED_SECONDS = 6.5;
const LAMP_WAIT = 21;
const FURY_HP = 0.4;

export const mothQueen: MobBehavior = (world, mob, turn) => {
  if (mob.state === 'act') return flyIntoLamp(world, mob, turn.dt);
  if (mob.state === 'rest') {
    const isGrounded = mob.attackIndex === MOTH_LURED;
    settle(mob, isGrounded ? 0 : DIP_HEIGHT, turn.dt);
    if (isGrounded && mob.stateTimer <= 0) return windUp(mob, GALE_WIND_UP, MOTH_GALE);
    return finishRest(mob);
  }
  const hoverY = mob.homeY - HOVER_HEIGHT + Math.sin(world.time * 1.6) * 6;
  if (!mob.aggressive) return drift(world, mob, turn, hoverY, 0.4, 60);
  if (mob.state === 'idle') {
    mob.state = 'chase';
    mob.stateTimer = ATTACK_GAP;
    world.announceCry(mob, 'roar');
  }
  if (findLitLamp(world, mob)) {
    mob.attackIndex = MOTH_LURED;
    return startAct(mob, LURE_RANGE / LURE_SPEED);
  }
  if (mob.state !== 'wind') return hover(mob, turn, hoverY);
  if (mob.stateTimer > 0) return;
  if (mob.attackIndex === MOTH_GALE) {
    fanGale(world, mob);
    return rest(mob, DIP_SECONDS);
  }
  scatterDust(world, mob, turn);
  mob.state = 'chase';
  mob.stateTimer = ATTACK_GAP * furyPace(mob);
};

/** Gần hết máu thì ra đòn dồn dập hơn. */
const furyPace = ({ hp, stats }: Mob) => (hp < stats.hp * FURY_HP ? 0.6 : 1);

const findLitLamp = (world: World, { body }: Mob) =>
  world.devices.find(
    device => device.kind === 'lure_lamp' && isLit(device) && Math.abs(device.prop.x * TILE + 8 - body.x) < LURE_RANGE,
  );

/** Lơ lửng trên đầu người chơi, hết nhịp nghỉ thì ra đòn kế: rắc phấn hai lượt rồi quạt gió một lượt. */
function hover(mob: Mob, { dx, distance, speed, dt }: MobTurn, hoverY: number) {
  const { body } = mob;
  faceToward(mob, dx);
  if (distance > 20) {
    body.x = clamp(body.x + mob.face * speed * dt, mob.minX - 40, mob.maxX + 40);
  }
  body.y += clamp(hoverY - body.y, -CLIMB_SPEED * dt, CLIMB_SPEED * dt);
  if (mob.stateTimer > 0 || Math.abs(hoverY - body.y) > 12) return;
  mob.moveIndex = (mob.moveIndex + 1) % 3;
  if (mob.moveIndex) return windUp(mob, DUST_WIND_UP, DUST);
  windUp(mob, GALE_WIND_UP, MOTH_GALE);
}

function settle({ body, homeY }: Mob, height: number, dt: number) {
  const toY = homeY - height;
  body.y += clamp(toY - body.y, -CLIMB_SPEED * dt, FALL_SPEED * dt);
}

function scatterDust(world: World, mob: Mob, { target }: MobTurn) {
  for (const offset of [-DUST_GAP, 0, DUST_GAP]) {
    placeHazard(world, mob, {
      kind: 'powder',
      x: target.motion.x + offset,
      y: mob.homeY,
      w: DUST_WIDTH,
      h: 90,
      delay: DUST_DELAY,
      power: 1,
      linger: DUST_LINGER,
      lingerPower: 0.35,
      slowTime: 1.4,
    });
  }
}

/** Hai luồng gió chạy sát đất về hai phía: nhảy qua. */
function fanGale(world: World, mob: Mob) {
  for (const angle of [0, Math.PI]) {
    for (const speed of [GALE_SPEED, GALE_SPEED * 0.62]) {
      fireMobShot(world, mob, 'gust', angle, speed, { y: mob.homeY - 12, radius: 9, life: 2.2 });
    }
  }
}

function flyIntoLamp(world: World, mob: Mob, dt: number) {
  const lamp = findLitLamp(world, mob);
  if (!lamp) {
    mob.state = 'chase';
    mob.stateTimer = ATTACK_GAP;
    return;
  }
  const { body } = mob;
  const dx = lamp.prop.x * TILE + 8 - body.x;
  const dy = lamp.prop.y * TILE - LAMP_HEIGHT - body.y;
  const distance = Math.hypot(dx, dy) || 1;
  const step = Math.min(distance, LURE_SPEED * dt);
  faceToward(mob, dx);
  body.x += (dx / distance) * step;
  body.y += (dy / distance) * step;
  if (distance <= step + 2) {
    burnWings(world, mob, lamp);
  }
}

function burnWings(world: World, mob: Mob, lamp: Device) {
  putOut(lamp, LAMP_WAIT);
  world.emit({ type: 'effect', effect: 'boom', x: mob.body.x, y: mob.body.y, radius: 46 });
  rest(mob, GROUNDED_SECONDS);
  world.damageMob(mob, Math.round(mob.stats.hp * BURN_DAMAGE), false, false);
}
