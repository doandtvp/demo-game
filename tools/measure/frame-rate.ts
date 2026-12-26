/**
 * Nhịp khung hình thật ở những chỗ nặng nhất: treo máy giữa bầy đông và đánh trùm bí cảnh. Đừng làm việc khác trên máy khi đo.
 */
import type { Character, MapId } from '@ctl/shared';
import { GameBrowser, runInPage } from '../lib/game-browser';
import { findStorySave } from '../lib/story-saves';

interface FrameTimes {
  median: number;
  p95: number;
  p99: number;
  worst: number;
  objectCount: number;
}
const report = (name: string, { median, p95, p99, worst, objectCount }: FrameTimes) =>
  console.log(
    `${name}: giữa ${median}ms, p95 ${p95}ms, p99 ${p99}ms, tệ nhất ${worst}ms, ${objectCount} vật trong cảnh`,
  );

export default async function measureFrameRate() {
  const browser = await GameBrowser.launch();
  const farmAt = (save: Character, map: MapId, x: number): Character => ({ ...save, map, x, y: 5 });
  const crowdedPlaces: [string, Character][] = [
    ['Treo máy Huyết Phong Lâm', farmAt(findStorySave('kiem-end'), 'huyet_lam', 40)],
    ['Treo máy Cổ Chiến Trường', farmAt(findStorySave('phap-end'), 'co_chien', 60)],
  ];
  for (const [name, save] of crowdedPlaces) {
    const page = await browser.openGame({ save });
    await page.keyboard.press('t');
    await page.waitForTimeout(2500);
    report(name, await runInPage<FrameTimes>(page, 'frame-times.ts'));
    await page.context().close();
  }
  const page = await browser.openGame({ save: findStorySave('phap-end') });
  await runInPage(page, 'enter-boss-room.ts');
  await page.waitForTimeout(3500);
  report('Đánh trùm bí cảnh', await runInPage<FrameTimes>(page, 'frame-times.ts'));
  browser.printErrors();
  await browser.close();
}
