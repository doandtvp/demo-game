import {
  AWAKENED_STATS,
  enhanceCost,
  enhanceRate,
  findItem,
  isBetter,
  itemName,
  itemStats,
  luckOf,
  MAX_ENHANCE_LEVEL,
  QUALITIES,
  SLOTS,
  STAT_NAMES,
  transferCost,
  transferSource,
} from '@ctl/shared';
import type { EnhanceResult, Item } from '@ctl/shared';
import { itemIcon } from '../../art/icons/item-icon';
import { miscIcon } from '../../art/icons/misc-icon';
import { formatNumber, h, img } from '../dom';
import { renderItemCell, statLine } from '../item-view';
import { Panel } from './panel';

interface ForgeMessage {
  text: string;
  tone: 'good' | 'bad';
}

/** Lò luyện khí: chọn món, xem tỉ lệ và cường hóa. */
export class ForgePanel extends Panel {
  private selectedUid = 0;
  private message: ForgeMessage | null = null;

  render() {
    const { equipment, bag } = this.character;
    const worn = SLOTS.map(slot => equipment[slot]).filter(item => !!item);
    const items = [...worn, ...bag];
    let selected = items.find(item => item.uid === this.selectedUid);
    if (!selected) {
      selected = items[0];
      this.select(selected);
    }
    return [
      h(
        'div.column.grow',
        {},
        h('div.item-grid', {}, ...items.map(item => this.renderChoice(item, item === selected))),
        h('div.row.spread', {}, h('small'), this.renderDismantleJunkButton()),
      ),
      h(
        'div.column.side-column.forge-detail',
        {},
        ...(selected ? this.renderDetail(selected) : [h('p.muted', {}, 'Chưa có trang bị nào.')]),
      ),
    ];
  }

  private select(item: Item | undefined) {
    this.selectedUid = item?.uid ?? 0;
    this.message = null;
  }

  private renderChoice(item: Item, isSelected: boolean) {
    return renderItemCell(item, {
      isSelected,
      isUpgrade: this.character.bag.includes(item) && isBetter(this.character, item),
      onClick: () => {
        this.select(item);
        this.ui.renderPanel();
      },
    });
  }

  private renderDetail(item: Item) {
    const tone = this.message ? '.' + this.message.tone : '';
    const isMaxed = item.enhanceLevel >= MAX_ENHANCE_LEVEL;
    return [
      h(
        'div.anvil' + tone,
        { style: `--quality:${QUALITIES[item.quality].color}` },
        img(itemIcon(item)),
        h('b', {}, `${itemName(item)} +${item.enhanceLevel}`),
      ),
      h(
        'p.forge-message' + tone,
        { 'aria-live': 'polite' },
        this.message?.text ??
          'Từ +5 trở đi, thất bại sẽ tụt 1 cấp nhưng không dưới mốc +4 và +8. May mắn được nhớ riêng cho từng cấp.',
      ),
      this.renderTransfer(item),
      ...(isMaxed ? [h('p.muted', {}, 'Đã đạt cấp tối đa.')] : this.renderNextLevel(item)),
    ];
  }

  /** Có món cũ cùng ô cao cấp hơn thì mời chuyển cấp sang món đang chọn. */
  private renderTransfer(item: Item) {
    const source = transferSource(this.character, item);
    if (!source) return null;
    const { gold } = this.character;
    const price = transferCost(source, item);
    return h(
      'div.transfer-row',
      { title: `Dời +${source.enhanceLevel} từ ${itemName(source)} sang, món cũ về +0` },
      img(itemIcon(source)),
      h('b', {}, `+${source.enhanceLevel}`),
      h('span.chip' + (gold >= price ? '' : '.insufficient'), {}, img(miscIcon('gold')), formatNumber(price)),
      h('button.btn', { disabled: gold < price, onclick: () => this.transfer(source, item) }, 'Chuyển cấp'),
    );
  }

  private transfer(source: Item, item: Item) {
    this.app.runCommand('transfer', [source.uid, item.uid], problem => {
      this.message = problem
        ? { text: problem, tone: 'bad' }
        : { text: `${itemName(item)} đã nhận +${findItem(this.character, item.uid)!.enhanceLevel}`, tone: 'good' };
      this.app.audio.play(problem ? 'warn' : 'ok');
      this.ui.renderPanel();
    });
  }

  private renderNextLevel(item: Item) {
    const nextLevel = item.enhanceLevel + 1;
    const nextStats = itemStats({ ...item, enhanceLevel: nextLevel });
    const statChanges = itemStats(item).map(([stat, value], index) =>
      h('p.stat-line', {}, STAT_NAMES[stat], h('b', {}, `${value}`, h('span.good', {}, ` → ${nextStats[index][1]}`))),
    );
    const awakened = AWAKENED_STATS[item.slot]
      .filter(([level]) => level === nextLevel)
      .map(([level, stat, value]) =>
        statLine(`Mở dòng ẩn +${level}: ${STAT_NAMES[stat]}`, '+' + value, '.awakened.on'),
      );
    return [...statChanges, ...awakened, renderSuccessRate(item), ...this.renderCost(item)];
  }

  private renderCost(item: Item) {
    const { stones, gold } = this.character;
    const cost = enhanceCost(item);
    const isAffordable = stones >= cost.stones && gold >= cost.gold;
    return [
      h(
        'div.chips',
        {},
        this.renderCostChip('stone', String(stones), cost.stones, stones >= cost.stones),
        this.renderCostChip('gold', formatNumber(gold), cost.gold, gold >= cost.gold),
      ),
      h(
        'button.btn.gold.big' + (isAffordable ? '.pulse' : ''),
        { disabled: !isAffordable, onclick: () => this.enhance(item) },
        isAffordable ? 'Cường hóa' : 'Thiếu nguyên liệu',
      ),
    ];
  }

  private renderCostChip(icon: 'stone' | 'gold', have: string, need: number, isEnough: boolean) {
    return h('span.chip' + (isEnough ? '' : '.insufficient'), {}, img(miscIcon(icon)), `${have}/${need}`);
  }

  private enhance(item: Item) {
    this.app.runCommand('enhance', [item.uid], result => {
      const level = findItem(this.character, item.uid)?.enhanceLevel ?? item.enhanceLevel;
      this.message = describeResult(result, item, level);
      const failSound = typeof result === 'string' ? 'warn' : 'fail';
      this.app.audio.play(this.message.tone === 'good' ? 'ok' : failSound);
      this.ui.renderPanel();
    });
  }
}

function describeResult(result: EnhanceResult, item: Item, level: number): ForgeMessage {
  if (typeof result === 'string') return { text: result, tone: 'bad' };
  if (result.ok) return { text: `Thành công! ${itemName(item)} +${level}`, tone: 'good' };
  return {
    text: result.dropped
      ? `Thất bại, còn +${level}. May mắn lên +${level + 2} vẫn được giữ`
      : 'Thất bại, không mất cấp. May mắn tăng lên',
    tone: 'bad',
  };
}

function renderSuccessRate(item: Item) {
  const rate = enhanceRate(item);
  const failures = luckOf(item);
  return h(
    'div.success-rate',
    {},
    h('i', { style: `width:${rate * 100}%` }),
    h('span', {}, `Tỉ lệ ${Math.round(rate * 100)}%${failures ? `, gồm may mắn từ ${failures} lần hỏng` : ''}`),
  );
}
