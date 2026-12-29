import { TILE } from '@ctl/shared';
import type {
  ChatMessage,
  Game,
  OnlinePlayer,
  PartyAction,
  PartyInfo,
  PartyInvite,
  RemotePlayer,
  ZoneSummary,
} from '@ctl/shared';
import type { LinkState } from '../../network/link';
import type { Ui } from '../ui';
import { ChatBox } from './chat-box';
import { ConnectionNotice } from './connection-notice';
import { Invitations } from './invitations';
import { PartyList } from './party-list';

/** Phần giao diện chỉ có khi chơi mạng: trò chuyện, tổ đội, chuyển khu, báo mất kết nối. */
export class Social {
  private chat: ChatBox;
  private partyList = new PartyList(() => void this.openPanel());
  private invitations = new Invitations((answer, inviterId) => void this.partyAction(answer, inviterId));
  private connectionNotice = new ConnectionNotice();
  party: PartyInfo | null = null;
  zones: ZoneSummary[] = [];
  /** Những người khác đang trong game, tính tới lúc mở bảng. */
  online: OnlinePlayer[] = [];

  constructor(private ui: Ui) {
    this.chat = new ChatBox(ui.app, () => !!this.party);
  }

  private get link() {
    return this.ui.app.link;
  }
  get hudElements() {
    return [this.chat.element, this.partyList.element, this.invitations.element, this.connectionNotice.element];
  }

  /** Gọi mỗi khung hình. */
  update({ character }: Game) {
    const { link } = this;
    if (!link) return;
    const mates = this.party?.members.filter(member => member.id !== link.characterId) ?? [];
    this.partyList.update(mates, { mapId: character.map, zoneNumber: link.zoneNumber });
    if (this.ui.activePanel === 'friends') {
      this.ui.panels.friends.refreshNeighbors();
    }
  }

  // ---------- Trò chuyện ----------
  get isTyping() {
    return this.chat.isOpen;
  }
  openChat() {
    this.chat.open();
  }
  closeChat() {
    this.chat.close();
  }
  onChat(message: ChatMessage) {
    this.chat.addMessage(message);
    if (message.channel !== 'the_gioi') {
      const isMine = message.characterId === this.link?.characterId;
      this.ui.app.scene.speech.show(isMine ? 0 : message.characterId, message.text);
    }
  }
  onInfo(text: string) {
    this.chat.addSystemLine(text);
  }

  // ---------- Tổ đội và khu ----------
  onPartyChange(party: PartyInfo | null) {
    this.party = party;
    if (!party) {
      this.chat.leavePartyChannel();
    }
    this.refreshPanel();
  }
  onInvite(invite: PartyInvite) {
    this.invitations.add(invite);
    this.ui.app.audio.play('accept');
  }
  async partyAction(action: PartyAction, characterId = 0) {
    const reply = await this.link?.partyAction(action, characterId).catch(error => (error as Error).message);
    if (reply) {
      this.ui.toast(reply);
    }
    this.refreshPanel();
  }
  async switchZone(zoneNumber: number) {
    const refusal = await this.link?.switchZone(zoneNumber).catch(error => (error as Error).message);
    if (refusal) {
      this.ui.toast(refusal, 'warn');
    } else if (this.ui.activePanel === 'friends') {
      this.ui.closePanel();
    }
  }
  /** Mở bảng Đạo hữu ngay, danh sách khu và người đang chơi tới sau thì vẽ lại. */
  async openPanel() {
    this.ui.openPanel('friends');
    const { link } = this;
    if (!link) return;
    try {
      [this.zones, this.online] = await Promise.all([link.listZones(), link.listOnline()]);
      this.refreshPanel();
    } catch {
      /* đang chuyển khu hay rớt mạng: giữ danh sách cũ, lần mở sau hỏi lại */
    }
  }
  private refreshPanel() {
    if (this.ui.activePanel === 'friends') {
      this.ui.renderPanel();
    }
  }

  // ---------- Người chơi khác ----------
  /** Người chơi khác trong khu, gần đứng trước. */
  nearbyPlayers(): RemotePlayer[] {
    const game = this.link?.game;
    if (!game) return [];
    const distanceTo = (player: RemotePlayer) => Math.abs(player.x - game.motion.x);
    return [...game.remotePlayers.values()].sort((a, b) => distanceTo(a) - distanceTo(b));
  }
  /** Người chơi khác ở điểm được bấm. */
  playerAt(x: number, y: number) {
    return this.nearbyPlayers().find(
      player => Math.abs(player.x - x) < 12 && y < player.y + 4 && y > player.y - 2 * TILE - 8,
    );
  }

  // ---------- Kết nối ----------
  onLinkState(state: LinkState, reason = '') {
    this.connectionNotice.show(state, reason);
  }
}
