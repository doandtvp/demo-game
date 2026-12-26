import { h, img } from '../dom';
import type { Child } from '../dom';
import type { Ui } from '../ui';
import { menuIcon } from '../ui-icons';
import type { MenuIcon } from '../ui-icons';
import type { PanelId } from './panel';

const TITLES: Record<PanelId, string> = {
  bag: 'Hành trang',
  stats: 'Nhân vật',
  skills: 'Kỹ năng',
  quests: 'Sổ nhiệm vụ',
  map: 'Bản đồ',
  forge: 'Lò luyện khí',
  shop: 'Dược phòng',
  board: 'Bảng treo thưởng',
  altar: 'Vọng Thiên Đài',
  settings: 'Cài đặt',
  friends: 'Đạo hữu',
  farm: 'Treo máy',
};
/** Các bảng chuyển qua lại được bằng hàng thẻ bên cạnh. Lò rèn, tiệm thuốc… phải tới tận nơi nên không có ở đây. */
const TABS: { id: PanelId & MenuIcon; title: string }[] = [
  { id: 'bag', title: 'Hành trang' },
  { id: 'stats', title: 'Nhân vật' },
  { id: 'skills', title: 'Kỹ năng' },
  { id: 'quests', title: 'Nhiệm vụ' },
  { id: 'map', title: 'Bản đồ' },
  { id: 'farm', title: 'Treo máy' },
  { id: 'settings', title: 'Cài đặt' },
];

/** Khung gỗ quanh mỗi bảng: tên, hàng thẻ, nút đóng. */
export function renderPanelFrame(ui: Ui, id: PanelId, content: Child[]) {
  const closeOnBackdrop = (event: Event) => event.target === event.currentTarget && ui.closePanel();
  const hasTabs = TABS.some(tab => tab.id === id);
  return h(
    'div.backdrop',
    { onpointerdown: closeOnBackdrop },
    h(
      'section.panel.panel-' + id,
      { role: 'dialog', 'aria-label': TITLES[id] },
      h(
        'header',
        {},
        h('h2', {}, TITLES[id]),
        hasTabs && h('nav.tabs', {}, ...TABS.map(tab => renderTab(ui, tab, tab.id === id))),
        h('button.close-btn', { 'aria-label': 'Đóng', onclick: () => ui.closePanel() }, img(menuIcon('close'))),
      ),
      h('div.panel-body', {}, ...content),
    ),
  );
}

function renderTab(ui: Ui, { id, title }: (typeof TABS)[number], isCurrent: boolean) {
  return h(
    'button.tab' + (isCurrent ? '.on' : ''),
    {
      title,
      'aria-label': title,
      'aria-current': isCurrent ? 'page' : undefined,
      onclick: () => !isCurrent && ui.openPanel(id),
    },
    img(menuIcon(id)),
  );
}
