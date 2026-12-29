import { canLearn, nearestPotionSeller, npcInfo } from '@ctl/shared';
import type { Character, Game, Mob } from '@ctl/shared';
import { h } from '../dom';
import { setText } from './live-dom';

const LOW_HEALTH_RATIO = 0.3;

/** Viền đỏ quanh màn hình khi sắp cạn sinh lực. */
export class LowHealthGlow {
  readonly element = h('div.low-health-glow');
  update({ character, stats, deadTimer }: Game) {
    this.element.classList.toggle('on', character.hp < stats.hp * LOW_HEALTH_RATIO && deadTimer <= 0);
  }
}

/** Màn trọng thương: đếm ngược tới lúc tỉnh lại, kèm một lời khuyên. */
export class DefeatScreen {
  private countdown = h('b');
  private hintLine = h('span');
  readonly element = h('div.defeat-screen', {}, this.countdown, this.hintLine);
  private hint = '';

  chooseHint(game: Game) {
    this.hint = defeatHint(game);
  }

  update({ deadTimer }: Game) {
    this.element.classList.toggle('on', deadTimer > 0);
    if (deadTimer > 0) {
      setText(this.countdown, `Trọng thương. Tỉnh lại sau ${Math.ceil(deadTimer)}`);
      setText(this.hintLine, this.hint);
    }
  }
}

/** Nhắc đúng một điều đáng làm nhất: thiếu đan, còn điểm chưa dùng, đồ yếu, hay mẹo với chính con vừa hạ mình. */
function defeatHint(game: Game): string {
  const { character, motion } = game;
  const { quest, hpPotions, attributePoints, skills } = character;
  if (quest.index > 2 && !hpPotions) {
    const { name } = npcInfo(nearestPotionSeller(character), character.classId);
    return `Hết Hồi Xuân Đan rồi. Về chỗ ${name} mua thêm hãy đánh tiếp`;
  }
  if (attributePoints > 4 || skills.some((_, index) => canLearn(character, index))) {
    return 'Còn điểm chưa dùng, mở bảng Nhân vật và Kỹ năng xem lại';
  }
  const distanceTo = (mob: Mob) => Math.abs(mob.body.x - motion.x);
  const attacker = game.mobs
    .filter(mob => mob.aggressive && game.isMobActive(mob))
    .sort((a, b) => b.rank - a.rank || distanceTo(a) - distanceTo(b))[0];
  if (attacker && (attacker.rank === 2 || attacker.def.boss) && hasWeakEquipment(character)) {
    return 'Đồ còn yếu. Cường hóa cả bộ lên +4 sẽ dễ thở hơn nhiều';
  }
  return attacker?.def.hint ?? '';
}

function hasWeakEquipment({ quest, equipment }: Character) {
  const weakCount = Object.values(equipment).filter(item => item && item.enhanceLevel < 4).length;
  return quest.index > 6 && weakCount > 3;
}
