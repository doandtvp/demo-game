/**
 * Chụp vài chỗ trên một bản đồ, xếp chồng thành một ảnh trong output/screenshots. Mỗi chỗ viết cột,hàng tính bằng ô.
 * Tham số: [bản đồ] [các chỗ, cách nhau bằng dấu /] [phone | portrait | wide] [bản lưu]
 * Ví dụ: view/place thanh_van 20,21/33,9/60,21
 *        view/place truc_lam 60,30 portrait kiem-q12+
 */
import { isMapId } from '@ctl/shared';
import { GameBrowser, runInPage, SCREENS } from '../lib/game-browser';
import { writeOutput } from '../lib/output';
import { findStorySave } from '../lib/story-saves';

const DEVICES = { ...SCREENS, wide: { width: 1920, height: 1080 } };
const SETTLE_MS = 2600;

export default async function viewPlace(
  mapId = 'thanh_van',
  spots = '20,21',
  device: keyof typeof DEVICES = 'desktop',
  saveName = 'kiem-end',
) {
  if (!isMapId(mapId)) throw new Error(`Không có bản đồ "${mapId}"`);
  const places = spots.split('/').map(spot => spot.split(',').map(Number));
  const browser = await GameBrowser.launch();
  const page = await browser.openGame({ ...DEVICES[device], save: findStorySave(saveName) });
  await page.addStyleTag({ content: '.hud, .banner, .toasts { visibility: hidden !important }' });
  const shots: Buffer[] = [];
  for (const [x, y] of places) {
    await runInPage(page, 'go-to.ts', mapId, x, y, SETTLE_MS);
    shots.push(await page.screenshot());
  }
  const sheet = await browser.open({ width: DEVICES[device].width, height: 400 });
  await sheet.setContent(
    `<body style="margin:0;background:#111">${shots
      .map(
        shot => `<img style="display:block;margin-bottom:6px" src="data:image/png;base64,${shot.toString('base64')}">`,
      )
      .join('')}</body>`,
  );
  await sheet.waitForTimeout(200);
  console.log('Đã lưu', writeOutput(`screenshots/place-${mapId}.png`, await sheet.screenshot({ fullPage: true })));
  browser.printErrors();
  await browser.close();
}
