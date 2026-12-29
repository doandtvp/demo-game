/** Một nhịp của người chơi: đi lại, ngự kiếm, uống đan, hồi sức, ra đòn. */
import { ELEMENTS } from '../content/elements';
import { allowsFlight } from '../content/maps/map-types';
import { PHYSICS, SOLID, stepMotion, TILE, tileAt } from '../core/physics';
import { basicAttack, hurtPlayer, tickForm, tickGuard } from './combat';
import type { Game } from './game';
import type { Input } from './input';
import { interact, touchProps } from './interaction';
import { castSkill } from './skills/skills';
import { applyAimAssist } from './targeting';
import { usePortal } from './travel';
import { rideWhale } from './whale';

export const FLY_MP_PER_SECOND = 5;

export const POTION_COOLDOWN = 8;

/** Ngã khỏi bản đồ thì mất bấy nhiêu phần máu và quay lại chỗ đứng chắc gần nhất. */
const FALL_DAMAGE = 0.06;

export function tickPlayer(player: Game, rawInput: Input, dt: number) {
  const { motion } = player;
  player.stillTime = isIdle(rawInput) && motion.onGround ? player.stillTime + dt : 0;
  const input = aim(player, rawInput);
  if (input.fly) {
    toggleFly(player);
  }
  move(player, input, dt);
  if (motion.flying) {
    spendFlightMp(player, dt);
  }
  rideWhale(player);
  rememberSafePlace(player);
  if (motion.y > (player.map.tiles.h + 2) * TILE) {
    returnToSafePlace(player);
    if (player.deadTimer > 0) return;
  }
  player.savePosition();
  if (input.drinkHp) {
    drinkPotion(player, 'hp');
  }
  if (input.drinkMp) {
    drinkPotion(player, 'mp');
  }
  if (!motion.flying) {
    if (input.skill >= 0) {
      castSkill(player, input.skill);
    }
    if (input.attack && player.attackCooldown <= 0 && player.castTimer <= 0) {
      basicAttack(player);
    }
  }
  tickGuard(player, dt);
  tickForm(player, dt);
  regenerate(player, dt);
  touchProps(player);
  if (input.interact) {
    interact(player);
    if (player.portalLockTimer <= 0) {
      usePortal(player);
    }
  }
}

const isIdle = ({ move, jump, down, dash, attack, skill, fly }: Input) =>
  !move && !jump && !down && !dash && !attack && !fly && skill < 0;

/** Máy khách đã chọn mục tiêu và hướng mặt sẵn thì làm đúng như vậy, còn không thì tự trợ giúp ngắm. */
function aim(player: Game, input: Input): Input {
  player.inputResolved = !!input.resolved;
  if (!input.resolved) return applyAimAssist(player, input);
  player.targetId = input.targetId;
  if (input.face) {
    player.motion.face = input.face > 0 ? 1 : -1;
  }
  return input;
}

function move(player: Game, input: Input, dt: number) {
  const { motion } = player;
  const castSlow = player.castTimer > 0 && motion.onGround ? 0.25 : 1;
  const woundSlow = player.slowTimer > 0 ? 0.6 : 1;
  const wasDashing = motion.dashTimer > 0;
  player.lastMove = {
    move: input.move * castSlow * woundSlow,
    moveY: input.moveY,
    jump: input.jump,
    down: input.down,
    dash: input.dash && !motion.flying,
  };
  const event = stepMotion(player.map.tiles, motion, player.lastMove, { doubleJump: player.character.doubleJump }, dt);
  if (event) {
    player.emit({ type: 'motion', motion: event });
  }
  if (motion.dashTimer > 0 && !wasDashing) {
    player.invulnerableTimer = Math.max(player.invulnerableTimer, PHYSICS.dashTime + 0.1);
  }
}

function spendFlightMp(player: Game, dt: number) {
  const { character, motion } = player;
  motion.y = Math.max(PHYSICS.bodyHeight + 4, motion.y);
  character.mp -= FLY_MP_PER_SECOND * dt;
  if (character.mp <= 0) {
    character.mp = 0;
    motion.flying = false;
    player.emit({ type: 'warn', text: 'Cạn linh lực, phi kiếm rơi xuống!' });
  }
}

