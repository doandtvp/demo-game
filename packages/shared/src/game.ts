import { ACTIVE, CLASSES, ClassDef, SkillDef } from './content/defs';
import { MAPS, MapDef, PRIVATE, Prop } from './content/maps';
import { Dungeon, DUNGEON_LIVES, DunView } from './dungeon';
import {
  computeStats, critRate, dodgeRate, elementMul, expNeed, expScale, reduction, rollItem, rollQuality, Stats, tierOf,
} from './formulas';
import * as C from './character';
import * as Q from './quests';
import { buildNav, NavGraph, nodeBelow, standable } from './nav';
import { DT, makeBody, makeMotion, Motion, moveBody, MoveInput, PHYS, EMPTY, SOLID, stepMotion, TILE, tileAt } from './physics';
import { Rng } from './rng';
import type { Bounty, Character, Item, MapId, MobId, NpcId, PotKey, Rank, Slot } from './types';
import { SLOTS } from './types';
import { Drop, Hazard, Mob, near, Shot, Trib, World } from './world';

export interface Input {
  move: number; moveY: number; jump: boolean; down: boolean; attack: boolean; dash: boolean; fly: boolean; interact: boolean;
  skill: number; cycle: boolean; pick: number; hpPot: boolean; mpPot: boolean;
  /** Phím đã được máy khách xử lý xong phần trợ giúp (tự áp sát, chọn mục tiêu): máy chủ làm đúng như vậy, không đoán lại. */
  raw?: boolean; face?: number;
}
export const noInput = (): Input => ({
  move: 0, moveY: 0, jump: false, down: false, attack: false, dash: false, fly: false, interact: false,
  skill: -1, cycle: false, pick: 0, hpPot: false, mpPot: false,
});

export type GameEvent =
  | { t: 'dmg'; x: number; y: number; n: number; crit: boolean; mine: boolean; el?: boolean; mob?: number }
  | { t: 'miss'; x: number; y: number; mine: boolean }
  | { t: 'heal'; n: number; mp?: boolean }
  | { t: 'motion'; m: 'jump' | 'airjump' | 'land' | 'dash' | 'drop' }
  | { t: 'swing'; combo: number } | { t: 'cast'; skill: number } | { t: 'fx'; k: string; x: number; y: number; r?: number }
  | { t: 'die'; mob: number; type: MobId; x: number; y: number; rank: Rank } | { t: 'spawnElite'; name: string } | { t: 'spawnLead'; mob: MobId; name: string; word: string }
  | { t: 'dun'; k: 'enter'; level: number } | { t: 'dun'; k: 'room'; n: number; name: string } | { t: 'dun'; k: 'wave' | 'open'; n: number } | { t: 'dun'; k: 'late' | 'out' } | { t: 'dun'; k: 'call'; name: string } | { t: 'dun'; k: 'clear'; time: number; exp: number; gold: number; stones: number; items: Item[] }
  | { t: 'exp'; n: number } | { t: 'level'; level: number } | { t: 'loot'; k: Drop['kind']; n: number; item?: Item }
  | { t: 'note'; note: Q.QuestNote } | { t: 'talk'; npc: NpcId } | { t: 'reward'; r: Q.TurnInResult } | { t: 'accept'; quest: string }
  | { t: 'board' } | { t: 'altar' } | { t: 'secret'; prop: Prop } | { t: 'prop'; prop: Prop; text?: string }
  | { t: 'bounty'; b: Bounty } | { t: 'map'; id: MapId; first: boolean } | { t: 'locked'; text: string } | { t: 'warn'; text: string }
  | { t: 'dead' } | { t: 'fall' } | { t: 'trib'; k: 'start' | 'wave' | 'win' | 'lose'; wave?: number } | { t: 'boss'; k: 'roar' | 'rage'; mob: MobId };

const navCache = new Map<string, NavGraph>();
export function navFor(id: MapId, doubleJump: boolean): NavGraph {
  const k = id + doubleJump; let g = navCache.get(k);
  if (!g) navCache.set(k, g = buildNav(MAPS[id].tiles, doubleJump));
  return g;
}

export const FLY_COST = 5, POT_CD = 8, TRAVEL_CD = 15;

/** Chỗ đứng đã lưu. Bản đồ đổi hình từ lần chơi trước thì hạ xuống mặt đất ngay bên dưới, không có đất thì về cổng vào. */
function foothold(c: Character): { map: MapId; x: number; y: number } {
  const m = MAPS[c.map], T = m.tiles; if (standable(T, c.x, c.y)) return { map: c.map, x: c.x, y: c.y };
  const n = c.x >= 0 && c.x < T.w && tileAt(T, c.x, c.y - 1) !== SOLID ? nodeBelow(T, c.x * TILE + 8, c.y * TILE) : null; return n === null ? { map: c.map, ...m.spawn } : { map: c.map, x: n % T.w, y: Math.floor(n / T.w) };
}

