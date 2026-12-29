/**
 * Bản chỉ chơi một mình, trên bản dựng thật: tạo nhân vật, sang máy thứ hai bằng mã riêng, chơi rẽ nhau, bỏ khỏi máy.
 * Mất chừng 40 giây. Cần npm run build:solo trước. Tham số: [địa chỉ trang đã chạy sẵn, bỏ trống thì tự bật]
 */
import fs from 'node:fs';
import { createServer } from 'node:http';
import type { IncomingMessage } from 'node:http';
import type { AddressInfo } from 'node:net';
import path from 'node:path';
import { text } from 'node:stream/consumers';
import type { Page } from 'playwright-core';
import type { Character } from '@ctl/shared';
import worker from '../../packages/solo-site/src/worker';
import { openSqliteDatabase } from '../../packages/solo-site/test/helpers/sqlite-database';
import { GameBrowser, saveScreenshot, SCREENS } from '../lib/game-browser';

const SITE_DIRECTORY = path.resolve('packages/client/dist-solo');
const CONTENT_TYPES: Record<string, string> = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
const LOAD_TIMEOUT_MS = 30_000;

/** Đóng vai Cloudflare: phát trang tĩnh, còn /api thì đưa cho phần chạy trên mây. */
async function serveSite() {
  if (!fs.existsSync(SITE_DIRECTORY)) throw new Error('Chưa có bản dựng, chạy npm run build:solo trước');
  const DB = openSqliteDatabase();
  const callWorker = async (request: IncomingMessage, url: URL) => {
    const { method, headers } = request;
    const body = method === 'GET' ? undefined : await text(request);
    const authorization = headers.authorization ?? '';
    return worker.fetch(new Request(url, { method, body, headers: { authorization } }), { DB });
  };
  const server = createServer(async (request, response) => {
    const url = new URL(request.url ?? '/', 'http://localhost');
    if (url.pathname.startsWith('/api/')) {
      const answer = await callWorker(request, url);
      response.writeHead(answer.status, { 'content-type': 'application/json' }).end(await answer.text());
      return;
    }
    const filePath = path.join(SITE_DIRECTORY, url.pathname === '/' ? 'index.html' : url.pathname);
    if (!fs.existsSync(filePath)) {
      response.writeHead(404).end();
      return;
    }
    response.writeHead(200, { 'content-type': CONTENT_TYPES[path.extname(filePath)] ?? 'application/octet-stream' });
    response.end(fs.readFileSync(filePath));
  });
  await new Promise<void>(resolve => server.listen(0, resolve));
  return { url: `http://localhost:${(server.address() as AddressInfo).port}/`, stop: () => server.close() };
}

/** Chụp sau khi các nút đã hiện hết. */
async function capture(page: Page, name: string) {
  await page.waitForTimeout(1000);
  await saveScreenshot(page, 'solo-' + name);
}
const enterRoster = (page: Page) => page.click('text=Vào game', { timeout: LOAD_TIMEOUT_MS });
const readSave = (page: Page) =>
  page.evaluate(() => JSON.parse(localStorage.getItem('ctl-save-1') ?? 'null') as Character | null);
/** Sửa thẳng bản lưu trong trình duyệt, coi như đã chơi thêm một đoạn. Trang phải đang ở màn mở đầu. */
const playMore = (page: Page, gold: number) =>
  page.evaluate(amount => {
    const character = JSON.parse(localStorage.getItem('ctl-save-1')!) as Character;
    character.gold += amount;
    localStorage.setItem('ctl-save-1', JSON.stringify(character));
    const link = JSON.parse(localStorage.getItem('ctl-cloud-1')!) as { isDirty: boolean };
    localStorage.setItem('ctl-cloud-1', JSON.stringify({ ...link, isDirty: true }));
  }, gold);

async function startPlaying(page: Page) {
  await enterRoster(page);
  await page.click('.roster-hero .pick-btn');
  await page.waitForSelector('.hud .player-card', { timeout: LOAD_TIMEOUT_MS });
}
/** Bấm qua hội thoại đầu game rồi mở bảng Cài đặt. */
async function openSettings(page: Page) {
  for (let line = 0; line < 12 && (await page.locator('.dialog-box').count()); line++) {
    await page.keyboard.press('e');
    await page.waitForTimeout(120);
  }
  await page.waitForTimeout(400);
  await page.keyboard.press('Escape');
  await page.waitForSelector('.panel .save-code');
}

