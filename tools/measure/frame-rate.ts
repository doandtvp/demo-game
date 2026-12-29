/**
 * Nhịp khung hình thật ở những chỗ nặng nhất: treo máy giữa bầy đông và đánh trùm bí cảnh. Đừng làm việc khác trên máy khi đo.
 */
import type { Character, DungeonId, MapId } from '@ctl/shared';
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
    ['Treo máy Dạ Minh Đảo', { ...findStorySave('phap-end'), map: 'da_minh', x: 75, y: 94 }],
    ['Treo máy Trầm Thiên Cung', { ...findStorySave('phap-end'), map: 'tram_thien', x: 56, y: 28 }],
  ];
  for (const [name, save] of crowdedPlaces) {
    const page = await browser.openGame({ save });
    await page.keyboard.press('t');
    await page.waitForTimeout(2500);
    report(name, await runInPage<FrameTimes>(page, 'frame-times.ts'));
    await page.context().close();
  }
  const arenas: [string, DungeonId, number?][] = [
    ['Đánh trùm bí cảnh', 'bi_canh'],
    ['Giữ hải đăng', 'giu_den_bien'],
    ['Đầu Ngư Tinh', 'ngu_tinh', 0],
    ['Gà gáy giả', 'ngu_tinh', 2],
  ];
  for (const [name, id, room] of arenas) {
    const page = await browser.openGame({ save: findStorySave('phap-end') });
    await runInPage(page, 'enter-room.ts', id, room);
    await page.waitForTimeout(3500);
    report(name, await runInPage<FrameTimes>(page, 'frame-times.ts'));
    await page.context().close();
  }
  browser.printErrors();
  await browser.close();
}