/** Nơi chứa người chơi khi chơi mạng: cung cấp khu dùng chung và lo việc chuyển bản đồ. */
export interface Host { world: World; go(id: MapId, tx: number, ty: number): void; /** Tìm hoặc mở lượt bí cảnh cho người này; mang theo cả tổ đội nếu có. */ dungeon(g: Game, level: number): World }
let pids = 1;

/** Một người chơi và thế giới quanh họ. Không biết gì về đồ họa: nhận phím bấm, trả sự kiện. */
export class Game {
  rng: Rng; world!: World; readonly pid = pids++; party = ''; /** Đang chờ chuyển sang khu khác. */ gone = false; me!: Motion; px = 0; py = 0; stats!: Stats; cls: ClassDef;
  drops: Drop[] = []; events: GameEvent[] = [];
  cds: number[] = Array(ACTIVE).fill(0); atkCd = 0; combo = 0; comboT = 0; castT = 0; invul = 0; hurtT = 0; potCd: [number, number] = [0, 0];
  shield = 0; shieldTick = 0; target = 0; time = 0; combat = 0; deadT = 0; herbs = new Map<string, number>(); travelCd = 0;
  trib: Trib | null = null; portalLockT = 0; safe = { x: 0, y: 0 }; slowT = 0; /** Chơi mạng: từ lúc quái ra tay tới lúc phím né có hiệu lực, người này chậm bao nhiêu giây. */ lag = 0; /** Số lần còn được ngã trong bí cảnh. */ lives = 0;
  /** Bước di chuyển vừa thực hiện, để máy khách phát lại khi đối chiếu với máy chủ. */
  protected lastMove: MoveInput | null = null; private dropId = 1; private raw = false; private timers: { at: number; f: () => void }[] = []; private regenT = 0;

  get map(): MapDef { return this.world.map; } get mobs(): Mob[] { return this.world.mobs; } get shots(): Shot[] { return this.world.shots; } get hazards(): Hazard[] { return this.world.hazards; }

  constructor(public c: Character, seed = Date.now() & 0x7fffffff, readonly host?: Host) {
    C.upgrade(c); this.rng = new Rng(seed); this.cls = CLASSES[c.cls];
    const back = PRIVATE[c.map] ?? foothold(c); this.refresh(); this.enter(back.map, back.x, back.y);
  }
  refresh() { this.stats = computeStats(this.c); }
  emit(e: GameEvent) { this.events.push(e); }
  drain(): GameEvent[] { const e = this.events; this.events = []; return e; }
  private later(d: number, f: () => void) { this.timers.push({ at: this.time + d, f }); }

  // ---------- Bản đồ ----------
  enter(id: MapId, tx: number, ty: number, into?: World) {
    const c = this.c, host = PRIVATE[id] ? undefined : this.host, old = this.world as World | undefined;
    if (host && host.world.map.id !== id) { this.gone = true; old?.leave(this); return host.go(id, tx, ty); }
    const flying = !!this.me?.flying && !!MAPS[id].allowFly, face = this.me?.face ?? 1, stay = (!!host && old === host.world) || (id === 'bi_canh' && old?.map.id === id && !into);
    this.me = makeMotion(tx * TILE + 8, ty * TILE); this.me.onGround = true; this.me.face = face; this.me.flying = flying;
    this.px = this.me.x; this.py = this.me.y; this.safe = { x: this.me.x, y: this.me.y };
    this.drops = []; this.timers = []; this.target = 0; this.portalLockT = 0.6;
    if (stay) return this.syncPos();
    if (old && old !== this.host?.world && !PRIVATE[old.map.id]) this.fallen.set(old.map.id, old.mobs.filter(m => m.state === 'dead' && (m.rank === 2 || m.def.boss)).map(m => ({ type: m.type, until: this.time + m.dead })));
    this.herbs.clear(); old?.leave(this);
    this.world = into ?? host?.world ?? this.makeWorld(MAPS[id]); this.world.join(this);
    if (!host && !into) { this.world.populate(); for (const f of this.fallen.get(id) ?? []) { const m = this.mobs.find(k => k.type === f.type && (k.rank === 2 || k.def.boss)); if (m && f.until > this.time) { m.state = 'dead'; m.dead = f.until - this.time; } } }
    const first = !c.seen.includes(id) && !PRIVATE[id];
    if (first) c.seen.push(id);
    c.map = id; this.syncPos();
    this.emit({ t: 'map', id, first });
  }
  /** Chơi một mình: thủ lĩnh và trùm vừa hạ thì ra vào bản đồ cũng không hiện lại sớm hơn. */
  private fallen = new Map<MapId, { type: MobId; until: number }[]>();
  protected makeWorld(m: MapDef) { return new World(m, this.rng); }
  private syncPos() { this.c.x = Math.floor(this.me.x / TILE); this.c.y = Math.round(this.me.y / TILE); }
  /** Độn thổ tới bản đồ đã từng đến. */
  travel(id: MapId): string | null {
    if (this.trib) return 'Đang độ kiếp';
    if (this.dun) return 'Đang trong bí cảnh, hãy ra bằng cổng';
    if (this.combat > 0) return 'Đang giao chiến, hãy lui ra trước';
    if (this.travelCd > 0) return `Linh khí chưa hồi, chờ ${Math.ceil(this.travelCd)} giây`;
    if (!this.c.seen.includes(id)) return 'Chưa từng đặt chân tới đây';
    const s = MAPS[id].spawn; this.me.flying = false; this.enter(id, s.x, s.y); this.travelCd = TRAVEL_CD;
    return null;
  }

