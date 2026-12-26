import { h, reducedMotion } from './dom';

const FADE_MS = 170;

/** Lớp phủ giữa màn hình. Mỗi lúc chỉ chứa một thứ: màn mở đầu, hội thoại, thẻ hoặc bảng. */
export class ModalLayer {
  readonly element = h('div.modal');
  /** Giữ hình của thứ vừa đóng trong lúc nó mờ dần. */
  readonly leavingLayer = h('div.leaving-layer', { 'aria-hidden': 'true' });

  get content() {
    return this.element.firstElementChild as HTMLElement | null;
  }

  show(content: HTMLElement) {
    this.element.replaceChildren(content);
  }

  /** Gỡ thứ đang mở nhưng để hình của nó mờ dần, không chặn thao tác. */
  fadeOut() {
    const { content } = this;
    this.element.replaceChildren();
    if (!content || reducedMotion) return;
    content.classList.remove('no-animation', 'switching');
    content.classList.add('leaving');
    this.leavingLayer.replaceChildren(content);
    setTimeout(() => content.remove(), FADE_MS);
  }

  onToggle(callback: (isOpen: boolean) => void) {
    new MutationObserver(() => callback(!!this.content)).observe(this.element, { childList: true });
  }
}
