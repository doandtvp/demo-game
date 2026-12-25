import { CLASSES, ClassDef, MobDef, MOBS, SkillDef } from './content/defs';
import { MAPS, MapDef, Prop } from './content/maps';
import {
  computeStats, critRate, dodgeRate, elementMul, expNeed, expScale, MobStats, mobStats, reduction, rollItem, rollQuality, Stats,
} from './formulas';
import * as C from './character';
import * as Q from './quests';
import { buildNav, NavGraph } from './nav';
import { Body, DT, makeBody, makeMotion, Motion, moveBody, PHYS, SOLID, stepMotion, TILE, tileAt } from './physics';
import { Rng } from './rng';
import type { Bounty, Character, Item, MapId, MobId, NpcId, PotKey, Slot } from './types';
import { SLOTS } from './types';

export interface Input {
  move: number; moveY: number; jump: boolean; down: boolean; attack: boolean; dash: boolean; fly: boolean; interact: boolean;
  skill: number; cycle: boolean; pick: number; hpPot: boolean; mpPot: boolean;
}
export const noInput = (): Input => ({
  move: 0, moveY: 0, jump: false, down: false, attack: false, dash: false, fly: false, interact: false,
  skill: -1, cycle: false, pick: 0, hpPot: false, mpPot: false,
});

export interface Mob {
  id: number; type: MobId; def: MobDef; st: MobStats; hp: number; b: Body; px: number; py: number; face: 1 | -1;
  x0: number; x1: number; homeY: number; state: 'idle' | 'chase' | 'wind' | 'act' | 'rest' | 'dead'; t: number; aggro: boolean;
  root: number; slow: number; burn: number; burnDmg: number; elite: boolean; hurt: number; dead: number; phase: number; seed: number;
  tx: number; hits: number; spawn: number; homeX?: number;
}
export interface Shot {
  id: number; kind: 'orb' | 'slash' | 'fire' | 'venom' | 'gust' | 'dark'; x: number; y: number; vx: number; vy: number; life: number; r: number;
  mine: boolean; mult: number; dmg: number; lvl: number; acc: number; target: number; hit: number[]; pierce: boolean;
}
export interface Hazard {
  id: number; kind: 'bolt' | 'slam' | 'myBolt' | 'sword'; x: number; y: number; w: number; h: number; t: number; dur: number; pct: number; dmg: number; lvl: number; done: boolean;
}
export interface Drop { id: number; kind: 'gold' | 'stone' | 'hp' | 'mp' | 'item'; n: number; item?: Item; b: Body; t: number }
export interface Trib { t: number; wave: 0 | 1 | 2 | 3; next: number; over: number; won: boolean }

export type GameEvent =
  | { t: 'dmg'; x: number; y: number; n: number; crit: boolean; mine: boolean; el?: boolean; mob?: number }
  | { t: 'miss'; x: number; y: number; mine: boolean }
  | { t: 'heal'; n: number; mp?: boolean }
  | { t: 'motion'; m: 'jump' | 'airjump' | 'land' | 'dash' | 'drop' }
  | { t: 'swing'; combo: number } | { t: 'cast'; skill: number } | { t: 'fx'; k: string; x: number; y: number; r?: number }
  | { t: 'die'; mob: number; type: MobId; x: number; y: number; elite: boolean } | { t: 'spawnElite'; name: string }
  | { t: 'exp'; n: number } | { t: 'level'; level: number } | { t: 'loot'; k: Drop['kind']; n: number; item?: Item }
  | { t: 'note'; note: Q.QuestNote } | { t: 'talk'; npc: NpcId } | { t: 'reward'; r: Q.TurnInResult } | { t: 'accept'; quest: string }
  | { t: 'board' } | { t: 'altar' } | { t: 'secret'; prop: Prop } | { t: 'prop'; prop: Prop; text?: string }
  | { t: 'bounty'; b: Bounty } | { t: 'map'; id: MapId; first: boolean } | { t: 'locked'; text: string } | { t: 'warn'; text: string }
  | { t: 'dead' } | { t: 'fall' } | { t: 'trib'; k: 'start' | 'wave' | 'win' | 'lose'; wave?: number } | { t: 'boss'; k: 'roar' | 'rage' };

const near = (a: { x: number; y: number }, b: { x: number; y: number }, dx: number, dy: number) => Math.abs(a.x - b.x) < dx && Math.abs(a.y - b.y) < dy;
const navCache = new Map<string, NavGraph>();
export function navFor(id: MapId, doubleJump: boolean): NavGraph {
  const k = id + doubleJump; let g = navCache.get(k);
  if (!g) navCache.set(k, g = buildNav(MAPS[id].tiles, doubleJump));
  return g;
}

export const FLY_COST = 5, POT_CD = 6, TRAVEL_CD = 15;

/** Toàn bộ trạng thái một phiên chơi. Không biết gì về đồ họa: nhận phím bấm, trả sự kiện. */
export class Game {
  rng: Rng; map!: MapDef; me!: Motion; px = 0; py = 0; stats!: Stats; cls: ClassDef;
  mobs: Mob[] = []; shots: Shot[] = []; hazards: Hazard[] = []; drops: Drop[] = []; events: GameEvent[] = [];
  cds: [number, number, number] = [0, 0, 0]; atkCd = 0; combo = 0; comboT = 0; castT = 0; invul = 0; hurtT = 0; potCd: [number, number] = [0, 0];
  shield = 0; shieldTick = 0; target = 0; time = 0; combat = 0; deadT = 0; herbs = new Map<string, number>(); travelCd = 0;
  trib: Trib | null = null; portalLockT = 0; safe = { x: 0, y: 0 }; slowT = 0;
  private uid = 1; private timers: { at: number; f: () => void }[] = []; private regenT = 0;

  constructor(public c: Character, seed = Date.now() & 0x7fffffff) {
    this.rng = new Rng(seed); this.cls = CLASSES[c.cls];
    this.refresh(); this.enter(c.map === 'do_kiep' ? 'truc_lam' : c.map, c.map === 'do_kiep' ? 108 : c.x, c.map === 'do_kiep' ? 8 : c.y);
  }
  refresh() { this.stats = computeStats(this.c); }
  private emit(e: GameEvent) { this.events.push(e); }
  drain(): GameEvent[] { const e = this.events; this.events = []; return e; }
  private later(d: number, f: () => void) { this.timers.push({ at: this.time + d, f }); }

