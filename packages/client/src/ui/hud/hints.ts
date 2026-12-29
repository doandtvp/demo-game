import { isLeavingLoot } from '@ctl/shared';
import type { Game } from '@ctl/shared';
import { storage } from '../../app/storage';
import { isTouch } from '../../input/controls';
import { h } from '../dom';
import { setText } from './live-dom';

/** Đi đủ chừng này khung hình thì coi như đã biết cách di chuyển. */
const FRAMES_TO_LEARN_MOVING = 50;

interface Hint {
  id: string;
  /** Lúc này người chơi có cần biết không. */
  isNeeded(game: Game): boolean;
  text: string;
  /** Lời nhắc riêng cho màn hình cảm ứng, không có thì dùng chung. */
  touchText?: string;
  /** Vừa làm được thì thôi không nhắc nữa. Không có thì cứ còn cần là còn nhắc. */
  isDone?(game: Game, movedFrames: number): boolean;
}

const isDoingQuest = ({ character: { quest } }: Game, index: number) =>
  quest.index === index && quest.state === 'active';

/** Xét từ trên xuống, lấy lời nhắc đầu tiên còn cần. */
const HINTS: Hint[] = [
  {
    id: 'move',
    isNeeded: game => game.character.quest.index === 0,
    isDone: (_, movedFrames) => movedFrames > FRAMES_TO_LEARN_MOVING,
    text: 'Bấm A và D để di chuyển, E để nói chuyện',
    touchText: 'Dùng cần điều khiển bên trái để di chuyển',
  },
  {
    id: 'atk',
    isNeeded: game => isDoingQuest(game, 1),
    isDone: game => game.comboTimer > 0,
    text: 'Giữ J để đánh liên hoàn. Nhân vật tự áp sát mục tiêu',
    touchText: 'Giữ nút kiếm để đánh liên hoàn',
  },
  {
    id: 'jump',
    isNeeded: game => isDoingQuest(game, 4),
    isDone: game => game.motion.y < game.lastSafePlace.y - 20,
    text: 'Bấm W hoặc Space để nhảy. Giữ S rồi nhảy để tụt xuống bậc dưới',
    touchText: 'Bấm nút mũi tên để nhảy lên bậc đá',
  },
  {
    id: 'dash',
    isNeeded: game => isDoingQuest(game, 5),
    isDone: game => game.motion.dashTimer > 0,
    text: 'Bấm L để lướt xuyên qua đòn húc',
    touchText: 'Bấm nút lướt để xuyên qua đòn húc',
  },
  {
    id: 'double-jump',
    isNeeded: game => isDoingQuest(game, 10) && game.character.quest.count === 0,
    text: 'Đang ở trên không, bấm nhảy thêm lần nữa',
  },
  {
    id: 'fly',
    isNeeded: game => isDoingQuest(game, 18) && game.map.id === 'van_hai' && !game.motion.flying,
    text: 'Bấm F để ngự kiếm, W và S để lên xuống',
    touchText: 'Bấm nút kiếm bay để ngự kiếm',
  },
  {
    id: 'bag-full',
    isNeeded: isLeavingLoot,
    text: 'Túi đầy, không nhặt được đồ. Bấm B rồi phân giải bớt',
    touchText: 'Túi đầy, không nhặt được đồ. Mở túi phân giải bớt',
  },
];

/** Gợi ý thao tác, chỉ hiện đúng lúc cần và mỗi loại một lần. */
export class Hints {
  readonly element = h('div.hint');
  private learned = new Set<string>(storage.readJson<string[]>('learnedHints') ?? []);
  private movedFrames = 0;

  update(game: Game, isBlocked: boolean) {
    this.rememberLearned(game);
    const hint = HINTS.find(({ id, isNeeded }) => !this.learned.has(id) && isNeeded(game));
    this.element.classList.toggle('on', !!hint && !isBlocked);
    if (hint) {
      setText(this.element, (isTouch && hint.touchText) || hint.text);
    }
  }

  private rememberLearned(game: Game) {
    if (Math.abs(game.motion.vx) > 50) {
      this.movedFrames += 1;
    }
    for (const { id, isDone } of HINTS) {
      if (!this.learned.has(id) && isDone?.(game, this.movedFrames)) {
        this.learned.add(id);
        storage.writeJson('learnedHints', [...this.learned]);
      }
    }
  }
}
