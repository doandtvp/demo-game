import { POTION_CAP, POTION_PRICE } from '@ctl/shared';
import { miscIcon } from '../../art/icons/misc-icon';
import { chip, formatNumber, h, img } from '../dom';
import { Panel } from './panel';

const BUY_AMOUNTS = [1, 10];
const POTIONS = [
  { id: 'hpPotions', name: 'Hồi Xuân Đan', effect: 'Hồi 32% sinh lực và thêm 20', icon: 'hp' },
  { id: 'mpPotions', name: 'Tụ Khí Đan', effect: 'Hồi 42% linh lực và thêm 20', icon: 'mp' },
] as const;

/** Dược phòng, mở từ người đang bán đan. */
export class ShopPanel extends Panel {
  render() {
    return [
      h(
        'div.column.grow',
        {},
        h('div.chips', {}, chip(miscIcon('gold'), formatNumber(this.character.gold))),
        ...POTIONS.map(potion => this.renderPotion(potion)),
      ),
    ];
  }

  private renderPotion({ id, name, effect, icon }: (typeof POTIONS)[number]) {
    const { gold } = this.character;
    const owned = this.character[id];
    const price = POTION_PRICE[id];
    const isDisabled = gold < price || owned >= POTION_CAP;
    return h(
      'div.shop-row',
      {},
      img(miscIcon(icon)),
      h(
        'div',
        {},
        h('b', {}, name),
        h('p', {}, effect),
        h('small', {}, `Đang có ${owned}/${POTION_CAP}. Giá ${price} linh tệ`),
      ),
      ...BUY_AMOUNTS.map(amount =>
        h(
          'button.btn',
          { disabled: isDisabled, onclick: this.onCommand('buy', [id, amount], 'coin') },
          `Mua ${amount}`,
        ),
      ),
    );
  }
}