  // ---------- Bản đồ ----------
  enter(id: MapId, tx: number, ty: number) {
    this.map = MAPS[id]; const c = this.c;
    const flying = !!this.me?.flying && !!this.map.allowFly, face = this.me?.face ?? 1;
    this.me = makeMotion(tx * TILE + 8, ty * TILE); this.me.onGround = true; this.me.face = face; this.me.flying = flying;
    this.px = this.me.x; this.py = this.me.y; this.safe = { x: this.me.x, y: this.me.y };
    this.shots = []; this.hazards = []; this.drops = []; this.timers = []; this.target = 0; this.portalLockT = 0.6; this.herbs.clear();
    this.mobs = [];
    for (const s of this.map.mobs) for (let i = 0; i < s.n; i++) this.addMob(s.mob, s.x0, s.x1, s.y);
    const first = !c.seen.includes(id) && id !== 'do_kiep';
    if (first) c.seen.push(id);
    c.map = id; this.syncPos();
    this.emit({ t: 'map', id, first });
  }
  private syncPos() { this.c.x = Math.floor(this.me.x / TILE); this.c.y = Math.round(this.me.y / TILE); }
  /** Độn thổ tới bản đồ đã từng đến. */
  travel(id: MapId): string | null {
    if (this.trib) return 'Đang độ kiếp';
    if (this.combat > 0) return 'Đang giao chiến, hãy lui ra trước';
    if (this.travelCd > 0) return `Linh khí chưa hồi, chờ ${Math.ceil(this.travelCd)} giây`;
    if (!this.c.seen.includes(id)) return 'Chưa từng đặt chân tới đây';
    const s = MAPS[id].spawn; this.me.flying = false; this.enter(id, s.x, s.y); this.travelCd = TRAVEL_CD;
    return null;
  }

  private addMob(type: MobId, x0: number, x1: number, y: number, at?: number): Mob {
    const def = MOBS[type], fly = def.ai === 'fly';
    const canElite = !['boss', 'shadow', 'dummy'].includes(def.ai) && this.c.level >= 3;
    const elite = canElite && this.rng.chance(0.05) && !this.mobs.some(m => m.elite);
    const st = mobStats(type, elite), x = (at ?? this.rng.range(x0, x1)) * TILE + 8;
    if (type === 'tam_ma') { st.hp = Math.round(this.stats.atk * 26); st.acc = 120; }
    const m: Mob = {
      id: this.uid++, type, def, st, hp: st.hp, b: makeBody(x, y * TILE - (fly ? 52 : 0), def.w * (elite ? 1.3 : 1), def.h * (elite ? 1.3 : 1)),
      px: x, py: y * TILE - (fly ? 52 : 0), face: this.rng.chance(0.5) ? 1 : -1, x0: x0 * TILE, x1: (x1 + 1) * TILE, homeY: y * TILE, state: 'idle', t: this.rng.range(0.5, 2.5),
      aggro: false, root: 0, slow: 0, burn: 0, burnDmg: 0, elite, hurt: 0, dead: 0, phase: 0, seed: this.rng.next(), tx: 0, hits: 0, spawn: 0.4,
    };
    this.mobs.push(m);
    return m;
  }
  /** Boss chỉ hiện diện khi nhiệm vụ đã tới lúc. */
  active(m: Mob): boolean {
    if (m.state === 'dead') return false;
    const s = this.map.mobs.find(k => k.mob === m.type);
    return !s?.quest || Q.progressAtLeast(this.c, s.quest + '+');
  }

  // ---------- Vòng lặp ----------
  tick(inp: Input) {
    const dt = DT, c = this.c, me = this.me;
    this.time += dt; c.playTime += dt;
    this.px = me.x; this.py = me.y;
    for (const m of this.mobs) { m.px = m.b.x; m.py = m.b.y; }
    for (const k of [0, 1, 2]) this.cds[k] = Math.max(0, this.cds[k] - dt);
    for (const k of ['atkCd', 'comboT', 'castT', 'invul', 'hurtT', 'combat', 'travelCd', 'portalLockT', 'shield', 'slowT'] as const) this[k] = Math.max(0, this[k] - dt);
    this.potCd[0] = Math.max(0, this.potCd[0] - dt); this.potCd[1] = Math.max(0, this.potCd[1] - dt);
    c.tribWait = Math.max(0, c.tribWait - dt);
    if (this.timers.length) {
      const due = this.timers.filter(t => t.at <= this.time);
      if (due.length) { this.timers = this.timers.filter(t => t.at > this.time); for (const t of due) t.f(); }
    }
    if (this.deadT > 0) {
      this.deadT -= dt;
      if (this.deadT <= 0) this.revive();
    } else this.tickPlayer(inp, dt);
    this.tickMobs(dt); this.tickShots(dt); this.tickHazards(dt); this.tickDrops(dt);
    if (this.trib) this.tickTrib(dt);
  }

  private tickPlayer(inp: Input, dt: number) {
    const c = this.c, me = this.me;
    if (inp.pick) this.target = inp.pick;
    if (inp.cycle) this.cycleTarget();
    this.autoTarget();
    if (inp.fly) this.toggleFly();
    let move = inp.move;
    const tg = this.targetMob();
    // Giữ nút đánh khi mục tiêu ngoài tầm: tự áp sát, giống dòng game gốc.
    if (inp.attack && Math.abs(move) < 0.1 && tg && !me.flying) {
      const dx = tg.b.x - me.x, gap = Math.abs(dx) - tg.b.w / 2;
      if (gap > this.cls.basic.range * 0.8 && gap < 210 && Math.abs(tg.b.y - me.y) < 40) move = Math.sign(dx);
      else if (this.atkCd <= 0) me.face = dx >= 0 ? 1 : -1;
    }
    if (this.castT > 0 && me.onGround) move *= 0.25;
    if (this.slowT > 0) move *= 0.6;
    const wasDash = me.dashT > 0;
    const ev = stepMotion(this.map.tiles, me, { move, moveY: inp.moveY, jump: inp.jump, down: inp.down, dash: inp.dash && !me.flying }, { doubleJump: c.doubleJump }, dt);
    if (ev) this.emit({ t: 'motion', m: ev });
    if (me.dashT > 0 && !wasDash) this.invul = Math.max(this.invul, PHYS.dashTime + 0.1);
    if (me.flying) {
      me.y = Math.max(PHYS.bodyH + 4, me.y);
      c.mp -= FLY_COST * dt;
      if (c.mp <= 0) { c.mp = 0; me.flying = false; this.emit({ t: 'warn', text: 'Cạn linh lực, phi kiếm rơi xuống!' }); }
    }
    if (me.onGround) { const cx = Math.floor(me.x / TILE); if (tileAt(this.map.tiles, cx, Math.round(me.y / TILE)) === SOLID && Math.abs(me.vx) < 1 || !this.map.allowFly) this.safe = { x: me.x, y: me.y }; }
    if (me.y > (this.map.tiles.h + 2) * TILE) {
      me.x = this.safe.x; me.y = this.safe.y; me.vx = me.vy = 0; me.flying = false; this.px = me.x; this.py = me.y;
      this.emit({ t: 'fall' }); this.hurtPlayer(this.stats.hp * 0.06, true);
      if (this.deadT > 0) return;
    }
    this.syncPos();

    if (inp.hpPot) this.drink(0);
    if (inp.mpPot) this.drink(1);
    if (!me.flying) {
      if (inp.skill >= 0) this.cast(inp.skill);
      if (inp.attack && this.atkCd <= 0 && this.castT <= 0) this.basicAttack();
    }
    if (this.shield > 0) this.tickShield(dt);

    this.regenT += dt;
    if (this.regenT >= 1) {
      this.regenT -= 1; const s = this.stats, calm = this.combat <= 0;
      if (!me.flying) c.mp = Math.min(s.mp, c.mp + s.mp * (calm ? 0.05 : 0.018) + 1);
      if (calm && !this.trib) c.hp = Math.min(s.hp, c.hp + s.hp * (this.map.safe ? 0.12 : 0.035));
    }
    this.touchProps();
    if (inp.interact) this.interact();
    if (this.portalLockT <= 0 && inp.interact) this.usePortal();
  }

