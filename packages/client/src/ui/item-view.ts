import { AWAKENED_STATS, itemName, itemStats, QUALITIES, SLOT_INFO, STAT_NAMES, TIER_LEVEL } from '@ctl/shared';
import type { Item, StatId } from '@ctl/shared';
import { itemIcon } from '../art/icons/item-icon';
import { miscIcon } from '../art/icons/misc-icon';
import { h, img } from './dom';
import type { Child } from './dom';

const itemTitle = (item: Item) => itemName(item) + (item.enhanceLevel ? ` +${item.enhanceLevel}` : '');

interface ItemCellOptions {
  isSelected?: boolean;
  /** Đánh dấu khi món này tốt hơn đồ đang mặc. */
  isUpgrade?: boolean;
  onClick(): void;
}
export function renderItemCell(item: Item, { isSelected, isUpgrade, onClick }: ItemCellOptions) {
  const name = itemName(item);
  return h(
    'button.item-cell' + (isSelected ? '.on' : ''),
    { style: `--quality:${QUALITIES[item.quality].color}`, onclick: onClick, title: name, 'aria-label': name },
    img(itemIcon(item)),
    item.enhanceLevel ? h('b', {}, '+' + item.enhanceLevel) : null,
    isUpgrade ? h('i.upgrade-mark') : null,
    item.locked ? h('i.lock-mark', {}, img(miscIcon('locked'))) : null,
  );
}
export const renderEmptyCell = (label = '') =>
  h('button.item-cell.empty', { title: label, 'aria-label': label }, h('small', {}, label));

export const statLine = (name: string, value: string | number, variant = '') =>
  h('p.stat-line' + variant, {}, name, h('b', {}, String(value)));

/** Mọi chỉ số một món đang cho, gồm dòng phụ và các dòng ẩn đã mở. */
function totalStats(item: Item) {
  const total = new Map<StatId, number>();
  const add = (stat: StatId, value: number) => total.set(stat, (total.get(stat) ?? 0) + value);
  for (const [stat, value] of [...itemStats(item), ...item.bonusStats]) {
    add(stat, value);
  }
  for (const [level, stat, value] of AWAKENED_STATS[item.slot]) {
    if (item.enhanceLevel >= level) {
      add(stat, value);
    }
  }
  return total;
}

function renderComparison(item: Item, worn: Item) {
  const gained = totalStats(item);
  const lost = totalStats(worn);
  const changes = [...new Set([...gained.keys(), ...lost.keys()])]
    .map(stat => ({ stat, change: (gained.get(stat) ?? 0) - (lost.get(stat) ?? 0) }))
    .filter(({ change }) => change);
  return h(
    'div.comparison',
    {},
    ...changes.map(({ stat, change }) =>
      h('span' + (change > 0 ? '.good' : '.bad'), {}, `${STAT_NAMES[stat]} ${change > 0 ? '+' : ''}${change}`),
    ),
  );
}

/** Tên, phẩm chất và chỉ số của một món; có `worn` thì so thêm với món đang mặc. */
export function renderItemDetail(item: Item, worn?: Item): Child[] {
  const quality = QUALITIES[item.quality];
  return [
    h(
      'div.item-heading',
      { style: `--quality:${quality.color}` },
      img(itemIcon(item)),
      h(
        'div',
        {},
        h('b', {}, itemTitle(item)),
        h('small', {}, `${SLOT_INFO[item.slot].name}, phẩm ${quality.name}, cấp ${TIER_LEVEL[item.tier]}`),
      ),
    ),
    ...itemStats(item).map(([stat, value]) => statLine(STAT_NAMES[stat], '+' + value)),
    ...item.bonusStats.map(([stat, value]) => statLine(STAT_NAMES[stat], '+' + value, '.bonus')),
    ...AWAKENED_STATS[item.slot].map(([level, stat, value]) =>
      statLine(
        `Dòng ẩn +${level}: ${STAT_NAMES[stat]}`,
        '+' + value,
        '.awakened' + (item.enhanceLevel >= level ? '.on' : ''),
      ),
    ),
    worn && renderComparison(item, worn),
  ];
}
