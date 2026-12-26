/** Chiêu thức chủ động của hai phái. Con số sát thương, tầm đánh, linh lực nằm ở content/classes.ts. */
import { ACTIVE_SKILL_COUNT } from '../content/classes';
import type { SkillDef } from '../content/classes';
import { isFlying } from '../world/entities';
import type { Mob } from '../world/entities';
import { ignite } from '../world/projectiles';
import { canFit, groundYBelow, hasFloorAt, isWithin } from '../world/terrain';
import { COMBAT_TIME, fireShot, hitMob, mobsAround, mobsInFront, rootMob } from './combat';
import type { Game } from './game';
import { targetMob } from './targeting';

/** Một lần tung chiêu. */
interface Cast {
  player: Game;
  skill: SkillDef;
  damageMultiplier: number;
  /** Mục tiêu trong tầm, nếu có. */
  target?: Mob;
}
/** Chiêu phải có mục tiêu mới tung được. */
type TargetedCast = Cast & { target: Mob };

export function skillDamage(player: Game, index: number): number {
  const skill = player.classDef.skills[index];
  return skill.damage + skill.damagePerLevel * (Math.max(1, player.character.skills[index]) - 1);
}

export function castSkill(player: Game, index: number) {
  const { character, motion } = player;
  const skill: SkillDef | undefined = player.classDef.skills[index];
  if (!skill || index >= ACTIVE_SKILL_COUNT || player.skillCooldowns[index] > 0 || player.castTimer > 0) return;
  if (!character.skills[index]) {
    const text =
      character.level < skill.level ? `${skill.name} mở ở cấp ${skill.level}` : `Chưa lĩnh ngộ ${skill.name}`;
    return player.emit({ type: 'warn', text });
  }
  if (character.mp < skill.mp) return player.emit({ type: 'warn', text: 'Không đủ linh lực' });
  const chosen = targetMob(player);
  const target = chosen && isWithin(chosen.body, motion, skill.range + chosen.body.w, 90) ? chosen : undefined;
  const targeted = TARGETED_SKILLS[skill.id];
  if (targeted && !target) return player.emit({ type: 'warn', text: 'Cần có mục tiêu trong tầm' });
  if (target && !player.inputResolved) {
    motion.face = target.body.x >= motion.x ? 1 : -1;
  }
  character.mp -= skill.mp;
  player.skillCooldowns[index] = skill.cooldown;
  player.castTimer = 0.28;
  player.combatTimer = COMBAT_TIME;
  player.emit({ type: 'cast', skill: index });
  const cast: Cast = { player, skill, damageMultiplier: skillDamage(player, index), target };
  if (targeted && target) {
    targeted({ ...cast, target });
  } else {
    FREE_SKILLS[skill.id]?.(cast);
  }
}

/** Lặp lại một việc nhiều lần, cách đều nhau, bắt đầu sau `delay` giây. */
function repeat(player: Game, times: number, delay: number, interval: number, action: (index: number) => void) {
  for (let i = 0; i < times; i++) {
    player.schedule(delay + i * interval, () => action(i));
  }
}
/** Lướt đi và không trúng đòn trong lúc lướt, cộng thêm một chút. */
function dash(player: Game, seconds: number, extraCast: number, extraInvulnerable: number) {
  player.motion.dashTimer = seconds;
  player.castTimer = seconds + extraCast;
  player.invulnerableTimer = Math.max(player.invulnerableTimer, seconds + extraInvulnerable);
}

