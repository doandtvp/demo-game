import { Client, Room } from '@colyseus/sdk';
import { Character, ClassId, CmdName, Commands, Element, MapId, NetGame, PROTOCOL, Snap } from '@ctl/shared';

export class ApiError extends Error { constructor(m: string, public status: number) { super(m); } }
export interface CharInfo { id: number; name: string; cls: ClassId; level: number; realm: string; map: MapId; robe: number; weapon: number }
export interface PartyMember { id: number; name: string; cls: ClassId; level: number; map: MapId | null; no: number; hp: number }
export interface PartyInfo { id: string; leader: number; members: PartyMember[] }
export type Channel = 'khu' | 'nhom' | 'the_gioi';
export interface ChatMsg { ch: Channel; id: number; name: string; text: string }

/** Gọi API tài khoản. Không đụng tới trình duyệt để kiểm thử chạy được trong Node. */
export class Api {
  token = '';
  constructor(readonly base: string) {}
  async call<T = Record<string, never>>(method: string, path: string, body?: unknown): Promise<T> {
    let r: Response;
    try { r = await fetch(this.base + '/api' + path, { method, headers: { ...(body ? { 'content-type': 'application/json' } : {}), ...(this.token ? { authorization: 'Bearer ' + this.token } : {}) }, body: body ? JSON.stringify(body) : undefined, signal: AbortSignal.timeout(10_000) }); }
    catch { throw new ApiError('Không nối được tới máy chủ', 0); }
    const j = await r.json().catch(() => null) as (T & { error?: string }) | null;
    if (!r.ok || !j) throw new ApiError(j?.error ?? 'Máy chủ không trả lời', r.status);
    return j;
  }
  async sign(kind: 'login' | 'register', u: string, p: string) { this.token = (await this.call<{ token: string }>('POST', '/' + kind, { u, p })).token; }
  async list() { return (await this.call<{ list: CharInfo[] }>('GET', '/characters')).list; }
  create(name: string, cls: ClassId, root: Element) { return this.call<{ id: number }>('POST', '/characters', { name, cls, root }); }
  remove(id: number) { return this.call('DELETE', '/characters/' + id); }
}

export interface Hooks {
  /** Có thế giới mới: vừa vào, vừa sang khu khác hoặc vừa nối lại. */ game(g: NetGame): void;
  state(s: 'on' | 'move' | 'retry' | 'off', why?: string): void;
  chat(m: ChatMsg): void; party(p: PartyInfo | null): void; invite(from: { id: number; name: string; level: number }): void; info(text: string): void;
}
interface Hello { c: Character; pid: number; id: number; map: MapId; no: number; party: PartyInfo | null }
const RETRY = [300, 700, 1500, 2500, 4000, 6000, 8000];

/** Một phiên chơi mạng của một nhân vật: vào khu, chuyển khu, tự nối lại. */
export class Link {
  game: NetGame | null = null; no = 0; party: PartyInfo | null = null; bytes = 0; closed = false; moving = false;
  private room: Room | null = null; private gen = 0; private sdk: Client;
  /** lag: độ trễ khứ hồi giả lập, tính bằng mili giây. */
  constructor(private api: Api, readonly id: number, private on: Hooks, private lag = 0) { this.sdk = new Client(api.base); }

  async start() { await this.enter(); }
  private async enter() { const { seat } = await this.api.call<{ seat: unknown }>('POST', '/enter', { id: this.id, v: PROTOCOL }); await this.attach(seat); }
  /** Trì hoãn đều nhau nên thứ tự gói tin không đổi. */
  private late(f: () => void) { if (this.lag) setTimeout(f, this.lag / 2); else f(); }
  private hop() { return new Promise<void>(r => this.late(r)); }

