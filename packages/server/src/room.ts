import { Client, Room } from '@colyseus/core';
import { MapId, PRIVATE, Snap } from '@ctl/shared';
import { Hub, isMap, Live, MAX_ZONES, RoomLike, ZONE_CAP } from './hub';
import { Leaving, Seat, Zone } from './zone';

const SAVE_EVERY = 20_000, LINGER = 20_000, READY_WAIT = 10_000, EMPTY_WAIT = 15_000, SWITCH_CD = 10_000;
interface In { live: Live; seat: Seat | null; client: Client | null; since: number; lost: number; ready: boolean; cmds: number; saveAt: number; moving: boolean }
let keys = 1;

/** Phòng Colyseus bọc quanh một khu. Chỉ lo chuyển tin, còn luật chơi nằm hết trong Zone. */
export class Khu extends Room implements RoomLike {
  static hub: Hub; map!: MapId; no = 0; zone!: Zone; private ins = new Map<number, In>(); private emptyAt = Date.now(); private secAt = 0; private busy = 0; private busyN = 0; load = 0; peak = 0;
  get hub() { return Khu.hub; }
  count() { return Math.max(this.ins.size, this.clients.length); }

  onCreate(o: { map: MapId; no: number }) {
    if (!isMap(o.map) || PRIVATE[o.map]) throw new Error('bản đồ không hợp lệ');
    this.map = o.map; this.maxClients = ZONE_CAP; this.autoDispose = false; this.maxMessagesPerSecond = 400; this.seatReservationTimeout = 15;
    this.no = this.hub.register(this, o.no);
    this.zone = new Zone(o.map, { snap: (s, snap) => this.snap(s, snap), go: (s, to) => this.go(s, to) });
    this.onMessage('i', (c, m: unknown) => { const p = this.of(c); if (!p?.seat || !p.ready || !Array.isArray(m)) return; p.seat.push(m[0], m[1], m[2]); if (p.seat.bad > 20) c.leave(4003); });
    this.onMessage('ready', c => this.ready(c));
    this.onMessage('cmd', (c, m: unknown) => {
      const p = this.of(c); if (!p?.seat || !p.ready || p.moving) return { err: 'đang chuyển khu' }; if (++p.cmds > 25) return { err: 'thao tác quá nhanh' };
      const [name, args] = Array.isArray(m) ? m : [], r = this.zone.command(p.seat, name, args); if (p.seat.bad > 20) c.leave(4003);
      return { ...r, ...this.zone.flush(p.seat) };
    });
    this.onMessage('chat', (c, m: unknown) => { const p = this.of(c); if (!p?.ready || !Array.isArray(m)) return ''; return this.hub.chat(p.live, m[0], m[1]); });
    this.onMessage('party', (c, m: unknown) => { const p = this.of(c); if (!p?.ready || !Array.isArray(m) || ++p.cmds > 25) return ''; return this.hub.party(p.live, m[0], m[1]); });
    this.onMessage('zones', c => { const p = this.of(c); return p ? this.hub.zones(this.map) : []; });
    this.onMessage('switch', (c, m: unknown) => this.switchTo(c, m));
    this.setFixedTimestep(() => this.step(), 60); this.patchRate = null as never; // phải tắt sau khi có vòng lặp, nếu không Colyseus chạy thêm một bộ đếm giành mất thời gian
  }
  private of(c: Client): In | undefined { const p = this.ins.get(c.userData?.id as number); return p?.client === c ? p : undefined; }

  onJoin(client: Client, o: { ticket?: unknown }) {
    const l = this.hub.redeem(o?.ticket); if (!l) throw new Error('phiếu vào khu không hợp lệ');
    client.userData = { id: l.id }; const old = this.ins.get(l.id);
    if (old) { const c = old.client; Object.assign(old, { client, ready: false, since: Date.now(), lost: 0 }); if (c && c !== client) c.leave(4001); return; } // nối lại vào đúng chỗ cũ
    if (l.room && l.room !== this) l.room.detach(l);
    l.room = this; l.key = 's' + keys++;
    this.ins.set(l.id, { live: l, seat: null, client, since: Date.now(), lost: 0, ready: false, cmds: 0, saveAt: Date.now() + SAVE_EVERY * Math.random(), moving: false });
  }
  /** Máy khách đã sẵn sàng nhận: lúc này nhân vật mới bước vào khu. */
  private ready(client: Client) {
    const p = this.of(client); if (!p || p.ready) return null; const l = p.live; p.ready = true;
    if (!p.seat) { p.seat = this.zone.add(l.key, l.id, l.c, l.carry); l.carry = undefined; p.seat.g.party = this.hub.partyId(l.id); } else p.seat.restart();
    return { c: p.seat.snap.full(), pid: p.seat.g.pid, id: l.id, map: this.map, no: this.no, party: this.hub.partyOf(l.id) };
  }
  onLeave(client: Client, code: number) {
    const p = this.of(client); if (!p) return; p.client = null; p.ready = false;
    // thoát giữa trận thì nhân vật vẫn đứng đó một lúc; rớt mạng thì chờ nối lại
    if (code === 4000 && (!p.seat || (p.seat.g.combat <= 0 && !p.seat.g.trib && p.seat.g.deadT <= 0))) void this.hub.drop(p.live); else p.lost = Date.now();
  }
  async onDispose() { this.hub.unregister(this); await Promise.all([...this.ins.values()].map(p => this.hub.drop(p.live))); }

