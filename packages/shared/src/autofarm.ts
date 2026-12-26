import { AutoPilot, flyMp } from './autopilot';
import { BAG_SIZE, isBetter } from './character';
import { ACTIVES } from './content/defs';
import { Game, GameEvent, Input, navFor, noInput } from './game';
import { cellOf, levelFloor, nodeBelow, travelTimes } from './nav';
import { EMPTY, PHYS, SOLID, TILE, tileAt } from './physics';
import { guide } from './quests';
import type { MapId } from './types';
import type { Mob } from './world';

export interface FarmOptions {
  skills: boolean[]; /** Uống đan khi còn dưới bấy nhiêu phần trăm, 0 là không uống. */ hp: number; mp: number;
  /** quest: ưu tiên quái nhiệm vụ đang cần. */ who: 'all' | 'quest'; /** Chỉ săn quanh chỗ bật. */ stay: boolean; elite: boolean; lead: boolean; loot: boolean; equip: boolean; junk: boolean;
}
export const FARM_DEFAULT: FarmOptions = { skills: ACTIVES.map(() => true), hp: 55, mp: 30, who: 'all', stay: false, elite: true, lead: false, loot: true, equip: true, junk: true };
/** Đọc tùy chọn đã lưu, bỏ mọi giá trị lạ. */
export function farmOptions(v: unknown): FarmOptions {
  const o = (v && typeof v === 'object' ? v : {}) as Partial<FarmOptions>, d = FARM_DEFAULT, b = (x: unknown, y: boolean) => (typeof x === 'boolean' ? x : y), n = (x: unknown, y: number) => (typeof x === 'number' && x >= 0 && x <= 90 ? Math.round(x) : y);
  return { skills: ACTIVES.map(i => b(o.skills?.[i], true)), hp: n(o.hp, d.hp), mp: n(o.mp, d.mp), who: o.who === 'quest' ? 'quest' : 'all', stay: b(o.stay, d.stay), elite: b(o.elite, d.elite), lead: b(o.lead, d.lead), loot: b(o.loot, d.loot), equip: b(o.equip, d.equip), junk: b(o.junk, d.junk) };
}
/** Chọn chiêu hợp lúc: chiêu lớn dành cho bầy đông hoặc con trâu, chiêu lướt chỉ dùng khi còn đủ chỗ. Trả về -1 nếu nên đánh thường. */
export function chooseSkill(g: Game, t: Mob, use: readonly boolean[] = []): number {
  const c = g.c, me = g.me, dx = Math.abs(t.b.x - me.x) - t.b.w / 2, low = c.hp < g.stats.hp * 0.9; if (g.castT > 0 || me.flying) return -1;
  const crowd = g.mobs.filter(m => g.active(m) && m.def.ai !== 'dummy' && Math.abs(m.b.x - t.b.x) < 80 && Math.abs(m.b.y - t.b.y) < 50).length, tough = t.hp > g.stats.atk * 5;
  for (const k of ORDER) {
    const d = g.cls.skills[k]; if (use[k] === false || !c.skills[k] || g.cds[k] > 0 || c.mp < d.mp) continue;
    switch (d.id) {
      case 'ho_the': if (dx < 60 && t.aggro && (low || crowd > 1)) return k; continue;
      case 'kiem_vuc': if (dx < 50 && t.aggro && (crowd > 1 || tough)) return k; continue;
      case 'truy_anh': case 'thuan_di': { // đừng lướt xuống vực hoặc ra khỏi sân
        const x = me.x + Math.sign(t.b.x - me.x) * 110; if (dx < 90 && dx > (d.id === 'truy_anh' ? 0 : -20) && t.aggro && (crowd > 1 || tough) && g.world.floorAt(x, me.y)) return k; continue;
      }
    }
    if (FLAT.has(d.id) && Math.abs(t.b.y - me.y) > 34 && !(t.def.ai === 'fly' && t.b.y > me.y - 50)) continue;
    if (dx > d.range * 0.8 || (k > 0 && crowd < 2 && t.hp < g.stats.atk * 1.5)) continue; // đừng phí chiêu lớn lên con sắp ngã
    return k;
  }
  return -1;
}
const ORDER = [5, 2, 4, 3, 1, 0], FLAT = new Set(['kiem_khi', 'van_kiem', 'truy_anh', 'long_quyen']);
export type FarmDoing = 'hunt' | 'go' | 'loot' | 'rest' | 'dead' | 'wait' | 'dodge';
/** Nửa bề rộng vùng săn khi chọn đứng quanh một chỗ. */
export const FARM_RANGE = 300;

