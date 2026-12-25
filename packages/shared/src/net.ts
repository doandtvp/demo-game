import type { Character, ClassId, MapId, MobId, Rank } from './types';
import { MAPS } from './content/maps';
import { ACTIVE, CLASSES, MOBS } from './content/defs';
import type { DunView } from './dungeon';
import { QUESTS } from './content/quests';
import { mobStats } from './formulas';
import { FLY_COST, Game, GameEvent, Input, noInput } from './game';
import { DT, makeBody, makeMotion, Motion, MoveInput, PHYS, stepMotion, TILE } from './physics';
import { Rng } from './rng';
import { Hazard, Mob, Shot, shadowHp, SIZE, Trib, World } from './world';

/** Đổi số này khi đổi định dạng gói tin, để máy khách cũ được báo tải lại trang. */
export const PROTOCOL = 2;
export const SNAP_EVERY = 3, INPUT_EVERY = 2;
const MAP_IDS = Object.keys(MAPS) as MapId[], MOB_IDS = Object.keys(MOBS) as MobId[];
const STATES: Mob['state'][] = ['idle', 'chase', 'wind', 'act', 'rest', 'dead'];
const SHOTS: Shot['kind'][] = ['orb', 'slash', 'fire', 'venom', 'gust', 'dark', 'lance', 'fox', 'web', 'blood', 'moon'], HAZ: Hazard['kind'][] = ['bolt', 'slam', 'myBolt', 'sword', 'spike', 'blood', 'blast'], DROPS = ['gold', 'stone', 'hp', 'mp', 'item'] as const;
const VIEW_X = 640, VIEW_Y = 460;

// ---------- Phím bấm ----------
const q2 = (v: number) => Math.round(Math.max(-1, Math.min(1, v)) * 100) / 100;
const FLAGS = ['jump', 'down', 'attack', 'dash', 'fly', 'interact', 'hpPot', 'mpPot'] as const;
/** Mỗi nhịp gói thành 4 số: cờ, hướng ngang, hướng dọc, mục tiêu. */
export function packInput(i: Input): [number, number, number, number] {
  let f = 0; FLAGS.forEach((k, n) => { if (i[k]) f |= 1 << n; });
  return [f | (i.skill + 1) << 8 | ((i.face ?? 0) + 1) << 12, Math.round(i.move * 100), Math.round(i.moveY * 100), i.pick];
}
export function unpackInput(a: ArrayLike<unknown>, at = 0): Input | null {
  const n = [0, 1, 2, 3].map(k => a[at + k]) as number[];
  if (!n.every(v => Number.isInteger(v)) || n[0] < 0 || n[0] > 16383 || Math.abs(n[1]) > 100 || Math.abs(n[2]) > 100 || n[3] < 0) return null;
  const i = noInput(); FLAGS.forEach((k, b) => { i[k] = !!(n[0] & 1 << b); });
  i.skill = Math.min(ACTIVE, n[0] >> 8 & 15) - 1; i.face = Math.min(1, (n[0] >> 12 & 3) - 1); i.move = n[1] / 100; i.moveY = n[2] / 100; i.pick = n[3]; i.raw = true;
  return i;
}

// ---------- Ảnh chụp trạng thái ----------
const MK = ['x', 'y', 'vx', 'vy', 'onGround', 'drop', 'wall', 'face', 'air', 'coyote', 'jumpBuf', 'dashT', 'dashCd', 'flying'] as const;
const packMotion = (m: Motion) => MK.map(k => (typeof m[k] === 'boolean' ? +m[k] : m[k] as number));
function unpackMotion(a: number[]): Motion { const m = makeMotion(0, 0) as unknown as Record<string, unknown>; MK.forEach((k, i) => { m[k] = k === 'onGround' || k === 'flying' ? !!a[i] : a[i]; }); return m as unknown as Motion; }

