import { LEADERS, MobDef, MOBS } from './content/defs';
import type { MapDef } from './content/maps';
import { MobStats, mobStats } from './formulas';
import type { Dungeon } from './dungeon';
import type { Game, GameEvent } from './game';
import { aiBlink, aiBlood, aiBomb, aiCast, aiDragon, aiGuard, aiLeap, aiSpin, leadMove, See } from './mobai';
import { Body, makeBody, moveBody, PHYS, SOLID, TILE, tileAt } from './physics';
import type { Rng } from './rng';
import type { Item, MobId, Rank } from './types';

/** Thủ lĩnh to gấp mấy lần đồng loại, và bao lâu thì hiện lại. */
export const SIZE = [1, 1.3, 1.7] as const, LEAD_RESPAWN = 180;

export interface Mob {
  id: number; type: MobId; def: MobDef; st: MobStats; hp: number; b: Body; px: number; py: number; face: 1 | -1;
  x0: number; x1: number; homeY: number; state: 'idle' | 'chase' | 'wind' | 'act' | 'rest' | 'dead'; t: number; aggro: boolean;
  root: number; slow: number; burn: number; burnDmg: number; rank: Rank; /** Cấp thật: bí cảnh nâng theo người vào. */ lvl: number; hurt: number; dead: number; phase: number; seed: number;
  /** Hồi chiêu riêng và chiêu đang chọn của thủ lĩnh, trùm. */ cd: number; mv: number; /** Chết là hết, không mọc lại. */ once: boolean; /** Đàn em của con nào. */ boss: number; /** Có bị giữ quanh ổ không. */ leash: boolean;
  tx: number; hits: number; spawn: number; homeX?: number;
  /** Sát thương từng người đã gây, để chọn mục tiêu và chia thưởng. */
  threat: Map<Game, number>; burnBy?: Game; /** Độ trễ của người đang bị nhắm, tính bằng giây. */ pad?: number;
}
export interface Shot {
  id: number; kind: 'orb' | 'slash' | 'fire' | 'venom' | 'gust' | 'dark' | 'lance' | 'fox' | 'web' | 'blood' | 'moon'; x: number; y: number; vx: number; vy: number; life: number; r: number;
  mine: boolean; mult: number; dmg: number; lvl: number; acc: number; target: number; hit: number[]; pierce: boolean;
  owner?: Game; src?: Mob; /** Đạn của người chơi khác, chỉ để nhìn. */ pal?: boolean; /** Trúng thì chậm chân bấy nhiêu giây. */ slow?: number;
}
export interface Hazard {
  id: number; kind: 'bolt' | 'slam' | 'myBolt' | 'sword' | 'spike' | 'blood' | 'blast'; x: number; y: number; w: number; h: number; t: number; dur: number; pct: number; dmg: number; lvl: number; done: boolean; src?: Mob; slow?: number;
}
export interface Drop { id: number; kind: 'gold' | 'stone' | 'hp' | 'mp' | 'item'; n: number; item?: Item; b: Body; t: number }
export interface Trib { t: number; wave: 0 | 1 | 2 | 3; next: number; over: number; won: boolean }


export const near = (a: { x: number; y: number }, b: { x: number; y: number }, dx: number, dy: number) => Math.abs(a.x - b.x) < dx && Math.abs(a.y - b.y) < dy;
/** Đồng đội trong khoảng này được chia exp và tiến độ nhiệm vụ. */
export const SHARE_RANGE = 520;
export const partyBonus = (n: number) => 1 + 0.15 * (n - 1);

/** Phần dùng chung của một khu: quái, đạn, vùng nguy hiểm. Chơi một mình thì chỉ có một người ở trong. */
export class World {
  players: Game[] = []; mobs: Mob[] = []; shots: Shot[] = []; hazards: Hazard[] = []; time = 0;
  /** Bản sao ở máy khách: chỉ để hiển thị và dự đoán, không tự quyết định kết quả. */
  replica = false; /** Lượt bí cảnh đang diễn ra trong thế giới này. */ dun: Dungeon | null = null;
  private uid = 1; private timers: { at: number; f: () => void }[] = [];
  constructor(public map: MapDef, public rng: Rng, public shared = false) {}
  /** Bản sao dùng số âm để không trùng với số do máy chủ cấp. */
  nextId() { return this.replica ? -this.uid++ : this.uid++; }
  populate() { if (this.replica) return; for (const s of this.map.mobs) for (let i = 0; i < s.n; i++) this.addMob(s.mob, s.x0, s.x1, s.y, s.lead ? { rank: 2 } : {}); }
  join(p: Game) { if (!this.players.includes(p)) this.players.push(p); }
  leave(p: Game) {
    this.players = this.players.filter(q => q !== p); this.shots = this.shots.filter(s => s.owner !== p);
    for (const m of this.mobs) { m.threat.delete(p); if (m.burnBy === p) m.burnBy = undefined; }
  }
  /** Gửi cho mọi người trong khu. */
  emit(e: GameEvent) { for (const p of this.players) p.emit(e); }
  later(d: number, f: () => void) { this.timers.push({ at: this.time + d, f }); }