const STEP = 1 / 60;
/** Con này bay chứ không đứng trên đất. */
const flies = (m: Mob) => m.def.ai === 'fly' || m.def.ai === 'bomb';

/** Tìm đường tới một con quái rồi đánh nó, kể cả khi nó ở trên bục cao hay đảo bay. Treo máy và bot kiểm thử dùng chung. */
export class Hunter {
  doing: FarmDoing = 'wait'; t = 0; protected pilot = new AutoPilot(); protected cur = 0; private curHp = 0; /** Đứng đánh bao lâu mà chưa trúng, và đi đường bao lâu mà chưa tới. */ private missT = 0; protected goT = 0; protected goMax = 0; private lookT = 0; protected hunting = false; protected costOf = 0;
  protected bad = new Map<number, number>(); private goal = ''; private gx = 0; private gy = 0; /** Thời gian đi từ ô đang đứng tới mọi ô khác. */ private cost = new Map<number, number>(); private costAt = '';
  protected reset() { this.pilot = new AutoPilot(); this.goal = ''; }
  protected use(): readonly boolean[] { return []; }

  // ---------- Đường đi ----------
  /** Từ đây tới ô đó mất mấy giây, đi bộ hoặc ngự kiếm. Infinity là không tới được. */
  eta(g: Game, node: number | null): number {
    if (node === null) return Infinity; const m = g.map.tiles, me = g.me, c = g.c, d = Math.hypot((node % m.w) * TILE + 8 - me.x, Math.floor(node / m.w) * TILE - me.y);
    if (me.flying) return d / PHYS.fly + 0.5;
    if (me.onGround) { const at = cellOf(m, me), k = `${g.map.id}${at}${c.doubleJump}`; if (k !== this.costAt) { this.costAt = k; this.cost = travelTimes(navFor(g.map.id, c.doubleJump), at); } }
    return this.cost.get(node) ?? (c.canFly && g.map.allowFly ? d / PHYS.fly * 1.25 + 2 + Math.max(0, flyMp(d / TILE) - c.mp) / (g.stats.mp * 0.05 + 1) : Infinity);
  }
  /** Ô đất dưới chân con quái: chỗ phải tới để đánh nó. Con bay lạc ra ngoài mép thì lấy chỗ đất gần nhất trong ổ. */
  protected foot(g: Game, m: Mob): number | null {
    const T = g.map.tiles, n = nodeBelow(T, m.b.x, m.b.y), r = Math.round(m.homeY / TILE); if (n !== null && (!flies(m) || Math.floor(n / T.w) <= r + 3)) return n;
    for (let k = 1; k < 14; k++) for (const s of [-k, k]) if (levelFloor(T, m.b.x + s * TILE, m.b.x + s * TILE, r)) return r * T.w + Math.floor(m.b.x / TILE) + s; return n;
  }
  /** Đứng ngay đây đánh được chưa: đã trong tầm đòn mà không vướng vách, hoặc đang chung một mạch sàn liền để cứ thế áp sát. */
  protected hits(g: Game, t: Mob): boolean {
    const me = g.me, b = t.b, T = g.map.tiles, dx = Math.abs(b.x - me.x), dy = b.y - me.y, R = g.cls.basic.range, far = R > 100; if (dx > 200) return false;
    if (dx - b.w / 2 < R * 0.8 && (far ? Math.abs(dy) < 80 : dy > -40 && dy < b.h + 14)) { let ok = true; for (let k = 1; k < 8 && ok; k++) ok = tileAt(T, Math.floor((me.x + (b.x - me.x) * k / 8) / TILE), Math.floor((me.y - 15 + (dy + 15 - b.h / 2) * k / 8) / TILE)) !== SOLID; if (ok) return true; }
    const row = Math.round(me.y / TILE), f = this.foot(g, t); return f !== null && Math.floor(f / T.w) === row && levelFloor(T, me.x, (f % T.w) * TILE + 8, row);
  }