export interface Act { pid: number; k: number; n: number }
export interface Who { id: number; name: string; cls: ClassId; level: number; robe: number; weapon: number; party: string; char: number }
export interface Snap {
  /** nhịp máy chủ, phím đã xử lý, bản đồ */ t: number; a: number; m: number;
  me: number[]; v: number[]; b: number[][]; p: number[][]; s: number[][]; h: number[][]; d: number[][];
  e?: unknown[]; c?: Partial<Character>; w?: Who[]; x?: number[][]; T?: [number, number, number] | 0; /** Bí cảnh. */ D?: DunView;
}
/** Thứ trong Character thay đổi liên tục, đã nằm sẵn trong ảnh chụp hoặc không cần gửi. */
const LIVE = new Set<keyof Character>(['hp', 'mp', 'x', 'y', 'playTime', 'map']);
const r1 = (v: number) => Math.round(v * 10) / 10, r2 = (v: number) => Math.round(v * 100) / 100;

/** Rút gọn sự kiện: nhiệm vụ và đồ vật có sẵn ở máy khách nên chỉ gửi mã. */
export function packEvent(e: GameEvent): unknown {
  if (e.t === 'reward') return { ...e, r: { ...e.r, quest: e.r.quest.id } };
  if (e.t === 'prop' || e.t === 'secret') return { ...e, prop: e.prop.id };
  if (e.t === 'dmg' || e.t === 'miss' || e.t === 'fx' || e.t === 'die') return { ...e, x: Math.round(e.x), y: Math.round(e.y) };
  return e;
}
function unpackEvent(raw: unknown): GameEvent {
  const e = raw as any;
  if (e.t === 'reward') e.r.quest = QUESTS.find(q => q.id === e.r.quest)!;
  if (e.t === 'prop' || e.t === 'secret') e.prop = Object.values(MAPS).flatMap(m => m.props).find(p => p.id === e.prop)!;
  return e;
}
export const ACT = { swing: 1, cast: 2, dash: 3, airjump: 4, hurt: 5 } as const;

