export type Child = Node | string | null | undefined | false;
/** Tạo phần tử: h('div.ten#id', {thuộc tính}, ...con) */
export function h<K extends HTMLElement = HTMLElement>(sel: string, at: Record<string, unknown> = {}, ...kids: Child[]): K {
  const [tag, ...cls] = sel.split('.'), e = document.createElement(tag || 'div') as K; if (cls.length) e.className = cls.join(' ');
  for (const [k, v] of Object.entries(at)) { if (v === undefined || v === false || v === null) continue; if (k.startsWith('on')) e.addEventListener(k.slice(2), v as EventListener); else if (k === 'style') e.style.cssText = String(v); else if (k === 'html') e.innerHTML = String(v); else e.setAttribute(k, v === true ? '' : String(v)); }
  for (const c of kids) if (c) e.append(c); return e;
}
export const img = (src: string, cls = 'px') => h('img', { src, class: cls, alt: '', draggable: 'false' });
export const fmt = (n: number) => Math.floor(n).toLocaleString('vi-VN');
