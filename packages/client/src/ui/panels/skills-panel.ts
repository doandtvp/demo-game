import {
  ACTIVE_SKILL_SLOTS,
  canLearn,
  CLASSES,
  MAX_SKILL_LEVEL,
  skillPointsSpent,
  STAT_NAMES,
  valueAtLevel,
} from '@ctl/shared';
import type { LeveledValue, SkillDef, StatId } from '@ctl/shared';
import { skillIcon } from '../../art/icons/skill-icon';
import { chargeNote } from '../charge-note';
import { h, img } from '../dom';
import { statLine } from '../item-view';
import { Panel } from './panel';

/** Kỹ năng: bảy chiêu, hai tâm pháp và chi tiết chiêu đang chọn. */
export class SkillsPanel extends Panel {
  private selected = 0;

  private get skills() {
    return CLASSES[this.character.classId].skills;
  }

  /** Mở bảng thì chỉ sẵn vào chiêu đang học được, chiêu mới được ưu tiên hơn chiêu nâng tầng. */
  override onOpen() {
    const { character } = this;
    if (canLearn(character, this.selected)) return;
    const isLearnable = (index: number) => canLearn(character, index);
    const newSkill = character.skills.findIndex((level, index) => !level && isLearnable(index));
    const upgradable = character.skills.findIndex((_, index) => isLearnable(index));
    this.selected = newSkill >= 0 ? newSkill : Math.max(0, upgradable);
  }

  render() {
    return [this.renderTree(), this.renderDetail()];
  }

  private renderTree() {
    const { doubleJump, canFly } = this.character;
    const passiveSlots = this.skills.flatMap(({ passive }, index) => (passive ? [index] : []));
    const renderCells = (slots: readonly number[]) => slots.map(index => this.renderSkillCell(index));
    const art = (name: string, title: string, isKnown: boolean) => h('span' + (isKnown ? '.on' : ''), { title }, name);
    return h(
      'div.column.skill-tree',
      {},
      h('div.skill-grid', {}, ...renderCells(ACTIVE_SKILL_SLOTS)),
      h('h3', {}, 'Tâm pháp'),
      h(
        'div.skill-grid',
        {},
        ...renderCells(passiveSlots),
        h(
          'div.movement-arts',
          {},
          art('Khinh Công', 'Nhảy hai lần', doubleJump),
          art('Ngự Kiếm', 'Bay ở nơi trời quang', canFly),
        ),
      ),
    );
  }

  private renderSkillCell(index: number) {
    const { character } = this;
    const { name, level: requiredLevel } = this.skills[index];
    const level = character.skills[index];
    const isLocked = character.level < requiredLevel;
    const select = this.onClick(() => {
      this.selected = index;
    });
    const variant = [
      index === this.selected && '.on',
      !level && '.unlearned',
      canLearn(character, index) && '.has-news',
    ].filter(Boolean);
    return h(
      'button.skill-cell' + variant.join(''),
      {
        title: name,
        'aria-label': `${name}, ${level ? `tầng ${level}` : `mở ở cấp ${requiredLevel}`}`,
        onclick: select,
      },
      img(skillIcon(character.classId, index)),
      level ? renderLevelPips(level) : h('b', {}, isLocked ? `Cấp ${requiredLevel}` : 'Học'),
    );
  }

  private renderDetail() {
    const { character, selected } = this;
    const skill = this.skills[selected];
    const level = character.skills[selected];
    return h(
      'div.column.grow.skill-detail',
      {},
      h(
        'div.skill-heading',
        {},
        img(skillIcon(character.classId, selected)),
        h('div', {}, h('b', {}, skill.name), h('small', {}, this.describeLevel(skill, level))),
      ),
      h('p', {}, skill.description),
      !skill.passive && chargeNote(character.classId),
      ...(skill.passive ? renderPassiveStats(skill.passive, level) : renderActiveStats(skill, level)),
      this.renderLearnRow(skill, level),
    );
  }

  private describeLevel(skill: SkillDef, level: number) {
    if (level) return `Tầng ${level} trên ${MAX_SKILL_LEVEL}`;
    return this.character.level < skill.level ? `Mở ở cấp ${skill.level}` : 'Chưa lĩnh ngộ';
  }

  private renderLearnRow(skill: SkillDef, level: number) {
    const { character, selected } = this;
    const isLearnable = canLearn(character, selected);
    // đã đầy tầng hoặc chưa đủ cấp thì dòng dưới tên chiêu đã nói rồi
    const canStillGrow = level < MAX_SKILL_LEVEL && character.level >= skill.level;
    return h(
      'div.row.spread.skill-footer',
      {},
      h('b', {}, `${character.skillPoints} điểm`),
      this.renderResetButton('skills', skillPointsSpent(character)),
      canStillGrow &&
        h(
          'button.btn.gold' + (isLearnable ? '.pulse' : ''),
          { disabled: !isLearnable, onclick: this.onCommand('learn', [selected], 'ok') },
          level ? 'Nâng' : 'Học',
        ),
    );
  }
}

const renderLevelPips = (level: number) =>
  h(
    'div.level-pips',
    {},
    ...Array.from({ length: MAX_SKILL_LEVEL }, (_, index) => h('i' + (index < level ? '.on' : ''))),
  );

/** Một dòng chỉ số, kèm giá trị ở tầng sau nếu còn nâng được. Chưa học thì cho xem tầng một. */
function skillStatLine(name: string, level: number, valueAt: (level: number) => string) {
  const canUpgrade = level > 0 && level < MAX_SKILL_LEVEL;
  return h(
    'p.stat-line',
    {},
    name,
    h('b', {}, valueAt(Math.max(1, level)), canUpgrade && h('span.good', {}, ` → ${valueAt(level + 1)}`)),
  );
}

const asPercent = (value: number) => `${Math.round(value * 1000) / 10}%`;

function renderActiveStats({ damage, damagePerLevel, heal, attackBoost, mp, cooldown }: SkillDef, level: number) {
  const effects: [name: string, value: LeveledValue | false | undefined][] = [
    ['Sát thương', damage > 0 && { base: damage, perLevel: damagePerLevel }],
    ['Hồi máu', heal],
    ['Tăng công', attackBoost],
  ];
  return [
    ...effects.map(([name, value]) => value && skillStatLine(name, level, at => asPercent(valueAtLevel(value, at)))),
    statLine('Linh lực', mp),
    statLine('Hồi chiêu', `${cooldown} giây`),
  ];
}

/** Mỗi tâm pháp cộng một số cố định hoặc một phần trăm cho mỗi tầng. */
function renderPassiveStats(passive: NonNullable<SkillDef['passive']>, level: number) {
  return Object.entries(passive).map(([stat, [flat, ratio]]) =>
    skillStatLine(STAT_NAMES[stat as StatId], level, at =>
      flat ? `+${flat * at}` : `+${Math.round(ratio * at * 100)}%`,
    ),
  );
}