/** Phía máy chủ: viết ảnh chụp cho đúng một người chơi, chỉ gồm những gì người đó thấy được. */
export class SnapWriter {
  private keys = new Map<string, string>(); private known = new Map<number, string>(); dirty = true;
  constructor(private g: Game, private charId: (g: Game) => number) {}
  /** Bản đầy đủ lúc vừa vào khu. */
  full(): Character { this.known.clear(); this.keys.clear(); this.diff(); return this.g.c; }
  diff(): Partial<Character> | undefined {
    if (!this.dirty && this.keys.size) return;
    this.dirty = false; const out: Record<string, unknown> = {}; let n = 0;
    for (const [k, v] of Object.entries(this.g.c)) { if (LIVE.has(k as keyof Character)) continue; const j = JSON.stringify(v); if (this.keys.get(k) !== j) { this.keys.set(k, j); out[k] = v; n++; } }
    return n ? out as Partial<Character> : undefined;
  }
  write(tick: number, ack: number, events: GameEvent[], acts: Act[]): Snap {
    const g = this.g, me = g.me, c = g.c, see = (x: number, y: number) => Math.abs(x - me.x) < VIEW_X && Math.abs(y - me.y) < VIEW_Y;
    const s: Snap = {
      t: tick, a: ack, m: MAP_IDS.indexOf(g.map.id), me: packMotion(me),
      v: [r1(c.hp), r1(c.mp), r2(g.deadT), r2(g.invul), r2(g.shield), r2(g.hurtT), r2(g.combat), ...g.cds.map(r2), ...g.potCd.map(r2), r2(g.atkCd), r2(c.tribWait), r2(g.travelCd), r2(g.slowT)],
      b: [], p: [], s: [], h: [], d: [],
    };
    for (const m of g.mobs) if (g.active(m) && see(m.b.x, m.b.y)) {
      const f = STATES.indexOf(m.state) | (m.face > 0 ? 8 : 0) | (m.aggro ? 16 : 0) | (m.root > 0 ? 32 : 0) | (m.slow > 0 ? 64 : 0) | (m.burn > 0 ? 128 : 0) | (m.hurt > 0 ? 256 : 0) | (m.spawn > 0 ? 512 : 0) | (m.phase === 1 ? 1024 : 0) | m.rank << 14 | (m.hits & 3) << 12, row = [m.id, MOB_IDS.indexOf(m.type), r1(m.b.x), r1(m.b.y), Math.ceil(m.hp), f, Math.round(m.homeY / TILE), r1(m.t)];
      if (g.world.dun) row.push(m.st.hp, m.lvl); // bí cảnh chỉnh cấp và máu theo người vào
      s.b.push(row);
    }
    const seen = new Set<number>();
    for (const o of g.world.players) if (o !== g && see(o.me.x, o.me.y)) {
      const q = o.me, k = o.pid; seen.add(k);
      s.p.push([k, r1(q.x), r1(q.y), (q.face > 0 ? 1 : 0) | (q.onGround ? 2 : 0) | (q.flying ? 4 : 0) | (q.dashT > 0 ? 8 : 0) | (o.deadT > 0 ? 16 : 0) | (o.shield > 0 ? 32 : 0), Math.round(o.c.hp / o.stats.hp * 100), Math.round(q.vx), Math.round(q.vy)]);
      const w: Who = { id: k, name: o.c.name, cls: o.c.cls, level: o.c.level, robe: o.c.equip.ao?.tier ?? 0, weapon: o.c.equip.vu_khi?.tier ?? 0, party: o.party, char: this.charId(o) }, sig = JSON.stringify(w);
      if (this.known.get(k) !== sig) { this.known.set(k, sig); (s.w ??= []).push(w); }
    }
    const x = acts.filter(q => seen.has(q.pid)); if (x.length) s.x = x.map(q => [q.pid, q.k, q.n]);
    for (const o of g.shots) if (o.owner !== g && see(o.x, o.y) && (!o.src || g.active(o.src, true))) s.s.push([o.id, SHOTS.indexOf(o.kind), r1(o.x), r1(o.y), Math.round(o.vx), Math.round(o.vy), r2(o.life), o.r, +!!o.owner]);
    for (const o of g.hazards) if (!o.done && see(o.x, me.y) && (!o.src || g.active(o.src, true))) s.h.push([o.id, HAZ.indexOf(o.kind), Math.round(o.x), Math.round(o.y), o.w, o.h, r2(o.t), r2(o.dur)]);
    for (const o of g.drops) s.d.push([o.id, DROPS.indexOf(o.kind), Math.round(o.b.x), Math.round(o.b.y), o.item?.quality ?? 0]);
    if (g.dun) s.D = { ...g.dun, left: Math.ceil(g.dun.left) };
    if (g.trib) s.T = [g.trib.wave, r2(g.trib.over), +g.trib.won];
    if (events.length) { s.e = events.map(packEvent); this.dirty = true; }
    s.c = this.diff(); if (!s.c) delete s.c;
    return s;
  }
}

// ---------- Bản sao ở máy khách ----------
export interface Other extends Who { x: number; y: number; px: number; py: number; vx: number; vy: number; face: 1 | -1; ground: boolean; flying: boolean; dash: boolean; dead: boolean; shield: boolean; hp: number; acts: { k: number; n: number }[] }
interface Pending { seq: number; mv: MoveInput | null; tog: boolean; skill: number; pots: number }
/** Chỉ dự đoán những gì người chơi cần thấy ngay; phần còn lại chờ máy chủ. */
const LOCAL = new Set<GameEvent['t']>(['motion', 'swing', 'cast']);

export class NetGame extends Game {
  others = new Map<number, Other>(); seq = 0; fixes = 0; maxFix = 0; snaps = 0;
  /** Độ lệch hình ảnh sau khi bị máy chủ sửa vị trí, giảm dần về 0 cho mắt khỏi thấy giật. */
  ox = 0; oy = 0;
  private pend: Pending[] = []; private buf: Snap[] = []; private rt = -1; private who = new Map<number, Who>(); private out: number[] = []; private outSeq = 0;
  private dunV: DunView | null = null; get dun() { return this.dunV; }
  private gone2 = new Set<number>(); private shotIds = new Set<number>(); private hazIds = new Set<number>(); private byId = new Map<number, Mob>(); private pushing = false; private actT = 0;