export default async function checkSoloSite(existingUrl?: string) {
  const site = existingUrl ? { url: existingUrl, stop: () => {} } : await serveSite();
  const browser = await GameBrowser.launch(site.url);
  const failed: string[] = [];
  const expect = (what: string, isRight: boolean) => {
    console.log(isRight ? 'đạt ' : 'HỎNG', what);
    if (!isRight) failed.push(what);
  };

  const phone = await browser.open(SCREENS.portrait);
  await phone.waitForSelector('.plaque', { timeout: LOAD_TIMEOUT_MS });
  expect('không có nút Chơi mạng', (await phone.locator('text=Chơi mạng').count()) === 0);
  await capture(phone, 'title');
  await enterRoster(phone);
  await phone.fill('.creation-form input', 'Lý Vân');
  await phone.click('text=Nhập thế');
  const code = (await phone.textContent('.save-code'))!;
  expect('tạo xong được đưa mã riêng ' + code, /^\w{4}-\w{4}-\w{4}$/.test(code));
  await capture(phone, 'code');
  await phone.setViewportSize({ width: 844, height: 390 });
  await capture(phone, 'code-landscape');
  await phone.setViewportSize({ width: 390, height: 844 });
  await phone.click('text=Vào chơi');
  await phone.waitForSelector('.hud .player-card', { timeout: LOAD_TIMEOUT_MS });
  await openSettings(phone);
  await phone.waitForTimeout(500);
  const panelText = (await phone.textContent('.panel'))!;
  expect('Cài đặt hiện đúng mã', panelText.includes(code));
  expect('Cài đặt báo đã lưu lên mạng', panelText.includes('Đã lưu lên mạng lúc'));
  await capture(phone, 'settings');
  await phone.click('text=Rời game');
  await phone.waitForSelector('.plaque', { timeout: LOAD_TIMEOUT_MS });

  const laptop = await browser.open(SCREENS.phone);
  await laptop.click('text=Nhập mã riêng', { timeout: LOAD_TIMEOUT_MS });
  await laptop.fill('input[name=code]', 'sai mã');
  await laptop.click('text=Lấy nhân vật về');
  expect('mã sai dạng thì được báo', !!(await laptop.textContent('.form-error')));
  await laptop.fill('input[name=code]', code.toLowerCase());
  await capture(laptop, 'restore');
  await laptop.click('text=Lấy nhân vật về');
  await laptop.waitForSelector('.roster-hero .pick-btn');
  expect('máy thứ hai lấy được nhân vật', (await readSave(laptop))?.name === 'Lý Vân');

  const goldBefore = (await readSave(laptop))!.gold;
  await laptop.reload();
  await laptop.waitForSelector('.plaque', { timeout: LOAD_TIMEOUT_MS });
  await playMore(laptop, 111);
  await startPlaying(laptop);
  await laptop.waitForTimeout(800);
  await laptop.close();

  await startPlaying(phone);
  expect('quay lại máy đầu thì chơi tiếp đúng chỗ, không bị hỏi', (await readSave(phone))!.gold === goldBefore + 111);
  await phone.waitForTimeout(500);
  await phone.reload();
  await phone.waitForSelector('.plaque', { timeout: LOAD_TIMEOUT_MS });

  const { errors } = browser;
  console.log('lỗi trình duyệt:', errors.join(' | ') || 'không');
  await checkTwoVersions(browser, phone, code, expect);
  await browser.close();
  site.stop();
  console.log(failed.length ? `${failed.length} chỗ hỏng` : 'Đạt hết');
  process.exitCode = failed.length ? 1 : 0;
}

/** Hai máy cùng chơi thêm từ một bản, rồi chọn, rồi bỏ nhân vật khỏi máy. */
async function checkTwoVersions(
  browser: GameBrowser,
  phone: Page,
  code: string,
  expect: (what: string, isRight: boolean) => void,
) {
  const tablet = await browser.open(SCREENS.desktop);
  await tablet.click('text=Nhập mã riêng', { timeout: LOAD_TIMEOUT_MS });
  await tablet.fill('input[name=code]', code);
  await tablet.click('text=Lấy nhân vật về');
  await tablet.waitForSelector('.roster-hero .pick-btn');
  await tablet.reload();
  await tablet.waitForSelector('.plaque', { timeout: LOAD_TIMEOUT_MS });
  await playMore(tablet, 1000);
  await startPlaying(tablet);
  await tablet.waitForTimeout(800);
  const cloudGold = (await readSave(tablet))!.gold;

  await playMore(phone, 7);
  await enterRoster(phone);
  await phone.click('.roster-hero .pick-btn');
  await phone.waitForSelector('text=Bản ở máy này');
  await capture(phone, 'choose');
  await phone.click('text=Trên mạng');
  await phone.waitForSelector('.hud .player-card', { timeout: LOAD_TIMEOUT_MS });
  expect(
    'chơi rẽ nhau thì được hỏi, chọn bản trên mạng là có đúng bản đó',
    (await readSave(phone))!.gold === cloudGold,
  );

  let question = '';
  phone.once('dialog', dialog => {
    question = dialog.message();
    void dialog.accept();
  });
  await openSettings(phone);
  await phone.click('text=Bỏ khỏi máy này');
  await phone.waitForSelector('.plaque', { timeout: LOAD_TIMEOUT_MS });
  expect('bỏ khỏi máy thì được nhắc mã', question.includes(code));
  expect('máy này không còn nhân vật', (await readSave(phone)) === null);
  await phone.click('text=Nhập mã riêng');
  await phone.fill('input[name=code]', code);
  await phone.click('text=Lấy nhân vật về');
  await phone.waitForSelector('.roster-hero .pick-btn');
  expect('nhập mã thì lấy lại được', (await readSave(phone))?.name === 'Lý Vân');
}
