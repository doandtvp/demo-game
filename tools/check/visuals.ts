/**
 * Dấu vân tay của hình: mọi hình vẽ sẵn, và các cảnh chạy theo kịch bản với đồng hồ và số ngẫu nhiên cố định.
 * Trước khi sửa: check/visuals save. Sửa xong: check/visuals. Cảnh nào khác thì xem ảnh trong output/scenes.
 * Đang sửa riêng hình vẽ thì check/visuals art cho nhanh, bỏ qua phần diễn cảnh.
 * Mốc chỉ dùng được trên cùng một máy, vì card đồ họa khác nhau tô điểm ảnh hơi khác nhau.
 */
import { compareWithBaseline } from '../lib/baseline';
import { GameBrowser, runInPage } from '../lib/game-browser';
import { writeOutput } from '../lib/output';
import { SCENES } from '../lib/scenes';
import type { Scene } from '../lib/scenes';
import { findStorySave } from '../lib/story-saves';
import { installVirtualTime } from '../lib/virtual-time';

const SCENES_AT_ONCE = 2;
/** Máy đang chật bộ nhớ thì Edge hay tự đóng trang giữa chừng. Cảnh diễn lại từ đầu ra y hệt nên cứ mở trang khác mà diễn. */
const TRIES_PER_SCENE = 3;
type Prints = Record<string, string>;

async function printArt(browser: GameBrowser): Promise<Prints> {
  const parts = ['maps', 'mobs', 'others'];
  const results = await Promise.all(
    parts.map(async part => {
      const page = await browser.open();
      const prints = await runInPage<Prints>(page, 'art-fingerprints.ts', part);
      await page.context().close();
      return prints;
    }),
  );
  return Object.assign({}, ...results) as Prints;
}
async function printScene(browser: GameBrowser, scene: Scene): Promise<Prints> {
  const save = { ...findStorySave(scene.save), ...scene.place };
  const page = await browser.open({ width: 720, height: 440, save, beforeLoad: installVirtualTime });
  const { frames, image } = await runInPage<{ frames: string[]; image: string }>(page, 'play-scene.ts', scene.script);
  await page.context().close();
  writeOutput(`scenes/${scene.name}.png`, Buffer.from(image.split(',')[1], 'base64'));
  return Object.fromEntries(frames.map((print, i) => [`cảnh ${scene.name} khung ${(i + 1) * 15}`, print]));
}

async function printSceneSurely(browser: GameBrowser, scene: Scene): Promise<Prints> {
  for (let attempt = 1; ; attempt++) {
    try {
      return await printScene(browser, scene);
    } catch (error) {
      const isPageLost = error instanceof Error && error.message.includes('Target crashed');
      if (!isPageLost || attempt === TRIES_PER_SCENE) throw error;
      console.log(`cảnh ${scene.name}: Edge sập trang, diễn lại`);
    }
  }
}

export default async function checkVisuals(mode?: 'save' | 'art') {
  const browser = await GameBrowser.launch();
  const prints = await printArt(browser);
  console.log(`${Object.keys(prints).length} hình vẽ sẵn`);
  const pending = mode === 'art' ? [] : [...SCENES];
  const work = async () => {
    for (let scene = pending.shift(); scene; scene = pending.shift()) {
      Object.assign(prints, await printSceneSurely(browser, scene));
      console.log(`xong cảnh ${scene.name}`);
    }
  };
  await Promise.all(Array.from({ length: SCENES_AT_ONCE }, work));
  browser.printErrors();
  await browser.close();
  compareWithBaseline('visuals', prints, mode);
}
