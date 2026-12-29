import { Client } from '@colyseus/sdk';
import type { Room } from '@colyseus/sdk';
import { NetGame, PROTOCOL_VERSION } from '@ctl/shared';
import type {
  ChatChannel,
  ChatMessage,
  ClientRequests,
  CommandName,
  Commands,
  EnterGameRequest,
  PartyAction,
  PartyInfo,
  PartyInvite,
  ServerMessages,
  Snapshot,
  StateChanges,
} from '@ctl/shared';
import { ApiError } from './api';
import type { Api } from './api';

export type LinkState = 'on' | 'move' | 'retry' | 'off';
export interface LinkHooks {
  /** Có thế giới mới: vừa vào, vừa sang khu khác hoặc vừa nối lại. */
  onGame(game: NetGame): void;
  onState(state: LinkState, reason?: string): void;
  onChat(message: ChatMessage): void;
  onParty(party: PartyInfo | null): void;
  onInvite(from: PartyInvite): void;
  onInfo(text: string): void;
}
/** Hết phiên, mất nhân vật hoặc bản cũ: có thử nối lại cũng vô ích. */
const FATAL_STATUSES = [401, 404, 426];
const RETRY_DELAYS_MS = [300, 700, 1500, 2500, 4000, 6000, 8000];

/** Một phiên chơi mạng của một nhân vật: vào khu, chuyển khu, tự nối lại. */
export class Link {
  game: NetGame | null = null;
  zoneNumber = 0;
  party: PartyInfo | null = null;
  bytesReceived = 0;
  closed = false;
  moving = false;
  private retrying = false;
  private room: Room | null = null;
  private generation = 0;
  private client: Client;
  /** lag: độ trễ khứ hồi giả lập, tính bằng mili giây. */
  constructor(
    private api: Api,
    readonly characterId: number,
    private hooks: LinkHooks,
    private simulatedLatency = 0,
  ) {
    this.client = new Client(api.base);
  }

  async start() {
    await this.enter();
  }
  private async enter() {
    const request: EnterGameRequest = { characterId: this.characterId, protocolVersion: PROTOCOL_VERSION };
    const { seat } = await this.api.call<{ seat: unknown }>('POST', '/enter', request);
    await this.attach(seat);
  }
  /** Trì hoãn đều nhau nên thứ tự gói tin không đổi. */
  private delayed(callback: () => void) {
    if (this.simulatedLatency) {
      setTimeout(callback, this.simulatedLatency / 2);
    } else {
      callback();
    }
  }
  private simulateTravel() {
    return new Promise<void>(resolve => this.delayed(resolve));
  }