  // ---------- Bí cảnh ----------
  /** null khi không ở trong bí cảnh. Máy khách chơi mạng nhận sẵn từ máy chủ. */
  get dun(): DunView | null { return this.world?.dun?.view(this.lives) ?? null; }
  /** Vào bí cảnh. Bước nhiệm vụ yêu cầu vào thì không tốn lượt trong ngày. */
  openDungeon(): string | null {
    const c = this.c; if (this.dun || this.trib) return 'Ngươi đang ở trong đó rồi';
    if (!Q.progressAtLeast(c, 'q27+')) return 'Kiếm Trủng chưa mở cho người ngoài';
    if (this.combat > 0) return 'Đang giao chiến, hãy lui ra trước';
    const free = Q.currentStep(c)?.type === 'dungeon'; if (!free && C.dungeonLeft(c) <= 0) return 'Hôm nay ngươi đã hết lượt. Sau nửa đêm trận pháp mới tụ lại';
    const level = Math.max(12, Math.min(20, c.level)); let w: World;
    if (this.host) w = this.host.dungeon(this, level); else { w = this.makeWorld(MAPS.bi_canh); w.dun = new Dungeon(w, level); }
    if (!free) C.useDungeonTurn(c); this.lives = DUNGEON_LIVES; const s = MAPS.bi_canh.rooms![Math.min(3, w.dun!.open)]; this.enter('bi_canh', s.at, s.y, w); this.invul = 2; this.emit({ t: 'dun', k: 'enter', level: w.dun!.level });
    return null;
  }
  leaveDungeon() { const b = PRIVATE.bi_canh!; if (!this.world.dun) return; if (this.deadT > 0 || this.c.hp <= 0) { this.deadT = 0; this.c.hp = Math.round(this.stats.hp * 0.5); } this.combat = 0; this.enter(b.map, b.x, b.y); this.emit({ t: 'dun', k: 'out' }); }
  /** Lý do cổng chưa qua được: do nhiệm vụ, hoặc do phòng bí cảnh chưa dọn xong. */
  gate(p: MapDef['portals'][number]): string | null { return p.room && (this.dun?.open ?? 0) < p.room ? p.locked! : Q.portalLock(this.c, p); }

  /** Boss chỉ hiện diện khi nhiệm vụ đã tới lúc. */
  active(m: Mob, evenDead = false): boolean {
    if (m.state === 'dead' && !evenDead) return false;
    if (!m.def.boss) return true;
    const s = this.map.mobs.find(k => k.mob === m.type);
    return !s?.quest || Q.progressAtLeast(this.c, s.quest + '+');
  }

  // ---------- Vòng lặp ----------
  tick(inp: Input) { this.step(inp); if (!this.host || this.world !== this.host.world) this.world.tick(DT); }
  /** Phần của riêng người chơi trong một nhịp. Khu dùng chung do máy chủ chạy riêng. */
  step(inp: Input) {
    if (this.gone) return;
    this.lastMove = null;
    const dt = DT, c = this.c, me = this.me;
    this.time += dt; c.playTime += dt;
    this.px = me.x; this.py = me.y;
    for (let k = 0; k < ACTIVE; k++) this.cds[k] = Math.max(0, this.cds[k] - dt);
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
    if (this.gone) return;
    if (this.world.replica) return;
    this.tickDrops(dt);
    if (this.trib) this.tickTrib(dt);
  }

