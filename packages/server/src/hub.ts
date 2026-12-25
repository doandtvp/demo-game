import { randomBytes } from 'node:crypto';
import type { Character, ClassId, MapId } from '@ctl/shared';
import { MAPS } from '@ctl/shared';
import { Accounts, UserError } from './accounts';
import type { Carry } from './zone';

export const ZONE_CAP = 30, PARTY_MAX = 6, MAX_ZONES = 20;
const TICKET_MS = 20_000, OFFLINE_MS = 3 * 60_000, INVITE_MS = 60_000;

/** Phòng chơi mà hub cần biết, để file này không phụ thuộc vào Colyseus. */
export interface RoomLike { roomId: string; map: MapId; no: number; count(): number; hp(l: Live): number; tell(l: Live, type: string, msg: unknown): void; all(type: string, msg: unknown): void; detach(l: Live): void; part(l: Live): void; reparty(l: Live): void }
/** Cách đặt chỗ vào phòng. Trả về phiếu để máy khách dùng nối vào. */
export interface Seats { byId(roomId: string, o: SeatOptions): Promise<unknown>; create(o: SeatOptions): Promise<unknown> }
export interface SeatOptions { map: MapId; no: number; ticket: string }

/** Một nhân vật đang trong game. Bản trong bộ nhớ này là bản gốc, cơ sở dữ liệu chỉ là bản lưu. */
export interface Live { id: number; account: number; c: Character; room: RoomLike | null; key: string; carry?: Carry; ticket: string; ticketAt: number; saved: string; talkAt: number; talk: number; worldAt: number; switchAt: number }
export interface MemberView { id: number; name: string; cls: ClassId; level: number; map: MapId | null; no: number; hp: number }
interface Member { view: MemberView; off: number }
interface Party { id: string; leader: number; members: Map<number, Member>; sig: string }

export class Hub {
  live = new Map<number, Live>(); rooms = new Map<MapId, Map<number, RoomLike>>();
  private parties = new Map<number, Party>(); private invites = new Map<string, number>(); private locks = new Map<number, Promise<unknown>>(); private saves = new Map<number, Promise<void>>(); private making = new Map<string, Promise<unknown>>();
  closing = false; saveErrors = 0;
  constructor(readonly accounts: Accounts, private seats: Seats) {}

  // ---------- Vào và rời game ----------
  /** Mỗi nhân vật chỉ xử lý một yêu cầu vào hoặc rời tại một thời điểm, nếu không có thể nạp ra hai bản. */
  private lock<T>(id: number, f: () => Promise<T>): Promise<T> {
    const p = (this.locks.get(id) ?? Promise.resolve()).catch(() => {}).then(f), q = p.catch(() => {});
    this.locks.set(id, q); q.then(() => { if (this.locks.get(id) === q) this.locks.delete(id); }); return p;
  }
  enter(account: number, id: number) {
    return this.lock(id, async () => {
      if (this.closing) throw new UserError('Máy chủ đang bảo trì', 503);
      if (!await this.accounts.owns(account, id)) throw new UserError('Không tìm thấy nhân vật', 404);
      let l = this.live.get(id);
      if (l) { // đang ở trong game: nối lại sau khi rớt mạng, hoặc đăng nhập nơi khác
        const r = l.room; if (r) { r.part(l); return this.reserve(l, r.roomId, r.map, r.no); }
        return this.route(l);
      }
      await this.saves.get(id); // lần chơi trước còn đang lưu dở
      const c = await this.accounts.load(id); if (!c) throw new UserError('Không tìm thấy nhân vật', 404);
      if (c.map === 'do_kiep') Object.assign(c, { map: 'truc_lam', x: 108, y: 8 });
      l = { id, account, c, room: null, key: '', ticket: '', ticketAt: Date.now(), saved: '', talkAt: 0, talk: 4, worldAt: 0, switchAt: 0 };
      this.live.set(id, l); const m = this.parties.get(id)?.members.get(id); if (m) m.off = 0;
      try { return await this.route(l); } catch (e) { this.live.delete(id); throw e; }
    });
  }
  private async reserve(l: Live, roomId: string, map: MapId, no: number): Promise<unknown> {
    l.ticket = randomBytes(18).toString('base64url'); l.ticketAt = Date.now();
    try { return await this.seats.byId(roomId, { map, no, ticket: l.ticket }); } catch { return this.route(l, 0, roomId); }
  }
  /** Tìm khu cho nhân vật ở bản đồ hiện tại: ưu tiên khu có đồng đội, rồi khu đông nhất còn chỗ, hết thì mở khu mới. */
  async route(l: Live, want = 0, avoid = ''): Promise<unknown> {
    const map = l.c.map === 'do_kiep' ? 'truc_lam' : l.c.map, zones = [...(this.rooms.get(map)?.values() ?? [])].filter(r => r.roomId !== avoid);
    l.ticket = randomBytes(18).toString('base64url'); l.ticketAt = Date.now(); const o = (no: number) => ({ map, no, ticket: l.ticket });
    if (want) { const r = zones.find(z => z.no === want); if (r) return this.seats.byId(r.roomId, o(want)); return this.open(o(want)); }
    const mates = new Set([...(this.parties.get(l.id)?.members.keys() ?? [])].filter(i => i !== l.id).map(i => this.live.get(i)?.room?.roomId));
    zones.sort((a, b) => +mates.has(b.roomId) - +mates.has(a.roomId) || b.count() - a.count());
    for (const r of zones) if (r.count() < ZONE_CAP) try { return await this.seats.byId(r.roomId, o(r.no)); } catch { /* vừa đầy, thử khu khác */ }
    return this.open(o(0));
  }
  /** Hai người cùng tới một bản đồ trống thì chỉ mở một khu. */
  private async open(o: SeatOptions): Promise<unknown> {
    const k = `${o.map}:${o.no}`, busy = this.making.get(k);
    if (busy) { await busy.catch(() => {}); const r = [...(this.rooms.get(o.map)?.values() ?? [])].find(z => (o.no ? z.no === o.no : z.count() < ZONE_CAP)); if (r) return this.seats.byId(r.roomId, { ...o, no: r.no }); return this.open(o); }
    const p = this.seats.create(o); this.making.set(k, p); try { return await p; } finally { this.making.delete(k); }
  }
  /** Đăng ký phòng mới. Trả về số khu. */
  register(r: RoomLike, want: number): number { let m = this.rooms.get(r.map); if (!m) this.rooms.set(r.map, m = new Map()); let no = want; if (!no || m.has(no)) for (no = 1; m.has(no); no++); m.set(no, r); return no; }
  unregister(r: RoomLike) { const m = this.rooms.get(r.map); if (m?.get(r.no) === r) m.delete(r.no); }
  /** Đổi phiếu một lần lấy nhân vật. */
  redeem(ticket: unknown): Live | null { if (typeof ticket !== 'string' || !ticket) return null; for (const l of this.live.values()) if (l.ticket === ticket) { l.ticket = ''; return l; } return null; }

