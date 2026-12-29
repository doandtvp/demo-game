/**
 * Đi hết các vùng trong một phiên chơi rồi xem hình trong bộ nhớ lên tới đâu. Phải dừng ở một mức, không được cộng dồn theo số vùng.
 */
import { MAP_ORDER } from '@ctl/shared';
import { GameBrowser, runInPage } from '../lib/game-browser';
import { findStorySave } from '../lib/story-saves';

type TextureMemory = { textures: number; megabytes: number };
/** Nhiều hơn mức này thì điện thoại 3–4 GB bộ nhớ dễ bị trình duyệt đóng trang. */
const LIMIT_MB = 260;

export default async function measureMemory() {
  const browser = await GameBrowser.launch();
  const page = await browser.openGame({ save: findStorySave('kiem-end'), width: 844, height: 390, isTouch: true });
  const report = (place: string, { textures, megabytes }: TextureMemory) =>
    console.log(`${place.padEnd(12)} ${megabytes} MB, ${textures} hình`);
  report('mới vào', await runInPage<TextureMemory>(page, 'texture-memory.ts'));
  let most = 0;
  for (const mapId of MAP_ORDER) {
    const memory = await runInPage<TextureMemory>(page, 'texture-memory.ts', mapId);
    most = Math.max(most, memory.megabytes);
    report(mapId, memory);
  }
  console.log(most > LIMIT_MB ? `QUÁ MỨC: ${most} MB, cho phép ${LIMIT_MB} MB` : `Cao nhất ${most} MB, đạt`);
  browser.printErrors();
  await browser.close();
}
