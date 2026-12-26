import { PRIVATE_MAPS, ZONE_CAPACITY } from '@ctl/shared';
import type { MapId, ZoneSummary } from '@ctl/shared';
import { issueTicket } from './session';
import type { HubRoom, Session } from './session';

export const MAX_ZONES = 20;

export interface SeatOptions {
  mapId: MapId;
  /** 0 là khu nào cũng được. */
  zoneNumber: number;
  ticket: string;
}
/** Cách đặt chỗ vào phòng. Trả về thông tin để máy khách dùng nối vào. */
export interface SeatReservations {
  reserveById(roomId: string, options: SeatOptions): Promise<unknown>;
  create(options: SeatOptions): Promise<unknown>;
}
const hasSpace = (room: HubRoom) => room.playerCount() < ZONE_CAPACITY;

/** Danh sách các khu đang mở và việc xếp người vào khu. */
export class ZoneDirectory {
  readonly rooms = new Map<MapId, Map<number, HubRoom>>();
  private opening = new Map<string, Promise<unknown>>();
  constructor(
    private seats: SeatReservations,
    /** Mã phòng của những đồng đội đang trong game. */
    private teammateRoomIds: (session: Session) => Set<string>,
  ) {}

  roomsOf(mapId: MapId): HubRoom[] {
    return [...(this.rooms.get(mapId)?.values() ?? [])];
  }

  list(mapId: MapId): ZoneSummary[] {
    return this.roomsOf(mapId)
      .map(room => ({ zoneNumber: room.zoneNumber, players: room.playerCount() }))
      .sort((a, b) => a.zoneNumber - b.zoneNumber);
  }

  /** Ghi tên một phòng vừa mở. Trả về số khu của nó: số được xin nếu còn trống, không thì số nhỏ nhất chưa dùng. */
  register(room: HubRoom, wantedNumber: number): number {
    let rooms = this.rooms.get(room.mapId);
    if (!rooms) {
      rooms = new Map();
      this.rooms.set(room.mapId, rooms);
    }
    let zoneNumber = wantedNumber;
    if (!zoneNumber || rooms.has(zoneNumber)) {
      zoneNumber = 1;
      while (rooms.has(zoneNumber)) {
        zoneNumber++;
      }
    }
    rooms.set(zoneNumber, room);
    return zoneNumber;
  }

  unregister(room: HubRoom) {
    const rooms = this.rooms.get(room.mapId);
    if (rooms?.get(room.zoneNumber) === room) {
      rooms.delete(room.zoneNumber);
    }
  }

  /** Quay lại đúng phòng đang đứng; phòng vừa đóng thì xếp phòng khác. */
  async reserveSameRoom(session: Session, room: HubRoom): Promise<unknown> {
    const { roomId, mapId, zoneNumber } = room;
    try {
      return await this.seats.reserveById(roomId, { mapId, zoneNumber, ticket: issueTicket(session) });
    } catch {
      return this.reserve(session, 0, roomId);
    }
  }

  /**
   * Tìm khu cho nhân vật ở bản đồ hiện tại: ưu tiên khu có đồng đội, rồi khu đông nhất còn chỗ, hết thì mở khu mới.
   * wantedNumber khác 0 thì chỉ nhận đúng khu đó.
   */
  async reserve(session: Session, wantedNumber = 0, avoidedRoomId = ''): Promise<unknown> {
    const { map } = session.character;
    const mapId = PRIVATE_MAPS[map]?.map ?? map;
    const rooms = this.roomsOf(mapId).filter(room => room.roomId !== avoidedRoomId);
    const ticket = issueTicket(session);
    if (wantedNumber) {
      const options = { mapId, zoneNumber: wantedNumber, ticket };
      const wantedRoom = rooms.find(room => room.zoneNumber === wantedNumber);
      return wantedRoom ? this.seats.reserveById(wantedRoom.roomId, options) : this.open(options);
    }
    const preferred = this.teammateRoomIds(session);
    rooms.sort(
      (a, b) => Number(preferred.has(b.roomId)) - Number(preferred.has(a.roomId)) || b.playerCount() - a.playerCount(),
    );
    for (const { roomId, zoneNumber } of rooms.filter(hasSpace)) {
      try {
        return await this.seats.reserveById(roomId, { mapId, zoneNumber, ticket });
      } catch {
        /* vừa đầy, thử khu khác */
      }
    }
    return this.open({ mapId, zoneNumber: 0, ticket });
  }

  /** Hai người cùng tới một bản đồ trống thì chỉ mở một khu, người sau chờ rồi vào chung. */
  private async open(options: SeatOptions): Promise<unknown> {
    const { mapId, zoneNumber } = options;
    const key = `${mapId}:${zoneNumber}`;
    const alreadyOpening = this.opening.get(key);
    if (alreadyOpening) {
      await alreadyOpening.catch(() => {});
      const room = this.roomsOf(mapId).find(candidate =>
        zoneNumber ? candidate.zoneNumber === zoneNumber : hasSpace(candidate),
      );
      if (room) return this.seats.reserveById(room.roomId, { ...options, zoneNumber: room.zoneNumber });
      return this.open(options);
    }
    const opening = this.seats.create(options);
    this.opening.set(key, opening);
    try {
      return await opening;
    } finally {
      this.opening.delete(key);
    }
  }
}
