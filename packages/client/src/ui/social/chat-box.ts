import type { ChatChannel, ChatMessage } from '@ctl/shared';
import type { App } from '../../app/app';
import { isTouch } from '../../input/controls';
import { h } from '../dom';

const CHANNELS: Record<ChatChannel, { name: string; placeholder: string }> = {
  khu: { name: 'Khu', placeholder: 'Nói với mọi người trong khu' },
  nhom: { name: 'Tổ đội', placeholder: 'Nói với tổ đội' },
  the_gioi: { name: 'Thế giới', placeholder: 'Nói với cả máy chủ' },
};
const MAX_LINES = 60;
/** Dòng cũ hơn mức này thì ẩn đi khi khung không mở. */
const LINE_FADE_MS = 12_000;

/** Khung trò chuyện ở góc trái dưới. */
export class ChatBox {
  readonly element: HTMLElement;
  private log = h('div.chat-log', { 'aria-live': 'polite' });
  private input = h<HTMLInputElement>('input', {
    maxlength: 120,
    autocomplete: 'off',
    'aria-label': 'Tin nhắn',
    enterkeyhint: 'send',
    onkeydown: (event: KeyboardEvent) => this.onKeyDown(event),
  });
  private channelButton = h('button.channel-btn', {
    type: 'button',
    onclick: () => this.nextChannel(),
    title: 'Đổi kênh',
  });
  private channel: ChatChannel = 'khu';

  constructor(
    private app: App,
    private hasParty: () => boolean,
  ) {
    const send = (event: Event) => {
      event.preventDefault();
      void this.send();
    };
    this.element = h(
      'div.chat-box',
      {},
      this.log,
      h(
        'form.chat-form',
        { onsubmit: send },
        this.channelButton,
        this.input,
        h('button.btn', { type: 'submit' }, 'Gửi'),
      ),
    );
    this.setChannel('khu');
  }

  get isOpen() {
    return this.element.classList.contains('open');
  }

  open() {
    this.app.controls.clear();
    this.element.classList.add('open');
    this.scrollToEnd();
    this.input.focus();
  }
  close() {
    this.element.classList.remove('open');
    this.input.blur();
  }

  /** Vừa rời tổ đội mà đang ở kênh tổ đội thì về kênh khu. */
  leavePartyChannel() {
    if (this.channel === 'nhom') {
      this.setChannel('khu');
    }
  }

  addMessage({ channel, name, text }: ChatMessage) {
    this.addLine(channel, channel === 'khu' ? name : `[${CHANNELS[channel].name}] ${name}`, text);
  }
  addSystemLine(text: string) {
    this.addLine('system', '', text);
  }

  private onKeyDown(event: KeyboardEvent) {
    if (event.key === 'Escape') {
      this.close();
    }
    if (event.key === 'Tab') {
      event.preventDefault();
      this.nextChannel();
    }
  }

  private setChannel(channel: ChatChannel) {
    const { name, placeholder } = CHANNELS[channel];
    this.channel = channel;
    this.channelButton.textContent = name;
    this.channelButton.className = 'channel-btn ' + channel;
    this.input.placeholder = placeholder;
  }

  private nextChannel() {
    const order: ChatChannel[] = this.hasParty() ? ['khu', 'nhom', 'the_gioi'] : ['khu', 'the_gioi'];
    this.setChannel(order[(order.indexOf(this.channel) + 1) % order.length]);
    this.input.focus();
  }

  /** Gửi hỏng thì báo lý do và trả lại chữ vừa gõ. */
  private async send() {
    const text = this.input.value.trim();
    if (!text) return this.close();
    this.input.value = '';
    if (!isTouch) {
      this.close();
    }
    const refusal = await this.app.link?.chat(this.channel, text).catch(error => (error as Error).message);
    if (refusal) {
      this.addSystemLine(refusal);
      this.input.value ||= text;
    }
  }

  private addLine(kind: ChatChannel | 'system', sender: string, text: string) {
    const line = h('p.' + kind, {}, sender ? h('b', {}, sender) : null, text);
    this.log.append(line);
    while (this.log.children.length > MAX_LINES) {
      this.log.firstChild!.remove();
    }
    this.scrollToEnd();
    setTimeout(() => line.classList.add('faded'), LINE_FADE_MS);
  }
  private scrollToEnd() {
    this.log.scrollTop = this.log.scrollHeight;
  }
}