  addMob(type: MobId, x0: number, x1: number, y: number, o: { at?: number; owner?: Game; rank?: Rank; level?: number; scale?: number; once?: boolean } = {}): Mob {
    const def = MOBS[type], fly = def.ai === 'fly' || def.ai === 'bomb';
    const canElite = o.rank === undefined && !def.boss && !['shadow', 'dummy'].includes(def.ai) && (this.shared || this.players.some(p => p.c.level >= 3));
    const rank: Rank = o.rank ?? (canElite && this.rng.chance(0.05) && !this.mobs.some(m => m.rank === 1 && m.state !== 'dead') ? 1 : 0), lvl = o.level ?? def.level + (rank === 2 ? 1 : 0);
    const st = mobStats(type, rank, lvl, o.scale), x = (o.at ?? this.rng.range(x0, x1)) * TILE + 8, k = SIZE[rank];
    if (type === 'tam_ma') { st.hp = shadowHp(o.owner!); st.acc = 120; }
    const m: Mob = {
      id: this.uid++, type, def, st, hp: st.hp, b: makeBody(x, y * TILE - (fly ? 52 : 0), def.w * k, def.h * k),
      px: x, py: y * TILE - (fly ? 52 : 0), face: this.rng.chance(0.5) ? 1 : -1, x0: x0 * TILE, x1: (x1 + 1) * TILE, homeY: y * TILE, state: 'idle', t: this.rng.range(0.5, 2.5),
      aggro: false, root: 0, slow: 0, burn: 0, burnDmg: 0, rank, lvl, cd: this.rng.range(2, 4), mv: 0, once: !!o.once, boss: 0, leash: true, hurt: 0, dead: 0, phase: 0, seed: this.rng.next(), tx: 0, hits: 0, spawn: 0.4, threat: new Map(),
    };
    if (!this.fits(m, x, m.b.y)) for (let k = 1; k < 40; k++) { const v = [x + k * 8, x - k * 8].find(q => q >= x0 * TILE && q <= (x1 + 1) * TILE && this.fits(m, q, m.b.y)); if (v !== undefined) { m.b.x = m.px = v; break; } } // ổ sát vách: con to nhích vào trong cho lọt thân
    this.mobs.push(m);
    return m;
  }
  /** Thân con quái đặt ở đây có vừa không, hay lấn vào tường. */
  fits(m: Mob, x: number, y: number): boolean {
    const w = m.b.w / 2 - 2, c1 = Math.floor((x + w) / TILE), r1 = Math.floor((y - 2) / TILE);
    for (let r = Math.floor((y - m.b.h + 3) / TILE); r <= r1; r++) for (let c = Math.floor((x - w) / TILE); c <= c1; c++) if (tileAt(this.map.tiles, c, r) === SOLID) return false; return true;
  }
  /** Từ chỗ đang đứng nhảy tới x có vướng khối đất nào không, và chỗ đáp có nền không. */
  canLeap(m: Mob, x: number): boolean { const n = Math.ceil(Math.abs(x - m.b.x) / 12); for (let k = 1; k <= n; k++) if (!this.fits(m, m.b.x + (x - m.b.x) * k / n, m.b.y)) return false; return this.floorAt(x, m.b.y); }
  /** Vừa dời chỗ mà lấn vào tường thì trượt dọc theo vách. Con bay đang đuổi thì bốc lên để vượt qua. */
  private slide(m: Mob, x: number, y: number, dt: number) {
    const b = m.b; if (this.fits(m, b.x, b.y)) return; const fly = m.def.ai === 'fly' || m.def.ai === 'bomb';
    if (this.fits(m, x, b.y)) { b.x = x; if (fly && m.aggro && this.fits(m, x, y - 90 * dt)) b.y = y - 90 * dt; } else if (this.fits(m, b.x, y)) b.y = y; else if (this.fits(m, x, y)) { b.x = x; b.y = y; }
    else { b.x = x + Math.sign((m.x0 + m.x1) / 2 - x) * 60 * dt; b.y = y - (fly ? 60 * dt : 0); }
  }
  /** Khu đông thì quái mọc lại nhanh hơn để ai cũng có việc làm. */
  private respawnTime(m: Mob) { return m.rank === 2 ? LEAD_RESPAWN : m.def.boss ? m.def.respawn : m.def.respawn / (1 + 0.15 * Math.max(0, this.players.length - 1)); }

