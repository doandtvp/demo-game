import type { Character, ClassId, ElementId, MapId } from '../core/types';
import type { CommandName, Commands } from '../game/commands';
import type { Snapshot } from './protocol';

/**
 * Mọi thứ đi qua lại giữa máy khách và máy chủ, trừ phím bấm và ảnh chụp trạng thái (xem protocol.ts).
 * Hai phía cùng dùng những kiểu này, nên đổi tên một trường ở đây thì tsc báo ngay chỗ còn sót.
 * Đổi nội dung gói tin thì nhớ tăng PROTOCOL_VERSION.
 */

// ---------- Giới hạn hai phía cùng dùng ----------
/** Số nhân vật của một tài khoản, và số ô lưu khi chơi một mình: đủ cho mỗi phái một người. */
export const MAX_CHARACTERS = 6;
export const MAX_PARTY_SIZE = 6;
/** Số người tối đa trong một khu. */
export const ZONE_CAPACITY = 30;

// ---------- HTTP: tài khoản và nhân vật ----------
export interface CredentialsRequest {
  username: string;
  password: string;
}
export interface CreateCharacterRequest {
  name: string;
  classId: ClassId;
  spiritRoot: ElementId;
}
export interface EnterGameRequest {
  characterId: number;
  protocolVersion: number;
}
/** Một dòng trong danh sách chọn nhân vật. */
export interface CharacterSummary {
  id: number;
  name: string;
  classId: ClassId;
  level: number;
  realm: string;
  map: MapId;
  robeTier: number;
  weaponTier: number;
}

// ---------- Tổ đội và trò chuyện ----------
export interface PartyMember {
  id: number;
  name: string;
  classId: ClassId;
  level: number;
  /** null là đang ngoại tuyến. */
  mapId: MapId | null;
  zoneNumber: number;
  hpPercent: number;
}
/** Một người đang trong game, ở bất cứ đâu. */
export interface OnlinePlayer extends Omit<PartyMember, 'hpPercent'> {
  hasParty: boolean;
}
export interface PartyInfo {
  id: string;
  leader: number;
  members: PartyMember[];
}
export interface PartyInvite {
  id: number;
  name: string;
  level: number;
}
export type PartyAction = 'invite' | 'accept' | 'decline' | 'leave' | 'kick';
export type ChatChannel = 'khu' | 'nhom' | 'the_gioi';
export interface ChatMessage {
  channel: ChatChannel;
  characterId: number;
  name: string;
  text: string;
}
export interface ZoneSummary {
  zoneNumber: number;
  players: number;
}

// ---------- WebSocket ----------
/** Thay đổi trên nhân vật kèm những sự kiện vừa xảy ra, gửi ngay cùng câu trả lời của một lệnh. */
export interface StateChanges {
  character?: Partial<Character>;
  events: unknown[];
}
export interface CommandReply extends StateChanges {
  result?: unknown;
  error?: string;
}
export interface WelcomeMessage {
  character: Character;
  playerId: number;
  characterId: number;
  mapId: MapId;
  zoneNumber: number;
  party: PartyInfo | null;
}
/** Tin máy chủ chủ động gửi xuống. Ảnh chụp gửi 20 lần mỗi giây nên tên chỉ một chữ. */
export interface ServerMessages {
  s: Snapshot;
  moveZone: StateChanges & { seat: unknown };
  openedElsewhere: null;
  chat: ChatMessage;
  party: PartyInfo | null;
  invite: PartyInvite;
  info: string;
}
/** Yêu cầu máy khách gửi lên và chờ trả lời: tên → [nội dung, trả lời]. Lời báo dạng chuỗi rỗng là không cần báo gì. */
export interface ClientRequests {
  ready: [null, WelcomeMessage | null];
  command: [[name: CommandName, args: Commands[CommandName][0]], CommandReply];
  chat: [[channel: ChatChannel, text: string], string];
  party: [[action: PartyAction, characterId: number], string];
  zones: [null, ZoneSummary[]];
  online: [null, OnlinePlayer[]];
  switchZone: [number, string];
}
