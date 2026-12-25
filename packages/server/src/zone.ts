import { ACT, Act, BadCommand, Character, DT, Dungeon, Game, GameEvent, Input, MapId, MAPS, noInput, packEvent, Rng, runCommand, Snap, SNAP_EVERY, SnapWriter, unpackInput, World } from '@ctl/shared';

/** Thời gian hồi mang theo khi đổi khu, để không ai đi qua cổng để hồi chiêu. */
export interface Carry { cds: number[]; potCd: [number, number]; travelCd: number; shield: number }
export interface Leaving { map: MapId; x: number; y: number }

/** Quá hàng đợi này thì bỏ bớt phím cũ. */
const MAX_QUEUE = 90, MAX_CREDIT = 30, IDLE_AFTER = 15, MAX_LAG = 0.35;

/** Chỗ của một người chơi trong khu. */
export class Seat {
  g!: Game; snap!: SnapWriter; private queue: { seq: number; inp: Input }[] = []; private credit = 10; private idle = 0; ack = 0; events: GameEvent[] = []; leaving: Leaving | null = null; dropped = 0; bad = 0; lastInput = Date.now();
  constructor(readonly key: string, readonly charId: number) {}
  /** Máy khách vừa nối (lại): đếm phím từ đầu. */
  restart() { this.queue = []; this.ack = 0; this.idle = 0; }
  /** late: số nhịp máy khách đang chậm. Khai gian cũng chỉ được quái vung tay chậm thêm tối đa MAX_LAG giây. */
  push(first: unknown, flat: unknown, late: unknown = 0): boolean {
    if (!Number.isInteger(first) || !Array.isArray(flat) || flat.length % 4 || flat.length > 4 * 60) { this.bad++; return false; }
    for (let i = 0; i < flat.length; i += 4) {
      const seq = first as number + i / 4, inp = unpackInput(flat, i);
      if (!inp) { this.bad++; return false; }
      if (seq <= (this.queue.at(-1)?.seq ?? this.ack)) continue;
      this.queue.push({ seq, inp });
    }
    if (this.queue.length > MAX_QUEUE) { const cut = this.queue.length - MAX_QUEUE; this.dropped += cut; this.ack = this.queue[cut - 1].seq; this.queue.splice(0, cut); }
    if (Number.isFinite(late)) this.g.lag += (Math.max(0, Math.min(MAX_LAG, late as number / 60)) - this.g.lag) * 0.1;
    this.lastInput = Date.now();
    return true;
  }
  /**
   * Lượt xử lý phím được cấp theo thời gian thực (dôi 2% để rút dần hàng đợi), nên gửi phím nhanh hơn chỉ làm đầy hàng đợi.
   * Không cấp theo nhịp máy chủ: khi máy chủ khựng lại và bỏ nhịp, phím sẽ dồn ứ mãi thành độ trễ.
   */
  run(ticks: number) {
    this.credit = Math.min(MAX_CREDIT, this.credit + ticks * 1.02);
    let n = this.queue.length > 12 ? 3 : this.queue.length > 4 ? 2 : 1;
    if (!this.queue.length) { if (++this.idle >= IDLE_AFTER && this.credit >= 1) { this.credit--; this.g.step(noInput()); } return; }
    this.idle = 0;
    while (n-- > 0 && this.queue.length && this.credit >= 1) { const q = this.queue.shift()!; this.credit--; this.ack = q.seq; this.g.step(q.inp); if (this.g.gone) break; }
  }
}

export interface ZoneHooks { snap(s: Seat, snap: Snap): void; go(s: Seat, to: Leaving): void }

