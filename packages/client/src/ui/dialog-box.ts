import {
  CLASSES,
  DUNGEON_IDS,
  dungeonRunsLeft,
  DUNGEONS,
  isFreeEntry,
  npcInfo,
  potionSellers,
  progressAtLeast,
  QUESTS,
  talkTo,
} from '@ctl/shared';
import type { NpcId, Talk } from '@ctl/shared';
import { h, img } from './dom';
import { speakerPortrait } from './hero-portrait';
import type { Ui } from './ui';

const TYPING_INTERVAL_MS = 24;
const CHARS_PER_TICK = 2;
const CHARS_PER_CLICK_SOUND = 6;
/** Chơi mạng mà máy chủ mãi chưa trả lời thì tự đóng, không để người chơi kẹt trong hội thoại. */
const SERVER_REPLY_TIMEOUT_MS = 4000;

interface Conversation {
  element: HTMLElement;
  npc: NpcId;
  talk: Talk;
  lineIndex: number;
  typedChars: number;
  typingTimer: number;
  isConfirmed: boolean;
}

const CONFIRM_LABELS: Record<NonNullable<Talk['action']>, string> = {
  accept: 'Nhận nhiệm vụ',
  turnin: 'Nhận thưởng',
  talk: 'Từ biệt',
};

/** Khung hội thoại: chữ hiện dần, hết câu cuối thì đưa ra các việc làm được với người này. */
export class DialogBox {
  private conversation: Conversation | null = null;
  constructor(private ui: Ui) {}

  get isOpen() {
    return !!this.conversation;
  }
  private get character() {
    return this.ui.app.game!.character;
  }

  open(npc: NpcId) {
    const talk = talkTo(this.character, npc);
    const element = h('div.dialog-box', {
      onclick: (event: Event) => {
        if (!(event.target as HTMLElement).closest('button')) {
          this.advance();
        }
      },
    });
    this.conversation = { element, npc, talk, lineIndex: 0, typedChars: 0, typingTimer: 0, isConfirmed: false };
    this.ui.modal.show(element);
    this.showLine();
  }

  /** Đang gõ dở thì hiện hết câu, hết câu thì sang câu sau, hết lời thì làm việc chính. */
  advance() {
    const conversation = this.conversation!;
    const { talk, lineIndex, typedChars } = conversation;
    const lineLength = talk.lines[lineIndex].text.length;
    if (typedChars < lineLength) {
      conversation.typedChars = lineLength - 1;
    } else if (lineIndex < talk.lines.length - 1) {
      conversation.lineIndex++;
      this.ui.app.audio.play('click');
      this.showLine();
    } else if (talk.action) {
      this.confirm();
    } else {
      this.close();
    }
  }

  close() {
    this.dismiss();
    this.ui.showNextModal();
  }

  private dismiss() {
    clearInterval(this.conversation?.typingTimer);
    this.conversation = null;
    this.ui.modal.fadeOut();
  }

  private showLine() {
    const conversation = this.conversation!;
    const { element, talk, lineIndex } = conversation;
    const { speaker, text } = talk.lines[lineIndex];
    const { character } = this;
    const npc = speaker === 'me' ? null : npcInfo(speaker, character.classId);
    const paragraph = h('p');
    const actions = h('div.dialog-actions');
    element.className = 'dialog-box' + (npc ? '' : ' from-player');
    element.replaceChildren(
      h('div.speaker-portrait', {}, img(speakerPortrait(speaker, character))),
      h(
        'div.dialog-content',
        {},
        h(
          'div.speaker-name',
          {},
          h('b', {}, npc?.name ?? character.name),
          h('small', {}, npc?.title ?? CLASSES[character.classId].name),
          talk.quest && h('small.quest-name', {}, talk.quest.title),
        ),
        paragraph,
        actions,
      ),
    );
    this.typeText(conversation, text, paragraph, () => this.showActions(actions));
  }