  private async attach(seat: unknown) {
    const gen = ++this.gen, old = this.room, room = await this.sdk.consumeSeatReservation(seat as never) as Room; room.reconnection.enabled = false;
    if (gen !== this.gen || this.closed) { void room.leave(); return; }
    this.room = room; if (old) void old.leave();
    const hear = <T>(type: string, f: (m: T) => void) => room.onMessage(type, (m: T) => this.late(() => { if (this.room === room && !this.closed) f(m); }));
    hear<Snap>('s', s => this.game?.apply(s));
    hear<{ seat: unknown; c?: Partial<Character>; e: unknown[] }>('go', m => { this.moving = true; this.sync(m); this.on.state('move'); this.attach(m.seat).catch(() => this.retry()); });
    hear('bye', () => this.end('Nhân vật vừa được mở ở nơi khác'));
    hear<ChatMsg>('chat', m => this.on.chat(m)); hear<PartyInfo | null>('party', p => { this.setParty(p); this.on.party(p); });
    hear<{ id: number; name: string; level: number }>('invite', m => this.on.invite(m)); hear<string>('info', m => this.on.info(m));
    room.onLeave(() => { if (this.room === room && !this.closed) { this.room = null; if (!this.moving) void this.retry(); } });
    await this.hop(); const h = await room.request('ready') as Hello; await this.hop(); if (this.room !== room || this.closed) return;
    const left = this.game?.drain() ?? [], g = new NetGame(h.c, h.pid, (first, flat, late) => this.late(() => { if (this.game === g && this.room === room) room.send('i', [first, flat, late]); }));
    g.events.push(...left); this.game = g; this.no = h.no; this.setParty(h.party); this.moving = false;
    this.on.game(g); this.on.party(h.party); this.on.state('on');
  }
  private setParty(p: PartyInfo | null) { this.party = p; if (this.game) this.game.party = p?.id ?? ''; }
  private sync(m: { c?: Partial<Character>; e?: unknown[] }) { const g = this.game; if (!g) return; if (m.c) g.patch(m.c); if (m.e) g.receive(m.e); }
  private trying = false;
  private async retry() {
    if (this.trying || this.closed) return; this.trying = true; this.moving = false; this.on.state('retry');
    try {
      for (const ms of RETRY) {
        await new Promise(r => setTimeout(r, ms)); if (this.closed) return;
        try { await this.enter(); return; } catch (e) { if (e instanceof ApiError && [401, 404, 426].includes(e.status)) return this.end(e.message); }
      }
      this.end('Mất kết nối tới máy chủ');
    } finally { this.trying = false; }
  }
  private end(why: string) { if (this.closed) return; this.closed = true; void this.room?.leave(); this.room = null; this.on.state('off', why); }
  /** Người chơi chủ động rời game. */
  async leave() { if (this.closed) return; this.closed = true; const r = this.room; this.room = null; await r?.leave(); }
  /** Giả lập rớt mạng, dùng để kiểm thử. */
  cut() { (this.room as unknown as { connection: { close(code?: number): void } } | null)?.connection.close(); }

  private async ask<T>(type: string, m: unknown): Promise<T> {
    const room = this.room; if (!room || this.moving) throw new Error('Đang chuyển khu'); await this.hop(); const r = await room.request(type, m).catch(() => { throw new Error('Mất kết nối'); }) as T; await this.hop(); if (this.closed) throw new Error('Đã rời game'); return r;
  }
  /** Gửi một thao tác bảng. Thay đổi trên nhân vật được áp dụng ngay khi có trả lời. */
  async cmd<K extends CmdName>(name: K, ...a: Commands[K][0]): Promise<Commands[K][1]> {
    const g = this.game, r = await this.ask<{ r?: Commands[K][1]; err?: string; c?: Partial<Character>; e?: unknown[] }>('cmd', [name, a]); if (this.game === g) this.sync(r);
    if (r.err) throw new Error(r.err[0].toUpperCase() + r.err.slice(1)); return r.r as Commands[K][1];
  }
  chat(ch: Channel, text: string) { return this.ask<string>('chat', [ch, text]); }
  partyDo(op: 'invite' | 'accept' | 'decline' | 'leave' | 'kick', id = 0) { return this.ask<string>('party', [op, id]); }
  zones() { return this.ask<{ no: number; n: number }[]>('zones', null); }
  switchTo(no: number) { return this.ask<string>('switch', no); }
}
