import { AutoPilot } from './autopilot';
import { BAG_SIZE, isBetter } from './character';
import { ACTIVES } from './content/defs';
import { Game, GameEvent, Input, noInput } from './game';
import { nodeBelow } from './nav';
import { TILE } from './physics';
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
    if (dx > d.range * 0.8 || (k > 0 && crowd < 2 && t.hp < g.stats.atk * 1.5)) continue; // đừng phí chiêu lớn lên con sắp ngã
    return k;
  }
  return -1;
}
const ORDER = [5, 2, 4, 3, 1, 0];
export type FarmDoing = 'hunt' | 'go' | 'loot' | 'rest' | 'dead' | 'wait' | 'dodge';
/** Nửa bề rộng vùng săn khi chọn đứng quanh một chỗ. */
export const FARM_RANGE = 300;

/** Tự treo máy: chỉ đưa ra phím bấm như một người chơi, nên dùng được cả khi chơi một mình lẫn chơi mạng. */
export class AutoFarm {
  doing: FarmDoing = 'wait'; /** Khác rỗng là đã tự dừng, kèm lý do. */ stop = ''; home: { map: MapId; x: number; y: number };
  t = 0; kills = 0; exp = 0; gold = 0; stones = 0; items = 0; deaths = 0;
  private pilot = new AutoPilot(); private cur = 0; private curHp = 0; private curT = 0; private bad = new Map<number, number>(); private goal = ''; private rest = false; private fell: number[] = []; private seen = 0; private wasDead = false; private choreT = 1;
  constructor(g: Game, public o: FarmOptions) { this.home = { map: g.map.id, x: g.me.x, y: g.me.y }; this.seen = g.c.kills; }
  /** Lý do không treo máy được ở đây, null là được. */
  static refuse(g: Game): string | null { return g.trib ? 'Đang độ kiếp' : g.dun ? 'Bí cảnh phải tự tay mà đánh' : g.map.safe || !g.map.mobs.some(s => s.mob !== 'moc_nhan') ? 'Nơi này không có yêu thú, hãy ra ngoài thôn rồi bật' : null; }
  /** Lấy chỗ đang đứng làm tâm vùng săn mới, dùng sau khi người chơi tự đi chỗ khác. */
  anchor(g: Game) { this.home = { map: g.map.id, x: g.me.x, y: g.me.y }; this.cur = 0; this.reset(); }
  private reset() { this.pilot = new AutoPilot(); this.goal = ''; }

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
    this.t += dt; this.choreT -= dt; if (c.kills > this.seen) this.kills += c.kills - this.seen; this.seen = c.kills;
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
    if (o.loot && !close) { const s = this.pick(g, inp); if (s) { this.doing = 'loot'; return s; } }
    if (!t) return this.back(g, inp);
    return this.fight(g, t, inp);
  }
  private dodge(g: Game, inp: Input): boolean {
    const me = g.me, h = g.hazards.find(z => !z.done && Math.abs(z.x - me.x) < z.w / 2 + 12 && Math.abs(z.y - me.y) < 60);
    if (h) { const A = g.map.arena; const run = Math.sign(me.vx); let d = Math.abs(me.vx) > 60 && ((h.x - me.x) * run + h.w / 2 + 10) / 118 < h.t ? run : me.x >= h.x ? 1 : -1; if (A && me.x > (A.x1 - 1) * TILE) d = -1; if (A && me.x > (A.x0 - 1) * TILE && me.x < (A.x0 + 1) * TILE) d = 1; inp.move = d; inp.dash = h.t < 0.3 && me.dashCd <= 0; return true; }
    if (g.shots.some(s => !s.mine && s.kind === 'gust' && Math.abs(s.x - me.x) < 46 && Math.sign(s.vx) === Math.sign(me.x - s.x))) inp.jump = me.onGround;
    return false;
  }
  private choose(g: Game): Mob | undefined {
    const me = g.me, o = this.o, H = this.home, gd = o.who === 'quest' ? guide(g.c) : null, want = gd?.act === 'kill' && gd.map === g.map.id ? gd.mob : undefined;
    const ok = (m: Mob) => {
      if (!g.active(m) || m.def.ai === 'dummy' || (this.bad.get(m.id) ?? 0) > this.t) return false; const on = m.aggro && Math.abs(m.b.x - me.x) < 110 && Math.abs(m.b.y - me.y) < 60;
      if (on) return true; if (m.def.boss || (m.rank === 1 && !o.elite) || (m.rank === 2 && !o.lead) || (want && m.type !== want)) return false;
      return !o.stay || (Math.abs(m.b.x - H.x) < FARM_RANGE && Math.abs(m.homeY - H.y) < 70);
    };
    const l = g.mobs.filter(ok), was = l.find(m => m.id === this.cur), far = (m: Mob) => Math.abs(m.b.x - me.x) + Math.abs(m.homeY - me.y) * 3 - (m.aggro ? 60 : 0);
    // giữ mục tiêu cũ, trừ khi có con khác đang cắn mình
    let t = was; if (!t || (!t.aggro && l.some(m => m.aggro && far(m) < 90))) t = l.sort((a, b) => far(a) - far(b))[0]; if (!t) return undefined;
    if (t.id !== this.cur) { this.cur = t.id; this.curHp = t.hp; this.curT = 0; } else if (t.hp < this.curHp) { this.curHp = t.hp; this.curT = 0; } else if ((this.curT += 1 / 60) > 14) { this.bad.set(t.id, this.t + 12); this.cur = 0; this.reset(); return undefined; } // đánh mãi không trúng thì đổi con khác
    return t;
  }
  private fight(g: Game, t: Mob, inp: Input): Input {
    const me = g.me, dx = Math.abs(t.b.x - me.x);
    if (dx < 170 && Math.abs(t.homeY - me.y) < 40) {
      if (me.flying) { inp.fly = true; return inp; }
      this.reset(); this.doing = 'hunt'; inp.pick = t.id; inp.attack = true; this.skill(g, t, inp); return inp;
    }
    this.doing = 'go'; const s = this.go(g, `m${t.id}`, t.b.x, t.homeY, 40);
    if (s) return { ...s, hpPot: inp.hpPot, mpPot: inp.mpPot, jump: s.jump || inp.jump };
    if (this.pilot.failed) { this.bad.set(t.id, this.t + 25); this.cur = 0; this.reset(); }
    return inp;
  }
  private skill(g: Game, t: Mob, inp: Input) { const k = chooseSkill(g, t, this.o.skills); if (k >= 0) inp.skill = k; }
  private pick(g: Game, inp: Input): Input | null {
    const me = g.me, full = g.c.bag.length >= BAG_SIZE; let best: Game['drops'][number] | null = null, bd = 260;
    for (const d of g.drops) { if (d.t < 0.4 || (d.kind === 'item' && full) || (this.bad.get(-d.id) ?? 0) > this.t) continue; const k = Math.abs(d.b.x - me.x) + Math.abs(d.b.y - me.y) * 2; if (k < bd) { bd = k; best = d; } }
    if (!best) return null; const b = best.b; if (Math.abs(b.x - me.x) < 30 && Math.abs(b.y - me.y) < 40) return me.flying ? { ...inp, fly: true } : null; // đủ gần thì đồ tự bay vào người
    const n = nodeBelow(g.map.tiles, b.x, b.y); if (n === null) { this.bad.set(-best.id, this.t + 60); return null; }
    const s = this.go(g, `d${best.id}`, b.x, Math.floor(n / g.map.tiles.w) * TILE, 22); if (s) return { ...s, hpPot: inp.hpPot, mpPot: inp.mpPot };
    if (this.pilot.failed) { this.bad.set(-best.id, this.t + 60); this.reset(); } return null;
  }
  /** Không còn con nào: đứng quanh một chỗ thì quay về tâm, còn lại chờ quái hồi. */
  private back(g: Game, inp: Input): Input {
    const H = this.home; if (this.o.stay && (Math.abs(g.me.x - H.x) > 90 || Math.abs(g.me.y - H.y) > 40)) { const s = this.go(g, 'home', H.x, H.y, 24); if (s) { this.doing = 'go'; return { ...s, hpPot: inp.hpPot, mpPot: inp.mpPot }; } if (this.pilot.failed) this.anchor(g); }
    if (g.me.flying) inp.fly = true; this.doing = 'wait'; return inp;
  }
  private go(g: Game, key: string, x: number, y: number, tol: number): Input | null { if (key !== this.goal) { this.pilot = new AutoPilot(); this.goal = key; } return this.pilot.step(g, Math.round((x - 8) / TILE), Math.round(y / TILE), tol); }
}