  constructor(c: Character, public pidNet: number, private send: (first: number, flat: number[], late: number) => void) { super(c, 1); this.events = []; }
  protected makeWorld(m: World['map']) { const w = new World(m, new Rng(1), true); w.replica = true; return w; }
  emit(e: GameEvent) { if (this.pushing || LOCAL.has(e.t)) this.events.push(e); }
  protected revive() { this.deadT = 0.001; }
  /** Khoảng thời gian (số nhịp) phím bấm chưa được máy chủ xác nhận. */
  get ahead() { return this.pend.length; }

  tick(raw: Input) {
    if (this.gone) return;
    const inp = this.assist({ ...raw, move: q2(raw.move), moveY: q2(raw.moveY) }); inp.raw = true; inp.move = q2(inp.move);
    const fly = this.me.flying, cd = [...this.cds], pc = [...this.potCd];
    this.seq++; this.step(inp);
    this.pend.push({ seq: this.seq, mv: this.lastMove, tog: inp.fly && this.me.flying !== fly, skill: this.cds.findIndex((v, i) => v > cd[i]), pots: this.potCd.findIndex((v, i) => v > pc[i]) });
    if (this.pend.length > 240) this.pend.shift();
    if (!this.out.length) this.outSeq = this.seq; this.out.push(...packInput(inp));
    if (this.out.length >= INPUT_EVERY * 4) { this.send(this.outSeq, this.out, this.ahead + SNAP_EVERY * 2); this.out = []; }
    this.ox *= 0.86; this.oy *= 0.86; if (Math.abs(this.ox) + Math.abs(this.oy) < 0.05) this.ox = this.oy = 0;
    this.world.time += DT; this.world.tickShots(DT); this.world.tickHazards(DT); this.interpolate();
  }

  /** Nhận sự kiện từ máy chủ, đúng thứ tự. */
  receive(events: unknown[]) {
    this.pushing = true; if (this.events.length > 300) this.events = this.events.filter(e => !['fx', 'dmg', 'miss', 'exp', 'swing', 'motion'].includes(e.t)); // thẻ trình duyệt bị ẩn lâu
    for (const raw of events) { const e = unpackEvent(raw); if (e.t === 'die') { this.gone2.add(e.mob); this.byId.delete(e.mob); this.world.mobs = this.world.mobs.filter(m => m.id !== e.mob); } if (e.t === 'dmg' && !e.mine) this.hurtT = 0.25; this.emit(e); }
    this.pushing = false;
  }
  patch(c: Partial<Character>) { Object.assign(this.c, c); this.refresh(); }

