import type { ElementId } from '@ctl/shared';
import { PixelCanvas } from '../drawing/pixel-canvas';

export interface ElementColors {
  base: string;
  light: string;
  dark: string;
}
export const ELEMENT_COLORS: Record<ElementId, ElementColors> = {
  kim: { base: '#d8c070', light: '#fff4c0', dark: '#8a7030' },
  moc: { base: '#5fae50', light: '#c0f0a0', dark: '#2f6a30' },
  thuy: { base: '#4a9ae0', light: '#c8ecff', dark: '#1f5aa0' },
  hoa: { base: '#e8562e', light: '#ffd070', dark: '#a02a18' },
  tho: { base: '#b07c48', light: '#ecc890', dark: '#6e4720' },
};

/** Hình 7×7 đứng cạnh tên quái: b màu chính, l chỗ sáng, d chỗ tối. */
const SIGNS: Record<ElementId, readonly string[]> = {
  kim: ['.....bl', '....blb', 'd..blb.', '.dblb..', '..db...', '.d.d...', 'd...d..'],
  moc: ['....bbb', '..bbllb', '.bblbdb', '.blbdb.', '.bbdb..', '.dbb...', 'd......'],
  thuy: ['...b...', '...b...', '..bbb..', '.bbbbb.', '.blbbd.', '.bllbd.', '..bbb..'],
  hoa: ['...b...', '..bb...', '..bbb.b', '.bblbbb', '.bllbbd', '.blllbd', '..blb..'],
  tho: ['..l....', '.lbb...', '.lbb.l.', 'lbbblbb', 'lbbbbbb', 'bbbddbb', 'ddddddd'],
};

/** Dấu ngũ hành cỡ nhỏ để vẽ thẳng trong cảnh chơi. */
export function drawElementSign(element: ElementId): HTMLCanvasElement {
  const { base, light, dark } = ELEMENT_COLORS[element];
  const colors: Record<string, string> = { b: base, l: light, d: dark };
  const pixels = new PixelCanvas(9, 9);
  for (const [y, row] of SIGNS[element].entries()) {
    for (const [x, sign] of [...row].entries()) {
      if (sign !== '.') {
        pixels.pixel(x + 1, y + 1, colors[sign]);
      }
    }
  }
  return pixels.outline().canvas;
}
