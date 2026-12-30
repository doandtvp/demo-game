import { canLearn, isBetter } from '@ctl/shared';
import type { Game } from '@ctl/shared';
import { isTouch } from '../../input/controls';
import { h, img } from '../dom';
import type { PanelId } from '../panels/panel';
import type { Ui } from '../ui';
import { menuIcon } from '../ui-icons';
import type { MenuIcon } from '../ui-icons';

/** Hàng biểu tượng mở các bảng, có dấu chấm than khi bên trong có việc đáng làm. */
export class MainMenu {
  readonly element: HTMLElement;
  private bag: HTMLElement;
  private stats: HTMLElement;
  private skills: HTMLElement;

  constructor(ui: Ui) {
    const panelItem = (panel: PanelId & MenuIcon, title: string, hotkey = '') =>
      menuItem(panel, title, hotkey, () => ui.togglePanel(panel));
    this.bag = panelItem('bag', 'Hành trang', 'B');
    this.stats = panelItem('stats', 'Nhân vật', 'C');
    this.skills = panelItem('skills', 'Kỹ năng', 'K');
    const isOnline = !!ui.app.link;
    // điện thoại chật chỗ: các bảng gom sau một nút, mở ra thành khay
    const toggle = h(
      'button.menu-toggle',
      { onclick: () => this.element.classList.toggle('open'), 'aria-label': 'Các bảng' },
      img(menuIcon('bag')),
      img(menuIcon('close')),
    );
    this.element = h(
      'div.main-menu',
      {},
      isTouch && toggle,
      this.bag,
      this.stats,
      this.skills,
      panelItem('quests', 'Nhiệm vụ', 'N'),
      panelItem('map', 'Bản đồ', 'M'),
      isOnline && panelItem('friends', 'Đạo hữu', 'P'),
      isOnline && isTouch && menuItem('chat', 'Trò chuyện', '', () => ui.social.openChat()),
      menuItem('farm', 'Treo máy', '', () => ui.openPanel('farm')),
      menuItem('settings', 'Cài đặt', '', () => ui.openPanel('settings')),
    );
  }

  update({ character }: Game) {
    const { attributePoints, skillPoints, skills, bag } = character;
    const canLearnSomething = skillPoints > 0 && skills.some((_, index) => canLearn(character, index));
    this.stats.classList.toggle('has-news', attributePoints > 0);
    this.skills.classList.toggle('has-news', canLearnSomething);
    this.bag.classList.toggle(
      'has-news',
      bag.some(item => isBetter(character, item)),
    );
  }
}

function menuItem(icon: MenuIcon, title: string, hotkey: string, onClick: () => void) {
  return h(
    'button.menu-item',
    {
      onclick: (event: Event) => {
        (event.currentTarget as HTMLElement).parentElement?.classList.remove('open');
        onClick();
      },
      'aria-label': title,
    },
    img(menuIcon(icon)),
    h('span', {}, title, isTouch || !hotkey ? null : h('kbd', {}, hotkey)),
  );
}
