import { Room } from '@colyseus/core';
import type { Client } from '@colyseus/core';
import { isMapId, PRIVATE_MAPS, ZONE_CAPACITY } from '@ctl/shared';
import type { CommandReply, MapId, ServerMessages, WelcomeMessage } from '@ctl/shared';
import type { Hub } from '../hub/hub';
import type { HubRoom, Session } from '../hub/session';
import { MAX_ZONES } from '../hub/zone-directory';
import type { SeatOptions } from '../hub/zone-directory';
import type { Seat } from './seat';
import { Zone } from './zone';

const SAVE_INTERVAL_MS = 20_000;
/** Mất mạng hoặc thoát giữa trận thì nhân vật còn đứng lại ngần này. */
const DISCONNECT_LINGER_MS = 20_000;
/** Ở bí cảnh hay thiên kiếp thì chờ lâu hơn: điện thoại khóa màn hình hay có cuộc gọi tới là mất mạng quá 20 giây ngay. */
const PRIVATE_LINGER_MS = 3 * 60_000;
/** Vừa quay lại nơi đang đứng chờ thì được yên ngần này giây để nhìn lại trận. */
const RETURN_PROTECTION_SECONDS = 3;
/** Vừa đặt chỗ nối lại trong khoảng này thì chưa cho rời game. */
const RECONNECT_GRACE_MS = 5000;
const READY_TIMEOUT_MS = 10_000;
const EMPTY_ROOM_TIMEOUT_MS = 15_000;
const SWITCH_COOLDOWN_MS = 10_000;
/** Chờ máy khách nhận xong tin cuối rồi mới ngắt. */
const CLOSE_DELAY_MS = 1500;
const ERROR_LOG_INTERVAL_MS = 5000;
const MAX_COMMANDS_PER_SECOND = 25;
const MAX_MALFORMED_INPUTS = 20;

/** Mã đóng kết nối, số 4000 là của Colyseus khi máy khách chủ động thoát. */
const CLOSE_CODES = {
  playerQuit: 4000,
  openedElsewhere: 4001,
  movedAway: 4002,
  malformedInput: 4003,
  neverReady: 4004,
  noZoneAvailable: 4005,
};

/** Kết nối của một nhân vật tới khu này. Mất mạng thì client là null nhưng chỗ vẫn giữ. */
interface Connection {
  session: Session;
  /** Chỉ có khi máy khách đã sẵn sàng và nhân vật đã bước vào khu. */
  seat: Seat | null;
  client: Client | null;
  joinedAt: number;
  /** 0 là đang nối. */
  disconnectedAt: number;
  isReady: boolean;
  isMoving: boolean;
  commandsThisSecond: number;
  nextSaveAt: number;
}
/** Kết nối đủ điều kiện nhận thao tác của người chơi. */
type ActiveConnection = Connection & { seat: Seat };

let nextSeatKey = 1;

/** Phòng Colyseus bọc quanh một khu. Chỉ lo chuyển tin và giữ kết nối, còn luật chơi nằm hết trong Zone. */
export class ZoneRoom extends Room implements HubRoom {
  static hub: Hub;
  mapId!: MapId;
  zoneNumber = 0;
  zone!: Zone;
  /** Số mili giây trung bình của một nhịp trong giây vừa qua. */
  averageStepMs = 0;
  peakStepMs = 0;
  private connections = new Map<number, Connection>();
  private emptySince = Date.now();
  private lastSecondAt = 0;
  private lastErrorAt = 0;
  private busyMs = 0;
  private stepCount = 0;

  private get hub() {
    return ZoneRoom.hub;
  }
  playerCount() {
    return Math.max(this.connections.size, this.clients.length);
  }

  // ---------- Mở và đóng phòng ----------
  onCreate({ mapId, zoneNumber }: SeatOptions) {
    if (!isMapId(mapId) || PRIVATE_MAPS[mapId]) throw new Error('bản đồ không hợp lệ');
    this.mapId = mapId;
    this.maxClients = ZONE_CAPACITY;
    this.autoDispose = false;
    this.maxMessagesPerSecond = 400;
    this.seatReservationTimeout = 15;
    this.zoneNumber = this.hub.zones.register(this, zoneNumber);
    this.zone = new Zone(mapId, {
      onSnapshot: (seat, snapshot) => this.sendTo(this.connections.get(seat.characterId), 's', snapshot),
      onLeaving: seat => void this.moveToAnotherZone(this.connections.get(seat.characterId)!),
      onFault: (error, where) => this.onUncaughtException(error as Error, where),
    });
    this.listenToClients();
    this.setFixedTimestep(() => this.stepZone(), 60);
    // phải tắt sau khi có vòng lặp, nếu không Colyseus chạy thêm một bộ đếm giành mất thời gian
    this.patchRate = null as never;
  }
  async onDispose() {
    this.hub.zones.unregister(this);
    await Promise.all([...this.connections.values()].map(({ session }) => this.hub.endSession(session)));
  }
  /** Một lỗi trong khu không được làm sập máy chủ. */
  onUncaughtException(error: Error, where: string) {
    const now = Date.now();
    if (now - this.lastErrorAt > ERROR_LOG_INTERVAL_MS) {
      this.lastErrorAt = now;
      console.error(`[khu ${this.mapId} ${this.zoneNumber}] ${where}`, error.cause ?? error);
    }
  }

