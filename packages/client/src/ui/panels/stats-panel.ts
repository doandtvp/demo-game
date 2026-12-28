import {
  ATTRIBUTE_IDS,
  attributePointsSpent,
  ATTRIBUTES,
  CLASSES,
  combatPower,
  critRate,
  cultivationTitle,
  damageReduction,
  dodgeRate,
  ELEMENTS,
} from '@ctl/shared';
import type { AttributeId } from '@ctl/shared';
import { animatedHero } from '../animated-hero';
import { formatNumber, h, img } from '../dom';
import { robeTierOf, weaponTierOf } from '../hero-portrait';
import { statLine } from '../item-view';
import { elementIcon } from '../ui-icons';
import { Panel } from './panel';

const ALLOCATE_STEPS = [1, 5];
const percent = (rate: number) => `${Math.round(rate * 100)}%`;

/** Nhân vật: chỉ số chiến đấu và cộng điểm tiềm năng. */
export class StatsPanel extends Panel {
  render() {
    return [this.renderOverview(), this.renderAttributes()];
  }

  private renderOverview() {
    const { character } = this;
    const { stats } = this.game;
    const { level, classId } = character;
    const enemyAccuracy = 60 + 9 * level;
    return h(
      'div.column',
      {},
      h(
        'div.hero-stand.wide',
        {},
        animatedHero(classId, robeTierOf(character), weaponTierOf(character)),
        this.renderIdentity(),
      ),
      statLine('Công', formatNumber(stats.atk)),
      statLine('Sinh lực', formatNumber(stats.hp)),
      statLine('Linh lực', formatNumber(stats.mp)),
      statLine('Phòng thủ', `${stats.def}, giảm ${percent(damageReduction(stats.def, level))}`),
      statLine('Chí mạng', `${stats.crit}, tỉ lệ ${percent(critRate(stats.crit))}`),
      statLine('Né tránh', `${stats.eva}, tỉ lệ ${percent(dodgeRate(stats.eva, enemyAccuracy))}`),
      statLine('Chính xác', formatNumber(stats.acc)),
    );
  }

  private renderIdentity() {
    const { character } = this;
    const { name, classId, spiritRoot } = character;
    const root = ELEMENTS[spiritRoot];
    const realm = cultivationTitle(character);
    return h(
      'div',
      {},
      h('b', {}, name),
      h('small', {}, `${CLASSES[classId].name}, ${realm}`),
      h('span.element-line', {}, img(elementIcon(spiritRoot)), `${root.name}, khắc ${ELEMENTS[root.beats].name}`),
      h('small', {}, root.trait),
      h('small', {}, `Chiến lực ${formatNumber(combatPower(character))}`),
    );
  }

  private renderAttributes() {
    const { attributePoints, classId } = this.character;
    const main = CLASSES[classId].mainAttribute;
    const suggestion = {
      title: `50% ${ATTRIBUTES[main].name}, 35% Thể Phách, 15% Thân Pháp`,
      onclick: this.onCommand('autoAllocate', [], 'ok'),
    };
    return h(
      'div.column.grow',
      {},
      h(
        'div.row.spread',
        {},
        h('h3', {}, `Điểm tiềm năng: ${attributePoints}`),
        this.renderResetButton('attributes', attributePointsSpent(this.character)),
      ),
      ...ATTRIBUTE_IDS.map(id => this.renderAttribute(id, id === main)),
      attributePoints > 0 && h('button.btn.gold.pulse', suggestion, 'Cộng theo gợi ý'),
    );
  }

  private renderAttribute(id: AttributeId, isMain: boolean) {
    const { attributePoints, attributes } = this.character;
    const { name, desc } = ATTRIBUTES[id];
    const addButton = (amount: number) =>
      h(
        'button.btn',
        {
          disabled: attributePoints < amount,
          onclick: this.onCommand('allocate', [id, amount]),
          'aria-label': `Cộng ${amount} điểm ${name}`,
        },
        '+' + amount,
      );
    return h(
      'div.attribute-row' + (isMain ? '.main' : ''),
      {},
      h('div', {}, h('b', {}, name), h('small', {}, desc)),
      h('em', {}, String(attributes[id])),
      ...(attributePoints ? ALLOCATE_STEPS.map(addButton) : []),
    );
  }
}
