import {
  BAG_SIZE,
  canWear,
  dismantleValue,
  findItem,
  isBagFull,
  isBetter,
  isPrecious,
  itemScore,
  sellValue,
  SLOT_INFO,
  SLOTS,
  STORAGE_SIZE,
  TIER_LEVEL,
} from '@ctl/shared';
import type { Item, SlotId } from '@ctl/shared';
import { miscIcon } from '../../art/icons/misc-icon';
import type { SoundName } from '../../audio/sound-effects';
import { animatedHero } from '../animated-hero';
import { formatNumber, h, img } from '../dom';
import type { Child } from '../dom';
import { robeTierOf, weaponTierOf } from '../hero-portrait';
import { renderEmptyCell, renderItemCell, renderItemDetail } from '../item-view';
import { segmentedButtons } from './form-controls';
import { Panel } from './panel';

/** Số ô trống vẽ thêm cho túi khỏi trông lổn nhổn. */
const MIN_VISIBLE_CELLS = 20;

type DiscardAction = 'dismantle' | 'sell';

/** Hành trang: đồ đang mặc, túi đồ hoặc kho, và chi tiết món đang chọn. */
export class BagPanel extends Panel {
  private selectedUid = 0;
  private wantsStorage = false;

  override onOpen() {
    this.wantsStorage = false;
  }

  /** Kho chỉ mở được ở nơi an toàn. */
  private get isStorageShown() {
    return this.wantsStorage && !!this.game.map.safe;
  }

  render() {
    const { equipment, bag, storage } = this.character;
    const stored = this.isStorageShown ? storage.find(({ uid }) => uid === this.selectedUid) : undefined;
    const selected = stored ?? findItem(this.character, this.selectedUid) ?? equipment.vu_khi ?? bag[0];
    return [this.renderEquipment(), this.renderItems(), this.renderSelected(selected)];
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

  private renderItems() {
    const { character } = this;
    const items = this.isStorageShown ? character.storage : character.bag;
    const sorted = [...items].sort((a, b) => itemScore(b) - itemScore(a));
    const emptyCount = Math.max(0, MIN_VISIBLE_CELLS - items.length);
    return h(
      'div.column.grow',
      {},
      this.renderPlaceSwitch(),
      isBagFull(character) && h('small.bad', {}, 'Đã đầy, không nhặt thêm được'),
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
      !this.isStorageShown && h('div.row', {}, this.renderDismantleJunkButton()),
    );
  }

  /** Ở nơi an toàn thì chuyển được giữa túi và kho, chỗ khác chỉ hiện số ô túi. */
  private renderPlaceSwitch() {
    const { bag, storage } = this.character;
    if (!this.game.map.safe) return h('small', {}, `${bag.length}/${BAG_SIZE} ô`);
    const places = [
      { value: false, label: `Túi ${bag.length}/${BAG_SIZE}` },
      { value: true, label: `Kho ${storage.length}/${STORAGE_SIZE}` },
    ];
    return segmentedButtons('Nơi để đồ', this.isStorageShown, places, value =>
      this.onClick(() => {
        this.wantsStorage = value;
      })(),
    );
  }

  private renderSelected(item: Item | undefined) {
    if (!item) return h('div.column.side-column.item-detail', {}, h('p.muted', {}, 'Túi trống.'));
    const worn = this.character.equipment[item.slot];
    const isWorn = worn === item;
    const isStored = this.character.storage.includes(item);
    let actions = this.renderBagActions(item);
    if (isWorn) {
      actions = [this.renderUnequipButton(item)];
    } else if (isStored) {
      actions = [this.renderMoveButton(item, 'takeOut', 'Lấy ra', isBagFull(this.character) && 'Túi đầy')];
    }
    return h(
      'div.column.side-column.item-detail',
      {},
      ...renderItemDetail(item, isWorn ? undefined : worn),
      h('div.row.wrap', {}, ...actions, !isStored && this.renderLockButton(item)),
    );
  }

  private renderUnequipButton(item: Item) {
    const isFull = isBagFull(this.character);
    return h(
      'button.btn',
      { disabled: isFull, onclick: this.onCommand('unequip', [item.slot]) },
      isFull ? 'Túi đầy' : 'Tháo',
    );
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
  private renderDiscardButton(item: Item, action: DiscardAction, content: Child[], sound: SoundName) {
    const discard = this.onCommand(action, [item.uid], sound);
    if (isPrecious(item)) {
      return this.renderAskingButton(`${action} ${item.uid}`, content, discard, item.locked);
    }
    return h('button.btn', { disabled: !!item.locked, onclick: discard }, ...content);
  }

  /** refusal: lý do không chuyển được, hiện thay cho tên nút. */
  private renderMoveButton({ uid }: Item, action: 'store' | 'takeOut', label: string, refusal: string | false) {
    return h('button.btn', { disabled: !!refusal, onclick: this.onCommand(action, [uid], 'item') }, refusal || label);
  }

  private renderBagActions(item: Item) {
    const isWearable = canWear(this.character, item);
    return [
      h(
        'button.btn.gold',
        { disabled: !isWearable, onclick: this.onCommand('equip', [item.uid], 'item') },
        isWearable ? 'Mặc' : `Cần cấp ${TIER_LEVEL[item.tier]}`,
      ),
      this.renderDiscardButton(
        item,
        'dismantle',
        ['Phân giải', img(miscIcon('stone')), String(dismantleValue(item))],
        'click',
      ),
      this.renderDiscardButton(item, 'sell', ['Bán', img(miscIcon('gold')), formatNumber(sellValue(item))], 'coin'),
      this.game.map.safe &&
        this.renderMoveButton(item, 'store', 'Cất kho', this.character.storage.length >= STORAGE_SIZE && 'Kho đầy'),
    ];
  }
}