  // ---------- Tin từ máy khách ----------
  private listenToClients() {
    this.onMessage('ready', client => this.welcome(client));
    this.onMessage('i', (client, message: unknown) => {
      const connection = this.activeConnection(client);
      if (!connection || !Array.isArray(message)) return;
      connection.seat.receiveInputs(message[0], message[1], message[2]);
      this.kickIfMalformed(connection);
    });
    this.onMessage('command', (client, message: unknown) => this.runCommand(client, message));
    this.onMessage('chat', (client, message: unknown) => {
      const connection = this.connectionOf(client);
      if (!connection?.isReady || !Array.isArray(message)) return '';
      return this.hub.chat.send(connection.session, message[0], message[1]);
    });
    this.onMessage('party', (client, message: unknown) => {
      const connection = this.connectionOf(client);
      if (!connection?.isReady || !Array.isArray(message) || this.isCommandFlood(connection)) return '';
      return this.hub.parties.handleAction(connection.session, message[0], message[1]);
    });
    this.onMessage('zones', client => (this.connectionOf(client) ? this.hub.zones.list(this.mapId) : []));
    this.onMessage('online', client => {
      const connection = this.connectionOf(client);
      if (!connection || this.isCommandFlood(connection)) return [];
      return this.hub.othersOnline(connection.session.characterId);
    });
    this.onMessage('switchZone', (client, zoneNumber: unknown) => this.switchZone(client, zoneNumber));
  }
  private connectionOf(client: Client): Connection | undefined {
    const connection = this.connections.get(client.userData?.characterId as number);
    return connection?.client === client ? connection : undefined;
  }
  private activeConnection(client: Client): ActiveConnection | undefined {
    const connection = this.connectionOf(client);
    return connection?.seat && connection.isReady ? (connection as ActiveConnection) : undefined;
  }
  private isCommandFlood(connection: Connection) {
    connection.commandsThisSecond++;
    return connection.commandsThisSecond > MAX_COMMANDS_PER_SECOND;
  }
  private kickIfMalformed({ seat, client }: ActiveConnection) {
    if (seat.malformedInputs > MAX_MALFORMED_INPUTS) {
      client?.leave(CLOSE_CODES.malformedInput);
    }
  }
  private runCommand(client: Client, message: unknown): CommandReply {
    const connection = this.activeConnection(client);
    if (!connection || connection.isMoving) return { error: 'đang chuyển khu', events: [] };
    if (this.isCommandFlood(connection)) return { error: 'thao tác quá nhanh', events: [] };
    const [name, args] = Array.isArray(message) ? message : [];
    const outcome = this.zone.runCommand(connection.seat, name, args);
    this.kickIfMalformed(connection);
    return { ...outcome, ...this.zone.flushReply(connection.seat) };
  }

