import { allowsFlight, CLASSES, CORE_SKILL_SLOT, PHYSICS, POTION_COOLDOWN } from '@ctl/shared';
import type { Character, ClassId, Game } from '@ctl/shared';
import { miscIcon } from '../../art/icons/misc-icon';
import { skillIcon } from '../../art/icons/skill-icon';
import { isTouch, skillKey } from '../../input/controls';
import type { ControlKey } from '../../input/controls';
import { h } from '../dom';
import type { Ui } from '../ui';
import { ActionSlot } from './action-slot';
import { setVisible } from './live-dom';

/** Hàng trên là ba chiêu mở sau, hàng dưới là ba chiêu đầu, theo đúng chỗ các phím 789 và UIO; thần thông đứng riêng một cột. */
const SKILL_ORDER = [3, 4, 5, 0, 1, 2, CORE_SKILL_SLOT];
const SKILL_HOTKEYS: Record<number, string> = {
  0: 'U',
  1: 'I',
  2: 'O',
  3: '7',
  4: '8',
  5: '9',
  [CORE_SKILL_SLOT]: '0',
};
/** Tới chiêu này thì thanh hành động có thêm hàng thứ hai. */
const FIRST_ADVANCED_SKILL = 3;

/** Thanh nút ở đáy màn hình: đan dược, chiêu, thân pháp, ngự kiếm, đánh thường, treo máy. */
export class ActionBar {
  readonly element: HTMLElement;
  private hpPotion: ActionSlot;
  private mpPotion: ActionSlot;
  private skills: Map<number, ActionSlot>;
  private dash: ActionSlot;
  private fly: ActionSlot;
  private classId: ClassId | null = null;

  constructor(ui: Ui, farmButton: HTMLElement) {
    const slot = (key: ControlKey, icon: string, hotkey: string, name: string, variant = '') =>
      new ActionSlot(ui, { key, icon, hotkey, name, variant });
    this.hpPotion = slot('drinkHp', miscIcon('hp'), 'Q', 'Hồi Xuân Đan', '.potion-slot');
    this.mpPotion = slot('drinkMp', miscIcon('mp'), 'R', 'Tụ Khí Đan', '.potion-slot');
    this.skills = new Map(
      SKILL_ORDER.map(index => {
        const variant = '.skill-slot' + (index === CORE_SKILL_SLOT ? '.core-slot' : '');
        return [index, slot(skillKey(index), skillIcon('kiem', index), SKILL_HOTKEYS[index], 'Kỹ năng', variant)];
      }),
    );
    this.dash = slot('dash', miscIcon('dash'), 'L', 'Thân Pháp');
    this.fly = slot('fly', miscIcon('fly'), 'F', 'Ngự kiếm');
    this.element = h(
      'div.action-bar' + (isTouch ? '.touch' : ''),
      {},
      this.hpPotion.element,
      this.mpPotion.element,
      h('div.skill-slots', {}, ...[...this.skills.values()].map(({ element }) => element)),
      this.dash.element,
      this.fly.element,
      slot('attack', miscIcon('attack'), 'J', 'Đánh', '.attack-slot').element,
      farmButton,
      isTouch ? slot('jump', miscIcon('jump'), '', 'Nhảy', '.jump-slot').element : null,
    );
  }

  /** Đã tới cấp học chiêu nâng cao, thanh có hai hàng. */
  static hasTwoRows({ classId, level }: Character) {
    return level >= CLASSES[classId].skills[FIRST_ADVANCED_SKILL].level;
  }

  update(game: Game) {
    const { character, motion, potionCooldowns } = game;
    const { hpPotions, mpPotions, canFly } = character;
    this.updateSkillLooks(character.classId);
    this.updatePotion(this.hpPotion, potionCooldowns[0], hpPotions);
    this.updatePotion(this.mpPotion, potionCooldowns[1], mpPotions);
    for (const [index, slot] of this.skills) {
      if (index < FIRST_ADVANCED_SKILL || ActionBar.hasTwoRows(character)) {
        this.updateSkill(game, index, slot);
      }
    }
    setVisible(
      this.skills.get(CORE_SKILL_SLOT)!.element,
      character.level >= CLASSES[character.classId].skills[CORE_SKILL_SLOT].level,
    );
    this.dash.update({ cooldown: motion.dashCooldown, maxCooldown: PHYSICS.dashCooldown, isUnusable: false });
    setVisible(this.fly.element, canFly);
    this.fly.element.classList.toggle('on', motion.flying);
    this.fly.element.classList.toggle('unusable', !allowsFlight(game.map, character));
  }

  private updateSkillLooks(classId: ClassId) {
    if (classId === this.classId) return;
    this.classId = classId;
    for (const [index, slot] of this.skills) {
      slot.setLook(skillIcon(classId, index), CLASSES[classId].skills[index].name);
    }
  }

  private updatePotion(slot: ActionSlot, cooldown: number, count: number) {
    slot.update({ cooldown, maxCooldown: POTION_COOLDOWN, isUnusable: !count, note: String(count) });
  }

  private updateSkill({ character, skillCooldowns }: Game, index: number, slot: ActionSlot) {
    const { level, mp, cooldown } = CLASSES[character.classId].skills[index];
    const isLearned = character.skills[index] > 0;
    const howToUnlock = character.level < level ? `Cấp ${level}` : 'Học';
    slot.update({
      cooldown: skillCooldowns[index],
      maxCooldown: cooldown,
      isUnusable: !isLearned || character.mp < mp,
      note: isLearned ? '' : howToUnlock,
    });
  }
}
