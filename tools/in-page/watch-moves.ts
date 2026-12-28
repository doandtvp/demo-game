import type { Mob } from '@ctl/shared';
import { StoryBot } from '../../packages/shared/test/helpers/story-bot';
import { gameApp } from './game-window';

/** Đòn mới thấy thì đợi chừng này rồi mới chụp, cho động tác và vùng báo trước hiện rõ. */
const SHOT_DELAY_MS = 380;
const seen = new Set<string>();
let isBotPlaying = false;

/** Giao nhân vật cho bot đánh, máu luôn đầy để xem được trọn các đòn. */
function letBotPlay() {
  const app = gameApp();
  const bot = new StoryBot(app.game!.character.classId, 1);
  bot.game = app.game!;
  let tick = 0;
  app.controls.readInput = () => {
    const { character, stats } = bot.game;
    character.hp = stats.hp;
    return bot.think(tick++);
  };
  app.save = () => {};
}

const moveOf = ({ type, state, attackIndex }: Mob) => `${type}-${state}-${attackIndex}`;

/** Đợi tới khi có con quái bày ra một thế chưa từng thấy. Trả về tên thế đó, null là hết giờ. */
export function run(timeoutMs: number): Promise<string | null> {
  if (!isBotPlaying) {
    isBotPlaying = true;
    letBotPlay();
  }
  const endsAt = performance.now() + timeoutMs;
  return new Promise(resolve => {
    const look = () => {
      const { game, ui } = gameApp();
      if (ui.isBlocking) {
        dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape', bubbles: true }));
      }
      const move = game!.mobs
        .filter(({ state }) => state !== 'dead')
        .map(moveOf)
        .find(name => !seen.has(name));
      if (move) {
        seen.add(move);
        setTimeout(() => resolve(move), SHOT_DELAY_MS);
      } else if (performance.now() > endsAt) {
        resolve(null);
      } else {
        requestAnimationFrame(look);
      }
    };
    look();
  });
}
