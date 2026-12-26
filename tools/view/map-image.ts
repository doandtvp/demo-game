/**
 * Chụp trọn một bản đồ kèm chỗ quái đứng, lưu vào output/screenshots.
 * Ô đỏ là quái, vàng là thủ lĩnh, xanh là cổng, trắng là đồ vật.
 * Ví dụ: view/map-image truc_lam
 */
import { isMapId } from '@ctl/shared';
import { GameBrowser, runInPage, saveScreenshot } from '../lib/game-browser';

export default async function viewMapImage(mapId = 'linh_dien') {
  if (!isMapId(mapId)) throw new Error(`Không có bản đồ "${mapId}"`);
  const browser = await GameBrowser.launch();
  const page = await browser.open({ width: 1990, height: 700 });
  await runInPage(page, 'draw-whole-map.ts', mapId);
  console.log('Đã lưu', await saveScreenshot(page, `map-${mapId}`, true));
  browser.printErrors();
  await browser.close();
}