  // ---------- Hub gọi ----------
  hp(l: Live) { const s = this.ins.get(l.id)?.seat; return s ? Math.round(s.g.c.hp / s.g.stats.hp * 100) : 100; }
  tell(l: Live, type: string, msg: unknown) { const p = this.ins.get(l.id); if (p?.client && p.ready) p.client.send(type, msg); }
  all(type: string, msg: unknown) { for (const p of this.ins.values()) if (p.client && p.ready) p.client.send(type, msg); }
  reparty(l: Live) { const p = this.ins.get(l.id); if (p?.seat) p.seat.g.party = this.hub.partyId(l.id); }
  /** Báo máy khách cũ dừng lại vì nhân vật được mở ở nơi khác. Nhân vật vẫn đứng nguyên trong khu. */
  part(l: Live) { const p = this.ins.get(l.id), c = p?.client; if (!p || !c) return; c.send('bye', 1); p.client = null; p.ready = false; p.lost = Date.now(); setTimeout(() => c.leave(4001), 1500); }
  /** Gỡ nhân vật khỏi khu, giữ lại hồi chiêu để mang sang khu sau. */
  detach(l: Live) { const p = this.ins.get(l.id); if (!p) return; this.ins.delete(l.id); if (p.seat) { l.carry = this.zone.carry(p.seat); this.zone.remove(l.key); } if (l.room === this) l.room = null; const c = p.client; if (c) { p.client = null; setTimeout(() => c.leave(4002), 1500); } }

  private errAt = 0;
  /** Một lỗi trong khu không được làm sập máy chủ. */
  onUncaughtException(e: Error, where: string) { if (Date.now() - this.errAt > 5000) { this.errAt = Date.now(); console.error(`[khu ${this.map} ${this.no}] ${where}`, e.cause ?? e); } }

  // ---------- Vòng lặp ----------
  private step() {
    const t0 = performance.now(); this.zone.step(t0); const dt = performance.now() - t0; this.busy += dt; this.busyN++; this.peak = Math.max(this.peak, dt);
    const now = Date.now(); if (now - this.secAt < 1000) return; this.secAt = now; this.load = this.busy / this.busyN; this.busy = this.busyN = 0;
    if (this.ins.size) this.emptyAt = now; else if (now - this.emptyAt > EMPTY_WAIT && !this.clients.length) { this.hub.unregister(this); void this.disconnect(); return; }
    for (const p of [...this.ins.values()]) {
      p.cmds = 0; if (now > p.saveAt) { p.saveAt = now + SAVE_EVERY; void this.hub.save(p.live); }
      if (p.lost && now - p.lost > LINGER) void this.hub.drop(p.live, () => !p.client && !!p.lost && Date.now() - p.live.ticketAt > 5000); else if (!p.ready && !p.lost && now - p.since > READY_WAIT) { p.client?.leave(4004); p.client = null; p.lost = now; }
    }
  }
  private who(s: Seat) { return this.ins.get(s.charId)!; }
  private snap(s: Seat, snap: Snap) { const p = this.who(s); if (p?.client && p.ready) p.client.send('s', snap); }
  /** Qua cổng hoặc độn thổ: đặt chỗ ở khu mới rồi báo máy khách nối sang. */
  private go(s: Seat, _to: Leaving) { void this.move(this.who(s), 0); }
  private async move(p: In, want: number): Promise<string> {
    const l = p.live, client = p.client; p.moving = true; const ev = p.seat ? this.zone.flush(p.seat) : { e: [] };
    if (!client || !p.ready) { // đang mất mạng mà qua khu (hiếm): cất vào hub, lần nối lại sẽ được xếp khu mới
      p.client = null; this.detach(l); l.ticketAt = Date.now(); return ''; }
    // giữ chỗ trước, có chỗ rồi mới rời khu cũ
    try { const seat = await this.hub.route(l, want); if (this.ins.get(l.id) !== p) return ''; client.send('go', { seat, map: l.c.map, ...ev }); this.detach(l); l.ticketAt = Date.now(); void this.hub.save(l); return ''; }
    catch (e) { p.moving = false; if (want) return 'Khu này đã đầy'; console.error('[chuyển khu]', (e as Error).message); client.leave(4005); this.detach(l); return ''; }
  }
  private async switchTo(c: Client, no: unknown): Promise<string> {
    const p = this.of(c); if (!p?.seat || !p.ready || p.moving) return ''; const g = p.seat.g, now = Date.now();
    if (!Number.isInteger(no) || (no as number) < 1 || (no as number) > MAX_ZONES) return 'Khu không hợp lệ'; if (no === this.no) return 'Bạn đang ở khu này';
    if (g.trib) return 'Đang độ kiếp'; if (g.deadT > 0) return 'Đang trọng thương'; if (g.combat > 0) return 'Đang giao chiến, hãy lui ra trước';
    const left = p.live.switchAt + SWITCH_CD - now; if (left > 0) return `Chờ ${Math.ceil(left / 1000)} giây để chuyển khu tiếp`;
    p.live.switchAt = now; g.settle(); return this.move(p, no as number);
  }
}
