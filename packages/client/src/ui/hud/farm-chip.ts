import type { AutoFarm, FarmActivity } from '@ctl/shared';
import { isTouch } from '../../input/controls';
import { formatNumber, h, img } from '../dom';
import { formatDuration } from '../farm-report';
import type { Ui } from '../ui';
import { menuIcon } from '../ui-icons';

const ACTIVITY_TEXT: Record<FarmActivity, string> = {
  fighting: 'Đang săn',
  traveling: 'Đang tới bãi quái',
  looting: 'Đang nhặt đồ',
  resting: 'Đang dưỡng sức',
  dead: 'Trọng thương',
  waiting: 'Chờ yêu thú xuất hiện',
  dodging: 'Né đòn',
};

/** Nút bật tắt treo máy và dòng cho biết máy đang làm gì. */
export class FarmChip {
  readonly button: HTMLElement;
  readonly element: HTMLElement;
  private activity = h('b');
  private summary = h('span');
  private renderedKey = '';

  constructor(private ui: Ui) {
    const { farming } = ui.app;
    this.button = h(
      'button.slot.farm-slot',
      {
        style: 'grid-area:farm',
        title: 'Treo máy',
        'aria-label': 'Treo máy',
        'aria-pressed': 'false',
        onclick: () => farming.toggle(),
      },
      img(menuIcon('farm')),
      isTouch ? null : h('kbd', {}, 'T'),
    );
    this.element = h(
      'div.farm-chip',
      {},
      this.activity,
      this.summary,
      h(
        'button.icon-btn',
        { onclick: () => ui.openPanel('farm'), 'aria-label': 'Tùy chọn treo máy', title: 'Tùy chọn' },
        img(menuIcon('settings')),
      ),
      h(
        'button.icon-btn',
        { onclick: () => farming.stop(), 'aria-label': 'Dừng treo máy', title: 'Dừng (T)' },
        img(menuIcon('close')),
      ),
    );
  }

  update() {
    const { farm } = this.ui.app.farming;
    if (this.button.classList.contains('on') !== !!farm) {
      this.button.classList.toggle('on', !!farm);
      this.button.setAttribute('aria-pressed', String(!!farm));
      this.element.classList.toggle('on', !!farm);
    }
    if (!farm) return;
    const activity = this.describeActivity(farm);
    const key = `${Math.floor(farm.time)}|${activity}|${farm.exp}`;
    if (key === this.renderedKey) return;
    this.renderedKey = key;
    this.activity.textContent = activity;
    this.summary.textContent = `${formatDuration(farm.time)}  hạ ${formatNumber(farm.kills)}`;
    this.ui.panels.farm.refreshGains(farm);
  }

  private describeActivity(farm: AutoFarm) {
    const { farming, autoMove } = this.ui.app;
    if (farming.isPlayerInControl) return 'Bạn đang điều khiển';
    return autoMove.isActive ? 'Đang đi theo nhiệm vụ' : ACTIVITY_TEXT[farm.activity];
  }
}