  private async attach(seat: unknown) {
    const generation = ++this.generation;
    const oldRoom = this.room;
    const room = (await this.client.consumeSeatReservation(seat as never)) as Room;
    room.reconnection.enabled = false;
    if (generation !== this.generation || this.closed) {
      void room.leave();
      return;
    }
    this.room = room;
    void oldRoom?.leave();
    const listen = <K extends keyof ServerMessages>(type: K, handle: (message: ServerMessages[K]) => void) =>
      room.onMessage(type, (message: ServerMessages[K]) =>
        this.delayed(() => {
          if (this.room === room && !this.closed) {
            handle(message);
          }
        }),
      );
    // Tên và dáng người khác chỉ gửi một lần, trong gói đầu: bỏ mất gói đó là họ vô hình mãi. Trình duyệt đưa từng gói
    // một, còn Node có thể đọc liền lời chào và gói đầu khi chưa dựng xong thế giới, nên gói tới sớm phải giữ lại
    const earlySnapshots: Snapshot[] = [];
    let enteredGame: NetGame | null = null;
    listen('s', snapshot => {
      if (enteredGame) {
        enteredGame.applySnapshot(snapshot);
      } else {
        earlySnapshots.push(snapshot);
      }
    });
    listen('moveZone', message => {
      this.moving = true;
      this.applyChanges(message);
      this.hooks.onState('move');
      this.attach(message.seat).catch(() => this.retry());
    });
    listen('openedElsewhere', () => this.endWith('Nhân vật vừa được mở ở nơi khác'));
    listen('chat', message => this.hooks.onChat(message));
    listen('party', party => {
      this.setParty(party);
      this.hooks.onParty(party);
    });
    listen('invite', invite => this.hooks.onInvite(invite));
    listen('info', text => this.hooks.onInfo(text));
    room.onLeave(() => {
      if (this.room === room && !this.closed) {
        this.room = null;
        if (!this.moving) {
          void this.retry();
        }
      }
    });
    await this.simulateTravel();
    const welcome = (await room.request('ready')) as ClientRequests['ready'][1];
    await this.simulateTravel();
    if (this.room !== room || this.closed || !welcome) return;
    const unseenEvents = this.game?.drainEvents() ?? [];
    const game = new NetGame(welcome.character, welcome.playerId, (first, flat, late) =>
      this.delayed(() => {
        if (this.game === game && this.room === room) {
          room.send('i', [first, flat, late]);
        }
      }),
    );
    game.events.push(...unseenEvents);
    this.game = game;
    this.zoneNumber = welcome.zoneNumber;
    this.setParty(welcome.party);
    this.moving = false;
    this.hooks.onGame(game);
    this.hooks.onParty(welcome.party);
    this.hooks.onState('on');
    enteredGame = game;
    for (const snapshot of earlySnapshots) {
      game.applySnapshot(snapshot);
    }
  }
  private setParty(party: PartyInfo | null) {
    this.party = party;
    if (this.game) {
      this.game.partyId = party?.id ?? '';
    }
  }
  private applyChanges(changes: StateChanges) {
    const game = this.game;
    if (!game) return;
    if (changes.character) {
      game.patchCharacter(changes.character);
    }
    game.receive(changes.events);
  }
  private async retry() {
    if (this.retrying || this.closed) return;
    this.retrying = true;
    this.moving = false;
    this.hooks.onState('retry');
    try {
      for (const delay of RETRY_DELAYS_MS) {
        await new Promise(resolve => setTimeout(resolve, delay));
        if (this.closed) return;
        try {
          await this.enter();
          return;
        } catch (error) {
          const isHopeless = error instanceof ApiError && FATAL_STATUSES.includes(error.status);
          if (isHopeless) return this.endWith(error.message);
        }
      }
      this.endWith('Mất kết nối tới máy chủ');
    } finally {
      this.retrying = false;
    }
  }
  private endWith(reason: string) {
    if (this.closed) return;
    this.closed = true;
    void this.room?.leave();
    this.room = null;
    this.hooks.onState('off', reason);
  }
  /** Người chơi chủ động rời game. */
  async leave() {
    if (this.closed) return;
    this.closed = true;
    const room = this.room;
    this.room = null;
    await room?.leave();
  }
  /** Giả lập rớt mạng, dùng để kiểm thử. */
  dropConnection() {
    (this.room as unknown as { connection: { close(code?: number): void } } | null)?.connection.close();
  }

  private async request<K extends keyof ClientRequests>(
    type: K,
    body: ClientRequests[K][0],
  ): Promise<ClientRequests[K][1]> {
    const room = this.room;
    if (!room || this.moving) throw new Error('Đang chuyển khu');
    await this.simulateTravel();
    const reply = await room.request(type, body).catch(() => {
      throw new Error('Mất kết nối');
    });
    await this.simulateTravel();
    if (this.closed) throw new Error('Đã rời game');
    return reply as ClientRequests[K][1];
  }
  /** Gửi một thao tác bảng. Thay đổi trên nhân vật được áp dụng ngay khi có trả lời. */
  async runCommand<K extends CommandName>(name: K, ...args: Commands[K][0]): Promise<Commands[K][1]> {
    const game = this.game;
    const reply = await this.request('command', [name, args]);
    if (this.game === game) {
      this.applyChanges(reply);
    }
    if (reply.error) throw new Error(reply.error[0].toUpperCase() + reply.error.slice(1));
    return reply.result as Commands[K][1];
  }
  chat(channel: ChatChannel, text: string) {
    return this.request('chat', [channel, text]);
  }
  partyAction(action: PartyAction, characterId = 0) {
    return this.request('party', [action, characterId]);
  }
  listZones() {
    return this.request('zones', null);
  }
  listOnline() {
    return this.request('online', null);
  }
  switchZone(zoneNumber: number) {
    return this.request('switchZone', zoneNumber);
  }
}
