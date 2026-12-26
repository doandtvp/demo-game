import type { LinkState } from '../../network/link';
import { h } from '../dom';

/** Tấm che khi đang chuyển khu, mất kết nối hoặc bị mời ra. */
export class ConnectionNotice {
  readonly element = h('div.connection-notice', { role: 'status' });

  show(state: LinkState, reason = '') {
    this.element.className = 'connection-notice ' + state;
    if (state === 'move') {
      this.element.replaceChildren(h('b', {}, 'Đang chuyển khu'));
    } else if (state === 'retry') {
      this.element.replaceChildren(h('b', {}, 'Mất kết nối'), h('span', {}, 'Đang nối lại, nhân vật vẫn được giữ chỗ'));
    } else if (state === 'off') {
      const button = h('button.btn.gold', { onclick: () => location.reload() }, 'Về màn hình chính');
      this.element.replaceChildren(h('b', {}, 'Đã rời game'), h('span', {}, reason), button);
      button.focus();
    }
  }
}
