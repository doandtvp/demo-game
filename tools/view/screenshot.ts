/**
 * Vào game bằng một bản lưu giữa truyện, mở bảng nếu muốn, chụp lại vào output/screenshots.
 * Tham số: [bản lưu: kiem-q12, kiem-q12+ (đã nhận), kiem-end…] [bảng: bag, stats, skills, quests, map, farm…] [phone]
 * Ví dụ: view/screenshot phap-q20+ skills phone
 */
import { GameBrowser, runInPage, saveScreenshot } from '../lib/game-browser';
import { findStorySave } from '../lib/story-saves';

export default async function viewScreenshot(saveName = 'kiem-q12+', panel = '', device = '') {
  const save = findStorySave(saveName);
  const isPhone = device === 'phone';
  const browser = await GameBrowser.launch();
  const size = isPhone ? { width: 844, height: 390, isTouch: true } : {};
  const page = await browser.openGame({ ...size, save });
  if (panel && panel !== '-') {
    await runInPage(page, 'open-panel.ts', panel);
    await page.waitForTimeout(400);
  }
  const name = [saveName, panel, device].filter(part => part && part !== '-').join('-');
  console.log('Đã lưu', await saveScreenshot(page, name));
  browser.printErrors();
  await browser.close();
}
