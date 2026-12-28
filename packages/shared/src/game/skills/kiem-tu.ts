import { isWithin } from '../../world/terrain';
import { fireShot, hitMob, mobsAround, mobsInFront } from '../combat';
import type { Game } from '../game';
import { healByFraction } from '../support';
import { targetMob } from '../targeting';
import { dash, nearestMobs, raiseGuard, repeat, strikeWhileDashing } from './cast-kit';
import type { SkillBook } from './cast-kit';

const CORE_SWORD_DELAY = 0.5;
/** Thanh kiếm rơi từ trên trời xuống mất chừng này giây, nên phải hiện ra sớm hơn cú chém. */
const CORE_SWORD_FALL = 0.14;
/** Nhịp rền sau nhát chém lớn chỉ còn bấy nhiêu phần sức. */
const AFTERSHOCK_POWER = 0.4;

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
    truy_anh(cast) {
      dash(cast, 0.06, 0.16);
      strikeWhileDashing(cast, (mob, isFirstTouch) => {
        if (isFirstTouch) {
          hitMob(cast.player, mob, cast.damageMultiplier, 0);
        }
      });
    },
    /** Sáu thanh kiếm, chia nhau tìm ba mục tiêu gần nhất. */
    ngu_kiem({ player, skill, damageMultiplier }) {
      repeat(player, 6, 0.16, 0.09, i => {
        const nearest = nearestMobs(player, skill.range, 3);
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
    /** Giơ tay một nhịp cho kim đan hóa kiếm rồi mới giáng xuống; con trúng còn bị kiếm khí rền thêm một nhịp. */
    kiem_dan({ player, skill, damageMultiplier }) {
      player.castTimer = CORE_SWORD_DELAY + 0.1;
      player.schedule(CORE_SWORD_DELAY - CORE_SWORD_FALL, () => {
        const { x, y, face } = player.motion;
        player.world.emit({ type: 'effect', effect: 'coreSword', x: x + face * 66, y, radius: face });
      });
      player.schedule(CORE_SWORD_DELAY, () => {
        for (const mob of mobsInFront(player, skill.range, 110)) {
          hitMob(player, mob, damageMultiplier, 0);
          player.schedule(0.25, () => hitMob(player, mob, damageMultiplier * AFTERSHOCK_POWER, 0));
        }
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
  const amount = healByFraction(player, 0.014);
  if (amount && announce) {
    player.emit({ type: 'heal', amount: amount * 3 }); // gộp ba nhịp thành một con số
  }
}