  toggleFly() {
    const me = this.me;
    if (!this.c.canFly) return this.emit({ t: 'warn', text: 'Trúc Cơ mới có thể ngự kiếm' });
    if (me.flying) { me.flying = false; me.vy = 0; return; }
    if (!this.map.allowFly) return this.emit({ t: 'warn', text: 'Nơi này linh khí loãng, chỉ bay được ở Vân Hải Nhai' });
    if (this.c.mp < 10) return this.emit({ t: 'warn', text: 'Không đủ linh lực để ngự kiếm' });
    me.flying = true; me.vy = 0;
    this.quest({ t: 'fly' });
  }
  private drink(k: 0 | 1) {
    const c = this.c, key = k ? 'mpPot' : 'hpPot', max = k ? this.stats.mp : this.stats.hp, cur = k ? c.mp : c.hp;
    if (this.potCd[k] > 0 || cur >= max) return;
    if (c[key] <= 0) return this.emit({ t: 'warn', text: k ? 'Hết Tụ Khí Đan' : 'Hết Hồi Xuân Đan' });
    c[key]--; this.potCd[k] = POT_CD;
    const n = Math.round(max * (k ? 0.45 : 0.38) + 20);
    if (k) c.mp = Math.min(max, c.mp + n); else c.hp = Math.min(max, c.hp + n);
    this.emit({ t: 'heal', n, mp: !!k });
  }

  // ---------- Mục tiêu ----------
  targetMob(): Mob | undefined { return this.mobs.find(m => m.id === this.target && this.active(m)); }
  private autoTarget() {
    const cur = this.targetMob(), me = this.me;
    if (cur && near(cur.b, me, 260, 130)) return;
    let best = 0, bd = 1e9;
    for (const m of this.mobs) {
      if (!this.active(m) || !near(m.b, me, 210, 80)) continue;
      const dx = m.b.x - me.x, d = Math.abs(dx) + Math.abs(m.b.y - me.y) * 2 + (Math.sign(dx) !== me.face ? 60 : 0) + (m.def.ai === 'dummy' ? 40 : 0);
      if (d < bd) { bd = d; best = m.id; }
    }
    this.target = best;
  }
  private cycleTarget() {
    const l = this.mobs.filter(m => this.active(m) && near(m.b, this.me, 250, 120)).sort((a, b) => a.b.x - b.b.x);
    if (l.length) this.target = l[(l.findIndex(m => m.id === this.target) + 1) % l.length].id;
  }

  // ---------- Đánh ----------
  private basicAttack() {
    const me = this.me, b = this.cls.basic, tg = this.targetMob();
    if (this.comboT <= 0) this.combo = 0;
    const combo = this.combo; this.combo = (combo + 1) % 3; this.comboT = 0.9;
    this.atkCd = b.interval * (combo === 2 ? 1.25 : 1);
    if (tg && near(tg.b, me, b.range + tg.b.w, 60)) me.face = tg.b.x >= me.x ? 1 : -1;
    this.emit({ t: 'swing', combo });
    const mult = b.mult * (combo === 2 ? 1.4 : 1);
    if (this.c.cls === 'kiem') {
      this.later(0.09, () => { for (const m of this.front(b.range, 46).slice(0, b.targets)) this.hitMob(m, mult, combo === 2 ? 70 : 25); });
    } else {
      this.later(0.1, () => this.shoot({ kind: 'orb', speed: 330, life: 0.62, r: combo === 2 ? 9 : 6, mult, target: tg && near(tg.b, me, b.range + 30, 90) ? tg.id : 0 }));
    }
  }
  private front(range: number, dy: number): Mob[] {
    const me = this.me;
    return this.mobs.filter(m => {
      if (!this.active(m)) return false;
      const dx = (m.b.x - me.x) * me.face, half = m.b.w / 2;
      const top = m.b.y - m.b.h, my = me.y - 13;
      return dx > -half - 8 && dx - half < range && my > top - dy + 13 && my < m.b.y + dy - 13;
    }).sort((a, b) => Math.abs(a.b.x - me.x) - Math.abs(b.b.x - me.x));
  }
  private shoot(o: { kind: Shot['kind']; speed: number; life: number; r: number; mult: number; target: number; pierce?: boolean }) {
    const me = this.me;
    this.shots.push({
      id: this.uid++, kind: o.kind, x: me.x + me.face * 12, y: me.y - 15, vx: me.face * o.speed, vy: 0, life: o.life, r: o.r, mine: true, mult: o.mult,
      dmg: 0, lvl: 0, acc: 0, target: o.target, hit: [], pierce: !!o.pierce,
    });
  }
  skillMult(i: number): number { const d = this.cls.skills[i]; return d.mult + d.per * (Math.max(1, this.c.skills[i]) - 1); }
  private cast(i: number) {
    const c = this.c, d: SkillDef | undefined = this.cls.skills[i], me = this.me;
    if (!d || this.cds[i] > 0 || this.castT > 0) return;
    if (!c.skills[i]) return this.emit({ t: 'warn', text: c.level < d.level ? `${d.name} mở ở cấp ${d.level}` : `Chưa lĩnh ngộ ${d.name}` });
    if (c.mp < d.mp) return this.emit({ t: 'warn', text: 'Không đủ linh lực' });
    const tg = this.targetMob(), inRange = tg && near(tg.b, me, d.range + tg.b.w, 90) ? tg : undefined;
    if (['bang_phuoc', 'loi_tran'].includes(d.id) && !inRange) return this.emit({ t: 'warn', text: 'Cần có mục tiêu trong tầm' });
    if (inRange) me.face = inRange.b.x >= me.x ? 1 : -1;
    c.mp -= d.mp; this.cds[i] = d.cd; this.castT = 0.28; this.combat = 4;
    this.emit({ t: 'cast', skill: i });
    const mult = this.skillMult(i);
    switch (d.id) {
      case 'kiem_khi': this.later(0.1, () => this.shoot({ kind: 'slash', speed: 300, life: d.range / 300, r: 15, mult, target: 0, pierce: true })); break;
      case 'hoa_cau': this.later(0.12, () => this.shoot({ kind: 'fire', speed: 260, life: 0.75, r: 8, mult, target: inRange?.id ?? 0 })); break;
      case 'ho_the': this.shield = 8; this.shieldTick = 0; break;
      case 'van_kiem':
        for (let k = 0; k < 5; k++) this.later(0.15 + k * 0.14, () => {
          this.emit({ t: 'fx', k: 'swords', x: me.x + me.face * 62, y: me.y, r: 60 });
          for (const m of this.front(d.range, 60)) this.hitMob(m, mult, 10);
        });
        break;
      case 'bang_phuoc': {
        const { x, y } = inRange!.b;
        this.later(0.18, () => {
          this.emit({ t: 'fx', k: 'ice', x, y, r: 62 });
          for (const m of this.around(x, y, 62)) { this.hitMob(m, mult, 0); if (m.def.ai !== 'boss') m.root = m.def.ai === 'shadow' ? 0.8 : 2; m.slow = 4; }
        });
        break;
      }
      case 'loi_tran': {
        const id = inRange!.id; let { x, y } = inRange!.b;
        for (let k = 0; k < 5; k++) this.later(0.15 + k * 0.28, () => {
          const t = this.mobs.find(m => m.id === id && this.active(m)); if (t) { x = t.b.x; y = t.b.y; }
          const bx = x + this.rng.range(-20, 20);
          this.emit({ t: 'fx', k: 'thunder', x: bx, y, r: 46 });
          for (const m of this.around(x, y, 60)) this.hitMob(m, mult, 0);
        });
      }
    }
  }
  private around(x: number, y: number, r: number) { return this.mobs.filter(m => this.active(m) && Math.abs(m.b.x - x) < r + m.b.w / 2 && Math.abs(m.b.y - y) < 60); }
  private tickShield(dt: number) {
    this.shieldTick -= dt;
    if (this.shieldTick > 0) return;
    this.shieldTick = 0.7;
    for (const m of this.around(this.me.x, this.me.y, 40)) if (m.def.ai !== 'dummy') this.hitMob(m, this.skillMult(1), 0);
  }

