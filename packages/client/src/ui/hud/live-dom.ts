import { formatNumber, h, reducedMotion } from '../dom';

/** HUD được cập nhật mỗi khung hình, nên chỉ chạm vào DOM khi giá trị thật sự đổi. */
const shownValues = new WeakMap<HTMLElement, string>();

export function setText(element: HTMLElement, text: string) {
  if (shownValues.get(element) === text) return;
  shownValues.set(element, text);
  element.textContent = text;
}

export function setImage(element: HTMLImageElement, url: string) {
  if (shownValues.get(element) === url) return;
  shownValues.set(element, url);
  element.src = url;
}

/** Kéo dài thanh theo tỉ lệ 0–1. */
export function setBar(element: HTMLElement, ratio: number) {
  const transform = `scaleX(${Math.max(0, Math.min(1, ratio)).toFixed(3)})`;
  if (shownValues.get(element) === transform) return;
  shownValues.set(element, transform);
  element.style.transform = transform;
  // nét bút thì cắt ngắn chứ không co lại, nên CSS cần chính con số
  element.style.setProperty('--ratio', String(Math.max(0, Math.min(1, ratio))));
}

/** Dãy chấm nhỏ thay cho con số: đợt quái, số mạng. */
export function setPips(element: HTMLElement, total: number, lit: number) {
  const key = `${lit}/${total}`;
  if (shownValues.get(element) === key) return;
  shownValues.set(element, key);
  element.replaceChildren(...Array.from({ length: total }, (_, index) => h('u' + (index < lit ? '.on' : ''))));
}

export const setVisible = (element: HTMLElement, isVisible: boolean) => {
  element.style.display = isVisible ? '' : 'none';
};

/** Số viết kèm dấu chấm hàng nghìn, nảy nhẹ mỗi khi tăng. */
export class Counter {
  readonly element: HTMLElement;
  private value: number | null = null;
  constructor(title?: string) {
    this.element = h('span', { title });
  }
  set(value: number) {
    const hasGrown = this.value !== null && value > this.value;
    this.value = value;
    setText(this.element, formatNumber(value));
    if (hasGrown && !reducedMotion) {
      this.element.animate([{ transform: 'scale(1.32)', color: '#fff6c8' }, { transform: 'none' }], {
        duration: 320,
        easing: 'ease-out',
      });
    }
  }
}

/** Thanh máu, linh lực: vệt sáng phía sau rút chậm hơn để thấy vừa mất bao nhiêu. */
export class ValueBar {
  readonly element: HTMLElement;
  private trail = h('i.bar-trail');
  private fill = h('i');
  private label = h('span');
  constructor(kind: 'hp' | 'mp') {
    this.element = h('div.bar.' + kind, {}, this.trail, this.fill, this.label);
  }
  set(ratio: number, text: string) {
    setBar(this.trail, ratio);
    setBar(this.fill, ratio);
    setText(this.label, text);
  }
}