  tick(dt: number) {
    this.time += dt;
    for (const m of this.mobs) { m.px = m.b.x; m.py = m.b.y; }
    if (this.timers.length) {
      const due = this.timers.filter(t => t.at <= this.time);
      if (due.length) { this.timers = this.timers.filter(t => t.at > this.time); const u0 = this.uid; for (const t of due) t.f(); this.stretch(u0); }
    }
    if (!this.players.length) return;
    this.tickMobs(dt); this.tickShots(dt); this.tickHazards(dt); this.dun?.tick(dt);
  }

  // ---------- Sát thương và phần thưởng ----------
  damageMob(m: Mob, n: number, crit: boolean, el: boolean, by?: Game) {
    if (m.state === 'dead') return;
    if (by) m.threat.set(by, (m.threat.get(by) ?? 0) + Math.min(n, m.hp));
    m.hp -= n; m.hurt = 0.16; this.wake(m);
    by?.emit({ t: 'dmg', x: m.b.x, y: m.b.y - m.b.h, n, crit, mine: true, el, mob: m.id });
    if (m.def.boss && m.phase === 0 && m.hp < m.st.hp * 0.5 && m.hp > 0) {
      m.phase = 1; this.cry(m, 'rage');
      if (m.type === 'lang_vuong') for (const dx of [-5, 5]) { const x = Math.max(m.x0 / TILE - 10, Math.min(m.x1 / TILE + 10, m.b.x / TILE + dx)); const w = this.addMob('hac_lang', x - 6, x + 6, m.homeY / TILE, { at: x, once: true }); w.aggro = true; w.x0 = m.x0 - 200; w.x1 = m.x1 + 200; }
    }
    if (m.hp <= 0) this.kill(m);
  }
  cry(m: Mob, k: 'roar' | 'rage') { this.emitFor(m, { t: 'boss', k, mob: m.type }); }
  /** Đàn em còn sống của một thủ lĩnh. */
  minions(m: Mob) { return this.mobs.filter(k => k.boss === m.id && k.state !== 'dead').length; }
  /** Khiên của Âm Binh che phía trước, trừ lúc đang vung giáo hoặc đang thở. */
  guarded(m: Mob, fromX: number) { return m.def.ai === 'guard' && (m.state === 'chase' || m.state === 'idle') && m.root <= 0 && Math.sign(fromX - m.b.x) === m.face; }
  private emitFor(m: Mob, e: GameEvent) { for (const p of this.players) if (p.active(m)) p.emit(e); }
  wake(m: Mob) { if (!m.aggro && m.def.ai !== 'dummy') { m.aggro = true; if (m.state === 'idle') m.t = 0; } }

  private kill(m: Mob) {
    this.emitFor(m, { t: 'die', mob: m.id, type: m.type, x: m.b.x, y: m.b.y, rank: m.rank });
    m.state = 'dead'; m.dead = this.respawnTime(m); m.hp = 0;
    if (m.type === 'tam_ma') { for (const p of this.players) p.winTrib(); return; }
    // gom sát thương theo nhóm; người không có nhóm tự là một nhóm
    const groups = new Map<unknown, { dmg: number; who: Game[] }>(); let total = 0;
    for (const [p, d] of m.threat) { const k = p.party || p, g = groups.get(k) ?? { dmg: 0, who: [] }; g.dmg += d; g.who.push(p); groups.set(k, g); total += d; }
    if (!total) return;
    for (const [k, g] of groups) if (typeof k === 'string') for (const p of this.players) if (p.party === k && !g.who.includes(p) && p.active(m, true) && near(p.me, m.b, SHARE_RANGE, 260)) g.who.push(p);
    let roll = this.rng.next() * total;
    for (const g of groups.values()) {
      const share = g.dmg / total, levels = g.who.reduce((a, p) => a + p.c.level, 0), credit = share >= 0.2;
      for (const p of g.who) p.onKill(m, share * partyBonus(g.who.length) * p.c.level / levels, credit);
      if (m.type === 'moc_nhan') continue;
      if (m.def.boss || m.rank === 2) { if (credit) for (const p of g.who) p.loot(m); } // trùm: ai có công đều có phần riêng
      else { if (roll >= 0 && roll < g.dmg) this.rng.pick(g.who).loot(m); roll -= g.dmg; if (roll < 0) roll = -1; }
    }
    m.threat.clear();
  }

