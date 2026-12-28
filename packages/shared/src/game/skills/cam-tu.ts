import { holdMob } from '../../world/control';
import { groundYBelow } from '../../world/terrain';
import { fireShot, hitMob, mobsAround } from '../combat';
import type { Game } from '../game';
import { alliesAround, boostAttack, fallenAlliesAround, healByFraction, raiseAlly } from '../support';
import { dash, repeat } from './cast-kit';
import type { SkillBook } from './cast-kit';

const SLEEP_SECONDS = 5;
/** Ba vòng sóng âm của Lăng Ba cách nhau bấy nhiêu. */
const RIPPLE_SPACING = 44;
const RIPPLE_RADIUS = 46;
const SANCTUM_PULSES = 8;
const PHOENIX_FIRE_RADIUS = 110;

/** Vòng sóng âm hiện ra dưới chân rồi mới vỡ. */
function leaveRipple(player: Game, x: number, y: number, damageMultiplier: number) {
  player.world.emit({ type: 'effect', effect: 'ripple', x, y, radius: RIPPLE_RADIUS });
  player.schedule(0.2, () => {
    for (const mob of mobsAround(player, x, y, RIPPLE_RADIUS)) {
      hitMob(player, mob, damageMultiplier, 0);
    }
  });
}

export const CAM_TU_SKILLS: SkillBook = {
  free: {
    sat_am({ player, skill, damageMultiplier, target }) {
      const speed = 300;
      player.schedule(0.12, () =>
        fireShot(player, {
          kind: 'wave',
          speed,
          life: skill.range / speed,
          radius: 15,
          damageMultiplier,
          targetId: 0,
          piercing: true,
          aimAt: target,
        }),
      );
    },
    hoi_xuan({ player, skill, healing }) {
      player.schedule(0.25, () => {
        for (const ally of alliesAround(player, player.motion, skill.range)) {
          const { x, y } = ally.motion;
          const amount = healByFraction(ally, healing);
          player.world.emit({ type: 'effect', effect: 'bloom', x, y });
          if (amount) {
            ally.emit({ type: 'heal', amount });
          }
        }
      });
    },
    /** Đỡ người ngã dậy trước rồi mới hồi máu cho tất cả, nên người vừa dậy được cả hai. */
    phuong_minh({ player, skill, damageMultiplier, healing }) {
      const { world } = player;
      player.castTimer = 0.5;
      player.schedule(0.4, () => {
        const { x, y } = player.motion;
        world.emit({ type: 'effect', effect: 'phoenix', x, y, radius: PHOENIX_FIRE_RADIUS });
        for (const fallen of fallenAlliesAround(player, { x, y }, skill.range)) {
          raiseAlly(fallen, healing);
        }
        for (const ally of alliesAround(player, { x, y }, skill.range)) {
          const amount = healByFraction(ally, healing);
          world.emit({ type: 'effect', effect: 'bloom', x: ally.motion.x, y: ally.motion.y });
          if (amount) {
            ally.emit({ type: 'heal', amount });
          }
        }
        for (const mob of mobsAround(player, x, y, PHOENIX_FIRE_RADIUS)) {
          hitMob(player, mob, damageMultiplier, 0);
        }
      });
    },
    /** Lướt để lại ba vòng sóng dọc đường; hồi âm thì sóng dội lại từ chỗ đang đứng về phía sau. */
    lang_ba(cast) {
      const { player, skill, damageMultiplier, isEcho } = cast;
      if (isEcho) {
        const { x, y, face } = player.motion;
        repeat(player, 3, 0, 0.1, i => leaveRipple(player, x - face * i * RIPPLE_SPACING, y, damageMultiplier));
        return;
      }
      dash(cast, 0.04, 0.2);
      repeat(player, 3, 0, skill.dashTime! / 2, () =>
        leaveRipple(player, player.motion.x, player.motion.y, damageMultiplier),
      );
    },
    /** Đứng trong vùng thì hồi máu và mạnh tay hơn, ra khỏi vùng thì thôi. */
    cuu_tieu({ player, skill, damageMultiplier, healing, attackBoost }) {
      const { world } = player;
      const { x, y } = player.motion;
      world.emit({ type: 'effect', effect: 'sanctum', x, y, radius: skill.range });
      repeat(player, SANCTUM_PULSES, 0.3, 1, pulse => {
        for (const mob of mobsAround(player, x, y, skill.range)) {
          hitMob(player, mob, damageMultiplier, 0);
        }
        for (const ally of alliesAround(player, { x, y }, skill.range)) {
          boostAttack(ally, attackBoost, 1.4);
          const amount = healByFraction(ally, healing);
          if (amount && pulse % 2) {
            ally.emit({ type: 'heal', amount: amount * 2 }); // gộp hai nhịp thành một con số
          }
        }
      });
    },
  },
  targeted: {
    that_huyen({ player, damageMultiplier, target }) {
      const { x, y } = target.body;
      const radius = 66;
      player.schedule(0.16, () => player.world.emit({ type: 'effect', effect: 'strings', x, y, radius }));
      repeat(player, 7, 0.22, 0.11, () => {
        for (const mob of mobsAround(player, x, y, radius)) {
          hitMob(player, mob, damageMultiplier, 0);
        }
      });
    },
    tran_hon({ player, damageMultiplier, target }) {
      const { x } = target.body;
      const y = groundYBelow(player.world, x, target.body.y);
      const radius = 78;
      player.schedule(0.25, () => {
        player.world.emit({ type: 'effect', effect: 'lull', x, y, radius });
        for (const mob of mobsAround(player, x, target.body.y, radius)) {
          hitMob(player, mob, damageMultiplier, 0);
          if (mob.state !== 'dead') {
            holdMob(mob, SLEEP_SECONDS, 'sleep');
          }
        }
      });
    },
  },
};
