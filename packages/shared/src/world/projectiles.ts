/** Đạn bay và vùng nguy hiểm. */
import { EMPTY, PHYSICS, SOLID, TILE, tileAt } from '../core/physics';
import { CARRIED } from '../game/carrying';
import { chargeFromShot } from '../game/charge';
import { hitMob, hurtPlayer, slowPlayer } from '../game/combat';
import type { Game } from '../game/game';
import { knockOffSword } from '../game/whale';
import { holdMob } from './control';
import type { Hazard, Mob, Shot } from './entities';
import { hazardHeight } from './entities';
import type { World } from './world';
import { inflictWound } from './wounds';

/** Lực đẩy lùi của đạn thường. */
const SHOT_KNOCK = 20;
/** Bán kính nổ của cầu lửa. */
const EXPLOSION_RADIUS = 44;
/** Vùng nguy hiểm thì không né được bằng chỉ số, chỉ né được bằng chân. */
const ALWAYS_HIT = 9999;
/** Vùng còn cháy, còn ngập thì cứ bấy nhiêu giây lại trúng một lần. */
const LINGER_INTERVAL = 0.5;

export function tickShots(world: World, dt: number) {
  for (const shot of world.shots) {
    shot.life -= dt;
    steerToTarget(world, shot);
    shot.x += shot.vx * dt;
    shot.y += shot.vy * dt;
    if (shot.hugsGround && !hasGroundUnder(world, shot)) {
      shot.life = 0;
    }
    if (tileAt(world.map.tiles, Math.floor(shot.x / TILE), Math.floor(shot.y / TILE)) === SOLID) {
      shot.life = 0;
      if (shot.kind === 'fire') {
        explode(world, shot);
      } else {
        world.emit({ type: 'effect', effect: 'puff', x: shot.x, y: shot.y });
      }
    } else if (shot.owner) {
      hitMobsInPath(world, shot, shot.owner);
    } else if (!shot.visualOnly) {
      hitPlayersInPath(world, shot);
    }
  }
  if (world.shots.length) {
    world.shots = world.shots.filter(shot => shot.life > 0);
  }
}

const hasGroundUnder = ({ map }: World, { x, y }: Shot) =>
  tileAt(map.tiles, Math.floor(x / TILE), Math.floor(y / TILE) + 1) !== EMPTY;

/** Đạn của người chơi bẻ dần về phía mục tiêu. */
function steerToTarget(world: World, shot: Shot) {
  const { owner } = shot;
  if (!owner || !shot.targetId) return;
  const target = world.mobs.find(mob => mob.id === shot.targetId && owner.isMobActive(mob));
  if (!target) return;
  const speed = Math.hypot(shot.vx, shot.vy);
  const dx = target.body.x - shot.x;
  const dy = target.body.y - target.body.h / 2 - shot.y;
  const distance = Math.hypot(dx, dy) || 1;
  shot.vx += ((dx / distance) * speed - shot.vx) * 0.25;
  shot.vy += ((dy / distance) * speed - shot.vy) * 0.25;
}

function hitMobsInPath(world: World, shot: Shot, owner: Game) {
  for (const mob of world.mobs) {
    if (
      !owner.isMobActive(mob) ||
      shot.hitIds.includes(mob.id) ||
      Math.abs(mob.body.x - shot.x) > mob.body.w / 2 + shot.radius ||
      shot.y < mob.body.y - mob.body.h - shot.radius ||
      shot.y > mob.body.y + shot.radius
    ) {
      continue;
    }
    shot.hitIds.push(mob.id);
    if (shot.kind === 'fire') {
      explode(world, shot);
      shot.life = 0;
      return;
    }
    landShot(owner, shot, mob);
    if (!shot.piercing) {
      shot.life = 0;
      return;
    }
  }
  if (shot.life <= 0 && shot.kind === 'fire' && !shot.hitIds.length) {
    explode(world, shot);
  }
}

