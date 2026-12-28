import {
  BAG_SIZE,
  canWear,
  dismantleValue,
  findItem,
  isBetter,
  itemScore,
  sellValue,
  SLOT_INFO,
  SLOTS,
  TIER_LEVEL,
} from '@ctl/shared';
import type { Item, SlotId } from '@ctl/shared';
import { animatedHero } from '../animated-hero';
import { h } from '../dom';
import { robeTierOf, weaponTierOf } from '../hero-portrait';
import { renderEmptyCell, renderItemCell, renderItemDetail } from '../item-view';
import { Panel } from './panel';

/** Số ô trống vẽ thêm cho túi khỏi trông lổn nhổn. */
const MIN_VISIBLE_CELLS = 20;

/** Hành trang: đồ đang mặc, túi đồ và chi tiết món đang chọn. */
export class BagPanel extends Panel {
  private selectedUid = 0;

  render() {
    const { equipment, bag } = this.character;
    const selected = findItem(this.character, this.selectedUid) ?? equipment.vu_khi ?? bag[0];
    return [this.renderEquipment(), this.renderBag(), this.renderSelected(selected)];
  }

  private select(item: Item) {
    return this.onClick(() => {
      this.selectedUid = item.uid;
    });
  }

  private renderEquipment() {
    const { character } = this;
    const hasUpgrade = character.bag.some(item => isBetter(character, item));
    const isSuggested = hasUpgrade && this.app.guide?.panel === 'bag';
    const renderSlot = (slot: SlotId) => {
      const item = character.equipment[slot];
      if (!item) return renderEmptyCell(SLOT_INFO[slot].name);
      return renderItemCell(item, { isSelected: item.uid === this.selectedUid, onClick: this.select(item) });
    };
    return h(
      'div.column.equipment-column',
      {},
      h('div.hero-stand', {}, animatedHero(character.classId, robeTierOf(character), weaponTierOf(character))),
      h('div.equipment-slots', {}, ...SLOTS.map(renderSlot)),
      h(
        'button.btn.gold' + (isSuggested ? '.pulse' : ''),
        { disabled: !hasUpgrade, onclick: this.onCommand('equipBest', [], 'item') },
        hasUpgrade ? 'Mặc đồ tốt nhất' : 'Đang mặc đồ tốt nhất',
      ),
    );
  }

  private renderBag() {
    const { character } = this;
    const { bag } = character;
    const sorted = [...bag].sort((a, b) => itemScore(b) - itemScore(a));
    const emptyCount = Math.max(0, Math.min(MIN_VISIBLE_CELLS, BAG_SIZE) - bag.length);
    return h(
      'div.column.grow',
      {},
      h(
        'div.item-grid',
        {},
        ...sorted.map(item =>
          renderItemCell(item, {
            isSelected: item.uid === this.selectedUid,
            isUpgrade: isBetter(character, item),
            onClick: this.select(item),
          }),
        ),
        ...Array.from({ length: emptyCount }, () => renderEmptyCell()),
      ),
      h('div.row.spread', {}, h('small', {}, `${bag.length}/${BAG_SIZE} ô`), this.renderDismantleJunkButton()),
    );
  }

  private renderSelected(item: Item | undefined) {
    if (!item) return h('div.column.side-column.item-detail', {}, h('p.muted', {}, 'Túi trống.'));
    const worn = this.character.equipment[item.slot];
    const isWorn = worn === item;
    return h(
      'div.column.side-column.item-detail',
      {},
      ...renderItemDetail(item, isWorn ? undefined : worn),
      h('div.row.wrap', {}, ...(isWorn ? [this.renderUnequipButton(item)] : this.renderBagActions(item))),
    );
  }

  private renderUnequipButton(item: Item) {
    return h('button.btn', { onclick: this.onCommand('unequip', [item.slot]) }, 'Tháo');
  }

  private renderBagActions(item: Item) {
    const isWearable = canWear(this.character, item);
    return [
      h(
        'button.btn.gold',
        { disabled: !isWearable, onclick: this.onCommand('equip', [item.uid], 'item') },
        isWearable ? 'Mặc' : `Cần cấp ${TIER_LEVEL[item.tier]}`,
      ),
      h(
        'button.btn',
        { onclick: this.onCommand('dismantle', [item.uid]) },
        `Phân giải (${dismantleValue(item)} tinh thạch)`,
      ),
      h('button.btn', { onclick: this.onCommand('sell', [item.uid], 'coin') }, `Bán (${sellValue(item)})`),
    ];
  }
}