/** Vùng bay được thì chỉ nhớ chỗ đứng yên trên đất đặc, kẻo rơi khỏi đảo lại quay về đúng mép đảo. */
function rememberSafePlace(player: Game) {
  const { motion, map } = player;
  if (!motion.onGround) return;
  const onSolid = tileAt(map.tiles, Math.floor(motion.x / TILE), Math.round(motion.y / TILE)) === SOLID;
  if (map.flyFromRealm === undefined || (onSolid && Math.abs(motion.vx) < 1)) {
    player.lastSafePlace = { x: motion.x, y: motion.y };
  }
}

function returnToSafePlace(player: Game) {
  const { motion, lastSafePlace } = player;
  motion.x = player.prevX = lastSafePlace.x;
  motion.y = player.prevY = lastSafePlace.y;
  motion.vx = motion.vy = 0;
  motion.flying = false;
  player.emit({ type: 'fall' });
  hurtPlayer(player, player.stats.hp * FALL_DAMAGE, true);
}

/** Mỗi giây hồi một nhịp: linh lực hồi cả khi đánh, máu chỉ hồi khi đã yên, trừ linh căn Mộc. */
function regenerate(player: Game, dt: number) {
  player.regenTimer += dt;
  if (player.regenTimer < 1) return;
  player.regenTimer -= 1;
  const { character, stats } = player;
  const calm = player.combatTimer <= 0;
  if (!player.motion.flying) {
    character.mp = Math.min(stats.mp, character.mp + stats.mp * (calm ? 0.05 : 0.018) + 1);
  }
  const { healPerSecond = 0 } = ELEMENTS[character.spiritRoot];
  const rest = calm && !player.tribulation ? (player.map.safe ? 0.12 : 0.028) : 0;
  character.hp = Math.min(stats.hp, character.hp + stats.hp * (rest + healPerSecond));
}

function toggleFly(player: Game) {
  const { motion, character } = player;
  const warn = (text: string) => player.emit({ type: 'warn', text });
  if (!character.canFly) return warn('Trúc Cơ mới có thể ngự kiếm');
  if (motion.flying) {
    motion.flying = false;
    motion.vy = 0;
    return;
  }
  if (player.map.flyFromRealm === undefined) return warn('Chỉ ngự kiếm được trên mây và trên biển');
  if (!allowsFlight(player.map, character)) return warn('Gió biển quá mạnh, Kim Đan mới ngự kiếm nổi');
  if (character.mp < 10) return warn('Không đủ linh lực để ngự kiếm');
  motion.flying = true;
  motion.vy = 0;
  player.advanceQuest({ type: 'fly' });
}

/** Mỗi loại đan: vị trí ô hồi chiêu, tên, và hồi bao nhiêu phần. */
const POTIONS = {
  hp: { cooldownIndex: 0, stock: 'hpPotions', name: 'Hồi Xuân Đan', restores: 0.32 },
  mp: { cooldownIndex: 1, stock: 'mpPotions', name: 'Tụ Khí Đan', restores: 0.42 },
} as const;

function drinkPotion(player: Game, stat: 'hp' | 'mp') {
  const { character } = player;
  const { cooldownIndex, stock, name, restores } = POTIONS[stat];
  const max = player.stats[stat];
  if (player.potionCooldowns[cooldownIndex] > 0 || character[stat] >= max) return;
  if (character[stock] <= 0) {
    if (!player.world.replica) {
      player.emit({ type: 'warn', text: `Hết ${name}` });
    }
    return;
  }
  player.potionCooldowns[cooldownIndex] = POTION_COOLDOWN;
  if (player.world.replica) return; // máy chủ mới là nơi trừ đan và hồi máu
  const amount = Math.round(max * restores + 20);
  character[stock]--;
  character[stat] = Math.min(max, character[stat] + amount);
  player.emit({ type: 'heal', amount, isMp: stat === 'mp' });
}
