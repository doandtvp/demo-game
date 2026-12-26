import type { PartyInvite } from '@ctl/shared';
import { h } from '../dom';

/** Ngắn hơn hạn trả lời của máy chủ một chút, để không bấm phải lời mời đã hết hạn. */
const INVITATION_LIFETIME_MS = 58_000;

/** Các lời mời vào tổ đội đang chờ trả lời. */
export class Invitations {
  readonly element = h('div.invitations');
  constructor(private onAnswer: (answer: 'accept' | 'decline', inviterId: number) => void) {}

  add({ id, name, level }: PartyInvite) {
    const answer = (choice: 'accept' | 'decline') => () => {
      invitation.remove();
      this.onAnswer(choice, id);
    };
    const invitation = h(
      'div.invitation',
      { role: 'alert' },
      h('span', {}, h('b', {}, name), ` (cấp ${level}) mời bạn vào tổ đội`),
      h(
        'div.row',
        {},
        h('button.btn.gold', { onclick: answer('accept') }, 'Đồng ý'),
        h('button.btn', { onclick: answer('decline') }, 'Từ chối'),
      ),
    );
    this.element.append(invitation);
    setTimeout(() => invitation.remove(), INVITATION_LIFETIME_MS);
  }
}
