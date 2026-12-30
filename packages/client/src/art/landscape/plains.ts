/** Đồng ruộng nhìn từ trên cao, lấp khoảng giữa chân rặng cây xa và mái nhà khi người chơi leo lên chỗ cao. */
import { mixColor, rgb } from '../drawing/colors';
import { hash2d, noise } from '../drawing/math';
import { ditherAt, paintPixels } from '../drawing/dither';
import { STRIP_WIDTH } from './mountains';

interface FieldColors {
  /** Màu các thửa, lấy ngẫu nhiên. */
  crops: string[];
  bank: string;
  /** Màu hơi sương phủ lên những thửa xa nhất. */
  haze: string;
}
/** Thửa xa thì hẹp, càng gần càng rộng. */
const ROW_HEIGHTS = [7, 9, 12, 16, 21, 27, 35, 44, 56, 70, 86];

export function drawPaddies({ crops, bank, haze }: FieldColors) {
  const colors = crops.map(color => rgb(color));
  const bankColor = rgb(bank);
  const hazeColor = rgb(haze);
  const height = ROW_HEIGHTS.reduce((sum, row) => sum + row, 0);
  const rows: { top: number; size: number; index: number }[] = [];
  let top = 0;
  ROW_HEIGHTS.forEach((size, index) => {
    rows.push({ top, size, index });
    top += size;
  });
  return paintPixels(STRIP_WIDTH, height, (px, py) => {
    // bờ ruộng lượn theo thế đất
    const y = py + (noise(px / 64, 3, 16) - 0.5) * 8;
    const row = rows.find(candidate => y < candidate.top + candidate.size) ?? rows[rows.length - 1];
    const { size, index } = row;
    const count = Math.max(4, Math.round(STRIP_WIDTH / (size * 4.2)));
    const width = STRIP_WIDTH / count;
    const shifted = (px + (index % 2) * width * 0.5 + (y - row.top) * 0.5 + STRIP_WIDTH) % STRIP_WIDTH;
    const plot = Math.floor(shifted / width);
    const inPlot = shifted - plot * width;
    const down = y - row.top;
    const bankSize = 0.8 + index * 0.22;
    const distance = Math.max(0, 1 - py / (height * 0.55));
    let color = colors[Math.floor(hash2d(plot + index * 31, index) * colors.length)];
    if (down < bankSize || inPlot < bankSize) {
      color = mixColor(bankColor, color, 0.2);
    } else {
      // luống lúa
      const furrow = Math.floor(down / (1.6 + index * 0.35)) % 2 === 0;
      color = mixColor(color, bankColor, furrow ? 0.14 : 0);
      const isSunny = noise(px / 32, py * 0.05, 32) > 0.5 + ditherAt(px, py) * 0.2;
      color = isSunny ? mixColor(color, hazeColor, 0.12) : color;
    }
    return mixColor(color, hazeColor, distance * 0.55);
  });
}
