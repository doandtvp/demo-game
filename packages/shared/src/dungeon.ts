import { gainExp } from './character';
import { expNeed, rollItem, rollQuality, tierOf } from './formulas';
import type { Game } from './game';
import { TILE } from './physics';
import type { Item, Slot } from './types';
import type { World } from './world';

export const DUNGEON_TIME = 15 * 60, DUNGEON_LIVES = 3;
/** Trạng thái bí cảnh mà giao diện cần: open là số phòng đã dọn xong. */
export interface DunView { level: number; open: number; room: number; wave: number; waves: number; left: number; lives: number; mobs: number; over: 0 | 1 | 2 }

/** Một lượt bí cảnh: gắn vào một World riêng, một người hay cả tổ đội cùng chung. */
export class Dungeon {
  open = 0; room = -1; wave = -1; left = DUNGEON_TIME; /** 1 thắng, 2 hết giờ. */ over: 0 | 1 | 2 = 0; private wait = 1.2; private outT = 0;
  constructor(readonly w: World, readonly level: number, readonly party = '') {}
  get rooms() { return this.w.map.rooms!; }
  get mobs() { return this.w.mobs.filter(m => m.state !== 'dead').length; }
  view(lives: number): DunView { return { level: this.level, open: this.open, room: Math.max(0, this.room), wave: Math.max(0, this.wave), waves: this.rooms[Math.max(0, this.room)].waves.length, left: this.left, lives, mobs: this.mobs, over: this.over }; }
  /** Đi đông thì quái trâu hơn, nhưng chia ra mỗi người vẫn nhẹ hơn đi một mình. */
  private get scale() { return 1 + 0.65 * (Math.max(1, this.w.players.length) - 1); }

  tick(dt: number) {
    const w = this.w; if (!w.players.length) return;
    if (this.over) { if (this.over === 2 && (this.outT -= dt) <= 0) for (const p of [...w.players]) p.leaveDungeon(); return; }
    if ((this.left -= dt) <= 0) { this.left = 0; this.over = 2; this.outT = 4; w.hazards = []; w.emit({ t: 'dun', k: 'late' }); return; }
    if (this.room < this.open) { // phòng kế bắt đầu khi có người bước vào
      const R = this.rooms[this.open]; if (!R || !w.players.some(p => p.deadT <= 0 && p.me.x > (R.at - 3) * TILE && p.me.x < (R.x1 + 12) * TILE)) return;
      this.room = this.open; this.wave = -1; this.wait = 1.4; w.emit({ t: 'dun', k: 'room', n: this.room, name: R.name }); return;
    }
    if (this.mobs) return;
    if ((this.wait -= dt) > 0) return;
    const R = this.rooms[this.room]; this.wave++; this.wait = 1.1;
    if (this.wave < R.waves.length) return this.spawn();
    this.open = this.room + 1; w.hazards = []; w.shots = w.shots.filter(s => s.owner);
    if (this.open >= this.rooms.length) { this.over = 1; for (const p of [...w.players]) this.pay(p); } else w.emit({ t: 'dun', k: 'open', n: this.open });
  }
  private spawn() {
    const w = this.w, R = this.rooms[this.room]; if (this.wave) w.emit({ t: 'dun', k: 'wave', n: this.wave });
    for (const g of R.waves[this.wave]) for (let i = 0; i < g.n; i++) { const m = w.addMob(g.mob, R.x0, R.x1, R.y, { rank: g.rank ?? 0, level: this.level, scale: this.scale * (g.rank === 2 ? 1.15 : 1.55), once: true, ...(g.n > 1 ? { at: R.x0 + (R.x1 - R.x0) * (i + 0.5) / g.n + w.rng.range(-1, 1) } : {}) }); m.leash = false; if (!m.def.boss) m.aggro = true; }
  }
  /** Phần thưởng cuối, mỗi người một phần riêng, không ai phải giành. */
  private pay(p: Game) {
    const c = p.c, r = p.rng, exp = Math.round(expNeed(Math.min(c.level, this.level)) * 0.16), gold = 260 + 70 * this.level, stones = 10 + Math.floor(this.level / 2), items: Item[] = [];
    c.gold += gold; c.stones += stones; c.clears++; const tier = tierOf(Math.min(c.level, this.level));
    for (let k = 0; k < 2; k++) items.push(rollItem(r, c.nextUid++, r.pick(['vu_khi', 'mu', 'ao', 'quan', 'giay', 'nhan', 'ngoc', 'phap_bao'] as Slot[]), tier, Math.max(k ? 1 : 2, rollQuality(r, 2, true)), c.cls));
    c.bag.push(...items); const ups = gainExp(c, exp); p.refresh();
    p.emit({ t: 'dun', k: 'clear', time: Math.round(DUNGEON_TIME - this.left), exp, gold, stones, items }); p.emit({ t: 'exp', n: exp }); if (ups) p.emit({ t: 'level', level: c.level }); p.quest({ t: 'dungeon' });
  }
}