  /** Rời hẳn game: gỡ khỏi khu, lưu, quên. */
  drop(l: Live, still = () => true) { return this.lock(l.id, async () => { if (this.live.get(l.id) !== l || !still()) return; l.room?.detach(l); l.room = null; this.live.delete(l.id); const m = this.parties.get(l.id)?.members.get(l.id); if (m) m.off = Date.now(); await this.save(l); }); }
  /** Lưu nối tiếp nhau theo từng nhân vật để bản cũ không bao giờ đè bản mới. */
  save(l: Live): Promise<void> {
    const json = JSON.stringify(l.c); if (json === l.saved) return this.saves.get(l.id) ?? Promise.resolve(); l.saved = json; const level = l.c.level;
    const p = (this.saves.get(l.id) ?? Promise.resolve()).then(async () => {
      for (let k = 0; ; k++) try { await this.accounts.save(l.id, json, level); return; } catch (e) { this.saveErrors++; console.error('[lưu]', l.id, (e as Error).message); if (k >= 4) { l.saved = ''; return; } await new Promise(r => setTimeout(r, 300 * 2 ** k)); }
    });
    this.saves.set(l.id, p); p.then(() => { if (this.saves.get(l.id) === p) this.saves.delete(l.id); }); return p;
  }
  async close() { this.closing = true; await Promise.all([...this.live.values()].map(l => this.drop(l))); await Promise.all(this.saves.values()); }

  /** Chạy mỗi giây. */
  tick(now = Date.now()) {
    for (const l of this.live.values()) if (!l.room && now - l.ticketAt > TICKET_MS) void this.drop(l, () => !l.room && Date.now() - l.ticketAt > TICKET_MS);
    for (const [k, t] of this.invites) if (t < now) this.invites.delete(k);
    for (const p of new Set(this.parties.values())) { for (const [id, m] of p.members) if (m.off && now - m.off > OFFLINE_MS) this.quit(id); this.sync(p); }
  }

