/**
 * Bot chơi cốt truyện trên giao diện thật, tua nhanh, bấm đúng những nút người chơi bấm. Bắt lỗi kẹt bảng, rò hình.
 * Tham số: [kiem|phap|the|cung|cam|anh] [tốc độ = 30] [bản lưu để bắt đầu, - là nhân vật mới] [số giây tối đa = 95]
 */
import type { Page } from 'playwright-core';
import { CLASS_IDS, QUESTS } from '@ctl/shared';
import type { BotProgress, BotSummary } from '../in-page/story-bot-on-screen';
import { parseClassId } from '../lib/format';
import { GameBrowser, runInPage, saveScreenshot } from '../lib/game-browser';
import { findStorySave } from '../lib/story-saves';

const POLL_MS = 700;
const MAX_ERRORS = 5;
/** Đồng hồ trong game đứng im lâu chừng này là bot đang kẹt ở một bảng hay một câu thoại. */
const STUCK_MS = 10_000;

async function createCharacter(page: Page, classIndex: number) {
  await page.click('text=Chơi một mình', { timeout: 30_000 });
  await page.fill('.creation-form input', 'Thử Kiếm');
  await page.click(`.class-choice >> nth=${classIndex}`);
  await page.click('text=Nhập thế');
  await page.waitForTimeout(400);
}

export default async function checkBrowserStory(className = 'kiem', speed = '30', saveName = '-', limit = '95') {
  const classId = parseClassId(className);
  const browser = await GameBrowser.launch();
  const save = saveName === '-' ? null : findStorySave(saveName);
  const page = save ? await browser.openGame({ save }) : await browser.open();
  if (!save) {
    await createCharacter(page, CLASS_IDS.indexOf(classId));
  }
  await runInPage(page, 'story-bot-on-screen.ts', classId, Number(speed));

  const startedAt = Date.now();
  const readProgress = () => page.evaluate<BotProgress>('botProgress()');
  let progress = await readProgress();
  let lastWave = 0;
  let movedAt = startedAt;
  while (
    progress.questIndex < QUESTS.length &&
    Date.now() - startedAt < Number(limit) * 1000 &&
    Date.now() - movedAt < STUCK_MS &&
    browser.errors.length < MAX_ERRORS
  ) {
    await page.waitForTimeout(POLL_MS);
    const { playSeconds } = progress;
    progress = await readProgress();
    if (progress.playSeconds !== playSeconds) {
      movedAt = Date.now();
    }
    if (progress.tribulationWave && progress.tribulationWave !== lastWave) {
      lastWave = progress.tribulationWave;
      await saveScreenshot(page, `browser-story/${classId}-thiên-kiếp-${lastWave}`);
    }
  }

  const isDone = progress.questIndex >= QUESTS.length;
  const isStuck = !isDone && Date.now() - movedAt >= STUCK_MS;
  console.log(isDone ? 'Xong cốt truyện:' : isStuck ? 'KẸT:' : 'Hết giờ, chưa xong truyện:', progress);
  console.log(await page.evaluate<BotSummary>('botSummary()'));
  await page.waitForTimeout(POLL_MS);
  await saveScreenshot(page, `browser-story/${classId}-cuối`);
  browser.printErrors();
  await browser.close();
  process.exitCode = browser.errors.length || isStuck ? 1 : 0;
}
