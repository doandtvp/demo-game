import { ACTIVE_SKILL_SLOTS, CLASSES, PHYSICS, POTION_COOLDOWN } from '@ctl/shared';
import type { Character, ClassId, Game } from '@ctl/shared';
import { miscIcon } from '../../art/icons/misc-icon';
import { skillIcon } from '../../art/icons/skill-icon';
import { isTouch, skillKey } from '../../input/controls';
import type { ControlKey } from '../../input/controls';
import { h } from '../dom';
import type { Ui } from '../ui';
import { ActionSlot } from './action-slot';
import { setVisible } from './live-dom';

/** Hàng trên là ba chiêu mở sau, hàng dưới là ba chiêu đầu, theo đúng chỗ các phím 789 và UIO. */
const SKILL_ORDER = [3, 4, 5, 0, 1, 2];
const SKILL_HOTKEYS = 'UIO789';
/** Tới chiêu này thì thanh hành động có thêm hàng thứ hai. */
const FIRST_ADVANCED_SKILL = 3;

/** Thanh nút ở đáy màn hình: đan dược, chiêu, thân pháp, ngự kiếm, đánh thường, treo máy. */
export class ActionBar {
  readonly element: HTMLElement;
  private hpPotion: ActionSlot;
  private mpPotion: ActionSlot;
  private skills: ActionSlot[];
  private dash: ActionSlot;
  private fly: ActionSlot;
  private classId: ClassId | null = null;

  constructor(ui: Ui, farmButton: HTMLElement) {
    const slot = (key: ControlKey, icon: string, hotkey: string, name: string, variant = '') =>
      new ActionSlot(ui, { key, icon, hotkey, name, variant });
    this.hpPotion = slot('drinkHp', miscIcon('hp'), 'Q', 'Hồi Xuân Đan', '.potion-slot');
    this.mpPotion = slot('drinkMp', miscIcon('mp'), 'R', 'Tụ Khí Đan', '.potion-slot');
    this.skills = ACTIVE_SKILL_SLOTS.map(index =>
      slot(skillKey(index), skillIcon('kiem', index), SKILL_HOTKEYS[index], 'Kỹ năng', '.skill-slot'),
    );
    this.dash = slot('dash', miscIcon('dash'), 'L', 'Thân Pháp');
    this.fly = slot('fly', miscIcon('fly'), 'F', 'Ngự kiếm');
    this.element = h(
      'div.action-bar' + (isTouch ? '.touch' : ''),
      {},
      this.hpPotion.element,
      this.mpPotion.element,
      h('div.skill-slots', {}, ...SKILL_ORDER.map(index => this.skills[index].element)),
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
    for (const index of ACTIVE_SKILL_SLOTS) {
      if (index < FIRST_ADVANCED_SKILL || ActionBar.hasTwoRows(character)) {
        this.updateSkill(game, index);
      }
    }
    this.dash.update({ cooldown: motion.dashCooldown, maxCooldown: PHYSICS.dashCooldown, isUnusable: false });
    setVisible(this.fly.element, canFly);
    this.fly.element.classList.toggle('on', motion.flying);
    this.fly.element.classList.toggle('unusable', !game.map.allowFly);
  }

  private updateSkillLooks(classId: ClassId) {
    if (classId === this.classId) return;
    this.classId = classId;
    this.skills.forEach((slot, index) => slot.setLook(skillIcon(classId, index), CLASSES[classId].skills[index].name));
  }

  private updatePotion(slot: ActionSlot, cooldown: number, count: number) {
    slot.update({ cooldown, maxCooldown: POTION_COOLDOWN, isUnusable: !count, note: String(count) });
  }

  private updateSkill({ character, skillCooldowns }: Game, index: number) {
    const { level, mp, cooldown } = CLASSES[character.classId].skills[index];
    const isLearned = character.skills[index] > 0;
    const howToUnlock = character.level < level ? `Cấp ${level}` : 'Học';
    this.skills[index].update({
      cooldown: skillCooldowns[index],
      maxCooldown: cooldown,
      isUnusable: !isLearned || character.mp < mp,
      note: isLearned ? '' : howToUnlock,
    });
  }
}
