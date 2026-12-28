import { isWithin } from '../../world/terrain';
import { fireShot, hitMob, mobsAround, mobsInFront } from '../combat';
import type { Game } from '../game';
import { targetMob } from '../targeting';
import { dash, raiseGuard, repeat } from './cast-kit';
import type { SkillBook } from './cast-kit';

export const KIEM_TU_SKILLS: SkillBook = {
  targeted: {},
  free: {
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
    ho_the: raiseGuard,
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