const FREE_SKILLS: Partial<Record<string, (cast: Cast) => void>> = {
  // ---------- Kiếm Tu ----------
  kiem_khi({ player, skill, damageMultiplier }) {
    const speed = 300;
    player.schedule(0.1, () =>
      fireShot(player, {
        kind: 'slash',
        speed,
        life: skill.range / speed,
        radius: 15,
        damageMultiplier,
        targetId: 0,
        piercing: true,
      }),
    );
  },
  ho_the({ player }) {
    player.shieldTimer = 8;
    player.shieldTickTimer = 0;
  },
  van_kiem({ player, skill, damageMultiplier }) {
    const { motion, world } = player;
    repeat(player, 5, 0.15, 0.14, () => {
      world.emit({ type: 'effect', effect: 'swords', x: motion.x + motion.face * 62, y: motion.y, radius: 60 });
      for (const mob of mobsInFront(player, skill.range, 60)) {
        hitMob(player, mob, damageMultiplier, 10);
      }
    });
  },
  /** Lướt xuyên qua, mỗi con chỉ trúng một lần. */
  truy_anh({ player, skill, damageMultiplier }) {
    const { motion } = player;
    const seconds = skill.dashTime!;
    const hitIds = new Set<number>();
    dash(player, seconds, 0.06, 0.16);
    for (let i = 0; i <= 6; i++) {
      player.schedule((i * seconds) / 6, () => {
        for (const mob of mobsAround(player, motion.x, motion.y, 24)) {
          if (!hitIds.has(mob.id)) {
            hitIds.add(mob.id);
            hitMob(player, mob, damageMultiplier, 0);
          }
        }
      });
    }
  },
  /** Sáu thanh kiếm, chia nhau tìm ba mục tiêu gần nhất. */
  ngu_kiem({ player, skill, damageMultiplier }) {
    const { motion } = player;
    repeat(player, 6, 0.16, 0.09, i => {
      const nearest = player.mobs
        .filter(
          mob => player.isMobActive(mob) && isWithin(mob.body, motion, skill.range, 130) && mob.def.ai !== 'dummy',
        )
        .sort((a, b) => Math.abs(a.body.x - motion.x) - Math.abs(b.body.x - motion.x))
        .slice(0, 3);
      const target = nearest.length ? nearest[i % nearest.length] : targetMob(player);
      fireShot(player, {
        kind: 'lance',
        speed: 340,
        life: 1,
        radius: 7,
        damageMultiplier,
        targetId: target?.id ?? 0,
        forward: -10 + (i % 3) * 9,
        height: 30 + (i % 2) * 12,
      });
    });
  },
  /** Vòng kiếm quanh chỗ đứng: quái trong đó bị chém và chậm lại, mình đứng trong thì hồi máu. */
  kiem_vuc({ player, skill, damageMultiplier }) {
    const { x, y } = player.motion;
    player.world.emit({ type: 'effect', effect: 'domain', x, y, radius: skill.range });
    for (let pulse = 1; pulse <= 10; pulse++) {
      player.schedule(pulse * 0.6, () => {
        for (const mob of mobsAround(player, x, y, skill.range)) {
          hitMob(player, mob, damageMultiplier, 0);
          if (!mob.def.boss) {
            mob.slowTimer = Math.max(mob.slowTimer, 0.9);
          }
        }
        if (isWithin(player.motion, { x, y }, skill.range, 70)) {
          healInDomain(player, pulse % 3 === 0);
        }
      });
    }
  },

  // ---------- Pháp Tu ----------
  hoa_cau({ player, damageMultiplier, target }) {
    const targetId = target?.id ?? 0;
    player.schedule(0.12, () =>
      fireShot(player, { kind: 'fire', speed: 260, life: 0.75, radius: 8, damageMultiplier, targetId }),
    );
  },
  /** Lốc xoáy đi thẳng về trước, cuốn quái nhỏ theo. */
  long_quyen({ player, damageMultiplier }) {
    const { x, y, face } = player.motion;
    player.world.emit({ type: 'effect', effect: 'tornado', x, y, radius: face });
    repeat(player, 6, 0.2, 0.25, i => {
      const centerX = x + face * (26 + (130 * i) / 5);
      for (const mob of mobsAround(player, centerX, y, 46)) {
        hitMob(player, mob, damageMultiplier, 0);
        dragTo(player, mob, centerX + face * 14);
      }
    });
  },
  /** Thoắt đi, để lại một vùng sét trói chân ở chỗ cũ và hồi lại chút linh lực. */
  thuan_di({ player, skill, damageMultiplier }) {
    const { character, world } = player;
    const { x, y, face } = player.motion;
    dash(player, skill.dashTime!, 0, 0.25);
    world.emit({ type: 'effect', effect: 'blink', x, y, radius: face });
    player.schedule(0.24, () => {
      world.emit({ type: 'effect', effect: 'field', x, y, radius: 60 });
      for (const mob of mobsAround(player, x, y, 60)) {
        hitMob(player, mob, damageMultiplier, 0);
        rootMob(player, mob, 1.4);
      }
      if (!world.replica) {
        character.mp = Math.min(player.stats.mp, character.mp + player.stats.mp * 0.07);
      }
    });
  },
};

