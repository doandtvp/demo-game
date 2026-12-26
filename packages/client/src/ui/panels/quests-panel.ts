import { CHAPTERS, QUESTS } from '@ctl/shared';
import type { Quest } from '@ctl/shared';
import { h } from '../dom';
import { Panel } from './panel';

/** Sổ nhiệm vụ: chương mới nhất ở trên, chương chưa tới chỉ hiện tên. */
export class QuestsPanel extends Panel {
  render() {
    return [h('div.column.grow', {}, ...CHAPTERS.map((_, index) => this.renderChapter(index)).reverse())];
  }

  private renderChapter(chapterIndex: number) {
    const { name, title } = CHAPTERS[chapterIndex];
    const current = this.character.quest.index;
    const quests = QUESTS.map((quest, index) => ({ quest, index })).filter(
      entry => entry.quest.chapter === chapterIndex,
    );
    if (quests[0].index > current) {
      return h('div.chapter.locked', {}, h('h3', {}, `${name}. Chưa mở`));
    }
    const reached = quests.filter(({ index }) => index <= current).reverse();
    return h(
      'div.chapter',
      {},
      h('h3', {}, `${name}. ${title}`),
      ...reached.map(({ quest, index }) =>
        index < current ? this.renderFinishedQuest(quest) : this.renderCurrentQuest(quest),
      ),
    );
  }

  private renderFinishedQuest(quest: Quest) {
    return h(
      'details.quest-entry.done',
      {},
      h('summary', {}, quest.title, h('small', {}, 'Đã xong')),
      h('p', {}, quest.journal),
    );
  }

  private renderCurrentQuest(quest: Quest) {
    const { state, step } = this.character.quest;
    const isAccepted = state !== 'offer';
    return h(
      'details.quest-entry.current',
      { open: true },
      h('summary', {}, quest.title, h('small', {}, isAccepted ? 'Đang làm' : `Từ cấp ${quest.level}`)),
      h('p', {}, quest.journal),
      isAccepted &&
        h('ul', {}, ...quest.steps.map(({ text }, index) => h('li' + (index < step ? '.completed' : ''), {}, text))),
    );
  }
}
