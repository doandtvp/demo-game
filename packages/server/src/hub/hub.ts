import { PRIVATE_MAPS } from '@ctl/shared';
import type { OnlinePlayer } from '@ctl/shared';
import type { CharacterStore } from '../characters/character-store';
import { UserError } from '../user-error';
import { CharacterSaver } from './character-saver';
import { Chat } from './chat';
import { KeyedLock } from './keyed-lock';
import { Parties } from './parties';
import { createSession } from './session';
import type { Session } from './session';
import { ZoneDirectory } from './zone-directory';
import type { SeatReservations } from './zone-directory';

/** Đặt chỗ rồi mà quá ngần này không nối vào khu thì coi như bỏ. */
const TICKET_LIFETIME_MS = 20_000;
/** Đông hơn nữa thì danh sách cũng không ai đọc hết, mà gói tin thì to. */
const MAX_LISTED_PLAYERS = 60;

/** Sảnh chung của cả máy chủ: ai đang trong game, đứng ở khu nào, thuộc tổ đội nào. */
export class Hub {
  readonly sessions = new Map<number, Session>();
  readonly parties = new Parties(this.sessions);
  readonly zones: ZoneDirectory;
  readonly chat: Chat;
  readonly saver: CharacterSaver;
  /** Mỗi nhân vật chỉ xử lý một yêu cầu vào hoặc rời tại một thời điểm, nếu không có thể nạp ra hai bản. */
  private locks = new KeyedLock();
  private isClosing = false;
  constructor(
    private characters: CharacterStore,
    seats: SeatReservations,
  ) {
    this.saver = new CharacterSaver(characters);
    this.zones = new ZoneDirectory(seats, session => this.teammateRoomIds(session));
    this.chat = new Chat(this.zones, this.parties);
  }

  get online() {
    return this.sessions.size;
  }
  /** Những người khác đang trong game, để mời vào đội mà không phải tìm tới tận khu họ đứng. */
  othersOnline(characterId: number): OnlinePlayer[] {
    const others = [...this.sessions.values()].filter(session => session.characterId !== characterId);
    return others.slice(0, MAX_LISTED_PLAYERS).map(({ characterId: id, character, room }) => ({
      id,
      name: character.name,
      classId: character.classId,
      level: character.level,
      mapId: character.map,
      zoneNumber: room?.zoneNumber ?? 0,
      hasParty: !!this.parties.idOf(id),
    }));
  }
  private teammateRoomIds({ characterId }: Session): Set<string> {
    const teammates = this.parties.memberIdsOf(characterId).filter(id => id !== characterId);
    return new Set(teammates.flatMap(id => this.sessions.get(id)?.room?.roomId ?? []));
  }

  /** Trả về chỗ đã đặt trong một khu, máy khách dùng nó để nối vào. */
  enterGame(accountId: number, characterId: number): Promise<unknown> {
    return this.locks.run(characterId, async () => {
      if (this.isClosing) throw new UserError('Máy chủ đang bảo trì', 503);
      if (!(await this.characters.isOwnedBy(accountId, characterId))) {
        throw new UserError('Không tìm thấy nhân vật', 404);
      }
      const current = this.sessions.get(characterId);
      return current ? this.reenter(current) : this.enterFresh(accountId, characterId);
    });
  }
  /** Đang ở trong game: nối lại sau khi rớt mạng, hoặc đăng nhập nơi khác. */
  private reenter(session: Session): Promise<unknown> {
    const { room } = session;
    if (!room) return this.zones.reserve(session);
    room.kickOldClient(session);
    return this.zones.reserveSameRoom(session, room);
  }
  private async enterFresh(accountId: number, characterId: number): Promise<unknown> {
    await this.saver.finished(characterId); // lần chơi trước còn đang lưu dở
    const character = await this.characters.load(characterId);
    if (!character) throw new UserError('Không tìm thấy nhân vật', 404);
    // thoát giữa bí cảnh hay thiên kiếp thì vào lại ở cửa
    Object.assign(character, PRIVATE_MAPS[character.map]);
    const session = createSession(characterId, accountId, character);
    this.sessions.set(characterId, session);
    this.parties.setOnline(characterId, true);
    try {
      return await this.zones.reserve(session);
    } catch (error) {
      this.sessions.delete(characterId);
      throw error;
    }
  }

  /** Đổi phiếu một lần lấy nhân vật. */
  redeemTicket(ticket: unknown): Session | null {
    if (typeof ticket !== 'string' || !ticket) return null;
    for (const session of this.sessions.values()) {
      if (session.ticket === ticket) {
        session.ticket = '';
        return session;
      }
    }
    return null;
  }

  /** Rời hẳn game: gỡ khỏi khu, lưu, quên. shouldEnd hỏi lại lần nữa khi tới lượt, vì trong lúc chờ có thể đã nối lại. */
  endSession(session: Session, shouldEnd = () => true): Promise<void> {
    const { characterId } = session;
    return this.locks.run(characterId, async () => {
      if (this.sessions.get(characterId) !== session || !shouldEnd()) return;
      session.room?.detachSession(session);
      session.room = null;
      this.sessions.delete(characterId);
      this.parties.setOnline(characterId, false);
      await this.saver.save(session);
    });
  }

  /** Chạy mỗi giây. */
  tick(now = Date.now()) {
    for (const session of this.sessions.values()) {
      const hasMissedSeat = () => !session.room && Date.now() - session.ticketIssuedAt > TICKET_LIFETIME_MS;
      if (hasMissedSeat()) {
        void this.endSession(session, hasMissedSeat);
      }
    }
    this.parties.tick(now);
  }

  async saveAllAndClose() {
    this.isClosing = true;
    await Promise.all([...this.sessions.values()].map(session => this.endSession(session)));
    await this.saver.allFinished();
  }
}