  /** Đang bay mà ngay dưới chân là đất: thu kiếm được. */
  protected over(g: Game) { const T = g.map.tiles, me = g.me, c = Math.floor(me.x / TILE); for (let r = Math.floor(me.y / TILE); r <= Math.floor(me.y / TILE) + 3; r++) if (tileAt(T, c, r) !== EMPTY) return true; return false; }
  /** Chọn con tới được nhanh nhất trong danh sách và bám nó tới khi hạ xong. */
  aim(g: Game, all: Mob[]): Mob | undefined {
    const me = g.me, l = all.filter(m => (this.bad.get(m.id) ?? 0) <= this.t), cost = (m: Mob) => this.eta(g, this.foot(g, m)) - (m.aggro ? 0.8 : 0); let t = l.find(m => m.id === this.cur);
    const best = () => { let b: Mob | undefined, v = Infinity; for (const m of l) { const k = cost(m); if (k < v) { v = k; b = m; } } return b; };
    if (!t) t = best();
    else if (!t.aggro) { // con khác đang cắn mình thì đánh con đó trước; đang đi xa mà có con gần hơn hẳn thì đổi
      const bite = l.find(m => m.aggro && Math.abs(m.b.x - me.x) < 90 && this.hits(g, m)); if (bite) t = bite;
      else if (!this.hunting && me.onGround && (this.lookT -= STEP) <= 0) { this.lookT = 1; const b = best(); if (b && cost(b) < cost(t) * 0.6 - 0.5) t = b; }
    }
    if (!t) return undefined;
    if (t.id !== this.cur) { this.cur = t.id; this.curHp = t.hp; this.missT = this.goT = 0; this.costOf = Math.max(0, cost(t)); this.goMax = Math.min(90, this.costOf * 1.8 + 8); this.hunting = false; this.lookT = 1; } else { if (t.hp < this.curHp) this.missT = 0; this.curHp = t.hp; } // con quái hồi máu thì mốc so cũng phải lên theo
    return t;
  }
  protected drop(id: number, sec: number) { this.bad.set(id, this.t + sec); this.cur = 0; this.hunting = false; this.reset(); }

  fight(g: Game, t: Mob, inp: Input): Input {
    const me = g.me, T = g.map.tiles, dx = t.b.x - me.x, gap = Math.abs(dx) - t.b.w / 2, dir = Math.sign(dx);
    if (me.flying) { // đã ở ngay trên mặt sàn liền với nó thì thu kiếm, không thu giữa trời
      const n = nodeBelow(T, me.x, me.y), f = this.foot(g, t); if (n !== null && f !== null && Math.floor(n / T.w) === Math.floor(f / T.w) && Math.floor(n / T.w) * TILE - me.y < 44 && Math.abs(dx) < 150 && levelFloor(T, me.x, (f % T.w) * TILE + 8, Math.floor(n / T.w))) { this.reset(); inp.fly = true; return inp; }
    } else if (me.onGround ? this.hits(g, t) : this.hunting) {
      if (!this.hunting) { this.hunting = true; this.reset(); } this.goT = 0; this.doing = 'hunt'; inp.pick = t.id; inp.attack = true; this.skill(g, t, inp);
      if (flies(t) && me.onGround) { // con bay không tự hạ xuống: bước tới dưới nó, đứng gần thì nhảy lên chém
        if (gap > g.cls.basic.range * 0.7) { if (levelFloor(T, me.x, me.x + dir * 12, Math.round(me.y / TILE))) inp.move = dir; } else if (g.cls.basic.range < 100 && t.b.y < me.y - 40 && t.b.y > me.y - 100 && g.atkCd <= 0) inp.jump = true;
      }
      if ((this.missT += STEP) > 9) this.drop(t.id, 12); return inp;
    }
    this.hunting = false; this.doing = 'go'; const f = this.foot(g, t); if (f === null) { this.drop(t.id, 4); return inp; }
    const s = this.go(g, `m${t.id}`, f % T.w, Math.floor(f / T.w), 20); if (!this.pilot.resting) this.goT += STEP;
    if (s) { if (this.goT > this.goMax) this.drop(t.id, 25); return { ...s, hpPot: inp.hpPot, mpPot: inp.mpPot, jump: s.jump || (inp.jump && !me.flying && me.onGround && !this.pilot.busy) }; }
    if (this.pilot.failed) this.drop(t.id, 25); else if (me.flying) { if (this.over(g)) { this.reset(); inp.fly = true; } } else if ((this.missT += STEP) > 3) this.drop(t.id, 12);
    return inp;
  }
  protected skill(g: Game, t: Mob, inp: Input) { const k = chooseSkill(g, t, this.use()); if (k >= 0) inp.skill = k; }

