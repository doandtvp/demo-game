export type Child = Node | string | null | undefined | false;
type Attributes = Record<string, unknown>;

export const reducedMotion = matchMedia('(prefers-reduced-motion:reduce)').matches;

/** Tạo phần tử: h('div.lớp-1.lớp-2', {thuộc tính, onclick…}, ...con). Bỏ qua thuộc tính và con rỗng. */
export function h<K extends HTMLElement = HTMLElement>(
  selector: string,
  attributes: Attributes = {},
  ...children: Child[]
): K {
  const [tag, ...classes] = selector.split('.');
  const element = document.createElement(tag || 'div') as K;
  if (classes.length) {
    element.className = classes.join(' ');
  }
  for (const [name, value] of Object.entries(attributes)) {
    if (value === undefined || value === false || value === null) continue;
    if (name.startsWith('on')) {
      element.addEventListener(name.slice(2), value as EventListener);
    } else if (name === 'style') {
      element.style.cssText = String(value);
    } else {
      element.setAttribute(name, value === true ? '' : String(value));
    }
  }
  element.append(...children.filter((child): child is Node | string => !!child));
  return element;
}
export const img = (src: string, className = 'pixelated') =>
  h('img', { src, class: className, alt: '', draggable: 'false' });

/** Một mục nhỏ gồm hình và chữ: số vàng, số đan… */
export const chip = (icon: string, text: string) => h('span.chip', {}, img(icon), text);

export const formatNumber = (value: number) => Math.floor(value).toLocaleString('vi-VN');
