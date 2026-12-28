import {
  BAG_SIZE,
  canWear,
  dismantleValue,
  findItem,
  isBetter,
  isPrecious,
  itemScore,
  sellValue,
  SLOT_INFO,
  SLOTS,
  TIER_LEVEL,
} from '@ctl/shared';
import type { Item, SlotId } from '@ctl/shared';
import { miscIcon } from '../../art/icons/misc-icon';
import type { SoundName } from '../../audio/sound-effects';
import { animatedHero } from '../animated-hero';
import { h, img } from '../dom';
import { robeTierOf, weaponTierOf } from '../hero-portrait';
import { renderEmptyCell, renderItemCell, renderItemDetail } from '../item-view';
import { Panel } from './panel';

/** Số ô trống vẽ thêm cho túi khỏi trông lổn nhổn. */
const MIN_VISIBLE_CELLS = 20;

type DiscardAction = 'dismantle' | 'sell';

/** Hành trang: đồ đang mặc, túi đồ và chi tiết món đang chọn. */
export class BagPanel extends Panel {
  private selectedUid = 0;
  /** Việc bỏ một món đồ quý đang chờ bấm lần thứ hai. */
  private askingAbout: DiscardAction | null = null;

  override onOpen() {
    this.askingAbout = null;
  }

  render() {
    const { equipment, bag } = this.character;
    const selected = findItem(this.character, this.selectedUid) ?? equipment.vu_khi ?? bag[0];
    return [this.renderEquipment(), this.renderBag(), this.renderSelected(selected)];
  }

  private select(item: Item) {
    return this.onClick(() => {
      this.selectedUid = item.uid;
      this.askingAbout = null;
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
      h(
        'div.row.wrap',
        {},
        ...(isWorn ? [this.renderUnequipButton(item)] : this.renderBagActions(item)),
        this.renderLockButton(item),
      ),
    );
  }

  private renderUnequipButton(item: Item) {
    return h('button.btn', { onclick: this.onCommand('unequip', [item.slot]) }, 'Tháo');
  }

  private renderLockButton({ uid, locked }: Item) {
    const title = locked ? 'Mở khóa' : 'Khóa, không cho bán và phân giải';
    return h(
      'button.icon-btn.lock-btn' + (locked ? '.on' : ''),
      { title, 'aria-label': title, 'aria-pressed': String(!!locked), onclick: this.onCommand('lock', [uid, !locked]) },
      img(miscIcon(locked ? 'locked' : 'unlocked')),
    );
  }

  /** Bán hoặc phân giải. Đồ quý thì phải bấm hai lần. */
  private renderDiscardButton(item: Item, action: DiscardAction, label: string, sound: SoundName) {
    const needsAsking = isPrecious(item);
    if (needsAsking && this.askingAbout !== action) {
      const ask = this.onClick(() => {
        this.askingAbout = action;
      });
      return h('button.btn', { disabled: !!item.locked, onclick: ask }, label);
    }
    const discard = this.onCommand(action, [item.uid], sound, () => {
      this.askingAbout = null;
    });
    return h(
      'button.btn' + (needsAsking ? '.danger' : ''),
      { disabled: !!item.locked, onclick: discard },
      needsAsking ? 'Chắc chưa? Bấm lại' : label,
    );
  }

  private renderBagActions(item: Item) {
    const isWearable = canWear(this.character, item);
    return [
      h(
        'button.btn.gold',
        { disabled: !isWearable, onclick: this.onCommand('equip', [item.uid], 'item') },
        isWearable ? 'Mặc' : `Cần cấp ${TIER_LEVEL[item.tier]}`,
      ),
      this.renderDiscardButton(item, 'dismantle', `Phân giải (${dismantleValue(item)} tinh thạch)`, 'click'),
      this.renderDiscardButton(item, 'sell', `Bán (${sellValue(item)})`, 'coin'),
    ];
  }
}