  // ---------- Vào và rời khu ----------
  onJoin(client: Client, { ticket }: { ticket?: unknown } = {}) {
    const session = this.hub.redeemTicket(ticket);
    if (!session) throw new Error('phiếu vào khu không hợp lệ');
    client.userData = { characterId: session.characterId };
    const current = this.connections.get(session.characterId);
    if (current) {
      this.replaceClient(current, client);
      return;
    }
    if (session.room && session.room !== this) {
      session.room.detachSession(session);
    }
    session.room = this;
    session.seatKey = 's' + nextSeatKey++;
    this.connections.set(session.characterId, {
      session,
      seat: null,
      client,
      joinedAt: Date.now(),
      disconnectedAt: 0,
      isReady: false,
      isMoving: false,
      commandsThisSecond: 0,
      nextSaveAt: Date.now() + SAVE_INTERVAL_MS * Math.random(), // rải ra để không lưu dồn một lúc
    });
  }
  /** Nối lại vào đúng chỗ cũ. */
  private replaceClient(connection: Connection, client: Client) {
    const previousClient = connection.client;
    connection.client = client;
    connection.isReady = false;
    connection.joinedAt = Date.now();
    connection.disconnectedAt = 0;
    if (previousClient && previousClient !== client) {
      previousClient.leave(CLOSE_CODES.openedElsewhere);
    }
  }
  /** Máy khách đã sẵn sàng nhận: lúc này nhân vật mới bước vào khu. */
  private welcome(client: Client): WelcomeMessage | null {
    const connection = this.connectionOf(client);
    if (!connection || connection.isReady) return null;
    const { session } = connection;
    const { characterId } = session;
    connection.isReady = true;
    if (connection.seat) {
      this.resumeSeat(connection.seat);
    } else {
      connection.seat = this.zone.addSeat(session.seatKey, characterId, session.character, session.carry);
      connection.seat.game.partyId = this.hub.parties.idOf(characterId);
      session.carry = undefined;
    }
    const { game, snapshots } = connection.seat;
    return {
      character: snapshots.fullCharacter(),
      playerId: game.playerId,
      characterId,
      mapId: this.mapId,
      zoneNumber: this.zoneNumber,
      party: this.hub.parties.infoOf(characterId),
    };
  }
  private resumeSeat(seat: Seat) {
    seat.resetInputs();
    if (seat.isAway && this.zone.isInPrivateWorld(seat)) {
      seat.game.invulnerableTimer = Math.max(seat.game.invulnerableTimer, RETURN_PROTECTION_SECONDS);
    }
    seat.isAway = false;
  }
  /** Thoát giữa trận thì nhân vật vẫn đứng đó một lúc; rớt mạng thì chờ nối lại. */
  onLeave(client: Client, code: number) {
    const connection = this.connectionOf(client);
    if (!connection) return;
    this.markDisconnected(connection);
    const game = connection.seat?.game;
    const isInTrouble = !!game && (game.combatTimer > 0 || !!game.tribulation || game.deadTimer > 0);
    if (code === CLOSE_CODES.playerQuit && !isInTrouble) {
      void this.hub.endSession(connection.session);
    }
  }
  private markDisconnected(connection: Connection) {
    connection.client = null;
    connection.isReady = false;
    connection.disconnectedAt = Date.now();
    if (connection.seat) {
      connection.seat.isAway = true;
    }
  }

  // ---------- Sảnh gọi ----------
  hpPercent({ characterId }: Session) {
    const game = this.connections.get(characterId)?.seat?.game;
    return game ? Math.round((game.character.hp / game.stats.hp) * 100) : 100;
  }
  tell<K extends keyof ServerMessages>({ characterId }: Session, type: K, message: ServerMessages[K]) {
    this.sendTo(this.connections.get(characterId), type, message);
  }
  tellEveryone<K extends keyof ServerMessages>(type: K, message: ServerMessages[K]) {
    for (const connection of this.connections.values()) {
      this.sendTo(connection, type, message);
    }
  }
  private sendTo<K extends keyof ServerMessages>(
    connection: Connection | undefined,
    type: K,
    message: ServerMessages[K],
  ) {
    if (connection?.isReady) {
      connection.client?.send(type, message);
    }
  }
  refreshParty({ characterId }: Session) {
    const seat = this.connections.get(characterId)?.seat;
    if (seat) {
      seat.game.partyId = this.hub.parties.idOf(characterId);
    }
  }
  /** Nhân vật được mở ở nơi khác: báo máy khách cũ dừng lại, còn nhân vật vẫn đứng nguyên trong khu. */
  kickOldClient({ characterId }: Session) {
    const connection = this.connections.get(characterId);
    const client = connection?.client;
    if (!client) return;
    client.send('openedElsewhere', null);
    this.markDisconnected(connection!);
    setTimeout(() => client.leave(CLOSE_CODES.openedElsewhere), CLOSE_DELAY_MS);
  }
  /** Gỡ nhân vật khỏi khu, giữ lại thời gian hồi để mang sang khu sau. */
  detachSession(session: Session) {
    const connection = this.connections.get(session.characterId);
    if (!connection) return;
    this.connections.delete(session.characterId);
    if (connection.seat) {
      session.carry = connection.seat.carriedState();
      this.zone.removeSeat(session.seatKey);
    }
    if (session.room === this) {
      session.room = null;
    }
    const { client } = connection;
    if (client) {
      connection.client = null;
      setTimeout(() => client.leave(CLOSE_CODES.movedAway), CLOSE_DELAY_MS);
    }
  }