  // ---------- Quái ----------
  /** Mục tiêu của quái: người gây nhiều sát thương nhất, chưa ai đánh thì người gần nhất. */
  private prey(m: Mob): Game | undefined {
    let best: Game | undefined, bv = -Infinity;
    for (const p of this.players) {
      if (!p.active(m)) continue;
      const dx = Math.abs(p.me.x - m.b.x), dy = Math.abs(p.me.y - m.b.y), ok = p.deadT <= 0 && dx < 420 && dy < 170;
      const v = (ok ? 0 : -1e9) + (m.threat.get(p) ?? 0) * 1000 - dx - dy * 2;
      if (v > bv) { bv = v; best = p; }
    }
    return best;
  }
  private tickMobs(dt: number) {
    for (const m of this.mobs) {
      if (m.state === 'dead') {
        m.dead -= dt;
        if (m.dead <= 0 && m.def.respawn > 0 && !m.once) {
          const i = this.mobs.indexOf(m);
          const n = this.addMob(m.type, m.x0 / TILE, m.x1 / TILE - 1, m.homeY / TILE, m.rank === 2 ? { rank: 2 } : {}); this.mobs.pop(); this.mobs[i] = n;
          if (n.rank === 1) this.emit({ t: 'spawnElite', name: n.def.name }); else if (n.rank === 2) this.emit({ t: 'spawnLead', mob: n.type, name: LEADERS[n.type]!.name, word: LEADERS[n.type]!.word });
        } else if (m.once) m.dead = -1;
        continue;
      }
      m.spawn = Math.max(0, m.spawn - dt); m.hurt = Math.max(0, m.hurt - dt); m.t -= dt;
      m.slow = Math.max(0, m.slow - dt); m.root = Math.max(0, m.root - dt);
      if (m.burn > 0) {
        const before = Math.ceil(m.burn); m.burn -= dt;
        if (Math.ceil(m.burn) < before) { this.damageMob(m, m.burnDmg, false, false, m.burnBy); if ((m.state as string) === 'dead') continue; }
      }
      const p = this.prey(m); if (!p) continue;
      if (m.root > 0) { m.b.vx = 0; if (m.def.ai !== 'fly' && m.def.ai !== 'bomb') this.fall(m, dt); if (m.state === 'wind') m.state = 'chase'; continue; }
      const me = p.me, alive = p.deadT <= 0, dx = me.x - m.b.x, dy = me.y - m.b.y, d = Math.abs(dx);
      if (m.def.ai === 'dummy') { m.face = dx > 0 ? 1 : -1; if (m.hp < m.st.hp && m.hurt <= 0 && ![...m.threat.keys()].some(q => q.combat > 0)) { m.hp = m.st.hp; m.threat.clear(); } continue; }
      const home = m.def.boss || !m.leash || m.def.ai === 'shadow' || (m.b.x > m.x0 - 90 && m.b.x < m.x1 + 90);
      const sees = alive && home && d < m.def.aggro && Math.abs(dy) < (m.def.ai === 'fly' || m.def.ai === 'bomb' ? 120 : 44);
      if (sees && m.def.aggro) m.aggro = true;
      if (m.aggro && (!alive || !home || (m.leash && (d > Math.max(260, m.def.aggro * 1.5) || Math.abs(dy) > 170))) && m.state !== 'act') {
        m.aggro = false; m.state = 'idle'; m.t = 1;
      }
      if (!m.aggro && m.leash && m.hp < m.st.hp) { m.hp = Math.min(m.st.hp, m.hp + m.st.hp * 0.12 * dt); if (m.hp >= m.st.hp) m.threat.clear(); } // hết ai đánh thì hồi dần
      const sp = m.def.speed * (m.slow > 0 ? 0.45 : 1) * (m.rank ? 1.12 : 1), s: See = { p, dx, dy, d, sp, dt };
      const was = m.state, t0 = m.t, u0 = this.uid, bx = m.b.x, by = m.b.y; this.think(m, s); this.slide(m, bx, by, dt);
      // chơi mạng: mục tiêu thấy cú vung tay trễ bao nhiêu thì vung lâu thêm bấy nhiêu
      m.pad = p.lag; if (p.lag) { if ((m.state as string) === 'wind' && (was !== 'wind' || m.t > t0)) m.t += p.lag; this.stretch(u0); }
    }
    if (this.mobs.some(m => m.state === 'dead' && m.once)) this.mobs = this.mobs.filter(m => !(m.state === 'dead' && m.once && m.dead < 0));
  }
  /** Vùng nguy hiểm quái vừa đặt cũng báo trước lâu hơn theo độ trễ của mục tiêu. */
  private stretch(u0: number) { for (const h of this.hazards) if (h.id >= u0 && h.src?.pad) { h.t += h.src.pad; h.dur += h.src.pad; } }
  private think(m: Mob, s: See) {
      const { p, dx, dy, d, sp, dt } = s; if (m.rank === 2 && leadMove(this, m, s)) return;
      switch (m.def.ai) {
        case 'fly': this.aiFly(m, p, dx, dy, d, sp, dt); break;
        case 'boss': this.aiBoss(m, p, dx, d, sp, dt); break;
        case 'shadow': this.aiShadow(m, p, dx, d, sp, dt); break;
        case 'blink': aiBlink(this, m, s); break; case 'leap': aiLeap(this, m, s); break; case 'spin': aiSpin(this, m, s); break; case 'guard': aiGuard(this, m, s); break;
        case 'bomb': aiBomb(this, m, s); break; case 'cast': aiCast(this, m, s); break; case 'blood': aiBlood(this, m, s); break; case 'dragon': aiDragon(this, m, s); break;
        default: this.aiGround(m, dx, dy, d, sp, dt);
      }
  }
  fall(m: Mob, dt: number) { m.b.vy = Math.min(400, m.b.vy + 900 * dt); moveBody(this.map.tiles, m.b, dt); }
  /** Bước đi nhưng không rơi khỏi mép. */
  walk(m: Mob, vx: number, dt: number, lo = m.x0 - 80, hi = m.x1 + 80) {
    const ahead = m.b.x + Math.sign(vx) * (m.b.w / 2 + 2), t = tileAt(this.map.tiles, Math.floor(ahead / TILE), Math.round(m.b.y / TILE));
    const stop = m.b.onGround && (t === 0 || (vx < 0 && ahead < lo) || (vx > 0 && ahead > hi)); // đi lạc ra ngoài thì vẫn được quay về
    m.b.vx = stop ? 0 : vx; this.fall(m, dt);
    return !stop && m.b.wall === 0;
  }
  strike(m: Mob, range: number, mul: number, dy = 34) {
    for (const p of this.players) {
      const me = p.me, dx = (me.x - m.b.x) * m.face;
      if (p.active(m) && dx > -m.b.w / 2 - 6 && dx < range + m.b.w / 2 && Math.abs(me.y - m.b.y) < dy) p.hurtPlayer(m.st.atk * mul, false, m.lvl, m.st.acc, m);
    }
  }
  /** Va chạm trong lúc lao tới: mỗi cú lao chỉ gây đòn một lần. */
  ram(m: Mob, mul: number, test: (p: Game) => boolean) {
    if (m.hits) return;
    for (const p of this.players) if (p.active(m) && test(p)) { m.hits = 1; p.hurtPlayer(m.st.atk * mul, false, m.lvl, m.st.acc, m); }
  }
  private aiGround(m: Mob, dx: number, dy: number, d: number, sp: number, dt: number) {
    const ai = m.def.ai, k = m.rank === 2 ? 1.6 : 1; // thủ lĩnh ra đòn chậm mà nặng, để còn kịp tránh
    if (m.state === 'act') { // đang húc hoặc vồ
      const ok = this.walk(m, m.face * (ai === 'charge' ? 190 : 0), dt);
      this.ram(m, 1.25, q => near(m.b, q.me, m.b.w / 2 + 8, 22) && q.me.y > m.b.y - m.b.h);
      if (m.t <= 0 || !ok) { m.state = 'rest'; m.t = 0.9 * k; }
      return;
    }
    if (m.state === 'wind') {
      this.walk(m, 0, dt);
      if (m.t > 0) return;
      if (ai === 'charge') { m.state = 'act'; m.t = 0.55; m.hits = 0; return; }
      if (ai === 'spit') {
        const l = Math.hypot(dx, dy - 4) || 1;
        this.shots.push({ id: this.uid++, src: m, kind: 'venom', x: m.b.x + m.face * 10, y: m.b.y - 10, vx: dx / l * 135, vy: Math.max(-60, Math.min(60, (dy - 4) / l * 135)), life: 1.5, r: 5, mine: false, mult: 0, dmg: m.st.atk, lvl: m.lvl, acc: m.st.acc, target: 0, hit: [], pierce: false });
      } else this.strike(m, m.def.reach, 1);
      m.state = 'rest'; m.t = (ai === 'spit' ? 1.5 : 0.75) * k;
      return;
    }
    if (m.state === 'rest') { this.walk(m, 0, dt); if (m.t <= 0) m.state = m.aggro ? 'chase' : 'idle'; return; }
    if (m.aggro) {
      m.state = 'chase'; m.face = dx > 0 ? 1 : -1;
      if (d < m.def.reach + (ai === 'walk' ? m.b.w / 4 : 0) && Math.abs(dy) < 34 && m.b.onGround) { m.state = 'wind'; m.t = (ai === 'charge' ? 0.55 : ai === 'spit' ? 0.5 : 0.38) * k; return; }
      this.walk(m, d > 8 ? m.face * sp * 1.35 : 0, dt);
      return;
    }
    if (m.t <= 0) { m.t = this.rng.range(1, 3); m.phase = this.rng.chance(0.55) ? (this.rng.chance(0.5) ? 1 : -1) : 0; if (m.phase) m.face = m.phase as 1 | -1; }
    if (m.phase && !this.walk(m, m.phase * sp * 0.6, dt, m.x0, m.x1)) { m.phase = -m.phase; m.face = m.phase as 1 | -1; }
    else if (!m.phase) this.walk(m, 0, dt);
  }
  private aiFly(m: Mob, p: Game, dx: number, dy: number, d: number, sp: number, dt: number) {
    const b = m.b, hover = m.homeY - 52 + Math.sin(this.time * 2.2 + m.seed * 9) * 7;
    if (m.state === 'act') {
      const l = Math.hypot(m.tx - b.x, 1) || 1;
      b.x += Math.sign(m.tx - b.x) * Math.min(l, 170 * dt); b.y += Math.sign(m.phase - b.y) * Math.min(Math.abs(m.phase - b.y), 190 * dt);
      this.ram(m, 1, q => near({ x: b.x, y: b.y }, { x: q.me.x, y: q.me.y - 6 }, 18, 20));
      if (m.t <= 0) { m.state = 'rest'; m.t = 1.1; }
      return;
    }
    if (m.state === 'wind') { if (m.t <= 0) { m.state = 'act'; m.t = 0.5; m.hits = 0; m.tx = p.me.x + Math.sign(dx) * 14; m.phase = Math.min(p.me.y - 4, this.floorY(b.x, p.me.y)); } return; }
    if (m.state === 'rest' && m.t > 0) { return; }
    if (m.aggro) {
      m.state = 'chase'; m.face = dx > 0 ? 1 : -1;
      const wantY = Math.max(hover - 130, p.me.y - 46);
      b.x += d > 26 ? m.face * sp * 1.25 * dt : 0; b.y += Math.max(-80 * dt, Math.min(80 * dt, wantY - b.y));
      if (d < 46 && Math.abs(dy) < 90 && m.t <= 0) { m.state = 'wind'; m.t = 0.4; }
      return;
    }
    if (m.t <= 0) { m.t = this.rng.range(1.5, 3.5); m.phase = this.rng.chance(0.5) ? 1 : -1; m.state = 'idle'; }
    m.face = m.phase >= 0 ? 1 : -1; b.x += m.face * sp * 0.45 * dt; b.y += Math.max(-60 * dt, Math.min(60 * dt, hover - b.y));
    if (b.x < m.x0) { b.x = m.x0; m.phase = 1; } if (b.x > m.x1) { b.x = m.x1; m.phase = -1; }
  }
  /** Chỗ này có đất ngang tầm y và không vướng tường không. */
  floorAt(x: number, y: number): boolean { const c = Math.floor(x / TILE), r = Math.round(y / TILE), t = this.map.tiles; return tileAt(t, c, r) !== 0 && tileAt(t, c, r - 1) !== SOLID && tileAt(t, c, r - 2) !== SOLID; }
  /** Mặt đất ngay bên dưới một điểm. */
  groundY(x: number, y: number): number { return this.floorY(x, y) + 2; }
  private floorY(x: number, y: number): number {
    for (let r = Math.ceil((y - 4) / TILE); r < this.map.tiles.h; r++) if (tileAt(this.map.tiles, Math.floor(x / TILE), r) !== 0) return r * TILE - 2;
    return y;
  }
  /** Lang Vương: cắn, vồ có vùng báo, và sóng gió sát đất. Nổi điên khi còn nửa máu. */
  private aiBoss(m: Mob, p: Game, dx: number, d: number, sp: number, dt: number) {
    const A = this.map.arena!, lo = A.x0 * TILE + 24, hi = (A.x1 + 1) * TILE - 24, rage = m.phase === 1;
    if (m.state === 'act') { // đang bay tới điểm vồ
      const k = Math.min(1, 1 - m.t / 0.45);
      m.b.x = m.homeX! + (m.tx - m.homeX!) * k; m.b.y = m.homeY - Math.sin(Math.PI * k) * 70;
      if (m.t <= 0) { m.b.y = m.homeY; m.b.vy = 0; m.state = 'rest'; m.t = rage ? 0.7 : 1.1; this.emit({ t: 'fx', k: 'slam', x: m.b.x, y: m.homeY, r: 46 }); }
      return;
    }
    if (m.state === 'wind') {
      this.fall(m, dt); m.b.vx = 0;
      if (m.t > 0) return;
      if (m.hits === 1) { m.state = 'act'; m.t = 0.45; m.homeX = m.b.x; return; }
      if (m.hits === 2) {
        const go = (dir: number) => this.shots.push({ id: this.uid++, src: m, kind: 'gust', x: m.b.x + dir * 24, y: m.homeY - 9, vx: dir * 165, vy: 0, life: 2.4, r: 10, mine: false, mult: 0, dmg: m.st.atk * 0.9, lvl: m.lvl, acc: 9999, target: 0, hit: [], pierce: true });
        go(m.face); if (rage) this.later(0.55, () => m.state !== 'dead' && go(m.face)); go(-m.face);
        m.state = 'rest'; m.t = rage ? 1 : 1.4; return;
      }
      this.strike(m, 46, 0.95, 40); m.state = 'rest'; m.t = rage ? 0.45 : 0.7;
      return;
    }
    if (m.state === 'rest') { this.fall(m, dt); m.b.vx = 0; if (m.t <= 0) m.state = 'chase'; return; }
    if (!m.aggro) { this.walk(m, 0, dt, lo, hi); m.face = dx > 0 ? 1 : -1; return; }
    if (m.state === 'idle') { m.state = 'rest'; m.t = 1.2; this.cry(m, 'roar'); m.tx = 0; m.cd = 1; return; }
    m.face = dx > 0 ? 1 : -1;
    m.cd -= dt; // thời gian tới chiêu lớn kế tiếp
    if (m.cd <= 0) {
      m.cd = this.rng.range(2.2, 3.4) * (rage ? 0.72 : 1);
      m.state = 'wind';
      if (d > 90 || this.rng.chance(0.55)) {
        m.hits = 1; m.t = rage ? 0.65 : 0.85; m.tx = Math.max(lo, Math.min(hi, p.me.x));
        this.hazards.push({ id: this.uid++, src: m, kind: 'slam', x: m.tx, y: m.homeY, w: 88, h: 40, t: m.t + 0.45, dur: m.t + 0.45, pct: 0, dmg: m.st.atk * 1.45, lvl: m.lvl, done: false });
      } else { m.hits = 2; m.t = rage ? 0.6 : 0.8; }
      return;
    }
    if (d < 46 && Math.abs(p.me.y - m.b.y) < 40) { m.state = 'wind'; m.hits = 0; m.t = 0.42; return; }
    this.walk(m, d > 30 ? m.face * sp * (rage ? 1.35 : 1) : 0, dt, lo, hi);
  }
  /** Tâm ma: bản sao của người chơi, dùng đòn của đạo tu tương ứng. */
  private aiShadow(m: Mob, p: Game, dx: number, d: number, sp: number, dt: number) {
    const far = p.c.cls === 'phap';
    if (m.state === 'wind') {
      this.walk(m, 0, dt);
      if (m.t > 0) return;
      if (far) this.shots.push({ id: this.uid++, src: m, kind: 'dark', x: m.b.x + m.face * 12, y: m.b.y - 14, vx: m.face * 190, vy: 0, life: 1.4, r: 7, mine: false, mult: 0, dmg: -0.1, lvl: 10, acc: 9999, target: 0, hit: [], pierce: false });
      else if ((p.me.x - m.b.x) * m.face > -10 && d < 48 && Math.abs(p.me.y - m.b.y) < 34) p.hurtPlayer(p.stats.hp * 0.1, true, 10, 0, m);
      this.emit({ t: 'fx', k: 'shadowSwing', x: m.b.x + m.face * 20, y: m.b.y - 14, r: m.face });
      m.state = 'rest'; m.t = 1; return;
    }
    if (m.state === 'rest') { this.walk(m, far ? -m.face * sp * 0.6 : 0, dt, 40, 9999); if (m.t <= 0) m.state = 'chase'; return; }
    m.state = 'chase'; m.aggro = true; m.face = dx > 0 ? 1 : -1;
    if (d < (far ? 170 : 38) && Math.abs(p.me.y - m.b.y) < 40) { m.state = 'wind'; m.t = 0.45; return; }
    if (p.me.y < m.b.y - 30 && m.b.onGround && this.rng.chance(0.03)) m.b.vy = -330;
    m.b.vx = m.face * sp; this.fall(m, dt);
  }