function landShot(owner: Game, shot: Shot, mob: Mob) {
  if (shot.thrown && !owner.world.replica && CARRIED[shot.thrown].land(owner, mob)) return;
  const hasHit = hitMob(owner, mob, shot.damageMultiplier, shot.knock ?? SHOT_KNOCK, shot.isSureCrit);
  if (!hasHit) return;
  if (shot.isBasic) {
    chargeFromShot(owner, mob);
  }
  if (shot.pinSeconds && mob.state !== 'dead') {
    holdMob(mob, shot.pinSeconds, 'pin');
  }
}

function hitPlayersInPath(world: World, shot: Shot) {
  for (const player of world.players) {
    const { x, y } = player.motion;
    if (
      shot.life <= 0 ||
      shot.hitIds.includes(player.playerId) ||
      (shot.source && !player.isMobActive(shot.source, true)) ||
      Math.abs(x - shot.x) >= 6 + shot.radius ||
      shot.y <= y - PHYSICS.bodyHeight - shot.radius ||
      shot.y >= y + shot.radius - 2 ||
      player.invulnerableTimer > 0 ||
      player.deadTimer > 0
    ) {
      continue;
    }
    shot.hitIds.push(player.playerId);
    strikePlayer(player, shot, shot.accuracy);
    if (!shot.piercing) {
      shot.life = 0;
    }
  }
}

/** Giáng một viên đạn hoặc một vùng nguy hiểm lên người chơi, trúng thì có thể bị chậm chân. */
function strikePlayer(player: Game, from: Shot | Hazard, accuracy: number, power = 1) {
  const amount = (from.hpFraction ? player.stats.hp * from.hpFraction : from.damage) * power;
  if (hurtPlayer(player, amount, !!from.hpFraction, from.level, accuracy) && from.slowTime) {
    slowPlayer(player, from.slowTime);
  }
}

function explode(world: World, shot: Shot) {
  world.emit({ type: 'effect', effect: 'boom', x: shot.x, y: shot.y, radius: EXPLOSION_RADIUS });
  const { owner } = shot;
  if (!owner || world.replica) return;
  for (const mob of world.mobs) {
    if (
      owner.isMobActive(mob) &&
      Math.abs(mob.body.x - shot.x) < EXPLOSION_RADIUS + mob.body.w / 2 &&
      Math.abs(mob.body.y - mob.body.h / 2 - shot.y) < 48
    ) {
      hitMob(owner, mob, shot.damageMultiplier, 40);
      inflictWound(mob, 'burn', owner, { seconds: 3, damageMultiplier: 0.14 });
    }
  }
}

export function tickHazards(world: World, dt: number) {
  for (const hazard of world.hazards) {
    hazard.timer -= dt;
    if (hazard.timer > 0 || hazard.done) continue;
    const sinceLanding = -hazard.timer;
    if (sinceLanding >= hazard.strikeCount * LINGER_INTERVAL) {
      strikeArea(world, hazard);
      hazard.strikeCount++;
    }
    hazard.done = sinceLanding >= hazard.linger;
  }
  if (world.hazards.length) {
    world.hazards = world.hazards.filter(({ timer, linger }) => timer > -0.3 - linger);
  }
}

function strikeArea(world: World, hazard: Hazard) {
  const { kind, look, x, y, w, source, strikeCount } = hazard;
  const height = strikeCount ? hazardHeight(hazard) : hazard.h;
  if (!strikeCount) {
    world.emit({ type: 'effect', effect: kind, x, y, radius: w / 2, ...look });
  }
  if (!hazard.damage && !hazard.hpFraction) return;
  for (const player of world.players) {
    const { motion } = player;
    const isInside =
      Math.abs(motion.x - x) < w / 2 + 3 && motion.y > y - height && motion.y - PHYSICS.bodyHeight < y + 2;
    if (isInside && (!source || player.isMobActive(source, true))) {
      strikePlayer(player, hazard, ALWAYS_HIT, strikeCount ? hazard.lingerPower : 1);
      if (kind === 'bolt') {
        knockOffSword(player);
      }
    }
  }
}
