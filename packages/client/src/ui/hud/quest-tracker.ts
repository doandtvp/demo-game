import { CHAPTERS, currentQuest, currentStep, expToLevelUp, mobName, stepCount, stepGoal } from '@ctl/shared';
import type { Character, Game, Guide } from '@ctl/shared';
import type { App } from '../../app/app';
import { h, img } from '../dom';
import { menuIcon } from '../ui-icons';
import { setBar, setText, setVisible } from './live-dom';

/** Việc đang làm, tiến độ và nút tự chạy tới nơi. */
export class QuestTracker {
  readonly element: HTMLElement;
  private goButton: HTMLElement;
  private title = h('b');
  private objective = h('p');
  private progressFill = h('i');
  private progressBar = h('div.quest-progress', {}, this.progressFill);
  private tip = h('p.quest-tip');

  constructor(private app: App) {
    this.goButton = h(
      'button.guide-btn',
      { onclick: () => app.autoMove.toggle(), title: 'Tự chạy tới nơi (G)', 'aria-label': 'Chỉ đường' },
      img(menuIcon('guide')),
    );
    this.element = h(
      'div.quest-tracker',
      {},
      this.goButton,
      h(
        'div.quest-text',
        { onclick: () => this.element.classList.toggle('full') },
        this.title,
        this.objective,
        this.progressBar,
        this.tip,
      ),
    );
  }

  update({ character, tribulation }: Game) {
    const { guide } = this.app;
    if (!guide) return;
    const quest = currentQuest(character);
    const chapter = quest && CHAPTERS[quest.chapter];
    setVisible(this.element, !tribulation);
    this.element.title = chapter ? `${chapter.name}. ${chapter.title}` : '';
    this.element.classList.toggle('ready', character.quest.state === 'ready');
    setText(this.title, guide.title);
    this.updateProgress(guide, character);
    setText(this.tip, guide.tip ?? '');
    setVisible(this.tip, !!guide.tip);
    setVisible(this.goButton, guide.action !== 'none');
    this.goButton.classList.toggle('on', this.app.autoMove.isActive);
  }

  private updateProgress(guide: Guide, character: Character) {
    const { done, goal } = questProgress(guide, character);
    const showsCount = goal > 1 && guide.action !== 'grind';
    setText(this.objective, showsCount ? `${guide.text} (${done}/${goal})` : guide.text);
    setVisible(this.progressBar, goal > 1);
    if (goal) {
      setBar(this.progressFill, done / goal);
    }
  }
}

/** Đang phải lên cấp thì tiến độ là exp, còn lại là bước nhiệm vụ hiện tại. */
function questProgress(guide: Guide, character: Character) {
  if (guide.action === 'grind') {
    return { done: Math.floor(character.exp), goal: expToLevelUp(character.level) };
  }
  const step = currentStep(character);
  return step ? { done: stepCount(character, step), goal: stepGoal(step) } : { done: 0, goal: 0 };
}

/** Dòng nhắc lệnh treo thưởng đang nhận. */
export class BountyLine {
  readonly element = h('div.bounty-line');
  update({ character: { bounty }, tribulation, dungeonView }: Game) {
    this.element.classList.toggle('on', !!bounty && !tribulation && !dungeonView);
    if (bounty) {
      setText(
        this.element,
        `Treo thưởng: ${mobName(bounty.mob, bounty.leader ? 2 : 0)} ${bounty.killed}/${bounty.count}`,
      );
    }
  }
}
