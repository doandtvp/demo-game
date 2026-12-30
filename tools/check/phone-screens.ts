/**
 * Màn hình điện thoại, kể cả máy hẹp, với nhân vật cuối truyện nhiều chữ số nhất: các góc không đè nhau,
 * chạm vùng nào trên bản đồ ra đúng vùng đó, bị từ chối độn thổ thì thấy câu báo và đồng hồ chờ vẫn chạy.
 * Mất chừng 40 giây. Ảnh nằm ở output/screenshots/phone-screens
 */
import type { Page } from 'playwright-core';
import { MAP_ORDER, MAPS } from '@ctl/shared';
import { GameBrowser, saveScreenshot, SCREENS } from '../lib/game-browser';
import { findStorySave } from '../lib/story-saves';

const PHONES = [
  { width: 360, height: 740, isTouch: true },
  { width: 375, height: 667, isTouch: true },
].concat(SCREENS.portrait, SCREENS.phone);
const TOWN = MAP_ORDER.indexOf('thanh_van');
const SECT = MAP_ORDER.indexOf('tien_mon');

/** Những phần trên màn hình chơi có khung đè lên nhau. */
const findOverlaps = (page: Page) =>
  page.evaluate(() => {
    const selectors = ['.player-info .bar', '.player-name span', '.wealth', '.minimap', '.quest-text'].concat(
      '.main-menu',
      '.joystick',
    );
    const boxes = selectors.map(selector => ({
      selector,
      box: document.querySelector(selector)!.getBoundingClientRect(),
    }));
    // các nút xếp vòng cung nên khung vuông của chúng chờm nhau là thường, chỉ xét với những phần khác
    const slots = [...document.querySelectorAll('.action-bar .slot')]
      .map(slot => ({ selector: `nút ${slot.getAttribute('aria-label')}`, box: slot.getBoundingClientRect() }))
      .filter(({ box }) => box.width > 0);
    const isOverlapping = (a: DOMRect, b: DOMRect) =>
      Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 &&
      Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1;
    return boxes.flatMap((first, index) =>
      [...boxes.slice(index + 1), ...slots]
        .filter(second => isOverlapping(first.box, second.box))
        .map(second => `${first.selector} đè ${second.selector}`),
    );
  });

async function openMap(page: Page) {
  await page.locator('.menu-toggle').tap();
  await page.locator('.menu-item[aria-label="Bản đồ"]').tap();
  await page.waitForTimeout(400);
}
/** Chạm đúng tâm một vùng, trả về tên vùng được chọn. */
async function tapMapNode(page: Page, index: number) {
  const { x, y, width, height } = (await page.locator('.map-node').nth(index).boundingBox())!;
  await page.touchscreen.tap(x + width / 2, y + height / 2);
  await page.waitForTimeout(80);
  return page.textContent('.map-footer b');
}
/** Bấm Độn thổ khi linh khí chưa hồi, trả về số giây trong câu báo; 0 nếu câu báo không nằm trên cùng. */
async function readRefusal(page: Page) {
  await page.locator('.map-footer .btn.gold').tap();
  await page.waitForTimeout(400);
  return page.evaluate(() => {
    const toast = [...document.querySelectorAll<HTMLElement>('.toast')].at(-1);
    if (!toast) return 0;
    toast.style.pointerEvents = 'auto';
    const { left, top, width, height } = toast.getBoundingClientRect();
    const isOnTop = toast.contains(document.elementFromPoint(left + width / 2, top + height / 2));
    toast.style.pointerEvents = '';
    return isOnTop ? Number(/chờ (\d+) giây/.exec(toast.textContent ?? '')?.[1]) : 0;
  });
}

export default async function checkPhoneScreens() {
  const browser = await GameBrowser.launch();
  const save = { ...findStorySave('phap-q59+'), gold: 387_847 };
  let failureCount = 0;
  for (const { width, height, isTouch } of PHONES) {
    const expect = (what: string, problems: string[]) => {
      console.log(problems.length ? 'HỎNG' : 'đạt ', `${width}×${height}`, what, problems.join(', '));
      failureCount += problems.length ? 1 : 0;
    };
    const page = await browser.openGame({ width, height, isTouch, save });
    await saveScreenshot(page, `phone-screens/${width}`);
    expect('các góc không đè nhau', await findOverlaps(page));

    await openMap(page);
    const tabs = (await page.locator('.tabs').boundingBox())!;
    expect('hàng thẻ nằm trong màn hình', tabs.x >= 0 && tabs.x + tabs.width <= width ? [] : ['bị cắt']);
    const misses: string[] = [];
    for (const [index, mapId] of MAP_ORDER.entries()) {
      const name = await tapMapNode(page, index);
      if (name !== MAPS[mapId].name) misses.push(`${MAPS[mapId].name} ra ${name}`);
    }
    expect('chạm vùng nào ra vùng đó', misses);

    await tapMapNode(page, TOWN);
    await page.locator('.map-footer .btn.gold').tap();
    await page.waitForTimeout(900);
    await openMap(page);
    await tapMapNode(page, SECT);
    const firstWait = await readRefusal(page);
    await saveScreenshot(page, `phone-screens/${width}-refusal`);
    expect('thấy câu báo linh khí chưa hồi', firstWait > 0 ? [] : ['không thấy']);
    await page.waitForTimeout(2500);
    const secondWait = await readRefusal(page);
    expect('ngồi chờ trong bảng thì số giây vẫn giảm', secondWait < firstWait ? [] : [`${firstWait} → ${secondWait}`]);
    await page.context().close();
  }
  browser.printErrors();
  await browser.close();
  console.log(failureCount ? `${failureCount} chỗ hỏng` : 'Đạt hết');
  process.exitCode = failureCount || browser.errors.length ? 1 : 0;
}