  // ---------- Đạn và vùng nguy hiểm ----------
  tickShots(dt: number) {
    for (const s of this.shots) {
      const own = s.owner; s.life -= dt;
      if (own && s.target) {
        const t = this.mobs.find(m => m.id === s.target && own.active(m));
        if (t) { const sp = Math.hypot(s.vx, s.vy), dx = t.b.x - s.x, dy = t.b.y - t.b.h / 2 - s.y, l = Math.hypot(dx, dy) || 1; s.vx += (dx / l * sp - s.vx) * 0.25; s.vy += (dy / l * sp - s.vy) * 0.25; }
      }
      s.x += s.vx * dt; s.y += s.vy * dt;
      if (tileAt(this.map.tiles, Math.floor(s.x / TILE), Math.floor(s.y / TILE)) === SOLID) { s.life = 0; if (s.kind === 'fire') this.explode(s); else this.emit({ t: 'fx', k: 'puff', x: s.x, y: s.y }); continue; }
      if (own) {
        for (const m of this.mobs) {
          if (!own.active(m) || s.hit.includes(m.id) || Math.abs(m.b.x - s.x) > m.b.w / 2 + s.r || s.y < m.b.y - m.b.h - s.r || s.y > m.b.y + s.r) continue;
          s.hit.push(m.id);
          if (s.kind === 'fire') { this.explode(s); s.life = 0; break; }
          own.hitMob(m, s.mult, 20);
          if (!s.pierce) { s.life = 0; break; }
        }
        if (s.life <= 0 && s.kind === 'fire' && !s.hit.length) this.explode(s);
      } else if (!s.pal) for (const p of this.players) {
        const me = p.me;
        if (s.life <= 0 || s.hit.includes(p.pid) || (s.src && !p.active(s.src, true)) || Math.abs(me.x - s.x) >= 6 + s.r || s.y <= me.y - PHYS.bodyH - s.r || s.y >= me.y + s.r - 2) continue;
        if (p.invul > 0 || p.deadT > 0) continue;
        s.hit.push(p.pid);
        if (p.hurtPlayer(s.dmg < 0 ? -s.dmg * p.stats.hp : s.dmg, s.dmg < 0, s.lvl, s.acc) && s.slow) p.slowT = Math.max(p.slowT, s.slow);
        if (!s.pierce) s.life = 0;
      }
    }
    if (this.shots.length) this.shots = this.shots.filter(s => s.life > 0);
  }
  /** Đốt cháy một con quái trong vài giây. */
  ignite(m: Mob, by: Game, t: number, k: number) { if (m.def.ai === 'dummy') return; m.burn = Math.max(m.burn, t); m.burnDmg = Math.max(1, Math.round(by.stats.atk * k)); m.burnBy = by; }
  private explode(s: Shot) {
    this.emit({ t: 'fx', k: 'boom', x: s.x, y: s.y, r: 44 });
    const own = s.owner; if (!own || this.replica) return;
    for (const m of this.mobs) if (own.active(m) && Math.abs(m.b.x - s.x) < 44 + m.b.w / 2 && Math.abs(m.b.y - m.b.h / 2 - s.y) < 48) {
      own.hitMob(m, s.mult, 40);
      this.ignite(m, own, 3, 0.14);
    }
  }
  tickHazards(dt: number) {
    for (const h of this.hazards) {
      h.t -= dt;
      if (h.t > 0 || h.done) continue;
      h.done = true;
      this.emit({ t: 'fx', k: h.kind, x: h.x, y: h.y, r: h.w / 2 });
      if (h.dmg || h.pct) for (const p of this.players) {
        const me = p.me; if (h.src && !p.active(h.src, true)) continue;
        if (Math.abs(me.x - h.x) < h.w / 2 + 3 && me.y > h.y - h.h && me.y - PHYS.bodyH < h.y + 2) { if (p.hurtPlayer(h.pct ? p.stats.hp * h.pct : h.dmg, !!h.pct, h.lvl, 9999) && h.slow) p.slowT = Math.max(p.slowT, h.slow); }
      }
    }
    if (this.hazards.length) this.hazards = this.hazards.filter(h => h.t > -0.3);
  }
}
export const shadowHp = (p: Game) => Math.round(p.stats.atk * 26);
