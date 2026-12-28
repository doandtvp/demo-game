/**
 * Vào thẳng phòng vượt ải, để bot đánh và chụp mỗi thế đánh của quái một tấm; mỗi phòng ghép thành một ảnh.
 * Tham số: <bản lưu> <nơi vượt ải> [các phòng, đếm từ 0, cách nhau dấu phẩy] [desktop | phone | portrait] [số giây xem]
 * Quái ngoài trời thì thay số phòng bằng chỗ đứng, viết cột:hàng; bản lưu phải đang có nhiệm vụ đánh nó.
 * Ví dụ: view/boss-moves kiem-q52+ ngu_tinh 0,1,2
 *        view/boss-moves kiem-q48+ da_minh 60:16 phone
 */
import { writeFileSync } from 'node:fs';
import type { MapId } from '@ctl/shared';
import { GameBrowser, runInPage } from '../lib/game-browser';
import { outputPath } from '../lib/output';
import { findStorySave } from '../lib/story-saves';

const COLUMNS = 3;
const SCREENS = {
  desktop: { width: 960, height: 540 },
  phone: { width: 844, height: 390, isTouch: true },
  portrait: { width: 390, height: 844, isTouch: true },
};
interface Shot {
  move: string;
  image: string;
}

export default async function viewBossMoves(
  saveName: string,
  map: string,
  places = '0',
  device: keyof typeof SCREENS = 'desktop',
  seconds = '30',
) {
  const save = findStorySave(saveName);
  const browser = await GameBrowser.launch();
  const watch = async (place: string) => {
    const [x, y] = place.split(':').map(Number);
    const isOutdoors = y !== undefined;
    const start = isOutdoors ? { ...save, map: map as MapId, x, y } : save;
    const page = await browser.openGame({ ...SCREENS[device], save: start });
    if (!isOutdoors) {
      await runInPage(page, 'enter-room.ts', map, x);
    }
    const endsAt = Date.now() + Number(seconds) * 1000;
    const shots: Shot[] = [];
    while (Date.now() < endsAt) {
      const move = await runInPage<string | null>(page, 'watch-moves.ts', endsAt - Date.now());
      if (!move) break;
      const image = await page.screenshot({ type: 'jpeg', quality: 90 });
      shots.push({ move, image: image.toString('base64') });
    }
    const sheet = await page.context().newPage();
    await sheet.setViewportSize({ width: 1800, height: 600 });
    await sheet.setContent(sheetOf(shots));
    const filePath = outputPath(`screenshots/moves-${map}-${place.replace(':', '-')}-${device}.png`);
    writeFileSync(filePath, await sheet.screenshot({ fullPage: true }));
    console.log(`${map} ${place}, ${shots.length} thế đánh:`, shots.map(({ move }) => move).join(', '));
    console.log('Đã lưu', filePath);
    await page.context().close();
  };
  await Promise.all(places.split(',').map(watch));
  browser.printErrors();
  await browser.close();
}

const sheetOf = (shots: Shot[]) => {
  const cells = shots.map(({ move, image }) => `<figure><img src="data:image/jpeg;base64,${image}">${move}</figure>`);
  return `<style>body{margin:0;display:grid;grid-template-columns:repeat(${COLUMNS},1fr);background:#222;color:#fff;font:15px sans-serif}
    figure{margin:3px}img{display:block;width:100%}</style>${cells.join('')}`;
};
