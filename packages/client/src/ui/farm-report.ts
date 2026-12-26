import type { AutoFarm } from '@ctl/shared';
import { miscIcon } from '../art/icons/misc-icon';
import { chip, formatNumber, h } from './dom';

/** Cày ngắn hơn mức này thì tính exp mỗi giờ không có nghĩa. */
const MIN_SECONDS_FOR_RATE = 20;

export function formatDuration(seconds: number) {
  const minutes = Math.floor(seconds / 60);
  return minutes < 60
    ? `${minutes}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`
    : `${Math.floor(minutes / 60)} giờ ${minutes % 60} phút`;
}

/** Các mục nhỏ cho biết đã cày được gì. */
export function renderFarmGains({ time, exp, kills, gold, stones, items }: AutoFarm) {
  const expPerHour = time > MIN_SECONDS_FOR_RATE ? (exp / time) * 3600 : 0;
  const plain = (text: string) => h('span.chip.xp', {}, text);
  return [
    plain(formatDuration(time)),
    plain(`hạ ${formatNumber(kills)}`),
    plain(`${formatNumber(exp)} exp${expPerHour ? `, ${formatNumber(expPerHour)}/giờ` : ''}`),
    chip(miscIcon('gold'), formatNumber(gold)),
    chip(miscIcon('stone'), formatNumber(stones)),
    plain(`${items} món đồ`),
  ];
}

export function describeFarmResult({ time, kills, exp, gold, items }: AutoFarm) {
  const loot = items ? `, ${items} món đồ` : '';
  return `${formatDuration(time)}, hạ ${formatNumber(kills)} yêu thú, +${formatNumber(exp)} exp, +${formatNumber(gold)} linh tệ${loot}`;
}