  private tickPlayer(inp: Input, dt: number) {
    const c = this.c, me = this.me;
    this.raw = !!inp.raw;
    if (inp.raw) { this.target = inp.pick; if (inp.face) me.face = inp.face > 0 ? 1 : -1; } else inp = this.assist(inp);
    if (inp.fly) this.toggleFly();
    let move = inp.move;
    if (this.castT > 0 && me.onGround) move *= 0.25;
    if (this.slowT > 0) move *= 0.6;
    const wasDash = me.dashT > 0;
    const mi = this.lastMove = { move, moveY: inp.moveY, jump: inp.jump, down: inp.down, dash: inp.dash && !me.flying };
    const ev = stepMotion(this.map.tiles, me, mi, { doubleJump: c.doubleJump }, dt);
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
      if (calm && !this.trib) c.hp = Math.min(s.hp, c.hp + s.hp * (this.map.safe ? 0.12 : 0.028));
    }
    this.touchProps();
    if (inp.interact) this.interact();
    if (this.portalLockT <= 0 && inp.interact) this.usePortal();
  }

  /** Trợ giúp điều khiển: chọn mục tiêu, tự áp sát khi giữ nút đánh ngoài tầm, giống dòng game gốc. */
  assist(inp: Input): Input {
    const me = this.me; let move = inp.move, face = 0;
    if (inp.pick) this.target = inp.pick;
    if (inp.cycle) this.cycleTarget();
    this.autoTarget();
    const tg = this.targetMob();
    if (inp.attack && Math.abs(move) < 0.1 && tg && !me.flying) {
      const dx = tg.b.x - me.x, gap = Math.abs(dx) - tg.b.w / 2;
      const near = gap > this.cls.basic.range * 0.8 && gap < 210 && Math.abs(tg.b.y - me.y) < 40;
      if (near && (!me.onGround || this.footing(me.x + Math.sign(dx) * 9, me.y, tg.b.y - me.y))) move = Math.sign(dx);
      else if (this.atkCd <= 0) face = dx >= 0 ? 1 : -1;
    }
    if (face) me.face = face as 1 | -1;
    return { ...inp, move, face, pick: this.target };
  }

  /** Bước tới đây có chỗ đặt chân không. Mục tiêu ở thấp hơn thì được phép tụt xuống ngang tầm nó. */
  private footing(x: number, y: number, drop: number) { const c = Math.floor(x / TILE), r = Math.round(y / TILE); for (let k = 0; k <= Math.max(0, Math.round(drop / TILE)); k++) if (tileAt(this.map.tiles, c, r + k) !== EMPTY) return true; return false; }

  toggleFly() {
    const me = this.me;
    if (!this.c.canFly) return this.emit({ t: 'warn', text: 'Trúc Cơ mới có thể ngự kiếm' });
    if (me.flying) { me.flying = false; me.vy = 0; return; }
    if (!this.map.allowFly) return this.emit({ t: 'warn', text: 'Nơi này không ngự kiếm được, chỉ bay được ở Vân Hải Nhai' });
    if (this.c.mp < 10) return this.emit({ t: 'warn', text: 'Không đủ linh lực để ngự kiếm' });
    me.flying = true; me.vy = 0;
    this.quest({ t: 'fly' });
  }
  private drink(k: 0 | 1) {
    const c = this.c, key = k ? 'mpPot' : 'hpPot', max = k ? this.stats.mp : this.stats.hp, cur = k ? c.mp : c.hp;
    if (this.potCd[k] > 0 || cur >= max) return;
    if (this.world.replica) { if (c[key] > 0) this.potCd[k] = POT_CD; return; }
    if (c[key] <= 0) return this.emit({ t: 'warn', text: k ? 'Hết Tụ Khí Đan' : 'Hết Hồi Xuân Đan' });
    c[key]--; this.potCd[k] = POT_CD;
    const n = Math.round(max * (k ? 0.42 : 0.32) + 20);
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
    if (tg && !this.raw && near(tg.b, me, b.range + tg.b.w, 60)) me.face = tg.b.x >= me.x ? 1 : -1;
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
  private shoot(o: { kind: Shot['kind']; speed: number; life: number; r: number; mult: number; target: number; pierce?: boolean; dx?: number; dy?: number }) {
    const me = this.me;
    this.world.shots.push({
      id: this.world.nextId(), owner: this, kind: o.kind, x: me.x + me.face * (o.dx ?? 12), y: me.y - (o.dy ?? 15), vx: me.face * o.speed, vy: 0, life: o.life, r: o.r, mine: true, mult: o.mult,
      dmg: 0, lvl: 0, acc: 0, target: o.target, hit: [], pierce: !!o.pierce,
    });
  }
  skillMult(i: number): number { const d = this.cls.skills[i]; return d.mult + d.per * (Math.max(1, this.c.skills[i]) - 1); }
  private cast(i: number) {
    const c = this.c, d: SkillDef | undefined = this.cls.skills[i], me = this.me;
    if (!d || i >= ACTIVE || this.cds[i] > 0 || this.castT > 0) return;
    if (!c.skills[i]) return this.emit({ t: 'warn', text: c.level < d.level ? `${d.name} mở ở cấp ${d.level}` : `Chưa lĩnh ngộ ${d.name}` });
    if (c.mp < d.mp) return this.emit({ t: 'warn', text: 'Không đủ linh lực' });
    const tg = this.targetMob(), inRange = tg && near(tg.b, me, d.range + tg.b.w, 90) ? tg : undefined;
    if (['bang_phuoc', 'loi_tran', 'thien_hoa'].includes(d.id) && !inRange) return this.emit({ t: 'warn', text: 'Cần có mục tiêu trong tầm' });
    if (inRange && !this.raw) me.face = inRange.b.x >= me.x ? 1 : -1;
    c.mp -= d.mp; this.cds[i] = d.cd; this.castT = 0.28; this.combat = 4;
    this.emit({ t: 'cast', skill: i });
    const mult = this.skillMult(i);
    switch (d.id) {
      case 'kiem_khi': this.later(0.1, () => this.shoot({ kind: 'slash', speed: 300, life: d.range / 300, r: 15, mult, target: 0, pierce: true })); break;
      case 'hoa_cau': this.later(0.12, () => this.shoot({ kind: 'fire', speed: 260, life: 0.75, r: 8, mult, target: inRange?.id ?? 0 })); break;
      case 'ho_the': this.shield = 8; this.shieldTick = 0; break;
      case 'van_kiem':
        for (let k = 0; k < 5; k++) this.later(0.15 + k * 0.14, () => {
          this.world.emit({ t: 'fx', k: 'swords', x: me.x + me.face * 62, y: me.y, r: 60 });
          for (const m of this.front(d.range, 60)) this.hitMob(m, mult, 10);
        });
        break;
      case 'bang_phuoc': {
        const { x, y } = inRange!.b;
        this.later(0.18, () => {
          this.world.emit({ t: 'fx', k: 'ice', x, y, r: 62 });
          for (const m of this.around(x, y, 62)) { this.hitMob(m, mult, 0); this.bind(m, 2); m.slow = 4; }
        });
        break;
      }
      case 'loi_tran': {
        const id = inRange!.id; let { x, y } = inRange!.b;
        for (let k = 0; k < 5; k++) this.later(0.15 + k * 0.28, () => {
          const t = this.mobs.find(m => m.id === id && this.active(m)); if (t) { x = t.b.x; y = t.b.y; }
          const bx = x + this.rng.range(-20, 20);
          this.world.emit({ t: 'fx', k: 'thunder', x: bx, y, r: 46 });
          for (const m of this.around(x, y, 60)) this.hitMob(m, mult, 0);
        });
        break;
      }
      case 'truy_anh': {
        const hit = new Set<number>(); me.dashT = d.dash!; this.castT = d.dash! + 0.06; this.invul = Math.max(this.invul, d.dash! + 0.16);
        for (let k = 0; k <= 6; k++) this.later(k * d.dash! / 6, () => { for (const m of this.around(me.x, me.y, 24)) if (!hit.has(m.id)) { hit.add(m.id); this.hitMob(m, mult, 0); } });
        break;
      }
      case 'ngu_kiem':
        for (let k = 0; k < 6; k++) this.later(0.16 + k * 0.09, () => {
          const l = this.mobs.filter(m => this.active(m) && near(m.b, me, d.range, 130) && m.def.ai !== 'dummy').sort((a, b) => Math.abs(a.b.x - me.x) - Math.abs(b.b.x - me.x)), t = l.length ? l[k % Math.min(l.length, 3)] : this.targetMob();
          this.shoot({ kind: 'lance', speed: 340, life: 1, r: 7, mult, target: t?.id ?? 0, dx: -10 + (k % 3) * 9, dy: 30 + (k % 2) * 12 });
        });
        break;
      case 'kiem_vuc': {
        const x = me.x, y = me.y; this.world.emit({ t: 'fx', k: 'domain', x, y, r: d.range });
        for (let k = 1; k <= 10; k++) this.later(k * 0.6, () => {
          for (const m of this.around(x, y, d.range)) { this.hitMob(m, mult, 0); if (!m.def.boss) m.slow = Math.max(m.slow, 0.9); }
          if (this.deadT <= 0 && !this.world.replica && Math.abs(me.x - x) < d.range && Math.abs(me.y - y) < 70) { const n = Math.min(this.stats.hp - c.hp, Math.round(this.stats.hp * 0.014)); if (n > 0) { c.hp += n; if (k % 3 === 0) this.emit({ t: 'heal', n: n * 3 }); } }
        });
        break;
      }
      case 'long_quyen': {
        const x0 = me.x, y = me.y, f = me.face; this.world.emit({ t: 'fx', k: 'tornado', x: x0, y, r: f });
        for (let k = 0; k < 6; k++) this.later(0.2 + k * 0.25, () => {
          const cx = x0 + f * (26 + 130 * k / 5);
          for (const m of this.around(cx, y, 46)) { this.hitMob(m, mult, 0); if (!m.def.boss && m.rank < 2 && m.def.ai !== 'dummy' && m.state !== 'dead') { const nx = m.b.x + Math.max(-34, Math.min(34, cx + f * 14 - m.b.x)); if ((this.world.floorAt(nx, m.homeY) || m.def.ai === 'fly' || m.def.ai === 'bomb') && this.world.fits(m, nx, m.b.y)) { m.b.x = nx; if (m.state === 'wind') m.state = 'chase'; } } }
        });
        break;
      }
      case 'thuan_di': {
        const x = me.x, y = me.y; me.dashT = d.dash!; this.castT = d.dash!; this.invul = Math.max(this.invul, d.dash! + 0.25); this.world.emit({ t: 'fx', k: 'blink', x, y, r: me.face });
        this.later(0.24, () => { this.world.emit({ t: 'fx', k: 'field', x, y, r: 60 }); for (const m of this.around(x, y, 60)) { this.hitMob(m, mult, 0); this.bind(m, 1.4); } if (!this.world.replica) c.mp = Math.min(this.stats.mp, c.mp + this.stats.mp * 0.07); });
        break;
      }
      case 'thien_hoa': {
        const id = inRange!.id; let { x, y } = inRange!.b; y = this.world.groundY(x, y); this.world.emit({ t: 'fx', k: 'meteor', x, y, r: 88 });
        this.later(0.95, () => { this.world.emit({ t: 'fx', k: 'impact', x, y, r: 88 }); for (const m of this.around(x, y, 88)) { this.hitMob(m, m.id === id ? mult : mult * 0.8, 0); if (m.state !== 'dead') this.world.ignite(m, this, 5, 0.2); } });
      }
    }
  }
  /** Trói chân: trùm miễn nhiễm, thủ lĩnh và tâm ma vùng ra nhanh. */
  private bind(m: Mob, t: number) { if (m.def.boss) return; m.root = m.def.ai === 'shadow' || m.rank === 2 ? Math.min(0.7, t) : t; }
  private around(x: number, y: number, r: number) { return this.mobs.filter(m => this.active(m) && Math.abs(m.b.x - x) < r + m.b.w / 2 && Math.abs(m.b.y - y) < 60); }
  private tickShield(dt: number) {
    this.shieldTick -= dt;
    if (this.shieldTick > 0) return;
    this.shieldTick = 0.7;
    for (const m of this.around(this.me.x, this.me.y, 40)) if (m.def.ai !== 'dummy') this.hitMob(m, this.skillMult(1), 0);
  }

  hitMob(m: Mob, mult: number, knock: number) {
    if (!this.active(m) || this.world.replica) return;
    const s = this.stats, c = this.c, el = elementMul(c.root, m.def.el);
    this.combat = 4;
    if (m.type !== 'moc_nhan' && this.rng.chance(dodgeRate(m.st.eva, s.acc))) { this.emit({ t: 'miss', x: m.b.x, y: m.b.y - m.b.h, mine: true }); this.world.wake(m); return; }
    const crit = this.rng.chance(critRate(s.crit));
    const block = this.world.guarded(m, this.me.x); if (block) this.world.emit({ t: 'fx', k: 'guard', x: m.b.x + m.face * 12, y: m.b.y - m.b.h * 0.55, r: m.face });
    const n = Math.max(1, Math.round(s.atk * mult * (1 - reduction(m.st.def, c.level)) * el * (crit ? 1.5 : 1) * (block ? (m.rank === 2 ? 0.5 : 0.3) : 1) * this.rng.range(0.95, 1.05)));
    this.world.damageMob(m, n, crit, el > 1, this);
    if (m.state !== 'dead' && knock && !m.def.boss && !['dummy', 'shadow'].includes(m.def.ai) && !m.rank && !block && m.state !== 'act') {
      const nx = m.b.x + this.me.face * knock * 0.12;
      if (nx > m.x0 && nx < m.x1 && this.world.fits(m, nx, m.b.y)) m.b.x = nx;
    }
  }
  /** Phần của người chơi khi một con quái ngã: share là tỉ lệ exp, credit là có được tính tiến độ hay không. */
  onKill(m: Mob, share: number, credit: boolean) {
    const c = this.c;
    if (m.type !== 'moc_nhan' && credit) { c.kills++; if (m.rank === 2) c.leads++; }
    this.giveExp(m.st.exp * share * expScale(c.level, m.lvl));
    if (!credit) return;
    this.quest({ t: 'kill', mob: m.type, rank: m.rank });
    const b = c.bounty;
    if (b && b.mob === m.type && (!b.lead || m.rank === 2) && ++b.done >= b.n) {
      c.bounty = null; c.bounties++; c.gold += b.gold; c.stones += b.stones;
      this.emit({ t: 'bounty', b }); this.giveExp(b.exp);
    }
  }
  giveExp(n: number) {
    n = Math.round(n); if (n <= 0) return;
    const ups = C.gainExp(this.c, n);
    this.emit({ t: 'exp', n });
    if (ups) { this.refresh(); this.emit({ t: 'level', level: this.c.level }); }
    this.quest({ t: 'check' });
  }
  loot(m: Mob) {
    const r = this.rng, l = m.lvl, boss = !!m.def.boss, k2 = m.rank, big = boss || k2 > 0;
    const drop = (kind: Drop['kind'], n: number, item?: Item) => {
      const b = makeBody(m.b.x, m.b.y - 8, 6, 6); b.vx = r.range(-70, 70); b.vy = r.range(-220, -140);
      this.drops.push({ id: this.dropId++, kind, n, item, b, t: 0 });
    };
    if (big || r.chance(0.7)) drop('gold', Math.round((4 + 3.2 * l) * r.range(0.8, 1.3) * (boss ? 15 : [1, 5, 10][k2])));
    if (big || r.chance(0.11)) drop('stone', boss ? 10 + Math.floor(l / 5) : [1, 3 + Math.floor(l / 4), 6 + Math.floor(l / 3)][k2]);
    if (r.chance(k2 ? 0.6 : 0.06)) drop('hp', k2 === 2 ? 3 : 1);
    if (r.chance(k2 ? 0.5 : 0.045)) drop('mp', k2 === 2 ? 3 : 1);
    const tier = m.type === 'lang_vuong' ? 2 : tierOf(m.def.boss || m.rank < 2 ? l : m.def.level);
    for (let k = 0; k < (boss ? 3 : k2 === 2 ? 2 : 1); k++) if (big || r.chance(0.08)) drop('item', 1, rollItem(r, this.c.nextUid++, r.pick(SLOTS), tier, rollQuality(r, k2, boss), this.c.cls));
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
          else if (d.kind === 'hp') c.hpPot = Math.min(C.POTION_CAP, c.hpPot + d.n); else if (d.kind === 'mp') c.mpPot = Math.min(C.POTION_CAP, c.mpPot + d.n);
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
    if (this.deadT > 0 || this.invul > 0 || this.world.replica) return false;
    const c = this.c, s = this.stats, me = this.me;
    if (!raw) {
      if (this.rng.chance(dodgeRate(s.eva, acc))) { this.emit({ t: 'miss', x: me.x, y: me.y - 30, mine: false }); this.invul = 0.3; return false; }
      n *= (1 - reduction(s.def * (this.shield > 0 ? 1.6 : 1), lvl)) * this.rng.range(0.92, 1.08);
    }
    n = Math.max(1, Math.round(n));
    c.hp -= n; this.hurtT = 0.25; this.invul = Math.max(this.invul, 0.45); this.combat = 4;
    this.emit({ t: 'dmg', x: me.x, y: me.y - 30, n, crit: false, mine: false });
    if (from && this.shield > 0) this.world.damageMob(from, Math.max(1, Math.round(n * 0.4)), false, false, this);
    if (c.hp <= 0) {
      c.hp = 0; this.me.flying = false; this.me.vx = 0;
      if (this.trib) { this.loseTrib(); return true; }
      this.deadT = 3; c.deaths++; this.emit({ t: 'dead' });
    }
    return true;
  }
  protected revive() {
    const c = this.c, A = this.map.arena, D = this.world.dun;
    if (D) { // ngã trong bí cảnh: đứng dậy ở cửa phòng, hết lượt thì bị trận pháp đẩy ra
      if (--this.lives <= 0) return this.leaveDungeon(); const R = MAPS.bi_canh.rooms![Math.max(0, Math.min(3, D.room))]; c.hp = Math.round(this.stats.hp * 0.8); c.mp = Math.max(c.mp, this.stats.mp * 0.6); this.deadT = 0; this.combat = 0; this.enter('bi_canh', R.at, R.y); this.invul = 2.5; return;
    }
    // ngã ở hang boss thì tỉnh lại ngay trước cửa hang, không phải chạy lại từ đầu
    const s = A && this.me.x > A.x0 * TILE ? { x: A.x0 - 8, y: A.y } : this.map.spawn;
    if (!C.atBarrier(c)) c.exp = Math.max(0, Math.round(c.exp - expNeed(c.level) * 0.02));
    c.hp = Math.round(this.stats.hp * 0.7); c.mp = Math.max(c.mp, this.stats.mp * 0.5);
    this.deadT = 0; this.combat = 0; this.enter(this.map.id, s.x, s.y); this.invul = 2;
  }

  /** Rời game giữa chừng: chốt thiên kiếp và trọng thương ngay, để thoát ra không né được hình phạt. */
  settle() { if (this.trib) { if (!this.trib.won && this.trib.over <= 0) this.loseTrib(); this.endTrib(); } if (this.deadT > 0) this.revive(); if (this.world.dun) this.leaveDungeon(); if (!this.gone) this.syncPos(); }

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
    delay += this.lag;
    x = Math.max(3 * TILE, Math.min(43 * TILE, x));
    this.world.hazards.push({ id: this.world.nextId(), kind: 'bolt', x, y: 21 * TILE, w, h: 400, t: delay, dur: delay, pct, dmg: 0, lvl: 10, done: false });
  }
  private tickTrib(dt: number) {
    const T = this.trib!, me = this.me, r = this.rng;
    if (T.over > 0) { T.over -= dt; if (T.over <= 0) this.endTrib(); return; }
    T.t += dt; T.next -= dt;
    const wave = T.t < 2.5 ? 0 : T.t < 22 ? 1 : T.t < 26 ? 0 : T.t < 48 ? 2 : T.t < 52 ? 0 : 3;
    if (wave && wave !== T.wave) { this.emit({ t: 'trib', k: 'wave', wave }); T.next = 0.6; if (wave === 3) { const m = this.world.addMob('tam_ma', 4, 40, 21, { at: me.x > 23 * TILE ? 10 : 34, owner: this }); m.aggro = true; } }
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
  winTrib() { const T = this.trib; if (!T || T.over > 0) return; T.won = true; T.over = 3.2; this.world.hazards = []; this.invul = 5; this.emit({ t: 'trib', k: 'win' }); }
  private loseTrib() { const T = this.trib; if (!T || T.over > 0) return; T.over = 2.6; this.c.hp = 1; this.invul = 5; this.world.hazards = []; this.emit({ t: 'trib', k: 'lose' }); }
  private endTrib() {
    const T = this.trib!, c = this.c; this.trib = null;
    if (T.won) { C.breakthrough(c); this.refresh(); this.emit({ t: 'level', level: c.level }); this.quest({ t: 'tribulation' }); }
    else { c.exp = Math.round(c.exp * 0.9); c.tribWait = 45; c.hp = Math.round(this.stats.hp * 0.6); }
    const b = PRIVATE.do_kiep!; this.enter(b.map, b.x - 1, b.y);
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
    if (this.world.replica) return;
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
    if (this.world.replica) return;
    const n = this.nearby(); if (!n || n.kind === 'portal') return;
    if (n.kind === 'npc') { this.emit({ t: 'talk', npc: n.npc }); } else this.useProp(n.prop);
  }
  private usePortal() {
    if (this.world.replica) return;
    const n = this.nearby(); if (n?.kind !== 'portal') return;
    const lock = this.gate(n.p);
    if (lock) { this.portalLockT = 1; return this.emit({ t: 'locked', text: lock }); }
    if (this.world.dun && n.p.to !== 'bi_canh') return this.leaveDungeon();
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
  quest(ev: Q.QuestEvent) { if (this.world.replica) return; for (const note of Q.advance(this.c, ev, this.rng)) this.emit({ t: 'note', note }); }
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
