import { tauntMob, holdMob } from '../../world/control';
import { fireShot, hitMob, mobsAround, mobsInFront } from '../combat';
import { assumeForm, dash, dragTo, raiseGuard, repeat, strikeWhileDashing } from './cast-kit';
import type { SkillBook } from './cast-kit';

/** Bật lên bấy nhiêu giây thì rìu chạm đất. */
const LEAP_SECONDS = 0.4;
/** Mất sạch máu thì nhát bổ cuối đau thêm bấy nhiêu phần. */
const RAGE_BONUS = 0.8;

export const THE_TU_SKILLS: SkillBook = {
  targeted: {},
  free: {
    /** Vết nứt chạy sát đất: xuyên mọi con đứng trên đất, không với tới con đang bay. */
    khai_son({ player, skill, damageMultiplier }) {
      const speed = 260;
      player.schedule(0.2, () =>
        fireShot(player, {
          kind: 'crack',
          speed,
          life: skill.range / speed,
          radius: 13,
          height: 8,
          damageMultiplier,
          targetId: 0,
          piercing: true,
          hugsGround: true,
        }),
      );
    },
    huyen_thiet: raiseGuard,
    chan_dia({ player, skill, damageMultiplier }) {
      const { world } = player;
      player.castTimer = LEAP_SECONDS + 0.1;
      player.schedule(LEAP_SECONDS, () => {
        const { x, y } = player.motion;
        world.emit({ type: 'effect', effect: 'quake', x, y, radius: skill.range + 20 });
        for (const mob of mobsAround(player, x, y, skill.range)) {
          hitMob(player, mob, damageMultiplier, 0);
          holdMob(mob, 1.4, 'stun');
        }
      });
    },
    /** Cuốn quái theo mũi rìu, tới nơi thì cả đám choáng. */
    man_nguu(cast) {
      const { player, skill, damageMultiplier } = cast;
      dash(cast, 0.06, 0.16);
      strikeWhileDashing(cast, (mob, isFirstTouch) => {
        if (isFirstTouch) {
          hitMob(player, mob, damageMultiplier, 0);
        }
        dragTo(player, mob, player.motion.x + player.motion.face * 22);
      });
      player.schedule(skill.dashTime! + 0.02, () => {
        const { x, y, face } = player.motion;
        for (const mob of mobsAround(player, x + face * 20, y, 40)) {
          holdMob(mob, 0.9, 'stun');
        }
      });
    },
    /** Chịu đòn thay vì né: hết giờ thì dồn hết ra ngoài. */
    kim_cuong(cast) {
      const { player, skill, damageMultiplier } = cast;
      const { seconds, undying } = skill.form!;
      assumeForm(cast);
      player.schedule(seconds, () => {
        const { x, y } = player.motion;
        const { radius, bonus } = undying!;
        const endured = Math.min(1, player.absorbedDamage / player.stats.hp);
        player.world.emit({ type: 'effect', effect: 'shatter', x, y, radius });
        for (const mob of mobsAround(player, x, y, radius)) {
          hitMob(player, mob, damageMultiplier * (1 + bonus * endured), 60);
        }
      });
    },
    toan_phong({ player, skill, damageMultiplier }) {
      repeat(player, 6, 0.12, 0.22, () => {
        const { x, y } = player.motion;
        for (const mob of mobsAround(player, x, y, skill.range)) {
          hitMob(player, mob, damageMultiplier, 0);
          dragTo(player, mob, x + Math.sign(mob.body.x - x) * 18);
          tauntMob(mob, player, 5);
        }
      });
    },
    khai_thien({ player, skill, damageMultiplier }) {
      const { character, stats, world } = player;
      const missingHp = 1 - character.hp / stats.hp;
      player.castTimer = 0.55;
      player.schedule(0.45, () => {
        const { x, y, face } = player.motion;
        world.emit({ type: 'effect', effect: 'cleave', x, y, radius: face });
        for (const mob of mobsInFront(player, skill.range, 70)) {
          hitMob(player, mob, damageMultiplier * (1 + RAGE_BONUS * missingHp), 60);
        }
      });
    },
  },
};
