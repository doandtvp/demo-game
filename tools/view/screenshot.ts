/**
 * Vào game bằng một bản lưu giữa truyện, mở bảng nếu muốn, chụp lại vào output/screenshots.
 * Tham số: [bản lưu: kiem-q12, kiem-q12+ (đã nhận), kiem-end…] [bảng: bag, stats, skills, quests, map, farm…, - là không mở] [phone | portrait]
 * Ví dụ: view/screenshot phap-q20+ skills phone
 */
import { GameBrowser, runInPage, saveScreenshot, SCREENS } from '../lib/game-browser';
import { findStorySave } from '../lib/story-saves';

export default async function viewScreenshot(saveName = 'kiem-q12+', panel = '', device?: 'phone' | 'portrait') {
  const save = findStorySave(saveName);
  const browser = await GameBrowser.launch();
  const page = await browser.openGame({ ...(device && SCREENS[device]), save });
  if (panel && panel !== '-') {
    await runInPage(page, 'open-panel.ts', panel);
    await page.waitForTimeout(400);
  }
  const name = [saveName, panel, device].filter(part => part && part !== '-').join('-');
  console.log('Đã lưu', await saveScreenshot(page, name));
  browser.printErrors();
  await browser.close();
}
