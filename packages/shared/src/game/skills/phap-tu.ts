import { holdMob } from '../../world/control';
import { groundYBelow } from '../../world/terrain';
import { inflictWound } from '../../world/wounds';
import { fireShot, hitMob, mobsAround } from '../combat';
import { dash, dragTo, repeat } from './cast-kit';
import type { SkillBook } from './cast-kit';

export const PHAP_TU_SKILLS: SkillBook = {
  free: {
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
    thuan_di(cast) {
      const { player, damageMultiplier } = cast;
      const { character, world } = player;
      const { x, y, face } = player.motion;
      dash(cast, 0, 0.25);
      world.emit({ type: 'effect', effect: 'blink', x, y, radius: face });
      player.schedule(0.24, () => {
        world.emit({ type: 'effect', effect: 'field', x, y, radius: 60 });
        for (const mob of mobsAround(player, x, y, 60)) {
          hitMob(player, mob, damageMultiplier, 0);
          holdMob(mob, 1.4, 'ice');
        }
        if (!world.replica) {
          character.mp = Math.min(player.stats.mp, character.mp + player.stats.mp * 0.07);
        }
      });
    },
  },
  targeted: {
    /** Băng trùm xuống chỗ mục tiêu, trói chân rồi làm chậm. */
    bang_phuoc({ player, damageMultiplier, target }) {
      const { x, y } = target.body;
      player.schedule(0.18, () => {
        player.world.emit({ type: 'effect', effect: 'ice', x, y, radius: 62 });
        for (const mob of mobsAround(player, x, y, 62)) {
          hitMob(player, mob, damageMultiplier, 0);
          holdMob(mob, 2, 'ice');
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
            inflictWound(mob, 'burn', player, { seconds: 5, damageMultiplier: 0.2 });
          }
        }
      });
    },
  },
};
