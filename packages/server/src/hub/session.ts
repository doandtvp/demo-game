import { randomBytes } from 'node:crypto';
import type { Character, MapId, ServerMessages } from '@ctl/shared';
import type { CarriedState } from '../zone/seat';

export const CHAT_BURST = 4;

/** Một nhân vật đang trong game. Bản trong bộ nhớ này là bản gốc, cơ sở dữ liệu chỉ là bản lưu. */
export interface Session {
  characterId: number;
  accountId: number;
  character: Character;
  room: HubRoom | null;
  /** Khóa chỗ ngồi trong khu hiện tại, mỗi lần vào khu là một khóa mới. */
  seatKey: string;
  /** Thời gian hồi mang từ khu trước sang khu sau. */
  carry?: CarriedState;
  /** Phiếu dùng một lần để nối vào khu vừa đặt chỗ. */
  ticket: string;
  ticketIssuedAt: number;
  /** Lần lưu gần nhất, để không lưu lại khi chưa có gì đổi. */
  savedJson: string;
  lastChatAt: number;
  /** Số câu còn được nói liền nhau, hồi dần theo thời gian. */
  chatBurst: number;
  lastWorldChatAt: number;
  lastSwitchAt: number;
}

/** Những gì sảnh cần biết về một phòng chơi, để các file ở đây không phụ thuộc vào Colyseus. */
export interface HubRoom {
  roomId: string;
  mapId: MapId;
  zoneNumber: number;
  playerCount(): number;
  hpPercent(session: Session): number;
  tell<K extends keyof ServerMessages>(session: Session, type: K, message: ServerMessages[K]): void;
  tellEveryone<K extends keyof ServerMessages>(type: K, message: ServerMessages[K]): void;
  detachSession(session: Session): void;
  /** Nhân vật được mở ở nơi khác: báo máy khách cũ dừng lại. */
  kickOldClient(session: Session): void;
  refreshParty(session: Session): void;
}

export function createSession(characterId: number, accountId: number, character: Character): Session {
  return {
    characterId,
    accountId,
    character,
    room: null,
    seatKey: '',
    ticket: '',
    ticketIssuedAt: Date.now(),
    savedJson: '',
    lastChatAt: 0,
    chatBurst: CHAT_BURST,
    lastWorldChatAt: 0,
    lastSwitchAt: 0,
  };
}

export function issueTicket(session: Session): string {
  session.ticket = randomBytes(18).toString('base64url');
  session.ticketIssuedAt = Date.now();
  return session.ticket;
}
