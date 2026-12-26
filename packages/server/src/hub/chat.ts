import type { ChatChannel, ChatMessage } from '@ctl/shared';
import type { Parties } from './parties';
import { CHAT_BURST } from './session';
import type { Session } from './session';
import type { ZoneDirectory } from './zone-directory';

const MAX_RAW_LENGTH = 600;
const MAX_TEXT_LENGTH = 120;
/** Ngần này thì được nói thêm một câu. */
const BURST_REFILL_MS = 1500;
const WORLD_COOLDOWN_MS = 5000;

/** Bỏ ký tự điều khiển, ký tự vô hình, ký tự đảo chiều chữ và chuỗi dấu chồng cao. */
function cleanText(raw: string): string {
  const text = raw
    .normalize('NFC')
    .replace(/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}\p{Co}]/gu, ' ')
    .replace(/\p{M}{4,}/gu, '')
    .replace(/\s+/g, ' ')
    .trim();
  return [...text].slice(0, MAX_TEXT_LENGTH).join('');
}

/** Trò chuyện theo kênh: khu, tổ đội, thế giới. */
export class Chat {
  constructor(
    private zones: ZoneDirectory,
    private parties: Parties,
  ) {}

  /** Trả về câu báo cho người gửi, chuỗi rỗng là đã gửi xong. */
  send(session: Session, channel: unknown, rawText: unknown): string {
    if (typeof rawText !== 'string' || rawText.length > MAX_RAW_LENGTH) return 'Tin nhắn không hợp lệ';
    const text = cleanText(rawText);
    if (!text) return '';
    const now = Date.now();
    session.chatBurst = Math.min(CHAT_BURST, session.chatBurst + (now - session.lastChatAt) / BURST_REFILL_MS);
    session.lastChatAt = now;
    if (session.chatBurst < 1) return 'Nói chậm lại một chút';

    const refusal = this.deliver(session, channel, text, now);
    if (!refusal) {
      session.chatBurst--;
    }
    return refusal;
  }

  private deliver(session: Session, channel: unknown, text: string, now: number): string {
    const { characterId, character } = session;
    const messageIn = (validChannel: ChatChannel): ChatMessage => ({
      channel: validChannel,
      characterId,
      name: character.name,
      text,
    });
    switch (channel) {
      case 'khu':
        session.room?.tellEveryone('chat', messageIn(channel));
        return '';
      case 'nhom': {
        const memberIds = this.parties.memberIdsOf(characterId);
        if (!memberIds.length) return 'Bạn chưa có tổ đội';
        for (const id of memberIds) {
          this.parties.tell(id, 'chat', messageIn(channel));
        }
        return '';
      }
      case 'the_gioi': {
        const waitMs = session.lastWorldChatAt + WORLD_COOLDOWN_MS - now;
        if (waitMs > 0) return `Kênh thế giới: chờ ${Math.ceil(waitMs / 1000)} giây`;
        session.lastWorldChatAt = now;
        for (const rooms of this.zones.rooms.values()) {
          for (const room of rooms.values()) {
            room.tellEveryone('chat', messageIn(channel));
          }
        }
        return '';
      }
      default:
        return 'Kênh không hợp lệ';
    }
  }
}