  // ---------- Vòng lặp ----------
  private stepZone() {
    const startedAt = performance.now();
    try {
      this.zone.step(startedAt);
    } catch (error) {
      // khu hỏng tới đâu thì phần lưu và dọn người rớt mạng bên dưới vẫn phải chạy
      this.onUncaughtException(error as Error, 'nhịp của khu');
    }
    const stepMs = performance.now() - startedAt;
    this.busyMs += stepMs;
    this.stepCount++;
    this.peakStepMs = Math.max(this.peakStepMs, stepMs);
    const now = Date.now();
    if (now - this.lastSecondAt >= 1000) {
      this.lastSecondAt = now;
      this.everySecond(now);
    }
  }
  private everySecond(now: number) {
    this.averageStepMs = this.busyMs / this.stepCount;
    this.busyMs = 0;
    this.stepCount = 0;
    if (this.connections.size) {
      this.emptySince = now;
    } else if (now - this.emptySince > EMPTY_ROOM_TIMEOUT_MS && !this.clients.length) {
      this.hub.zones.unregister(this);
      void this.disconnect();
      return;
    }
    for (const connection of [...this.connections.values()]) {
      connection.commandsThisSecond = 0;
      if (now > connection.nextSaveAt) {
        connection.nextSaveAt = now + SAVE_INTERVAL_MS;
        void this.hub.saver.save(connection.session);
      }
      this.checkConnection(connection, now);
    }
  }
  private checkConnection(connection: Connection, now: number) {
    const { session, seat, disconnectedAt } = connection;
    if (disconnectedAt) {
      const lingerMs = seat && this.zone.isInPrivateWorld(seat) ? PRIVATE_LINGER_MS : DISCONNECT_LINGER_MS;
      if (now - disconnectedAt > lingerMs) {
        const isStillGone = () =>
          !connection.client &&
          connection.disconnectedAt > 0 &&
          Date.now() - session.ticketIssuedAt > RECONNECT_GRACE_MS;
        void this.hub.endSession(session, isStillGone);
      }
    } else if (!connection.isReady && now - connection.joinedAt > READY_TIMEOUT_MS) {
      connection.client?.leave(CLOSE_CODES.neverReady);
      this.markDisconnected(connection);
    }
  }

  // ---------- Đổi khu ----------
  /** Người chơi tự chọn khu khác của cùng bản đồ. Trả về lý do không đổi được. */
  private async switchZone(client: Client, zoneNumber: unknown): Promise<string> {
    const connection = this.activeConnection(client);
    if (!connection || connection.isMoving) return '';
    const { session, seat } = connection;
    if (!Number.isInteger(zoneNumber) || (zoneNumber as number) < 1 || (zoneNumber as number) > MAX_ZONES) {
      return 'Khu không hợp lệ';
    }
    if (zoneNumber === this.zoneNumber) return 'Bạn đang ở khu này';
    if (seat.game.tribulation) return 'Đang độ kiếp';
    if (seat.game.deadTimer > 0) return 'Đang trọng thương';
    if (seat.game.combatTimer > 0) return 'Đang giao chiến, hãy lui ra trước';
    const now = Date.now();
    const waitMs = session.lastSwitchAt + SWITCH_COOLDOWN_MS - now;
    if (waitMs > 0) return `Chờ ${Math.ceil(waitMs / 1000)} giây để chuyển khu tiếp`;
    session.lastSwitchAt = now;
    seat.game.settleOnExit();
    return this.moveToAnotherZone(connection, zoneNumber as number);
  }
  /**
   * Đặt chỗ ở khu mới rồi báo máy khách nối sang. Có chỗ rồi mới rời khu cũ.
   * wantedNumber là khu người chơi tự chọn; bỏ trống khi qua cổng hoặc độn thổ, lúc đó khu nào cũng được.
   */
  private async moveToAnotherZone(connection: Connection, wantedNumber = 0): Promise<string> {
    const { session, client, seat } = connection;
    connection.isMoving = true;
    const changes = seat ? this.zone.flushReply(seat) : { events: [] };
    if (!client || !connection.isReady) {
      // đang mất mạng mà qua khu (hiếm): cất vào sảnh, lần nối lại sẽ được xếp khu mới
      connection.client = null;
      this.releaseSession(session);
      return '';
    }
    try {
      const newSeat = await this.hub.zones.reserve(session, wantedNumber);
      if (this.connections.get(session.characterId) !== connection) return '';
      client.send('moveZone', { seat: newSeat, ...changes });
      this.releaseSession(session);
      void this.hub.saver.save(session);
      return '';
    } catch (error) {
      connection.isMoving = false;
      if (wantedNumber) return 'Khu này đã đầy';
      console.error('[chuyển khu]', (error as Error).message);
      client.leave(CLOSE_CODES.noZoneAvailable);
      this.detachSession(session);
      return '';
    }
  }
  /** Rời khu nhưng vẫn trong game: tính lại hạn nối vào khu mới. */
  private releaseSession(session: Session) {
    this.detachSession(session);
    session.ticketIssuedAt = Date.now();
  }
}
