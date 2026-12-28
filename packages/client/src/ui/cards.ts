import { CHAPTERS, isBetter, itemName, MAP_ORDER, MAPS, QUALITIES, secretPropsOf } from '@ctl/shared';
import type { EventOf, Item, Prop } from '@ctl/shared';
import { itemIcon } from '../art/icons/item-icon';
import { miscIcon } from '../art/icons/misc-icon';
import { chip, formatNumber, h, img } from './dom';
import type { Child } from './dom';
import type { Ui } from './ui';

type RewardResult = EventOf<'reward'>['result'];
type DungeonClear = Extract<EventOf<'dungeon'>, { phase: 'clear' }>;
type Secret = NonNullable<Prop['secret']>;

function formatPlayTime(seconds: number) {
  const minutes = Math.round(seconds / 60);
  return minutes < 100 ? `${minutes} phút` : `${Math.floor(minutes / 60)} giờ ${minutes % 60} phút`;
}
/** Dòng thưởng có hình, số bằng 0 thì bỏ. */
const gainChip = (icon: 'gold' | 'stone' | 'hp' | 'mp', amount: number | undefined) =>
  amount ? chip(miscIcon(icon), `+${formatNumber(amount)}`) : null;
const expChip = (exp: number) => (exp > 0 ? h('span.chip.xp', {}, `+${formatNumber(exp)} exp`) : null);

/** Thẻ toàn màn hình: mở chương, phần thưởng, cơ duyên. */
export class Cards {
  isOpen = false;
  constructor(private ui: Ui) {}

  private show(kind: string, ...children: Child[]) {
    this.ui.app.autoMove.stop();
    this.isOpen = true;
    const closeButton = h('button.btn.gold', { onclick: () => this.close() }, 'Tiếp tục');
    this.ui.modal.show(h('div.backdrop', {}, h('div.card.' + kind, {}, ...children, closeButton)));
    closeButton.focus({ preventScroll: true });
  }

  close() {
    this.isOpen = false;
    this.ui.modal.fadeOut();
    this.ui.app.audio.play('click');
    this.ui.showNextModal();
  }

  showChapter(index: number) {
    const { name, title, sub } = CHAPTERS[index];
    this.show('chapter-card', h('small', {}, name), h('h2', {}, title), h('p', {}, sub));
  }

  showReward({ quest, exp, items }: RewardResult) {
    const { gold, stones, hpPotions, mpPotions } = quest.reward;
    this.show(
      'reward-card',
      h('small', {}, 'Hoàn thành nhiệm vụ'),
      h('h2', {}, quest.title),
      h(
        'div.chips',
        {},
        expChip(exp),
        chip(miscIcon('gold'), `+${formatNumber(gold)}`),
        gainChip('stone', stones),
        gainChip('hp', hpPotions),
        gainChip('mp', mpPotions),
      ),
      this.renderItemRewards(items),
    );
  }

  showDungeonClear({ map, time, exp, gold, stones, items }: DungeonClear) {
    this.show(
      'reward-card',
      h('small', {}, `Phá trận trong ${Math.floor(time / 60)} phút ${time % 60} giây`),
      h('h2', {}, MAPS[map].name),
      h(
        'div.chips',
        {},
        h('span.chip.xp', {}, `+${formatNumber(exp)} exp`),
        chip(miscIcon('gold'), `+${formatNumber(gold)}`),
        chip(miscIcon('stone'), `+${stones}`),
      ),
      this.renderItemRewards(items),
    );
  }

  showSecret({ title, text, gold, stones, hpPotions, itemTier }: Secret) {
    const { map, character } = this.ui.app.game!;
    const secrets = secretPropsOf(map.id);
    const foundCount = secrets.filter(prop => character.foundSecrets.includes(prop.id)).length;
    this.show(
      'secret-card',
      h('small', {}, `Cơ duyên ${foundCount}/${secrets.length} tại ${map.name}`),
      h('h2', {}, title),
      h('p', {}, text),
      h(
        'div.chips',
        {},
        gainChip('gold', gold),
        gainChip('stone', stones),
        gainChip('hp', hpPotions),
        itemTier !== undefined ? h('span.chip.xp', {}, 'Trang bị phẩm Huyền') : null,
      ),
    );
  }

  showEnding() {
    const { name, playTime, kills, leaderKills, foundSecrets } = this.ui.app.game!.character;
    const secretTotal = MAP_ORDER.flatMap(secretPropsOf).length;
    this.show(
      'chapter-card.ending',
      h('small', {}, 'Hết chương 6'),
      h('h2', {}, 'Tiên lộ còn dài'),
      h(
        'p',
        {},
        `Từ Thanh Vân Thôn tới dưới trăng đỏ, ${name} đi mất ${formatPlayTime(playTime)}, hạ ${formatNumber(kills)} yêu thú, ${leaderKills} thủ lĩnh và tìm thấy ${foundSecrets.length}/${secretTotal} cơ duyên.`,
      ),
      h('p', {}, 'Kiếm Trủng, các thủ lĩnh và bảng treo thưởng vẫn còn chờ.'),
    );
  }

  private renderItemRewards(items: Item[]) {
    return items.length > 0 && h('div.item-rewards', {}, ...items.map(item => this.renderItemReward(item)));
  }

  private renderItemReward(item: Item) {
    const isUpgrade = isBetter(this.ui.app.game!.character, item);
    const { name, color } = QUALITIES[item.quality];
    return h(
      'div.item-reward',
      { style: `--quality:${color}` },
      img(itemIcon(item)),
      h(
        'div',
        {},
        h('b', {}, itemName(item)),
        h('small', {}, `Phẩm ${name}${isUpgrade ? ', tốt hơn đồ đang mặc' : ''}`),
      ),
      isUpgrade && this.renderEquipButton(item),
    );
  }

  private renderEquipButton(item: Item) {
    const { app } = this.ui;
    const button = h('button.btn', { onclick: () => app.runCommand('equip', [item.uid], onEquipped) }, 'Mặc ngay');
    const onEquipped = () => {
      app.audio.play('item');
      button.replaceWith(h('span.already-worn', {}, 'Đã mặc'));
    };
    return button;
  }
}