/** Một khu của một bản đồ: thế giới chung và những người đang ở trong. Không biết gì về mạng. */
export class Zone {
  readonly world: World; /** Các lượt bí cảnh đang mở trong khu, theo tổ đội hoặc theo người. */ private runs = new Map<string, World>(); seats = new Map<string, Seat>(); tick = 0; private acts: Act[] = []; private byGame = new Map<Game, Seat>();
  constructor(readonly map: MapId, private hooks: ZoneHooks, seed = Date.now() & 0x7fffffff) { this.world = new World(MAPS[map], new Rng(seed), true); this.world.populate(); }
  add(key: string, charId: number, c: Character, carry?: Carry): Seat {
    const s = new Seat(key, charId);
    s.g = new Game(c, this.world.rng.int(1, 2 ** 30), { world: this.world, go: (map, x, y) => { s.leaving = { map, x, y }; c.map = map; c.x = x; c.y = y; }, dungeon: (g, level) => this.dungeon(g, level) });
    if (carry) { Object.assign(s.g, { travelCd: carry.travelCd, shield: carry.shield }); s.g.cds = [...carry.cds]; s.g.potCd = [...carry.potCd]; }
    s.g.invul = 2; s.snap = new SnapWriter(s.g, g => this.byGame.get(g)?.charId ?? 0); this.seats.set(key, s); this.byGame.set(s.g, s);
    return s;
  }
  /** Cả tổ đội dùng chung một lượt; đồng đội vào sau thì nhập vào lượt đang mở. */
  private dungeon(g: Game, level: number): World {
    const k = g.party || `#${g.pid}`, old = this.runs.get(k); if (old?.dun && !old.dun.over && old.players.length) return old;
    const mates = g.party ? this.world.players.filter(p => p.party === g.party && p !== g) : [], w = new World(MAPS.bi_canh, new Rng(this.world.rng.int(1, 2 ** 30)), true);
    w.dun = new Dungeon(w, Math.max(level, ...mates.map(p => Math.min(20, p.c.level))), g.party); this.runs.set(k, w); for (const p of mates) p.emit({ t: 'dun', k: 'call', name: g.c.name }); return w;
  }
  remove(key: string): Seat | undefined { const s = this.seats.get(key); if (!s) return; if (!s.g.gone) s.g.settle(); this.seats.delete(key); this.byGame.delete(s.g); s.g.world.leave(s.g); s.g.gone = true; return s; }
  carry(s: Seat): Carry { const g = s.g; return { cds: [...g.cds], potCd: [...g.potCd], travelCd: g.travelCd, shield: g.shield }; }

  command(s: Seat, name: unknown, args: unknown): { r?: unknown; err?: string } {
    if (typeof name !== 'string' || !Array.isArray(args) || args.length > 4) { s.bad++; return { err: 'lệnh hỏng' }; }
    try { const r = runCommand(s.g, name, args); s.snap.dirty = true; return { r }; } catch (e) { if (!(e instanceof BadCommand)) throw e; return { err: e.message }; }
  }
  /** Lấy ngay thay đổi và sự kiện sau một lệnh, để trả lời kèm luôn. */
  flush(s: Seat): { c?: Partial<Character>; e: unknown[] } { this.collect(s); const e = s.events.map(packEvent); s.events = []; return { c: s.snap.diff(), e }; }
  private collect(s: Seat) {
    for (const e of s.g.drain()) {
      // chính chủ đã tự thấy động tác của mình, chỉ người khác cần biết
      if (e.t === 'fx' && (Math.abs(e.x - s.g.me.x) > 700 || Math.abs(e.y - s.g.me.y) > 500)) continue; // ngoài tầm nhìn
      if (e.t === 'swing') this.acts.push({ pid: s.g.pid, k: ACT.swing, n: e.combo });
      else if (e.t === 'cast') this.acts.push({ pid: s.g.pid, k: ACT.cast, n: e.skill });
      else if (e.t === 'motion') { if (e.m === 'dash' || e.m === 'airjump') this.acts.push({ pid: s.g.pid, k: ACT[e.m], n: 0 }); } else s.events.push(e);
    }
  }
  private last = 0;
  /** now: đồng hồ thực tính bằng mili giây. Bỏ trống thì coi như đúng một nhịp vừa trôi qua. */
  step(now?: number) {
    this.tick++; const n = now === undefined || !this.last ? 1 : Math.max(0, Math.min(30, (now - this.last) * 0.06)); this.last = now ?? 0;
    for (const s of this.seats.values()) s.run(n);
    this.world.tick(DT);
    const own = new Set<World>(); for (const s of this.seats.values()) if (!s.g.gone && s.g.world !== this.world) own.add(s.g.world); for (const w of own) w.tick(DT); // Độ Kiếp Đài và bí cảnh là thế giới riêng
    if (this.tick % 600 === 0) for (const [k, w] of this.runs) if (!w.players.length) this.runs.delete(k);
    for (const s of [...this.seats.values()]) if (s.leaving) { const to = s.leaving; s.leaving = null; this.collect(s); this.hooks.go(s, to); }
    if (this.tick % SNAP_EVERY) return;
    for (const s of this.seats.values()) this.collect(s);
    for (const s of this.seats.values()) if (!s.g.gone) { const e = s.events; s.events = []; this.hooks.snap(s, s.snap.write(this.tick, s.ack, e, this.acts)); }
    this.acts = [];
  }
}
