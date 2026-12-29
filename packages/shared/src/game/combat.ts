/** Đòn đánh của người chơi và lúc người chơi trúng đòn. */
import { critRate, damageReduction, dodgeRate, elementMultiplier } from '../character/stats';
import type { BasicAttack } from '../content/classes/class-types';
import { defenseOf, wakeSleeper } from '../world/control';
import { createShot, isHeartDemon } from '../world/entities';
import type { Mob, Shot } from '../world/entities';
import { canFit, isWithin } from '../world/terrain';
import { inflictWound } from '../world/wounds';
import { throwCarried } from './carrying';
import { chargeFromStrike, chargeFromWound } from './charge';
import type { Game } from './game';
import { skillDamage } from './skills/skills';
import { isHidden, reveal } from './stealth';
import { attackNow } from './support';
import { targetMob } from './targeting';
import { loseTribulation } from './tribulation';

/** Đang giao chiến thì bấy nhiêu giây sau mới hồi sức và mới đi độn thổ được. */
export const COMBAT_TIME = 4;
/** Rìu bổ xuống cách chân bấy nhiêu. */
const SLAM_REACH = 20;
/** Đạn chếch lên xuống nhiều nhất bấy nhiêu, tính bằng radian. */
const MAX_AIM_TILT = 1.1;
/** Sát thương mỗi lần đánh dao động quanh giá trị tính ra. */
const DAMAGE_SPREAD = 0.05;

/** Đòn thường: ba nhịp nối nhau, nhịp cuối chậm hơn mà nặng hơn. */
export function basicAttack(player: Game) {
  if (player.carrying) return throwCarried(player);
  const { motion } = player;
  const { damage, range, interval, delay, targets, shot, slam, finalKnock } = player.classDef.basic;
  const target = targetMob(player);
  const combo = player.comboTimer > 0 ? player.comboStep : 0;
  const finisher = combo === 2;
  player.comboStep = (combo + 1) % 3;
  player.comboTimer = 0.9;
  player.attackCooldown = interval * (finisher ? 1.25 : 1);
  if (target && !player.inputResolved && isWithin(target.body, motion, range + target.body.w, 60)) {
    motion.face = target.body.x >= motion.x ? 1 : -1;
  }
  player.emit({ type: 'swing', combo });
  const damageMultiplier = damage * (finisher ? 1.4 : 1);
  if (slam && finisher) {
    player.schedule(delay, () => slamGround(player, slam, damageMultiplier));
    return;
  }
  if (!shot) {
    player.schedule(delay, () => {
      const inReach = mobsInFront(player, range, 46).slice(0, targets);
      const struck = inReach.filter(mob => hitMob(player, mob, damageMultiplier, finisher ? 70 : 25));
      chargeFromStrike(player, struck);
    });
    return;
  }
  const { isAimed, ...flight } = shot;
  player.schedule(delay, () =>
    fireShot(player, {
      ...flight,
      aimAt: isAimed && target,
      isBasic: true,
      knock: finisher ? finalKnock : undefined,
      radius: finisher ? 9 : 6,
      damageMultiplier,
      targetId: target && isWithin(target.body, motion, range + 30, 90) ? target.id : 0,
    }),
  );
}

/** Nhịp bổ đất: trúng mọi con quanh lưỡi rìu và làm chúng chảy máu. */
function slamGround(player: Game, slam: NonNullable<BasicAttack['slam']>, damageMultiplier: number) {
  const { motion, world } = player;
  const x = motion.x + motion.face * SLAM_REACH;
  world.emit({ type: 'effect', effect: 'quake', x, y: motion.y, radius: slam.radius });
  for (const mob of mobsAround(player, x, motion.y, slam.radius)) {
    hitMob(player, mob, damageMultiplier, 40);
    if (mob.state !== 'dead') {
      inflictWound(mob, 'bleed', player, { seconds: slam.bleedSeconds, damageMultiplier: slam.bleedDamage });
    }
  }
}

/**
 * Bắn một viên đạn từ tay người chơi về phía đang nhìn, có `aimAt` thì chếch lên xuống theo con đó.
 * forward và height là chỗ đạn hiện ra so với thân người.
 */
