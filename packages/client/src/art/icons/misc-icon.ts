import { PixelCanvas } from '../drawing/pixel-canvas';
import { cachedImage } from './image-cache';

type MiscIcon = 'gold' | 'stone' | 'hp' | 'mp' | 'dash' | 'fly' | 'attack' | 'jump' | 'locked' | 'unlocked';

export const miscIcon = (kind: MiscIcon): string =>
  cachedImage(`misc-${kind}`, () => {
    const pixels = new PixelCanvas(24, 24);
    if (kind === 'gold') {
      pixels
        .ellipse(12, 12, 8, 8, '#ffc840')
        .rect(9, 9, 7, 7, '#b87820')
        .rect(11, 11, 3, 3, '#ffe890')
        .pixel(7, 7, '#ffffff');
    }
    if (kind === 'stone') {
      pixels
        .triangle(3, 11, 12, 2, 21, 11, '#8ae0ff')
        .triangle(3, 11, 21, 11, 12, 22, '#3a90d8')
        .triangle(8, 11, 12, 3, 13, 11, '#e0f8ff');
    }
    if (kind === 'hp' || kind === 'mp') {
      const colors = kind === 'hp' ? ['#e0404a', '#ffb0b0'] : ['#3a78e8', '#b8d8ff'];
      pixels
        .rect(9, 2, 6, 5, '#c89a60')
        .rect(8, 6, 8, 2, '#8a6240')
        .ellipse(12, 15, 7, 7, colors[0])
        .ellipse(9, 12, 2, 2, colors[1]);
    }
    if (kind === 'dash') {
      pixels
        .triangle(9, 4, 9, 20, 21, 12, '#ffffff')
        .rect(2, 7, 6, 2, '#9fd0ff')
        .rect(0, 11, 7, 2, '#9fd0ff')
        .rect(2, 15, 6, 2, '#9fd0ff');
    }
    if (kind === 'fly') {
      pixels
        .line(2, 17, 21, 11, '#bfe8ff', 3)
        .line(2, 16, 20, 11, '#ffffff', 1)
        .line(5, 12, 8, 19, '#ffd070', 2)
        .triangle(9, 11, 14, 2, 17, 9, '#ffffff');
    }
    if (kind === 'attack') {
      pixels.line(5, 19, 19, 5, '#e4f4ff', 4).line(6, 17, 18, 5, '#ffffff', 1).line(4, 14, 10, 20, '#ffd070', 2);
    }
    if (kind === 'jump') {
      pixels.triangle(4, 12, 20, 12, 12, 3, '#ffffff').rect(9, 12, 7, 8, '#ffffff');
    }
    if (kind === 'locked' || kind === 'unlocked') {
      // khóa đồng; mở thì quai nhấc lên một bên
      const lift = kind === 'locked' ? 0 : 3;
      pixels
        .rect(7, 5 - lift, 2, 8, '#c9b48a')
        .rect(9, 3 - lift, 6, 2, '#efe0b8')
        .rect(15, 5 - lift, 2, 8 - lift * 2, '#a8906a')
        .rect(5, 11, 14, 10, '#d09a3c')
        .rect(5, 11, 14, 2, '#ffd98a')
        .rect(17, 13, 2, 8, '#94661e')
        .rect(11, 14, 3, 2, '#4a2c12')
        .rect(12, 16, 1, 3, '#4a2c12');
    }
    return pixels.outline().canvas;
  });