  hitMob(m: Mob, mult: number, knock: number) {
    if (!this.active(m)) return;
    const s = this.stats, c = this.c, el = elementMul(c.root, m.def.el);
    this.combat = 4;
    if (m.type !== 'moc_nhan' && this.rng.chance(dodgeRate(m.st.eva, s.acc))) { this.emit({ t: 'miss', x: m.b.x, y: m.b.y - m.b.h, mine: true }); this.wake(m); return; }
    const crit = this.rng.chance(critRate(s.crit));
    const n = Math.max(1, Math.round(s.atk * mult * (1 - reduction(m.st.def, c.level)) * el * (crit ? 1.5 : 1) * this.rng.range(0.95, 1.05)));
    this.damageMob(m, n, crit, el > 1);
    if (m.state !== 'dead' && knock && !['boss', 'dummy', 'shadow'].includes(m.def.ai) && !m.elite && m.state !== 'act') {
      const nx = m.b.x + this.me.face * knock * 0.12;
      if (nx > m.x0 && nx < m.x1) m.b.x = nx;
    }
  }
  private damageMob(m: Mob, n: number, crit: boolean, el: boolean) {
    m.hp -= n; m.hurt = 0.16; this.wake(m);
    this.emit({ t: 'dmg', x: m.b.x, y: m.b.y - m.b.h, n, crit, mine: true, el, mob: m.id });
    if (m.def.ai === 'boss' && m.phase === 0 && m.hp < m.st.hp * 0.5 && m.hp > 0) {
      m.phase = 1; this.emit({ t: 'boss', k: 'rage' });
      for (const dx of [-5, 5]) { const x = Math.max(m.x0 / TILE - 10, Math.min(m.x1 / TILE + 10, m.b.x / TILE + dx)); const w = this.addMob('hac_lang', x - 6, x + 6, m.homeY / TILE, x); w.aggro = true; w.x0 = m.x0 - 200; w.x1 = m.x1 + 200; w.seed = -1; }
    }
    if (m.hp <= 0) this.kill(m);
  }
  private wake(m: Mob) { if (!m.aggro && m.def.ai !== 'dummy') { m.aggro = true; if (m.state === 'idle') m.t = 0; } }

  private kill(m: Mob) {
    const c = this.c;
    m.state = 'dead'; m.dead = m.def.respawn; m.hp = 0;
    this.emit({ t: 'die', mob: m.id, type: m.type, x: m.b.x, y: m.b.y, elite: m.elite });
    if (m.type === 'tam_ma') { this.winTrib(); return; }
    if (m.type !== 'moc_nhan') c.kills++;
    this.giveExp(m.st.exp * expScale(c.level, m.def.level));
    this.quest({ t: 'kill', mob: m.type });
    const b = c.bounty;
    if (b && b.mob === m.type && ++b.done >= b.n) {
      c.bounty = null; c.bounties++; c.gold += b.gold; c.stones += b.stones;
      this.emit({ t: 'bounty', b }); this.giveExp(b.exp);
    }
    if (m.type !== 'moc_nhan') this.loot(m);
  }
  giveExp(n: number) {
    n = Math.round(n); if (n <= 0) return;
    const ups = C.gainExp(this.c, n);
    this.emit({ t: 'exp', n });
    if (ups) { this.refresh(); this.emit({ t: 'level', level: this.c.level }); }
    this.quest({ t: 'check' });
  }
  private loot(m: Mob) {
    const r = this.rng, l = m.def.level, boss = m.def.ai === 'boss';
    const drop = (kind: Drop['kind'], n: number, item?: Item) => {
      const b = makeBody(m.b.x, m.b.y - 8, 6, 6); b.vx = r.range(-70, 70); b.vy = r.range(-220, -140);
      this.drops.push({ id: this.uid++, kind, n, item, b, t: 0 });
    };
    if (boss || m.elite || r.chance(0.7)) drop('gold', Math.round((4 + 3.2 * l) * r.range(0.8, 1.3) * (boss ? 15 : m.elite ? 5 : 1)));
    if (boss || m.elite || r.chance(0.11)) drop('stone', boss ? 10 : m.elite ? 3 + Math.floor(l / 4) : 1);
    if (r.chance(m.elite ? 0.6 : 0.07)) drop('hp', 1);
    if (r.chance(m.elite ? 0.5 : 0.05)) drop('mp', 1);
    for (let k = 0; k < (boss ? 3 : 1); k++) if (boss || m.elite || r.chance(0.085)) {
      const tier = l >= 10 ? 3 : l >= 7 ? 2 : l >= 4 ? 1 : 0;
      drop('item', 1, rollItem(r, this.c.nextUid++, r.pick(SLOTS), boss ? 2 : tier, rollQuality(r, m.elite, boss), this.c.cls));
    }
  }
  private tickDrops(dt: number) {
    const me = this.me, c = this.c;
    for (const d of this.drops) {
      d.t += dt;
      if (d.t > 0.45 && this.deadT <= 0 && near(d.b, me, 60, 60) && !(d.kind === 'item' && c.bag.length >= C.BAG_SIZE)) {
        const dx = me.x - d.b.x, dy = me.y - 12 - d.b.y, l = Math.hypot(dx, dy) || 1, sp = Math.min(l / dt, 260);
        d.b.x += dx / l * sp * dt; d.b.y += dy / l * sp * dt;
        if (l < 12) {
          d.t = 999;
          if (d.kind === 'gold') c.gold += d.n; else if (d.kind === 'stone') c.stones += d.n;
          else if (d.kind === 'hp') c.hpPot = Math.min(C.POTION_CAP, c.hpPot + 1); else if (d.kind === 'mp') c.mpPot = Math.min(C.POTION_CAP, c.mpPot + 1);
          else c.bag.push(d.item!);
          this.emit({ t: 'loot', k: d.kind, n: d.n, item: d.item });
        }
      } else {
        d.b.vy = Math.min(300, d.b.vy + 700 * dt); if (d.b.onGround) d.b.vx = 0;
        moveBody(this.map.tiles, d.b, dt);
      }
    }
    if (this.drops.length) this.drops = this.drops.filter(d => d.t < 60);
  }