export function fireShot(
  player: Game,
  shot: Pick<Shot, 'kind' | 'life' | 'radius' | 'damageMultiplier' | 'targetId'> &
    Partial<Shot> & { speed: number; forward?: number; height?: number; aimAt?: Mob },
) {
  const { speed, forward = 12, height = 15, aimAt, ...rest } = shot;
  const { motion, world } = player;
  const tilt = aimAt ? aimTilt(aimAt, motion.x, motion.y - height) : 0;
  world.shots.push(
    createShot({
      ...rest,
      id: world.nextId(),
      owner: player,
      x: motion.x + motion.face * forward * Math.cos(tilt),
      y: motion.y - height + forward * Math.sin(tilt),
      vx: motion.face * speed * Math.cos(tilt),
      vy: speed * Math.sin(tilt),
      fromPlayer: true,
    }),
  );
}
function aimTilt({ body }: Mob, x: number, y: number) {
  const tilt = Math.atan2(body.y - body.h / 2 - y, Math.max(12, Math.abs(body.x - x)));
  return Math.max(-MAX_AIM_TILT, Math.min(MAX_AIM_TILT, tilt));
}

/** Người chơi đánh một con quái, trả về có trúng không. knock là lực đẩy lùi, chỉ quái thường mới bị đẩy. */
export function hitMob(player: Game, mob: Mob, damageMultiplier: number, knock: number, isSureCrit = false): boolean {
  const { stats, character, world, rng } = player;
  if (!player.canTouch(mob) || world.replica) return false;
  player.combatTimer = COMBAT_TIME;
  if (mob.type !== 'moc_nhan' && rng.chance(dodgeRate(mob.stats.eva, stats.acc))) {
    player.emit({ type: 'miss', x: mob.body.x, y: mob.body.y - mob.body.h, byPlayer: true });
    world.wake(mob);
    return false;
  }
  const element = elementMultiplier(character.spiritRoot, mob.def.element);
  const isAmbush = isHidden(player);
  const crit = rng.chance(critRate(stats.crit)) || isSureCrit || isAmbush;
  if (isAmbush) {
    reveal(player);
  }
  const leak = player.form?.haunts ? 1 : world.shieldLeak(mob, player.motion.x);
  const guarded = leak < 1;
  if (guarded) {
    const side = player.motion.x > mob.body.x ? 1 : -1;
    const x = mob.body.x + side * 12;
    world.emit({ type: 'effect', effect: 'guard', x, y: mob.body.y - mob.body.h * 0.55, radius: side });
  }
  const amount =
    attackNow(player) *
    wakeSleeper(mob) *
    damageMultiplier *
    farMultiplier(player, mob) *
    (1 - damageReduction(defenseOf(mob), character.level)) *
    element *
    (crit ? 1.5 : 1) *
    leak *
    rng.range(1 - DAMAGE_SPREAD, 1 + DAMAGE_SPREAD);
  world.damageMob(mob, Math.max(1, Math.round(amount)), crit, element > 1, player);
  if (knock && !guarded && canBePushed(mob)) {
    const x = mob.body.x + player.motion.face * knock * 0.12;
    if (x > mob.minX && x < mob.maxX && canFit(world, mob, x, mob.body.y)) {
      mob.body.x = x;
    }
  }
  return true;
}

/** Càng đứng xa càng đau, với phái có `farDamage`. */
function farMultiplier({ classDef, motion }: Game, mob: Mob): number {
  if (!classDef.farDamage) return 1;
  const { near, far, bonus } = classDef.farDamage;
  const progress = (Math.abs(mob.body.x - motion.x) - near) / (far - near);
  return 1 + bonus * Math.max(0, Math.min(1, progress));
}

const canBePushed = (mob: Mob) =>
  mob.state !== 'dead' &&
  mob.state !== 'act' &&
  !mob.rank &&
  !mob.def.boss &&
  mob.def.ai !== 'dummy' &&
  !isHeartDemon(mob);

export function mobsInFront(player: Game, range: number, height: number): Mob[] {
  const { motion } = player;
  return player.mobs
    .filter(mob => {
      if (!player.canTouch(mob)) return false;
      const dx = (mob.body.x - motion.x) * motion.face;
      const half = mob.body.w / 2;
      const top = mob.body.y - mob.body.h;
      const chestY = motion.y - 13;
      return dx > -half - 8 && dx - half < range && chestY > top - height + 13 && chestY < mob.body.y + height - 13;
    })
    .sort((a, b) => Math.abs(a.body.x - motion.x) - Math.abs(b.body.x - motion.x));
}

export function mobsAround(player: Game, x: number, y: number, radius: number) {
  return player.mobs.filter(
    mob => player.canTouch(mob) && Math.abs(mob.body.x - x) < radius + mob.body.w / 2 && Math.abs(mob.body.y - y) < 60,
  );
}