const TARGETED_SKILLS: Partial<Record<string, (cast: TargetedCast) => void>> = {
  /** Băng trùm xuống chỗ mục tiêu, trói chân rồi làm chậm. */
  bang_phuoc({ player, damageMultiplier, target }) {
    const { x, y } = target.body;
    player.schedule(0.18, () => {
      player.world.emit({ type: 'effect', effect: 'ice', x, y, radius: 62 });
      for (const mob of mobsAround(player, x, y, 62)) {
        hitMob(player, mob, damageMultiplier, 0);
        rootMob(player, mob, 2);
        mob.slowTimer = 4;
      }
    });
  },
  /** Năm tia sét đuổi theo mục tiêu; mục tiêu ngã thì đánh tiếp vào chỗ cuối cùng. */
  loi_tran({ player, damageMultiplier, target }) {
    const { id } = target;
    let { x, y } = target.body;
    repeat(player, 5, 0.15, 0.28, () => {
      const alive = player.mobs.find(mob => mob.id === id && player.isMobActive(mob));
      if (alive) {
        ({ x, y } = alive.body);
      }
      const boltX = x + player.rng.range(-20, 20);
      player.world.emit({ type: 'effect', effect: 'thunder', x: boltX, y, radius: 46 });
      for (const mob of mobsAround(player, x, y, 60)) {
        hitMob(player, mob, damageMultiplier, 0);
      }
    });
  },
  /** Thiên thạch: báo trước gần một giây rồi rơi, con bị nhắm trúng nặng nhất, tất cả đều bốc cháy. */
  thien_hoa({ player, damageMultiplier, target }) {
    const { world } = player;
    const { x } = target.body;
    const y = groundYBelow(world, x, target.body.y);
    const radius = 88;
    world.emit({ type: 'effect', effect: 'meteor', x, y, radius });
    player.schedule(0.95, () => {
      world.emit({ type: 'effect', effect: 'impact', x, y, radius });
      for (const mob of mobsAround(player, x, y, radius)) {
        hitMob(player, mob, mob.id === target.id ? damageMultiplier : damageMultiplier * 0.8, 0);
        if (mob.state !== 'dead') {
          ignite(world, mob, player, 5, 0.2);
        }
      }
    });
  },
};

function healInDomain(player: Game, announce: boolean) {
  if (player.deadTimer > 0 || player.world.replica) return;
  const { character, stats } = player;
  const amount = Math.min(stats.hp - character.hp, Math.round(stats.hp * 0.014));
  if (amount <= 0) return;
  character.hp += amount;
  if (announce) {
    player.emit({ type: 'heal', amount: amount * 3 }); // gộp ba nhịp thành một con số
  }
}

/** Kéo một con quái về phía x nếu chỗ đó đứng được; đang vận đòn thì hỏng đòn. */
function dragTo(player: Game, mob: Mob, x: number) {
  if (mob.def.boss || mob.rank === 2 || mob.def.ai === 'dummy' || mob.state === 'dead') return;
  const { world } = player;
  const toX = mob.body.x + Math.max(-34, Math.min(34, x - mob.body.x));
  if ((isFlying(mob) || hasFloorAt(world, toX, mob.homeY)) && canFit(world, mob, toX, mob.body.y)) {
    mob.body.x = toX;
    if (mob.state === 'wind') {
      mob.state = 'chase';
    }
  }
}
