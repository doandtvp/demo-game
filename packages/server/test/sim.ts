import { bountyOffers, Character, currentStep, createCharacter, Game, GameEvent, guide, MapId, NetGame, PRIVATE, runCommand, Rng, Snap, SNAP_EVERY } from '@ctl/shared';
import { Bot } from '../../shared/test/bot';
import { Seat, Zone } from '../src/zone';

/** Bot chơi qua mạng: thao tác bảng gửi thành lệnh, giống hệt giao diện thật. */
export class NetBot extends Bot {
  cmd: (name: string, ...a: unknown[]) => void = () => {}; private busy = 0; seen: Record<string, number> = {}; dun: string[] = [];
  constructor(g: NetGame, public ms = 0) { super(g.c.cls, 1); this.g = g; }
  get net() { return this.g as NetGame; }
  use(g: NetGame) { this.g = g; }
  protected override events() {
    const g = this.g, c = g.c; this.busy = Math.max(0, this.busy - 1);
    for (const e of g.drain() as GameEvent[]) {
      this.seen[e.t] = (this.seen[e.t] ?? 0) + 1;
      if (e.t === 'talk' && e.npc === 'lam_tich' && currentStep(c)?.type === 'dungeon') { this.cmd('dungeon'); continue; }
      if (e.t === 'dun') { this.dun.push(e.k); if (e.k === 'clear') this.clears++; }
      if (e.t === 'talk') { this.cmd('talk', e.npc); this.cmd('talk', e.npc); this.busy = 20; }
      if (e.t === 'reward') this.rows.push({ quest: e.r.quest.id, level: c.level, at: 0, deaths: c.deaths, kills: c.kills });
      if (e.t === 'board' && !c.bounty) this.cmd('bounty', 0);
      if (e.t === 'altar') this.cmd('tribulation');
      if (e.t === 'trib' && e.k === 'start') this.tribs++;
    }
  }
  /** Trong mô phỏng, việc mua đan và rèn đồ làm thẳng trên nhân vật ở máy chủ. Bot nối socket thật thì không mua sắm. */
  srv?: () => { g: Game; done(): void };
  protected override shop() { const s = this.srv?.(); if (!s) return; const keep = this.g, c = s.g.c, was = [c.gold, c.stones].join(); this.g = s.g; super.shop(); this.g = keep; if (was !== [c.gold, c.stones].join()) s.done(); }
  protected override build() { const c = this.g.c; if (c.free) this.cmd('autoAllocate'); for (const i of [5, 2, 3, 0, 4, 6, 7, 1]) if (c.skillPts) this.cmd('learn', i); }
  protected override tidy() { this.cmd('equipBest'); if (this.g.c.bag.length > 6) this.cmd('junk'); }
  protected override tele(map: MapId) { if (this.busy) return; this.busy = 30; this.cmd('travel', map); }
  protected override forge(uid: number) { if (this.busy) return; this.busy = 20; this.cmd('enhance', uid); }
  stepNet(i: number) { this.g.tick(this.think(i)); this.events(); }
}
export { bountyOffers, guide };

/** Nhiều khu và máy khách trong cùng tiến trình, có độ trễ và dao động, không qua socket. */
export class Sim {
  t = 0; zones = new Map<MapId, Zone>(); players: { bot: NetBot; seat: Seat; zone: Zone; key: string; i: number }[] = []; private q: { at: number; f: () => void }[] = []; private rng = new Rng(7); lastAt = new Map<string, number>();
  constructor(public delay = 0, public jitter = 0) {}
  /** Giao gói sau độ trễ một chiều, giữ đúng thứ tự như TCP. */
  private post(ch: string, f: () => void) { const at = Math.max(this.lastAt.get(ch) ?? 0, this.t + (this.delay + this.rng.next() * this.jitter) * 0.06); this.lastAt.set(ch, at); this.q.push({ at, f }); }
  private zone(m: MapId) { let z = this.zones.get(m); if (!z) this.zones.set(m, z = new Zone(m, { snap: (s, sn) => this.down(s.key, sn), go: (s, to) => this.move(s, to.map) }, 5)); return z; }
  private at(key: string) { return this.players.find(p => p.key === key)!; }
  private down(key: string, sn: Snap) { const p = this.at(key), g = p.bot.net, w = JSON.stringify(sn); this.post('d' + key, () => { if (p.bot.net === g) g.apply(JSON.parse(w)); }); }
  add(c: Character, party = ''): NetBot {
    const key = 'k' + this.players.length, zone = this.zone(PRIVATE[c.map]?.map ?? c.map), seat = zone.add(key, this.players.length + 1, c); seat.g.party = party;
    const bot = new NetBot(this.client(key, seat)), p = { bot, seat, zone, key, i: this.players.length * 7 }; this.players.push(p); bot.srv = () => ({ g: p.seat.g, done: () => { p.seat.snap.dirty = true; } });
    bot.cmd = (name, ...a) => this.post('u' + key, () => { p.zone.command(p.seat, name, a); }); return bot;
  }
  private client(key: string, seat: Seat): NetGame { const g = new NetGame(structuredClone(seat.snap.full()), seat.g.pid, (first, flat, late) => this.post('u' + key, () => { const p = this.at(key); if (p.bot.net === g) p.seat.push(first, flat, late); })); return g; }
  private move(s: Seat, to: MapId) { const p = this.at(s.key), party = s.g.party, carry = p.zone.carry(s); p.zone.remove(s.key); p.zone = this.zone(to); p.seat = p.zone.add(s.key, s.charId, s.g.c, carry); p.seat.g.party = party; const ev = s.events; p.bot.use(this.client(s.key, p.seat)); p.seat.events.push(...ev); }
  tick() {
    this.t++; const due = this.q.filter(x => x.at <= this.t); if (due.length) { this.q = this.q.filter(x => x.at > this.t); for (const d of due.sort((a, b) => a.at - b.at)) d.f(); }
    for (const p of this.players) p.bot.stepNet(p.i++);
    for (const z of [...this.zones.values()]) z.step();
  }
  run(sec: number, until?: () => boolean) { for (let i = 0; i < sec * 60; i++) { this.tick(); if (until?.()) return true; } return false; }
}
export const mk = (name: string, cls: 'kiem' | 'phap' = 'kiem', seed = 1) => createCharacter(name, cls, 'hoa', new Rng(seed));
export { runCommand, SNAP_EVERY };