  // ---------- Người chơi trúng đòn ----------
  /** raw: bỏ qua né và thủ (thiên kiếp, rơi vực). */
  hurtPlayer(n: number, raw = false, lvl = 1, acc = 0, from?: Mob): boolean {
    if (this.deadT > 0 || this.invul > 0) return false;
    const c = this.c, s = this.stats, me = this.me;
    if (!raw) {
      if (this.rng.chance(dodgeRate(s.eva, acc))) { this.emit({ t: 'miss', x: me.x, y: me.y - 30, mine: false }); this.invul = 0.3; return false; }
      n *= (1 - reduction(s.def * (this.shield > 0 ? 1.6 : 1), lvl)) * this.rng.range(0.92, 1.08);
    }
    n = Math.max(1, Math.round(n));
    c.hp -= n; this.hurtT = 0.25; this.invul = Math.max(this.invul, 0.45); this.combat = 4;
    this.emit({ t: 'dmg', x: me.x, y: me.y - 30, n, crit: false, mine: false });
    if (from && this.shield > 0) this.damageMob(from, Math.max(1, Math.round(n * 0.4)), false, false);
    if (c.hp <= 0) {
      c.hp = 0; this.me.flying = false; this.me.vx = 0;
      if (this.trib) { this.loseTrib(); return true; }
      this.deadT = 3; c.deaths++; this.emit({ t: 'dead' });
    }
    return true;
  }
  private revive() {
    const c = this.c, A = this.map.arena;
    // ngã ở hang boss thì tỉnh lại ngay trước cửa hang, không phải chạy lại từ đầu
    const s = A && this.me.x > A.x0 * TILE ? { x: A.x0 - 8, y: A.y } : this.map.spawn;
    if (!C.atBarrier(c)) c.exp = Math.max(0, Math.round(c.exp - expNeed(c.level) * 0.02));
    c.hp = Math.round(this.stats.hp * 0.7); c.mp = Math.max(c.mp, this.stats.mp * 0.5);
    this.deadT = 0; this.combat = 0; this.enter(this.map.id, s.x, s.y); this.invul = 2;
  }

