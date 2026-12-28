import { currentStep, DUNGEONS } from '@ctl/shared';
import type { ClassId } from '@ctl/shared';
import { StoryBot } from '../../packages/shared/test/helpers/story-bot';
import { gameApp } from './game-window';

const FRAME_MS = 1000 / 60;
/** Nút trên thẻ và bảng, thử lần lượt từ trên xuống. */
const WANTED_BUTTONS = ['Mặc ngay', 'Nhận lệnh', 'Bước lên', 'Tiếp tục'];

export interface BotProgress {
  questIndex: number;
  level: number;
  playSeconds: number;
  deaths: number;
  map: string;
  tribulationWave: number;
}
export interface BotSummary {
  /** Mỗi nhiệm vụ một dòng: số thứ tự, cấp, giây đã chơi, số lần ngã. */
  questLog: string[];
  clicks: Record<string, number>;
  sceneObjects: number;
  domNodes: number;
  frameMsMedian: number;
  frameMsWorst1Percent: number;
}
interface BotWindow {
  botProgress(): BotProgress;
  botSummary(): BotSummary;
}
export const botWindow = () => window as unknown as BotWindow;

/** Bot điều khiển nhân vật; lời thoại, thẻ và bảng thì bấm bằng nút thật trên màn hình. */
export function run(classId: ClassId, speed: number) {
  const app = gameApp();
  const bot = new StoryBot(classId, 1);
  bot.game = app.game!;
  const questLog: string[] = [];
  const clicks: Record<string, number> = {};
  const frameTimes: number[] = [];
  let tick = 0;
  let lastFrameAt = performance.now();
  let lastQuestIndex = bot.game.character.quest.index;

  const click = (element: HTMLElement) => {
    const label = element.textContent!.slice(0, 18);
    clicks[label] = (clicks[label] ?? 0) + 1;
    element.click();
  };
  const clickThroughModal = () => {
    const modal = document.querySelector('.modal')!;
    const buttons = [...modal.querySelectorAll<HTMLButtonElement>('.btn')].filter(button => !button.disabled);
    const findButton = (label: string) => buttons.find(button => button.textContent!.startsWith(label));
    const dialog = modal.querySelector<HTMLElement>('.dialog-box');
    if (dialog) {
      const step = currentStep(bot.game.character);
      const enterButton = step?.type === 'dungeon' && findButton(DUNGEONS[step.map].texts.enter);
      click(enterButton || dialog);
      return;
    }
    const wanted = WANTED_BUTTONS.map(findButton).find(Boolean);
    const altarButton = modal.querySelector<HTMLButtonElement>('.panel-altar .btn.gold:not(:disabled)');
    const button = wanted ?? altarButton ?? modal.querySelector<HTMLElement>('.close-btn');
    if (button) {
      click(button);
    }
  };

  app.controls.readInput = () => bot.think(tick++);
  app.save = () => {};
  const updateOnce = app.update.bind(app);
  app.update = () => {
    const now = performance.now();
    frameTimes.push(now - lastFrameAt);
    lastFrameAt = now;
    for (let step = 0; step < speed; step++) {
      app.freezeMs = 0;
      if (app.ui.isBlocking) {
        clickThroughModal();
        break;
      }
      updateOnce(FRAME_MS);
    }
    const { quest, level, playTime, deaths } = bot.game.character;
    if (quest.index !== lastQuestIndex) {
      lastQuestIndex = quest.index;
      questLog.push([quest.index, level, Math.round(playTime), deaths].join('/'));
    }
  };

  botWindow().botProgress = () => {
    const { character, map, tribulation } = bot.game;
    return {
      questIndex: character.quest.index,
      level: character.level,
      playSeconds: Math.round(character.playTime),
      deaths: character.deaths,
      map: map.id,
      tribulationWave: tribulation?.wave ?? 0,
    };
  };
  botWindow().botSummary = () => {
    const sorted = [...frameTimes].sort((a, b) => a - b);
    return {
      questLog,
      clicks,
      sceneObjects: app.scene.children.length,
      domNodes: document.querySelectorAll('*').length,
      frameMsMedian: Math.round(sorted[Math.floor(sorted.length / 2)]),
      frameMsWorst1Percent: Math.round(sorted[Math.floor(sorted.length * 0.99)]),
    };
  };
}