  private typeText(conversation: Conversation, text: string, paragraph: HTMLElement, onDone: () => void) {
    clearInterval(conversation.typingTimer);
    conversation.typedChars = 0;
    conversation.typingTimer = window.setInterval(() => {
      conversation.typedChars = Math.min(text.length, conversation.typedChars + CHARS_PER_TICK);
      paragraph.textContent = text.slice(0, conversation.typedChars);
      if (conversation.typedChars % CHARS_PER_CLICK_SOUND === 0) {
        this.ui.app.audio.play('type');
      }
      if (conversation.typedChars >= text.length) {
        clearInterval(conversation.typingTimer);
        onDone();
      }
    }, TYPING_INTERVAL_MS);
  }

  private showActions(container: HTMLElement) {
    const { talk, lineIndex, npc } = this.conversation!;
    if (lineIndex < talk.lines.length - 1) {
      container.replaceChildren(h('button.btn', { onclick: () => this.advance() }, 'Tiếp'));
      return;
    }
    const mainButton: HTMLButtonElement | null = talk.action
      ? h('button.btn.gold', { onclick: () => this.confirm() }, CONFIRM_LABELS[talk.action])
      : this.renderServiceButton(npc);
    const leaveButton = h('button.btn', { onclick: () => this.close() }, talk.action ? 'Để sau' : 'Tạm biệt');
    container.replaceChildren(...(mainButton ? [mainButton, leaveButton] : [leaveButton]));
    (mainButton && !mainButton.disabled ? mainButton : leaveButton).focus();
  }

  /** Việc riêng của từng người khi không có nhiệm vụ: rèn đồ, bán đan, mở bí cảnh. */
  private renderServiceButton(npc: NpcId): HTMLButtonElement | null {
    const button = (label: string, action: () => void, disabled = false) =>
      h<HTMLButtonElement>(
        'button.btn.gold',
        {
          disabled,
          onclick: () => {
            this.close();
            action();
          },
        },
        label,
      );
    if (npc === 'dai_nguu' || npc === 'hoa_lao') {
      return button('Mở lò luyện khí', () => this.ui.openPanel('forge'));
    }
    if (potionSellers(this.character).includes(npc)) return button('Mua đan dược', () => this.ui.openPanel('shop'));
    const dungeon = DUNGEON_IDS.find(
      id => DUNGEONS[id].gatekeeper === npc && progressAtLeast(this.character, DUNGEONS[id].opensAt),
    );
    if (!dungeon) return null;
    const { enter } = DUNGEONS[dungeon].texts;
    const isFree = isFreeEntry(this.character, dungeon);
    const runsLeft = dungeonRunsLeft(this.character);
    const label = isFree ? enter : runsLeft ? `${enter}, còn ${runsLeft} lượt` : 'Hôm nay hết lượt';
    return button(label, () => this.ui.runAndReport('dungeon', [dungeon]), !isFree && !runsLeft);
  }

  private confirm() {
    const conversation = this.conversation!;
    if (conversation.isConfirmed) return;
    conversation.isConfirmed = true;
    const { npc } = conversation;
    this.ui.app.runCommand('talk', [npc], ({ action }) => this.onTalked(npc, action));
    if (this.ui.app.link) {
      setTimeout(() => {
        if (this.conversation === conversation) {
          this.close();
        }
      }, SERVER_REPLY_TIMEOUT_MS);
    }
  }

  private onTalked(npc: NpcId, action: Talk['action']) {
    if (this.conversation) {
      this.dismiss();
    }
    const next = talkTo(this.character, npc);
    // cùng một người vừa nhận trả vừa giao việc mới thì nói tiếp luôn
    const continues =
      (action === 'turnin' && next.action === 'accept') || (action === 'talk' && next.action === 'turnin');
    if (continues) {
      this.ui.queueModal(() => this.ui.openDialog(npc));
    }
    if (action === 'turnin' && this.character.quest.index >= QUESTS.length) {
      this.ui.queueModal(() => this.ui.cards.showEnding());
    }
    this.ui.showNextModal();
  }
}