/** Lưỡi kiếm xoay quanh người trong lúc hộ thân. */
export function tickGuard(player: Game, dt: number) {
  const blades = player.guard?.blades;
  if (!blades) return;
  player.shieldTickTimer -= dt;
  if (player.shieldTickTimer > 0) return;
  player.shieldTickTimer = blades.interval;
  for (const mob of mobsAround(player, player.motion.x, player.motion.y, blades.radius)) {
    if (mob.def.ai !== 'dummy') {
      hitMob(player, mob, skillDamage(player, player.guardSkill), 0);
    }
  }
}

/** Lũ quỷ vây quanh trong lúc hóa thân, cứ một nhịp lại cào kẻ gần nhất. */
export function tickForm(player: Game, dt: number) {
  const haunts = player.form?.haunts;
  if (!haunts) return;
  player.formTickTimer -= dt;
  if (player.formTickTimer > 0) return;
  player.formTickTimer = haunts.interval;
  const { motion, world } = player;
  const [mob] = mobsAround(player, motion.x, motion.y, haunts.radius)
    .filter(({ def }) => def.ai !== 'dummy')
    .sort((a, b) => Math.abs(a.body.x - motion.x) - Math.abs(b.body.x - motion.x));
  if (!mob) return;
  world.emit({
    type: 'effect',
    effect: 'ghostClaw',
    x: mob.body.x,
    y: mob.body.y - mob.body.h / 2,
    radius: motion.face,
  });
  hitMob(player, mob, skillDamage(player, player.formSkill), 0);
}

/**
 * Người chơi trúng đòn. raw: bỏ qua né và thủ (thiên kiếp, rơi vực).
 * Trả về false nếu không sao cả: đang bất tử, đã ngã, hoặc né được.
 */
export function hurtPlayer(
  player: Game,
  amount: number,
  raw = false,
  attackerLevel = 1,
  accuracy = 0,
  attacker?: Mob,
): boolean {
  if (player.deadTimer > 0 || player.invulnerableTimer > 0 || player.world.replica) return false;
  const { character, stats, motion, rng } = player;
  const { guard } = player;
  if (!raw) {
    if (rng.chance(dodgeRate(stats.eva, accuracy))) {
      player.emit({ type: 'miss', x: motion.x, y: motion.y - 30, byPlayer: false });
      player.invulnerableTimer = 0.3;
      return false;
    }
    amount *= (1 - damageReduction(stats.def * (guard?.defense ?? 1), attackerLevel)) * rng.range(0.92, 1.08);
    amount *= guard?.damageTaken ?? 1;
    chargeFromWound(player);
  }
  amount = Math.max(1, Math.round(amount));
  if (player.form?.undying) {
    player.absorbedDamage += amount;
    character.hp = Math.max(1, character.hp - amount);
  } else {
    character.hp -= amount;
  }
  player.hurtTimer = 0.25;
  player.invulnerableTimer = Math.max(player.invulnerableTimer, 0.45);
  player.combatTimer = COMBAT_TIME;
  player.emit({ type: 'damage', x: motion.x, y: motion.y - 30, amount, crit: false, byPlayer: false });
  if (attacker && guard?.reflect) {
    player.world.damageMob(attacker, Math.max(1, Math.round(amount * guard.reflect)), false, false, player);
  }
  if (character.hp <= 0) {
    knockOut(player);
  }
  return true;
}

/** Đánh bóng mình thì mình mất đúng bấy nhiêu phần máu, không né không đỡ được. Một đòn nhiều nhất mất bấy nhiêu. */
const MAX_REFLECTED = 0.25;

export function feelReflectedBlow(player: Game, fraction: number) {
  if (player.deadTimer > 0) return;
  const { character, stats, motion } = player;
  const amount = Math.max(1, Math.round(stats.hp * Math.min(MAX_REFLECTED, fraction)));
  character.hp -= amount;
  player.hurtTimer = 0.25;
  player.combatTimer = COMBAT_TIME;
  player.emit({ type: 'damage', x: motion.x, y: motion.y - 30, amount, crit: false, byPlayer: false });
  if (character.hp <= 0) {
    knockOut(player);
  }
}

/** Làm chậm chân người chơi, trừ khi đang đứng vững nhờ hộ thân. */
export function slowPlayer(player: Game, seconds: number) {
  if (!player.guard?.isSteady) {
    player.slowTimer = Math.max(player.slowTimer, seconds);
  }
}

/** Hết máu: đang độ kiếp thì kiếp nạn thất bại, còn không thì trọng thương nằm chờ hồi sinh. */
function knockOut(player: Game) {
  const { character, motion } = player;
  character.hp = 0;
  motion.flying = false;
  motion.vx = 0;
  if (player.tribulation) return loseTribulation(player);
  player.deadTimer = 3;
  character.deaths++;
  player.emit({ type: 'dead' });
}