  /** Đích chỉ nhích một hai ô thì giữ nguyên đường đang đi, khỏi khựng lại tính lại. */
  protected go(g: Game, key: string, x: number, y: number, tol: number): Input | null {
    if (key !== this.goal) { this.pilot = this.pilot.busy && !g.me.onGround ? this.pilot : new AutoPilot(); this.goal = key; this.gx = x; this.gy = y; } else if (y !== this.gy || Math.abs(x - this.gx) > 2) { this.gx = x; this.gy = y; }
    return this.pilot.step(g, this.gx, this.gy, tol);
  }
}

/** Tự treo máy: chỉ đưa ra phím bấm như một người chơi, nên dùng được cả khi chơi một mình lẫn chơi mạng. */
export class AutoFarm extends Hunter {
  /** Khác rỗng là đã tự dừng, kèm lý do. */ stop = ''; home: { map: MapId; x: number; y: number };
  kills = 0; exp = 0; gold = 0; stones = 0; items = 0; deaths = 0;
  private rest = false; private fell: number[] = []; private seen = 0; private wasDead = false; private choreT = 1; private zone = -1; private zoneAt: number[] = []; private item = 0; /** Vừa dọn xong một bầy thì còn chịu đợi chúng mọc lại bao lâu. */ private wait = 0;
  constructor(g: Game, public o: FarmOptions) { super(); this.home = { map: g.map.id, x: g.me.x, y: g.me.y }; this.seen = g.c.kills; }
  /** Lý do không treo máy được ở đây, null là được. */
  static refuse(g: Game): string | null { return g.trib ? 'Đang độ kiếp' : g.dun ? 'Bí cảnh phải tự tay mà đánh' : g.map.safe || !g.map.mobs.some(s => s.mob !== 'moc_nhan') ? 'Nơi này không có yêu thú, hãy ra ngoài thôn rồi bật' : null; }
  /** Lấy chỗ đang đứng làm tâm vùng săn mới, dùng sau khi người chơi tự đi chỗ khác. */
  anchor(g: Game) { this.home = { map: g.map.id, x: g.me.x, y: g.me.y }; this.cur = 0; this.reset(); }
  protected use() { return this.o.skills; }

  /** Cộng dồn thành quả để báo cáo. */
  note(ev: readonly GameEvent[]) { for (const e of ev) if (e.t === 'exp') this.exp += e.n; else if (e.t === 'loot') { if (e.k === 'gold') this.gold += e.n; else if (e.k === 'stone') this.stones += e.n; else if (e.k === 'item') this.items++; } }
  /** Việc vặt cần nhờ tới lệnh trên bảng: mặc đồ tốt hơn, phân giải đồ thừa. */
  chore(g: Game): 'equipBest' | 'junk' | null {
    if (this.choreT > 0 || g.deadT > 0) return null; this.choreT = 4;
    if (this.o.equip && g.c.bag.some(i => isBetter(g.c, i))) return 'equipBest';
    return this.o.junk && g.c.bag.length >= BAG_SIZE - 3 && g.c.bag.some(i => i.quality < 2 && !i.plus) ? 'junk' : null;
  }