  // ---------- Quái ----------
  private tickMobs(dt: number) {
    const me = this.me, alive = this.deadT <= 0;
    for (const m of this.mobs) {
      if (m.state === 'dead') {
        m.dead -= dt;
        if (m.dead <= 0 && m.def.respawn > 0 && m.seed >= 0) {
          const i = this.mobs.indexOf(m);
          const n = this.addMob(m.type, m.x0 / TILE, m.x1 / TILE - 1, m.homeY / TILE); this.mobs.pop(); this.mobs[i] = n;
          if (n.elite) this.emit({ t: 'spawnElite', name: n.def.name });
        }
        continue;
      }
      m.spawn = Math.max(0, m.spawn - dt); m.hurt = Math.max(0, m.hurt - dt); m.t -= dt;
      m.slow = Math.max(0, m.slow - dt); m.root = Math.max(0, m.root - dt);
      if (m.burn > 0) {
        const before = Math.ceil(m.burn); m.burn -= dt;
        if (Math.ceil(m.burn) < before) { this.damageMob(m, m.burnDmg, false, false); if ((m.state as string) === 'dead') continue; }
      }
      if (!this.active(m)) continue;
      if (m.root > 0) { m.b.vx = 0; if (m.def.ai !== 'fly') this.fall(m, dt); if (m.state === 'wind') m.state = 'chase'; continue; }
      const dx = me.x - m.b.x, dy = me.y - m.b.y, d = Math.abs(dx);
      if (m.def.ai === 'dummy') { m.face = dx > 0 ? 1 : -1; if (m.hp < m.st.hp && m.hurt <= 0 && this.combat <= 0) m.hp = m.st.hp; continue; }
      const sees = alive && d < m.def.aggro && Math.abs(dy) < (m.def.ai === 'fly' ? 120 : 44);
      if (sees && m.def.aggro) m.aggro = true;
      const home = m.def.ai === 'boss' || m.def.ai === 'shadow' || (m.b.x > m.x0 - 90 && m.b.x < m.x1 + 90);
      if (m.aggro && (!alive || !home || d > Math.max(260, m.def.aggro * 1.5) || Math.abs(dy) > 170)) {
        m.aggro = false; m.state = 'idle'; m.t = 1; if (m.def.ai !== 'boss' || !alive || d > 500) m.hp = Math.min(m.st.hp, m.hp + m.st.hp * 0.3);
      }
      const sp = m.def.speed * (m.slow > 0 ? 0.45 : 1) * (m.elite ? 1.12 : 1);
      switch (m.def.ai) {
        case 'fly': this.aiFly(m, dx, dy, d, sp, dt); break;
        case 'boss': this.aiBoss(m, dx, d, sp, dt); break;
        case 'shadow': this.aiShadow(m, dx, d, sp, dt); break;
        default: this.aiGround(m, dx, dy, d, sp, dt);
      }
    }
    if (this.mobs.some(m => m.state === 'dead' && m.seed < 0 && m.dead < m.def.respawn - 1)) this.mobs = this.mobs.filter(m => !(m.state === 'dead' && m.seed < 0));
  }
  private fall(m: Mob, dt: number) { m.b.vy = Math.min(400, m.b.vy + 900 * dt); moveBody(this.map.tiles, m.b, dt); }
  /** Bước đi nhưng không rơi khỏi mép. */
  private walk(m: Mob, vx: number, dt: number, lo = m.x0 - 80, hi = m.x1 + 80) {
    const ahead = m.b.x + Math.sign(vx) * (m.b.w / 2 + 2), t = tileAt(this.map.tiles, Math.floor(ahead / TILE), Math.round(m.b.y / TILE));
    const stop = m.b.onGround && (t === 0 || ahead < lo || ahead > hi);
    m.b.vx = stop ? 0 : vx; this.fall(m, dt);
    return !stop && m.b.wall === 0;
  }
  private strike(m: Mob, range: number, mul: number, dy = 34) {
    const me = this.me, dx = (me.x - m.b.x) * m.face;
    if (dx > -m.b.w / 2 - 6 && dx < range + m.b.w / 2 && Math.abs(me.y - m.b.y) < dy) this.hurtPlayer(m.st.atk * mul, false, m.def.level, m.st.acc, m);
  }
  private aiGround(m: Mob, dx: number, dy: number, d: number, sp: number, dt: number) {
    const ai = m.def.ai;
    if (m.state === 'act') { // đang húc hoặc vồ
      const ok = this.walk(m, m.face * (ai === 'charge' ? 190 : 0), dt);
      if (!m.hits && near(m.b, this.me, m.b.w / 2 + 8, 22) && this.me.y > m.b.y - m.b.h) { m.hits = 1; this.hurtPlayer(m.st.atk * 1.25, false, m.def.level, m.st.acc, m); }
      if (m.t <= 0 || !ok) { m.state = 'rest'; m.t = 0.9; }
      return;
    }
    if (m.state === 'wind') {
      this.walk(m, 0, dt);
      if (m.t > 0) return;
      if (ai === 'charge') { m.state = 'act'; m.t = 0.55; m.hits = 0; return; }
      if (ai === 'spit') {
        const l = Math.hypot(dx, dy - 4) || 1;
        this.shots.push({ id: this.uid++, kind: 'venom', x: m.b.x + m.face * 10, y: m.b.y - 10, vx: dx / l * 135, vy: Math.max(-60, Math.min(60, (dy - 4) / l * 135)), life: 1.5, r: 5, mine: false, mult: 0, dmg: m.st.atk, lvl: m.def.level, acc: m.st.acc, target: 0, hit: [], pierce: false });
      } else this.strike(m, m.def.reach, 1);
      m.state = 'rest'; m.t = ai === 'spit' ? 1.5 : 0.75;
      return;
    }
    if (m.state === 'rest') { this.walk(m, 0, dt); if (m.t <= 0) m.state = m.aggro ? 'chase' : 'idle'; return; }
    if (m.aggro) {
      m.state = 'chase'; m.face = dx > 0 ? 1 : -1;
      if (d < m.def.reach + (ai === 'walk' ? m.b.w / 4 : 0) && Math.abs(dy) < 34 && m.b.onGround) { m.state = 'wind'; m.t = ai === 'charge' ? 0.55 : ai === 'spit' ? 0.5 : 0.38; return; }
      this.walk(m, d > 8 ? m.face * sp * 1.35 : 0, dt);
      return;
    }
    if (m.t <= 0) { m.t = this.rng.range(1, 3); m.phase = this.rng.chance(0.55) ? (this.rng.chance(0.5) ? 1 : -1) : 0; if (m.phase) m.face = m.phase as 1 | -1; }
    if (m.phase && !this.walk(m, m.phase * sp * 0.6, dt, m.x0, m.x1)) { m.phase = -m.phase; m.face = m.phase as 1 | -1; }
    else if (!m.phase) this.walk(m, 0, dt);
  }
  private aiFly(m: Mob, dx: number, dy: number, d: number, sp: number, dt: number) {
    const b = m.b, hover = m.homeY - 52 + Math.sin(this.time * 2.2 + m.seed * 9) * 7;
    if (m.state === 'act') {
      const l = Math.hypot(m.tx - b.x, 1) || 1;
      b.x += Math.sign(m.tx - b.x) * Math.min(l, 170 * dt); b.y += Math.sign(m.phase - b.y) * Math.min(Math.abs(m.phase - b.y), 190 * dt);
      if (!m.hits && near({ x: b.x, y: b.y }, { x: this.me.x, y: this.me.y - 6 }, 18, 20)) { m.hits = 1; this.hurtPlayer(m.st.atk, false, m.def.level, m.st.acc, m); }
      if (m.t <= 0) { m.state = 'rest'; m.t = 1.1; }
      return;
    }
    if (m.state === 'wind') { if (m.t <= 0) { m.state = 'act'; m.t = 0.5; m.hits = 0; m.tx = this.me.x + Math.sign(dx) * 14; m.phase = Math.min(this.me.y - 4, this.floorY(b.x, this.me.y)); } return; }
    if (m.state === 'rest' && m.t > 0) { return; }
    if (m.aggro) {
      m.state = 'chase'; m.face = dx > 0 ? 1 : -1;
      const wantY = Math.max(hover - 130, this.me.y - 46);
      b.x += d > 26 ? m.face * sp * 1.25 * dt : 0; b.y += Math.max(-80 * dt, Math.min(80 * dt, wantY - b.y));
      if (d < 46 && Math.abs(dy) < 90 && m.t <= 0) { m.state = 'wind'; m.t = 0.4; }
      return;
    }
    if (m.t <= 0) { m.t = this.rng.range(1.5, 3.5); m.phase = this.rng.chance(0.5) ? 1 : -1; m.state = 'idle'; }
    m.face = m.phase >= 0 ? 1 : -1; b.x += m.face * sp * 0.45 * dt; b.y += Math.max(-60 * dt, Math.min(60 * dt, hover - b.y));
    if (b.x < m.x0) { b.x = m.x0; m.phase = 1; } if (b.x > m.x1) { b.x = m.x1; m.phase = -1; }
  }
  private floorY(x: number, y: number): number {
    for (let r = Math.ceil((y - 4) / TILE); r < this.map.tiles.h; r++) if (tileAt(this.map.tiles, Math.floor(x / TILE), r) !== 0) return r * TILE - 2;
    return y;
  }
  /** Lang Vương: cắn, vồ có vùng báo, và sóng gió sát đất. Nổi điên khi còn nửa máu. */
  private aiBoss(m: Mob, dx: number, d: number, sp: number, dt: number) {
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
        const go = (dir: number) => this.shots.push({ id: this.uid++, kind: 'gust', x: m.b.x + dir * 24, y: m.homeY - 9, vx: dir * 165, vy: 0, life: 2.4, r: 10, mine: false, mult: 0, dmg: m.st.atk * 0.9, lvl: m.def.level, acc: 9999, target: 0, hit: [], pierce: true });
        go(m.face); if (rage) this.later(0.55, () => m.state !== 'dead' && go(m.face)); go(-m.face);
        m.state = 'rest'; m.t = rage ? 1 : 1.4; return;
      }
      this.strike(m, 46, 0.95, 40); m.state = 'rest'; m.t = rage ? 0.45 : 0.7;
      return;
    }
    if (m.state === 'rest') { this.fall(m, dt); m.b.vx = 0; if (m.t <= 0) m.state = 'chase'; return; }
    if (!m.aggro) { this.walk(m, 0, dt, lo, hi); m.face = dx > 0 ? 1 : -1; return; }
    if (m.state === 'idle') { m.state = 'rest'; m.t = 1.2; this.emit({ t: 'boss', k: 'roar' }); m.tx = 0; return; }
    m.face = dx > 0 ? 1 : -1;
    m.seed -= dt; // thời gian tới chiêu lớn kế tiếp
    if (m.seed <= 0) {
      m.seed = this.rng.range(2.2, 3.4) * (rage ? 0.72 : 1);
      m.state = 'wind';
      if (d > 90 || this.rng.chance(0.55)) {
        m.hits = 1; m.t = rage ? 0.65 : 0.85; m.tx = Math.max(lo, Math.min(hi, this.me.x));
        this.hazards.push({ id: this.uid++, kind: 'slam', x: m.tx, y: m.homeY, w: 88, h: 40, t: m.t + 0.45, dur: m.t + 0.45, pct: 0, dmg: m.st.atk * 1.45, lvl: m.def.level, done: false });
      } else { m.hits = 2; m.t = rage ? 0.6 : 0.8; }
      return;
    }
    if (d < 46 && Math.abs(this.me.y - m.b.y) < 40) { m.state = 'wind'; m.hits = 0; m.t = 0.42; return; }
    this.walk(m, d > 30 ? m.face * sp * (rage ? 1.35 : 1) : 0, dt, lo, hi);
  }
  /** Tâm ma: bản sao của người chơi, dùng đòn của đạo tu tương ứng. */
  private aiShadow(m: Mob, dx: number, d: number, sp: number, dt: number) {
    const far = this.c.cls === 'phap';
    if (m.state === 'wind') {
      this.walk(m, 0, dt);
      if (m.t > 0) return;
      if (far) this.shots.push({ id: this.uid++, kind: 'dark', x: m.b.x + m.face * 12, y: m.b.y - 14, vx: m.face * 190, vy: 0, life: 1.4, r: 7, mine: false, mult: 0, dmg: -0.1, lvl: 10, acc: 9999, target: 0, hit: [], pierce: false });
      else if ((this.me.x - m.b.x) * m.face > -10 && d < 48 && Math.abs(this.me.y - m.b.y) < 34) this.hurtPlayer(this.stats.hp * 0.1, true, 10, 0, m);
      this.emit({ t: 'fx', k: 'shadowSwing', x: m.b.x + m.face * 20, y: m.b.y - 14, r: m.face });
      m.state = 'rest'; m.t = 1; return;
    }
    if (m.state === 'rest') { this.walk(m, far ? -m.face * sp * 0.6 : 0, dt, 40, 9999); if (m.t <= 0) m.state = 'chase'; return; }
    m.state = 'chase'; m.aggro = true; m.face = dx > 0 ? 1 : -1;
    if (d < (far ? 170 : 38) && Math.abs(this.me.y - m.b.y) < 40) { m.state = 'wind'; m.t = 0.45; return; }
    if (this.me.y < m.b.y - 30 && m.b.onGround && this.rng.chance(0.03)) m.b.vy = -330;
    m.b.vx = m.face * sp; this.fall(m, dt);
  }

  // ---------- Đạn và vùng nguy hiểm ----------
  private tickShots(dt: number) {
    const me = this.me;
    for (const s of this.shots) {
      s.life -= dt;
      if (s.mine && s.target) {
        const t = this.mobs.find(m => m.id === s.target && this.active(m));
        if (t) { const sp = Math.hypot(s.vx, s.vy), dx = t.b.x - s.x, dy = t.b.y - t.b.h / 2 - s.y, l = Math.hypot(dx, dy) || 1; s.vx += (dx / l * sp - s.vx) * 0.25; s.vy += (dy / l * sp - s.vy) * 0.25; }
      }
      s.x += s.vx * dt; s.y += s.vy * dt;
      if (tileAt(this.map.tiles, Math.floor(s.x / TILE), Math.floor(s.y / TILE)) === SOLID) { s.life = 0; if (s.kind === 'fire') this.explode(s); else this.emit({ t: 'fx', k: 'puff', x: s.x, y: s.y }); continue; }
      if (s.mine) {
        for (const m of this.mobs) {
          if (!this.active(m) || s.hit.includes(m.id) || Math.abs(m.b.x - s.x) > m.b.w / 2 + s.r || s.y < m.b.y - m.b.h - s.r || s.y > m.b.y + s.r) continue;
          s.hit.push(m.id);
          if (s.kind === 'fire') { this.explode(s); s.life = 0; break; }
          this.hitMob(m, s.mult, 20);
          if (!s.pierce) { s.life = 0; break; }
        }
        if (s.life <= 0 && s.kind === 'fire' && !s.hit.length) this.explode(s);
      } else if (!s.hit.length && Math.abs(me.x - s.x) < 6 + s.r && s.y > me.y - PHYS.bodyH - s.r && s.y < me.y + s.r - 2) {
        if (this.invul > 0) continue;
        s.hit.push(1);
        this.hurtPlayer(s.dmg < 0 ? -s.dmg * this.stats.hp : s.dmg, s.dmg < 0, s.lvl, s.acc);
        if (!s.pierce) s.life = 0;
      }
    }
    if (this.shots.length) this.shots = this.shots.filter(s => s.life > 0);
  }
  private explode(s: Shot) {
    this.emit({ t: 'fx', k: 'boom', x: s.x, y: s.y, r: 44 });
    for (const m of this.mobs) if (this.active(m) && Math.abs(m.b.x - s.x) < 44 + m.b.w / 2 && Math.abs(m.b.y - m.b.h / 2 - s.y) < 48) {
      this.hitMob(m, s.mult, 40);
      if (m.def.ai !== 'dummy') { m.burn = 3; m.burnDmg = Math.max(1, Math.round(this.stats.atk * 0.14)); }
    }
  }
  private tickHazards(dt: number) {
    for (const h of this.hazards) {
      h.t -= dt;
      if (h.t > 0 || h.done) continue;
      h.done = true;
      this.emit({ t: 'fx', k: h.kind, x: h.x, y: h.y, r: h.w / 2 });
      const me = this.me;
      if (Math.abs(me.x - h.x) < h.w / 2 + 3 && me.y > h.y - h.h && me.y - PHYS.bodyH < h.y + 2) this.hurtPlayer(h.pct ? this.stats.hp * h.pct : h.dmg, !!h.pct, h.lvl, 9999);
    }
    if (this.hazards.length) this.hazards = this.hazards.filter(h => h.t > -0.3);
  }

  // ---------- Thiên kiếp ----------
  startTrib(): string | null {
    const c = this.c;
    if (c.realm) return 'Ngươi đã qua cửa này rồi';
    if (!Q.progressAtLeast(c, 'q18+')) return 'Đài đá lạnh ngắt. Chưa tới lúc.';
    if (!C.isPerfect(c)) return 'Linh khí chưa viên mãn';
    if (c.tribWait > 0) return `Thiên kiếp chưa tụ lại, chờ ${Math.ceil(c.tribWait)} giây`;
    this.enter('do_kiep', 22, 21); c.hp = this.stats.hp; c.mp = this.stats.mp;
    this.trib = { t: 0, wave: 0, next: 0, over: 0, won: false };
    this.emit({ t: 'trib', k: 'start' });
    return null;
  }
  private bolt(x: number, delay = 0.85, w = 34, pct = 0.17) {
    x = Math.max(3 * TILE, Math.min(43 * TILE, x));
    this.hazards.push({ id: this.uid++, kind: 'bolt', x, y: 21 * TILE, w, h: 400, t: delay, dur: delay, pct, dmg: 0, lvl: 10, done: false });
  }
  private tickTrib(dt: number) {
    const T = this.trib!, me = this.me, r = this.rng;
    if (T.over > 0) { T.over -= dt; if (T.over <= 0) this.endTrib(); return; }
    T.t += dt; T.next -= dt;
    const wave = T.t < 2.5 ? 0 : T.t < 22 ? 1 : T.t < 26 ? 0 : T.t < 48 ? 2 : T.t < 52 ? 0 : 3;
    if (wave && wave !== T.wave) { this.emit({ t: 'trib', k: 'wave', wave }); T.next = 0.6; if (wave === 3) { const m = this.addMob('tam_ma', 4, 40, 21, me.x > 23 * TILE ? 10 : 34); m.aggro = true; } }
    T.wave = wave as Trib['wave'];
    if (!wave || T.next > 0) return;
    if (wave === 1) { this.bolt(me.x + r.range(-12, 12)); if (T.t > 11) this.bolt(me.x + r.pick([-1, 1]) * r.range(44, 80)); T.next = T.t > 11 ? 1.15 : 1.35; }
    else if (wave === 2) {
      const k = r.int(0, 2);
      if (k === 0) { const dir = r.pick([1, -1]); for (let i = 0; i < 13; i++) this.bolt((dir > 0 ? 3.5 + i * 3.1 : 42.5 - i * 3.1) * TILE, 0.7 + i * 0.13, 32); T.next = 2.9; } // sét quét ngang
      else if (k === 1) { const gap = r.int(1, 7); for (let i = 0; i < 9; i++) if (i !== gap && i !== gap + 1) this.bolt((4.5 + i * 4.6) * TILE, 1.25, 70); T.next = 2.3; } // chừa một khe an toàn
      else { for (let i = 0; i < 4; i++) this.later(i * 0.42, () => this.trib && this.trib.over <= 0 && this.bolt(this.me.x + this.me.vx * 0.35, 0.75)); T.next = 2.5; } // đuổi theo
    } else { this.bolt(me.x + r.range(-30, 30), 1, 34, 0.13); T.next = 2.6; }
  }
  private winTrib() { const T = this.trib; if (!T || T.over > 0) return; T.won = true; T.over = 3.2; this.hazards = []; this.invul = 5; this.emit({ t: 'trib', k: 'win' }); }
  private loseTrib() { const T = this.trib; if (!T || T.over > 0) return; T.over = 2.6; this.c.hp = 1; this.invul = 5; this.hazards = []; this.emit({ t: 'trib', k: 'lose' }); }
  private endTrib() {
    const T = this.trib!, c = this.c; this.trib = null;
    if (T.won) { C.breakthrough(c); this.refresh(); this.emit({ t: 'level', level: c.level }); this.quest({ t: 'tribulation' }); }
    else { c.exp = Math.round(c.exp * 0.9); c.tribWait = 45; c.hp = Math.round(this.stats.hp * 0.6); }
    this.enter('truc_lam', 107, 8);
  }

  // ---------- Tương tác ----------
  propState(p: Prop): 'off' | 'on' | 'done' {
    const c = this.c;
    if (p.secret) return c.secrets.includes(p.id) ? 'done' : 'on';
    if (p.kind === 'herb') return (this.herbs.get(p.id) ?? 0) > this.time ? 'done' : 'on';
    if (p.kind === 'board') return 'on';
    if (p.kind === 'altar') return Q.progressAtLeast(c, 'q18+') && !c.realm ? 'on' : 'off';
    if (p.quest) {
      const q = Q.currentQuest(c), o = Q.currentStep(c);
      if (q?.id === p.quest) return o?.type === 'use' && o.props.includes(p.id) ? (c.quest.used.includes(p.id) ? 'done' : 'on') : Q.progressAtLeast(c, p.quest + '+') && c.quest.state === 'ready' ? 'done' : 'off';
      return Q.progressAtLeast(c, p.quest) ? 'done' : 'off';
    }
    return 'off';
  }
  private touchProps() {
    for (const p of this.map.props) {
      if (p.kind !== 'bell' && p.kind !== 'ring') continue;
      if (Math.hypot(this.me.x - (p.x * TILE + 8), this.me.y - 13 - (p.y * TILE - 16)) < 34 && this.propState(p) === 'on') this.useProp(p);
    }
  }
  /** Thứ gần nhất có thể bấm E. */
  nearby(): { kind: 'npc'; npc: NpcId } | { kind: 'prop'; prop: Prop } | { kind: 'portal'; p: MapDef['portals'][number] } | null {
    const me = this.me; let best: ReturnType<Game['nearby']> = null, bd = 38;
    const at = (x: number, y: number, v: NonNullable<ReturnType<Game['nearby']>>) => { const d = Math.abs(me.x - x * TILE - 8) + Math.abs(me.y - y * TILE) * 0.8; if (d < bd) { bd = d; best = v; } };
    for (const n of Q.npcsOf(this.c, this.map)) at(n.x, n.y, { kind: 'npc', npc: n.id });
    for (const p of this.map.props) if (p.kind !== 'bell' && p.kind !== 'ring' && this.propState(p) === 'on') at(p.x, p.y, { kind: 'prop', prop: p });
    for (const p of this.map.portals) at(p.x, p.y, { kind: 'portal', p });
    return best;
  }
  interact() {
    const n = this.nearby(); if (!n || n.kind === 'portal') return;
    if (n.kind === 'npc') { this.emit({ t: 'talk', npc: n.npc }); } else this.useProp(n.prop);
  }
  private usePortal() {
    const n = this.nearby(); if (n?.kind !== 'portal') return;
    const lock = Q.portalLock(this.c, n.p);
    if (lock) { this.portalLockT = 1; return this.emit({ t: 'locked', text: lock }); }
    this.enter(n.p.to, n.p.tx, n.p.ty);
  }
  private useProp(p: Prop) {
    const c = this.c;
    if (p.kind === 'board') return this.emit({ t: 'board' });
    if (p.kind === 'altar') return this.emit({ t: 'altar' });
    if (p.secret) {
      const s = p.secret; c.secrets.push(p.id); c.gold += s.gold ?? 0; c.stones += s.stones ?? 0; c.hpPot = Math.min(C.POTION_CAP, c.hpPot + (s.pot ?? 0));
      if (s.item !== undefined) c.bag.push(rollItem(this.rng, c.nextUid++, this.rng.pick(['nhan', 'ngoc', 'phap_bao', 'mu'] as Slot[]), s.item, 2, c.cls));
      this.emit({ t: 'secret', prop: p }); this.giveExp(expNeed(c.level) * 0.12);
      return;
    }
    if (p.kind === 'herb') {
      this.herbs.set(p.id, this.time + 45); c.gold += 8;
      if (this.rng.chance(0.35)) c.hpPot = Math.min(C.POTION_CAP, c.hpPot + 1);
    }
    this.emit({ t: 'prop', prop: p }); this.quest({ t: 'use', prop: p.id });
  }

  // ---------- Lệnh từ giao diện ----------
  quest(ev: Q.QuestEvent) { for (const note of Q.advance(this.c, ev, this.rng)) this.emit({ t: 'note', note }); }
  talkTo(npc: NpcId) { return Q.talkTo(this.c, npc); }
  confirmTalk(npc: NpcId) {
    const r = Q.confirmTalk(this.c, npc, this.rng);
    if (r.talk.action === 'accept') this.emit({ t: 'accept', quest: r.talk.quest!.id });
    for (const note of r.notes) this.emit({ t: 'note', note });
    if (r.reward) {
      this.refresh(); this.emit({ t: 'reward', r: r.reward });
      if (r.reward.ups) this.emit({ t: 'level', level: this.c.level });
    }
    return r;
  }
  acceptBounty(b: Bounty) { this.c.bounty = { ...b, done: 0 }; }
  allocate(k: PotKey, n: number) { if (C.allocate(this.c, k, n)) { this.refresh(); this.quest({ t: 'check' }); return true; } return false; }
  learn(i: number) { if (C.learn(this.c, i)) { this.quest({ t: 'check' }); return true; } return false; }
  equip(uid: number) { const ok = C.equip(this.c, uid); if (ok) { this.refresh(); this.quest({ t: 'check' }); } return ok; }
  unequip(s: Slot) { const ok = C.unequip(this.c, s); if (ok) this.refresh(); return ok; }
  equipBest() { const n = C.equipBest(this.c); if (n) { this.refresh(); this.quest({ t: 'check' }); } return n; }
  enhance(uid: number) { const r = C.tryEnhance(this.c, uid, this.rng); if (typeof r !== 'string') { this.refresh(); this.quest({ t: 'check' }); } return r; }
}
