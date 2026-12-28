import { groundYBelow } from '../../world/terrain';
import { fireShot, hitMob, mobsAround } from '../combat';
import type { Game } from '../game';
import { dash, nearestMobs, repeat } from './cast-kit';
import type { SkillBook, TargetedCast } from './cast-kit';

/** Ba mũi tên tự đuổi, chia nhau mấy con gần nhất, bắt đầu từ con đang ngắm. */
function shootSeekers(player: Game, range: number, damageMultiplier: number, delay: number, firstTargetId = 0) {
  repeat(player, 3, delay, 0.08, i => {
    const others = nearestMobs(player, range, 3).filter(mob => mob.id !== firstTargetId);
    const targetId =
      i === 0 && firstTargetId ? firstTargetId : (others[i % Math.max(1, others.length)]?.id ?? firstTargetId);
    fireShot(player, {
      kind: 'seeker',
      speed: 330,
      life: 1,
      radius: 7,
      damageMultiplier,
      targetId,
      height: 13 + i * 6,
    });
  });
}

/** Một mũi tên lớn bay thẳng về phía mục tiêu, xuyên qua mọi con trên đường. */
function shootThrough(
  { player, skill, damageMultiplier, target }: TargetedCast,
  arrow: { kind: 'pierce' | 'sun'; speed: number; radius: number; isSureCrit?: boolean },
) {
  fireShot(player, {
    ...arrow,
    life: skill.range / arrow.speed,
    damageMultiplier,
    targetId: 0,
    piercing: true,
    aimAt: target,
  });
}

const STAR_ARROWS = 9;

export const CUNG_TU_SKILLS: SkillBook = {
  free: {
    truy_hon: ({ player, skill, damageMultiplier, target }) =>
      shootSeekers(player, skill.range, damageMultiplier, 0.12, target?.id),
    hoi_yen(cast) {
      const { player, skill, damageMultiplier, target } = cast;
      dash(cast, 0.04, 0.2);
      shootSeekers(player, skill.range, damageMultiplier, 0.1, target?.id);
    },
  },
  targeted: {
    dinh_than({ player, damageMultiplier, target }) {
      player.schedule(0.14, () =>
        fireShot(player, {
          kind: 'pin',
          speed: 420,
          life: 0.8,
          radius: 7,
          damageMultiplier,
          targetId: target.id,
          pinSeconds: 2.5,
          aimAt: target,
        }),
      );
    },
    xuyen_van(cast) {
      cast.player.schedule(0.16, () => shootThrough(cast, { kind: 'pierce', speed: 540, radius: 12 }));
    },
    lac_tinh({ player, damageMultiplier, target }) {
      const { world } = player;
      const { x } = target.body;
      const y = groundYBelow(world, x, target.body.y);
      const radius = 66;
      repeat(player, 7, 0.4, 0.2, () => {
        world.emit({ type: 'effect', effect: 'arrows', x, y, radius });
        for (const mob of mobsAround(player, x, y, radius)) {
          hitMob(player, mob, damageMultiplier, 0);
          if (!mob.def.boss) {
            mob.slowTimer = Math.max(mob.slowTimer, 1.2);
          }
        }
      });
    },
    /** Chín mũi nối đuôi vào một con; nó ngã giữa chừng thì mấy mũi còn lại tìm con gần nhất. */
    cuu_tinh({ player, skill, damageMultiplier, target }) {
      player.castTimer = 0.95;
      repeat(player, STAR_ARROWS, 0.15, 0.09, i => {
        const isLast = i === STAR_ARROWS - 1;
        const prey = target.state === 'dead' ? nearestMobs(player, skill.range, 1)[0] : target;
        fireShot(player, {
          kind: 'star',
          speed: 440,
          life: 0.9,
          radius: isLast ? 12 : 8,
          damageMultiplier: damageMultiplier * (isLast ? 2 : 1),
          targetId: prey?.id ?? 0,
          height: 13 + (i % 3) * 5,
        });
      });
    },
    /** Giương cung đứng yên một nhịp rồi mới bắn. */
    xa_nhat(cast) {
      cast.player.castTimer = 0.8;
      cast.player.schedule(0.7, () => shootThrough(cast, { kind: 'sun', speed: 620, radius: 18, isSureCrit: true }));
    },
  },
};