  step(g: Game, dt = 1 / 60): Input {
    const inp = noInput(), c = g.c, me = g.me, o = this.o; if (this.stop) return inp;
    this.t += dt; this.choreT -= dt; if (c.kills > this.seen) { this.kills += c.kills - this.seen; this.wait = 6; } this.seen = c.kills;
    if (g.deadT > 0) { if (!this.wasDead) { this.deaths++; this.fell.push(this.t); this.fell = this.fell.filter(v => this.t - v < 240); if (this.fell.length >= 3) this.stop = 'Trọng thương ba lần liên tiếp, nơi này quá sức'; } this.wasDead = true; this.cur = 0; this.reset(); this.doing = 'dead'; return inp; }
    this.wasDead = false; const no = AutoFarm.refuse(g); if (no) { this.stop = no; return inp; }
    if (g.map.id !== this.home.map) this.anchor(g);
    const hp = c.hp / g.stats.hp, mp = c.mp / g.stats.mp;
    if (o.hp && hp * 100 < o.hp && c.hpPot > 0 && g.potCd[0] <= 0) inp.hpPot = true;
    if (o.mp && mp * 100 < o.mp && c.mpPot > 0 && g.potCd[1] <= 0) inp.mpPot = true;
    if (this.dodge(g, inp)) { this.doing = 'dodge'; return inp; }

    // hết đan thì lui về dưỡng sức khi không còn con nào bám
    const chased = g.mobs.some(m => g.active(m) && m.aggro && Math.abs(m.b.x - me.x) < 130 && Math.abs(m.b.y - me.y) < 60);
    if (hp < 0.32 && c.hpPot <= 0) this.rest = true; if (hp > 0.85) this.rest = false;
    if (this.rest && !chased) { this.doing = 'rest'; this.cur = 0; return inp; }

    const t = this.choose(g), close = !!t && Math.abs(t.b.x - me.x) < 70 && Math.abs(t.b.y - me.y) < 40 && t.aggro;
    if (o.loot && !close) { const s = this.pick(g, inp, !!t && !me.flying && this.hits(g, t)); if (s) { this.doing = 'loot'; this.hunting = false; return s; } }
    if (t) { this.zone = -1; return this.fight(g, t, inp); }
    return this.roam(g, inp) ?? this.back(g, inp);
  }
  private dodge(g: Game, inp: Input): boolean {
    const me = g.me, h = g.hazards.find(z => !z.done && Math.abs(z.x - me.x) < z.w / 2 + 12 && Math.abs(z.y - me.y) < 60);
    if (h) { const A = g.map.arena; const run = Math.sign(me.vx); let d = Math.abs(me.vx) > 60 && ((h.x - me.x) * run + h.w / 2 + 10) / 118 < h.t ? run : me.x >= h.x ? 1 : -1; if (A && me.x > (A.x1 - 1) * TILE) d = -1; if (A && me.x > (A.x0 - 1) * TILE && me.x < (A.x0 + 1) * TILE) d = 1; inp.move = d; inp.dash = h.t < 0.3 && me.dashCd <= 0; return true; }
    if (g.shots.some(s => !s.mine && s.kind === 'gust' && Math.abs(s.x - me.x) < 46 && Math.sign(s.vx) === Math.sign(me.x - s.x))) inp.jump = me.onGround;
    return false;
  }
  // ---------- Chọn mục tiêu ----------
  private wanted(g: Game) { const gd = this.o.who === 'quest' ? guide(g.c) : null; return gd?.act === 'kill' && gd.map === g.map.id ? gd.mob : undefined; }
  private choose(g: Game): Mob | undefined {
    const me = g.me, o = this.o, H = this.home, want = this.wanted(g);
    const ok = (m: Mob) => {
      if (!g.active(m) || m.def.ai === 'dummy' || (this.bad.get(m.id) ?? 0) > this.t) return false; const on = m.aggro && Math.abs(m.b.x - me.x) < 110 && Math.abs(m.b.y - me.y) < 60;
      if (on) return true; if (m.def.boss || (m.rank === 1 && !o.elite) || (m.rank === 2 && !o.lead) || (want && m.type !== want)) return false;
      return !o.stay || (Math.abs(m.b.x - H.x) < FARM_RANGE && Math.abs(m.homeY - H.y) < 70);
    };
    const t = this.aim(g, g.mobs.filter(ok)); if (t && this.wait > 0 && !this.hunting && !t.aggro && this.costOf > 4.5) { this.wait -= STEP; this.cur = 0; return undefined; } // chỗ kia xa quá, đợi bầy quanh đây mọc lại còn nhanh hơn
    if (!t && this.wait > 0) this.wait -= STEP; return t;
  }
  // ---------- Nhặt đồ, đổi bãi, quay về ----------
  private pick(g: Game, inp: Input, busy: boolean): Input | null {
    const me = g.me, T = g.map.tiles, full = g.c.bag.length >= BAG_SIZE, at = (d: Game['drops'][number]) => nodeBelow(T, d.b.x, d.b.y), ok = (d: Game['drops'][number]) => d.t >= 0.4 && !(d.kind === 'item' && full) && (this.bad.get(-d.id) ?? 0) <= this.t;
    let best = g.drops.find(d => d.id === this.item && ok(d));
    if (!best) { let v = 3.2; for (const d of g.drops) if (ok(d) && Math.abs(d.b.x - me.x) < 260 && Math.abs(d.b.y - me.y) < 140) { const k = this.eta(g, at(d)); if (k < v) { v = k; best = d; } } this.item = best?.id ?? 0; if (best) this.goT = 0; }
    if (!best) return null; const b = best.b; if (Math.abs(b.x - me.x) < 30 && Math.abs(b.y - me.y) < 40) { // đủ gần thì đồ tự bay vào người; sắp phải đi xa thì nán lại một nhịp cho nhặt xong
      if (busy) return null; if ((this.goT += STEP) > 1.5) { this.bad.set(-best.id, this.t + 60); this.item = 0; return null; } return me.flying && this.over(g) ? { ...inp, fly: true } : inp;
    }
    const n = at(best); if (n === null || (this.goT += STEP) > 7) { this.bad.set(-best.id, this.t + 60); this.item = 0; return null; }
    const s = this.go(g, `d${best.id}`, n % T.w, Math.floor(n / T.w), 22); if (s) return { ...s, hpPot: inp.hpPot, mpPot: inp.mpPot };
    if (this.pilot.failed) { this.bad.set(-best.id, this.t + 60); this.reset(); } return null;
  }
  /** Quanh đây hết quái: sang ổ khác gần nhất mà lâu rồi chưa ghé. Chơi mạng chỉ thấy quái ở gần nên phải tự đi tìm. */
  private roam(g: Game, inp: Input): Input | null {
    if (this.o.stay || this.wait > 0) return null; const T = g.map.tiles, S = g.map.mobs, want = this.wanted(g), node = (i: number) => nodeBelow(T, (S[i].x0 + S[i].x1 + 1) / 2 * TILE, S[i].y * TILE);
    if (this.zone < 0) { let v = Infinity; S.forEach((s, i) => { if (s.quest || s.mob === 'moc_nhan' || (s.lead && !this.o.lead) || (want && s.mob !== want) || this.t - (this.zoneAt[i] ?? -99) < 15) return; const k = this.eta(g, node(i)); if (k < v) { v = k; this.zone = i; } }); if (this.zone < 0) return null; this.goT = 0; this.goMax = v * 1.8 + 8; }
    const n = node(this.zone)!, s = this.go(g, `z${this.zone}`, n % T.w, Math.floor(n / T.w), 40); if (!this.pilot.resting) this.goT += STEP;
    if (s && this.goT < this.goMax) { this.doing = 'go'; return { ...s, hpPot: inp.hpPot, mpPot: inp.mpPot }; }
    this.zoneAt[this.zone] = this.t; this.zone = -1; this.reset(); return null;
  }
  /** Không còn con nào: đứng quanh một chỗ thì quay về tâm, còn lại chờ quái hồi. */
  private back(g: Game, inp: Input): Input {
    const H = this.home; if (this.o.stay && (Math.abs(g.me.x - H.x) > 90 || Math.abs(g.me.y - H.y) > 40)) { const s = this.go(g, 'home', Math.round((H.x - 8) / TILE), Math.round(H.y / TILE), 24); if (s) { this.doing = 'go'; return { ...s, hpPot: inp.hpPot, mpPot: inp.mpPot }; } if (this.pilot.failed) this.anchor(g); }
    if (g.me.flying && this.over(g)) inp.fly = true; this.doing = 'wait'; return inp;
  }
}
