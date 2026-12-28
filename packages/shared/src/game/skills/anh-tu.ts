import { PHYSICS } from '../../core/physics';
import { holdMob } from '../../world/control';
import { isFlying, isTooHeavy } from '../../world/entities';
import type { Mob } from '../../world/entities';
import { hitMob, mobsAround, mobsInFront } from '../combat';
import type { Game } from '../game';
import { placeBehind } from '../stealth';
import { assumeForm, dragTo, moveCaster, raiseGuard, repeat } from './cast-kit';
import type { SkillBook } from './cast-kit';

/** Lưỡi móc bay bấy nhiêu giây thì trúng. */
const HOOK_SECONDS = 0.14;
/** Giật về tới cách mình bấy nhiêu, rồi quái loạng choạng bấy nhiêu giây. */
const HOOKED_GAP = 22;
const HOOKED_SECONDS = 1;
/** Kéo quá khỏi ổ thì con quái bỏ đánh mà quay về, nên chỉ giật xa ổ nhất bấy nhiêu. */
const MAX_NEST_DRIFT = 80;
const STARTLED_SECONDS = 1;
const CHAINED_SECONDS = 3;
/** Kẻ địch cạn máu thì nhát gặt đau thêm bấy nhiêu phần. */
const REAP_BONUS = 1.2;

/** Giật dần con quái về sát người, con bay thì kéo cả xuống thấp. */
function reelIn(player: Game, mob: Mob) {
  const { x, y } = player.motion;
  const side = Math.sign(mob.body.x - x) || player.motion.face;
  holdMob(mob, HOOKED_SECONDS, 'stun');
  repeat(player, 6, 0, 0.03, () => {
    const wantedX = x + side * HOOKED_GAP;
    const low = mob.leashed ? mob.minX - MAX_NEST_DRIFT : wantedX;
    const high = mob.leashed ? mob.maxX + MAX_NEST_DRIFT : wantedX;
    dragTo(player, mob, Math.max(low, Math.min(high, wantedX)));
    if (isFlying(mob)) {
      mob.body.y += Math.max(0, Math.min(14, y - 12 - mob.body.y));
    }
    mob.face = side > 0 ? 1 : -1;
  });
}

/** Bám xích lao vòng ra sau lưng con quái; sau lưng nó không có chỗ đứng thì dừng trước mặt. */
function pullSelfTo(player: Game, mob: Mob) {
  const { motion } = player;
  const { x, w } = mob.body;
  const back = placeBehind(player, mob);
  const isLevel = back && Math.abs(back.y - motion.y) < 4;
  const landingX = isLevel ? back.x : x - Math.sign(x - motion.x) * (w / 2 + HOOKED_GAP);
  const seconds = Math.abs(landingX - motion.x) / PHYSICS.dash;
  const isAhead = Math.sign(landingX - motion.x) === motion.face;
  moveCaster(player, { dashTimer: seconds, dashDirection: isAhead ? 1 : -1 });
  player.castTimer = Math.max(player.castTimer, seconds + 0.04);
  player.invulnerableTimer = Math.max(player.invulnerableTimer, seconds + 0.12);
  player.schedule(seconds + 0.02, () => moveCaster(player, { dashTimer: 0, face: mob.body.x >= motion.x ? 1 : -1 }));
}

export const ANH_TU_SKILLS: SkillBook = {
  free: {
    don_anh: raiseGuard,
    bach_quy: assumeForm,
    nguyet_nha({ player, skill, damageMultiplier }) {
      repeat(player, 5, 0.1, 0.13, () => {
        for (const mob of mobsAround(player, player.motion.x, player.motion.y, skill.range)) {
          hitMob(player, mob, damageMultiplier, 0);
        }
      });
    },
    vo_thuong({ player, skill, damageMultiplier }) {
      player.castTimer = 0.5;
      player.schedule(0.4, () => {
        const { x, y, face } = player.motion;
        player.world.emit({ type: 'effect', effect: 'reap', x, y, radius: face });
        for (const mob of mobsInFront(player, skill.range, 70)) {
          const missingHp = 1 - mob.hp / mob.stats.hp;
          hitMob(player, mob, damageMultiplier * (1 + REAP_BONUS * missingHp), 0);
        }
      });
    },
  },
  targeted: {
    cau_hon({ player, damageMultiplier, target }) {
      const { motion, world } = player;
      const { x, y } = target.body;
      const from = { x: Math.round(motion.x), y: Math.round(motion.y) };
      world.emit({ type: 'effect', effect: 'hook', x, y: y - target.body.h / 2, from });
      if (isTooHeavy(target)) {
        pullSelfTo(player, target);
      }
      player.schedule(HOOK_SECONDS, () => {
        const isHit = hitMob(player, target, damageMultiplier, 0);
        if (isHit && target.state !== 'dead' && !isTooHeavy(target)) {
          reelIn(player, target);
        }
      });
    },
    /** Con quái sững lại ngay lúc mình biến mất nên không kịp quay theo. */
    di_hinh({ player, damageMultiplier, target }) {
      const { motion, world } = player;
      const from = { x: Math.round(motion.x), y: Math.round(motion.y) };
      const place = placeBehind(player, target);
      holdMob(target, STARTLED_SECONDS, 'stun');
      player.invulnerableTimer = Math.max(player.invulnerableTimer, 0.4);
      if (place) {
        const face = target.body.x >= place.x ? 1 : -1;
        moveCaster(player, { ...place, vx: 0, vy: 0, face, dashTimer: 0 });
      }
      world.emit({ type: 'effect', effect: 'shadeStep', x: motion.x, y: motion.y, from });
      player.schedule(0.14, () => hitMob(player, target, damageMultiplier, 0));
    },
    toa_hon({ player, damageMultiplier, target }) {
      const { x, y } = target.body;
      const radius = 84;
      player.schedule(0.22, () => {
        player.world.emit({ type: 'effect', effect: 'chains', x, y, radius });
        for (const mob of mobsAround(player, x, y, radius)) {
          hitMob(player, mob, damageMultiplier, 0);
          if (mob.state !== 'dead') {
            holdMob(mob, CHAINED_SECONDS, 'chain');
          }
        }
      });
    },
  },
};
