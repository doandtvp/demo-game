import path from 'node:path';
import { chromium } from 'playwright-core';
import type { Page } from 'playwright-core';
import { createServer } from 'vite';
import type { Character } from '@ctl/shared';
import { outputPath } from './output';

export interface OpenOptions {
  width?: number;
  height?: number;
  isTouch?: boolean;
  /** Bản lưu có sẵn trong trình duyệt. */
  save?: Character;
  /** Chạy trong trang trước mọi mã của game. */
  beforeLoad?: () => void;
}
const LEARNED_HINTS = ['move', 'jump', 'atk', 'dash'];

/** Trang game chạy bằng Edge ẩn, có máy chủ web riêng nên không cần bật npm run dev. */
export const SCREENS = {
  desktop: { width: 960, height: 540 },
  phone: { width: 844, height: 390, isTouch: true },
  portrait: { width: 390, height: 844, isTouch: true },
};

export class GameBrowser {
  readonly errors: string[] = [];
  private constructor(
    private browser: Awaited<ReturnType<typeof chromium.launch>>,
    private site: Awaited<ReturnType<typeof createServer>> | null,
    readonly url: string,
  ) {}
  /** existingUrl: dùng trang đã chạy sẵn thay vì tự bật. */
  static async launch(existingUrl?: string): Promise<GameBrowser> {
    const browser = await chromium.launch({ channel: 'msedge' });
    if (existingUrl) return new GameBrowser(browser, null, existingUrl);
    const root = path.resolve('packages/client');
    const site = await createServer({
      root,
      configFile: path.join(root, 'vite.config.ts'),
      server: { port: 5190, strictPort: false, hmr: false },
      logLevel: 'error',
    });
    await site.listen();
    return new GameBrowser(browser, site, site.resolvedUrls!.local[0]);
  }
  async close() {
    await this.browser.close();
    await this.site?.close();
  }

  /** Mở trang ở màn hình mở đầu. */
  async open({ width = 1280, height = 720, isTouch = false, save, beforeLoad }: OpenOptions = {}): Promise<Page> {
    const context = await this.browser.newContext({
      viewport: { width, height },
      hasTouch: isTouch,
      isMobile: isTouch,
    });
    if (beforeLoad) {
      await context.addInitScript(beforeLoad);
    }
    await context.addInitScript(
      ([saveJson, hintsJson]) => {
        if (saveJson && !localStorage.getItem('ctl-save-1')) {
          localStorage.setItem('ctl-save-1', saveJson);
          localStorage.setItem('ctl-tips', hintsJson);
        }
      },
      [save ? JSON.stringify(save) : '', JSON.stringify(LEARNED_HINTS)],
    );
    const page = await context.newPage();
    page.setDefaultTimeout(6000);
    this.watchErrors(page);
    await page.goto(this.url, { timeout: 30_000 });
    return page;
  }
  /** Mở trang và vào thẳng game bằng bản lưu. */
  async openGame(options: OpenOptions & { save: Character }): Promise<Page> {
    const page = await this.open(options);
    await page.click('text=Chơi một mình', { timeout: 30_000 });
    await page.click('.roster-hero .pick-btn');
    await page.waitForSelector('.hud .player-card');
    await page.waitForTimeout(700);
    return page;
  }
  private watchErrors(page: Page) {
    page.on('console', message => {
      if (message.type() === 'error') {
        this.errors.push(message.text());
      }
    });
    page.on('pageerror', error => this.errors.push('LỖI TRANG ' + (error.stack ?? error.message).slice(0, 400)));
  }
  printErrors() {
    console.log('lỗi trình duyệt:', this.errors.slice(0, 5).join(' | ') || 'không');
  }
}

export const saveScreenshot = async (page: Page, name: string, isFullPage = false) => {
  const filePath = outputPath(`screenshots/${name}.png`);
  await page.screenshot({ path: filePath, fullPage: isFullPage });
  return filePath;
};

/**
 * Chạy hàm `run` của một file trong tools/in-page ngay trên trang và lấy kết quả về.
 * File đó do Vite phục vụ nên nhập được mã của game như bình thường.
 */
export function runInPage<Result>(page: Page, fileName: string, ...args: unknown[]): Promise<Result> {
  const url = '/@fs/' + path.resolve('tools/in-page', fileName).replaceAll('\\', '/');
  return page.evaluate(`import(${JSON.stringify(url)}).then(module => module.run(...${JSON.stringify(args)}))`);
}
