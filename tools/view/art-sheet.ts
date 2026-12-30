/**
 * Bày các khung hình của quái, nhân vật, hiệu ứng hay đồ vật ra một tấm, lưu vào output/screenshots.
 * Mỗi món viết loại:mã, nhiều món cách nhau bằng dấu phẩy. Thêm bậc 1 hoặc 2 để xem tinh anh, thủ lĩnh.
 * Ví dụ: view/art-sheet mob:kiem_ngu
 *        view/art-sheet npc:hai_ba,effect:hit,prop:lamp
 *        view/art-sheet mob:ngao_dao 2
 *        view/art-sheet hero:kiem-3 (phái và bậc trang bị)
 */
import { GameBrowser, runInPage, saveScreenshot } from '../lib/game-browser';

export default async function viewArtSheet(items = 'mob:kiem_ngu', rank = '0') {
  const browser = await GameBrowser.launch();
  const page = await browser.open({ width: 1540, height: 700 });
  await runInPage(page, 'draw-art-sheet.ts', items.split(','), Number(rank));
  const name = `art-${items.replaceAll(':', '-').replaceAll(',', '_').slice(0, 80)}`;
  console.log('Đã lưu', await saveScreenshot(page, name, true));
  browser.printErrors();
  await browser.close();
}