  apply(s: Snap) {
    this.snaps++;
    const id = MAP_IDS[s.m], was = this.map.id;
    if (id !== this.map.id) { // vào hoặc rời Độ Kiếp Đài ngay trong khu
      this.world.leave(this); this.world = this.makeWorld(MAPS[id]); this.world.join(this); this.c.map = id; this.buf = []; this.rt = -1; this.byId.clear(); this.shotIds.clear(); this.hazIds.clear(); this.gone2.clear(); this.others.clear(); this.target = 0;
    }
    if (s.c) this.patch(s.c);
    for (const w of s.w ?? []) { this.who.set(w.id, w); const o = this.others.get(w.id); if (o) Object.assign(o, w); }
    this.dunV = s.D ?? null; const jump = id !== was || (this.deadT > 0 && s.v[2] === 0); /* sang khu hoặc vừa hồi sinh thì đổi chỗ là đúng */ this.reconcile(s, jump); this.buf.push(s); if (this.buf.length > 40) this.buf.shift();
    this.trib = s.T ? { t: 0, next: 9, wave: s.T[0] as Trib['wave'], over: s.T[1], won: !!s.T[2] } : null;
    this.things(s); if (s.e) this.receive(s.e);
  }
  /** Lấy vị trí máy chủ xác nhận, phát lại những phím chưa được xử lý rồi so với dự đoán. */
  private reconcile(s: Snap, jump = false) {
    this.pend = this.pend.filter(p => p.seq > s.a);
    const old = this.me, m = unpackMotion(s.me), n = this.pend.length * DT; let mp = s.v[1];
    for (const p of this.pend) { if (p.tog) { m.flying = !m.flying; m.vy = 0; } if (p.mv) { stepMotion(this.map.tiles, m, p.mv, { doubleJump: this.c.doubleJump }, DT); const dash = p.skill >= 0 && CLASSES[this.c.cls].skills[p.skill].dash; if (dash) m.dashT = dash; if (m.flying) { m.y = Math.max(PHYS.bodyH + 4, m.y); if ((mp -= FLY_COST * DT) <= 0) { mp = 0; m.flying = false; } } if (m.y > (this.map.tiles.h + 2) * TILE) { m.x = this.safe.x; m.y = this.safe.y; m.vx = m.vy = 0; m.flying = false; } } }
    const dx = old.x - m.x, dy = old.y - m.y, d = Math.hypot(dx, dy);
    if (d > 0.02) { if (!jump) { this.fixes++; this.maxFix = Math.max(this.maxFix, d); } if (d < 60) { this.ox += dx; this.oy += dy; } else this.ox = this.oy = 0; this.px = m.x; this.py = m.y; }
    this.me = m;
    const c = this.c, [hp, , dead, invul, shield, hurt, combat] = s.v, cds = s.v.slice(7, 7 + ACTIVE), [p0, p1, atk, wait, trav, slowT] = s.v.slice(7 + ACTIVE);
    c.hp = hp; if (!this.pend.some(p => p.skill >= 0)) c.mp = mp;
    this.deadT = dead; this.invul = Math.max(invul - n, m.dashT > 0 ? this.invul : 0); this.shield = shield; this.hurtT = Math.max(this.hurtT, hurt - n); this.combat = combat; c.tribWait = wait; this.travelCd = trav; this.slowT = Math.max(0, slowT - n);
    cds.forEach((v, i) => { if (!this.pend.some(p => p.skill === i)) this.cds[i] = Math.max(0, v - n); }); [p0, p1].forEach((v, i) => { if (!this.pend.some(p => p.pots === i)) this.potCd[i] = Math.max(0, v - n); });
    if (atk === 0 && this.pend.length === 0) this.atkCd = 0;
  }
  /** Đạn và vùng nguy hiểm được đẩy tới đúng thời điểm phím bấm của ta sẽ có hiệu lực: thấy né được là né được. */
  private things(s: Snap) {
    const w = this.world, lead = this.pend.length * DT, live = new Set(s.s.map(o => o[0])), hz = new Set(s.h.map(o => o[0]));
    w.shots = w.shots.filter(o => o.owner || live.has(o.id)); w.hazards = w.hazards.filter(o => hz.has(o.id) || o.t < 0.1);
    for (const k of this.shotIds) if (!live.has(k)) this.shotIds.delete(k); for (const k of this.hazIds) if (!hz.has(k)) this.hazIds.delete(k);
    for (const [id, k, x, y, vx, vy, life, r, pal] of s.s) if (!this.shotIds.has(id)) { this.shotIds.add(id); const f = pal ? 0 : lead; w.shots.push({ id, kind: SHOTS[k], x: x + vx * f, y: y + vy * f, vx, vy, life: life - f, r, mine: !!pal, pal: !!pal, mult: 0, dmg: 0, lvl: 0, acc: 0, target: 0, hit: [], pierce: false }); }
    for (const [id, k, x, y, hw, hh, t, dur] of s.h) if (!this.hazIds.has(id)) { this.hazIds.add(id); w.hazards.push({ id, kind: HAZ[k], x, y, w: hw, h: hh, t: Math.max(0.02, t - lead), dur, pct: 0, dmg: 0, lvl: 0, done: false }); }
    const old = new Map(this.drops.map(d => [d.id, d]));
    this.drops = s.d.map(([id, k, x, y, q]) => { const o = old.get(id); if (o) { o.b.x += (x - o.b.x) * 0.5; o.b.y += (y - o.b.y) * 0.5; return o; } return { id, kind: DROPS[k], n: 1, t: 1, b: makeBody(x, y, 6, 6), ...(k === 4 ? { item: { quality: q } as never } : {}) }; });
  }
  /** Quái và người khác được vẽ trễ khoảng 0,1 giây để luôn có hai ảnh chụp mà nội suy ở giữa. */
  private interpolate() {
    const B = this.buf; if (!B.length) return;
    const last = B[B.length - 1].t, want = last - SNAP_EVERY * 2;
    if (this.rt < 0 || Math.abs(want - this.rt) > 40) this.rt = want; else this.rt += 1 + Math.max(-0.1, Math.min(0.1, (want + 1.5 - this.rt) * 0.02));
    while (B.length > 2 && B[1].t <= this.rt) B.shift();
    const a = B[0], b = B[1] ?? a, k = b === a ? 1 : Math.max(0, Math.min(1, (this.rt - a.t) / (b.t - a.t))), mix = (p: number, q: number) => (Math.abs(q - p) > 90 ? q : p + (q - p) * k);
    const pa = new Map(a.b.map(o => [o[0], o])), mobs: Mob[] = [];
    for (const n of b.b) {
      const [id, ty, x, y, hp, f, home, t] = n; if (this.gone2.has(id)) continue;
      const o = pa.get(id) ?? n; let m = this.byId.get(id);
      if (!m) { const type = MOB_IDS[ty], def = MOBS[type], rank = (f >> 14 & 3) as Rank, lvl = n[9] ?? def.level + (rank === 2 ? 1 : 0), st = mobStats(type, rank, lvl), e = SIZE[rank]; if (n[8]) st.hp = n[8]; if (type === 'tam_ma') st.hp = shadowHp(this); m = { id, type, def, st, hp, b: makeBody(x, y, def.w * e, def.h * e), px: x, py: y, face: 1, x0: 0, x1: 0, homeY: home * TILE, state: 'idle', t: 0, aggro: false, root: 0, slow: 0, burn: 0, burnDmg: 0, rank, lvl, cd: 0, mv: 0, once: false, boss: 0, leash: true, hurt: 0, dead: 0, phase: 0, seed: 0, tx: 0, hits: 0, spawn: f & 512 ? 0.4 : 0, threat: new Map() }; this.byId.set(id, m); }
      m.px = m.b.x; m.py = m.b.y; m.b.x = mix(o[2], x); m.b.y = mix(o[3], y); m.b.vx = (x - o[2]) / Math.max(1, b.t - a.t) * 60;
      m.hp = hp; m.state = STATES[f & 7]; m.t = t; m.face = f & 8 ? 1 : -1; m.aggro = !!(f & 16); m.root = f & 32 ? 0.1 : 0; m.slow = f & 64 ? 0.1 : 0; m.burn = f & 128 ? 0.1 : 0; m.hurt = f & 256 ? 0.1 : 0; m.spawn = Math.max(0, m.spawn - DT); m.phase = f & 1024 ? 1 : 0; m.hits = f >> 12 & 3;
      mobs.push(m);
    }
    this.world.mobs = mobs; if (this.byId.size > mobs.length + 40) { const s = new Set(mobs.map(m => m.id)); for (const id of this.byId.keys()) if (!s.has(id)) this.byId.delete(id); } if (this.gone2.size > 200) this.gone2 = new Set([...this.gone2].slice(-60));
    const po = new Map(a.p.map(o => [o[0], o])), here = new Set<number>();
    for (const n of b.p) {
      const [id, x, y, f, hp, vx, vy] = n, o = po.get(id) ?? n, w = this.who.get(id); if (!w) continue; here.add(id);
      let u = this.others.get(id); if (!u) this.others.set(id, u = { ...w, x, y, px: x, py: y, vx, vy, face: 1, ground: true, flying: false, dash: false, dead: false, shield: false, hp, acts: [] });
      u.px = u.x; u.py = u.y; u.x = mix(o[1], x); u.y = mix(o[2], y); u.vx = vx; u.vy = vy; u.face = f & 1 ? 1 : -1; u.ground = !!(f & 2); u.flying = !!(f & 4); u.dash = !!(f & 8); u.dead = !!(f & 16); u.shield = !!(f & 32); u.hp = hp;
    }
    for (const id of this.others.keys()) if (!here.has(id)) this.others.delete(id);
    for (const s of B) if (s.t > this.actT && s.t <= this.rt + SNAP_EVERY) { this.actT = s.t; for (const [id, k, n] of s.x ?? []) this.others.get(id)?.acts.push({ k, n }); }
  }
}