  // ---------- Tổ đội ----------
  partyId(id: number) { return this.parties.get(id)?.id ?? ''; }
  private view(id: number, old?: MemberView): MemberView { const l = this.live.get(id); return l ? { id, name: l.c.name, cls: l.c.cls, level: l.c.level, map: l.c.map, no: l.room?.no ?? 0, hp: l.room ? l.room.hp(l) : old?.hp ?? 100 } : { ...old!, map: null, no: 0 }; }
  private sync(p: Party, force = false) {
    for (const [id, m] of p.members) m.view = this.view(id, m.view);
    const msg = { id: p.id, leader: p.leader, members: [...p.members.values()].map(m => m.view) }, sig = JSON.stringify(msg); if (!force && sig === p.sig) return; p.sig = sig;
    for (const id of p.members.keys()) this.tell(id, 'party', msg);
  }
  partyOf(id: number) { const p = this.parties.get(id); return p ? { id: p.id, leader: p.leader, members: [...p.members.values()].map(m => m.view) } : null; }
  private tell(id: number, type: string, msg: unknown) { const l = this.live.get(id); if (l?.room) l.room.tell(l, type, msg); }
  private join(p: Party, id: number) { p.members.set(id, { view: this.view(id), off: 0 }); this.parties.set(id, p); const l = this.live.get(id); if (l?.room) l.room.reparty(l); }
  private quit(id: number) {
    const p = this.parties.get(id); if (!p) return; const name = p.members.get(id)!.view.name; p.members.delete(id); this.parties.delete(id);
    const l = this.live.get(id); if (l?.room) l.room.reparty(l); this.tell(id, 'party', null);
    if (p.members.size < 2) { for (const k of [...p.members.keys()]) { p.members.delete(k); this.parties.delete(k); const q = this.live.get(k); if (q?.room) q.room.reparty(q); this.tell(k, 'party', null); this.tell(k, 'info', 'Tổ đội đã giải tán'); } return; }
    if (p.leader === id) p.leader = [...p.members].find(([, m]) => !m.off)?.[0] ?? [...p.members.keys()][0];
    for (const k of p.members.keys()) this.tell(k, 'info', `${name} đã rời tổ đội`); this.sync(p, true);
  }
  /** Trả về câu báo cho người bấm. */
  party(l: Live, op: unknown, arg: unknown): string {
    const id = Number.isInteger(arg) ? arg as number : 0, mine = this.parties.get(l.id);
    switch (op) {
      case 'invite': {
        const o = this.live.get(id); if (!o?.room || id === l.id) return 'Người này không có trong game';
        if (mine && mine.leader !== l.id) return 'Chỉ đội trưởng được mời'; if (mine && mine.members.size >= PARTY_MAX) return `Tổ đội tối đa ${PARTY_MAX} người`;
        if (this.parties.has(id)) return `${o.c.name} đã có tổ đội`; const k = `${l.id}>${id}`; if (this.invites.has(k)) return 'Đã mời rồi, hãy chờ trả lời';
        this.invites.set(k, Date.now() + INVITE_MS); o.room.tell(o, 'invite', { id: l.id, name: l.c.name, level: l.c.level }); return `Đã mời ${o.c.name}`;
      }
      case 'decline': if (this.invites.delete(`${id}>${l.id}`)) this.tell(id, 'info', `${l.c.name} từ chối vào tổ đội`); return '';
      case 'accept': {
        if (!this.invites.delete(`${id}>${l.id}`)) return 'Lời mời đã hết hạn'; if (mine) return 'Bạn đang ở trong một tổ đội khác'; const o = this.live.get(id); if (!o) return 'Người mời đã rời game';
        let p = this.parties.get(id); if (p && p.leader !== id) return 'Lời mời đã hết hạn'; if (p && p.members.size >= PARTY_MAX) return 'Tổ đội đã đủ người';
        if (!p) { p = { id: 'p' + randomBytes(6).toString('hex'), leader: id, members: new Map(), sig: '' }; this.join(p, id); }
        for (const k of p.members.keys()) this.tell(k, 'info', `${l.c.name} đã vào tổ đội`); this.join(p, l.id); this.sync(p, true); return 'Đã vào tổ đội';
      }
      case 'leave': if (mine) this.quit(l.id); return '';
      case 'kick': if (!mine || mine.leader !== l.id || id === l.id || !mine.members.has(id)) return 'Không thực hiện được'; this.quit(id); this.tell(id, 'info', 'Bạn đã bị mời khỏi tổ đội'); return '';
      default: return 'Yêu cầu không hợp lệ';
    }
  }

  // ---------- Trò chuyện ----------
  chat(l: Live, ch: unknown, raw: unknown): string {
    if (typeof raw !== 'string' || raw.length > 600) return 'Tin nhắn không hợp lệ';
    // bỏ ký tự điều khiển, ký tự vô hình và ký tự đảo chiều chữ
    const text = [...raw.normalize('NFC').replace(/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}\p{Co}]/gu, ' ').replace(/\p{M}{4,}/gu, '').replace(/\s+/g, ' ').trim()].slice(0, 120).join(''); if (!text) return '';
    const now = Date.now(); l.talk = Math.min(4, l.talk + (now - l.talkAt) / 1500); l.talkAt = now; if (l.talk < 1) return 'Nói chậm lại một chút';
    const msg = { ch, id: l.id, name: l.c.name, text };
    if (ch === 'khu') { l.talk--; l.room?.all('chat', msg); return ''; }
    if (ch === 'nhom') { const p = this.parties.get(l.id); if (!p) return 'Bạn chưa có tổ đội'; l.talk--; for (const k of p.members.keys()) this.tell(k, 'chat', msg); return ''; }
    if (ch === 'the_gioi') { if (now - l.worldAt < 5000) return `Kênh thế giới: chờ ${Math.ceil((5000 - now + l.worldAt) / 1000)} giây`; l.worldAt = now; l.talk--; for (const m of this.rooms.values()) for (const r of m.values()) r.all('chat', msg); return ''; }
    return 'Kênh không hợp lệ';
  }
  zones(map: MapId) { return [...(this.rooms.get(map)?.values() ?? [])].map(r => ({ no: r.no, n: r.count() })).sort((a, b) => a.no - b.no); }
  get online() { return this.live.size; }
}
export const isMap = (v: unknown): v is MapId => typeof v === 'string' && Object.hasOwn(MAPS, v);
