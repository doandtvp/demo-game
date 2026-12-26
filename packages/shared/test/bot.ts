import { AutoPilot, guideOf, waypoint } from '../src/autopilot';
import { chooseSkill, Hunter } from '../src/autofarm';
import { bountyOffers, buyPotion, CLASSES, ClassId, createCharacter, currentStep, findItem, findNpc, forgeNpc, Game, guide, Input, isPerfect, MapId, noInput, QUESTS, Rng, enhanceCost, SLOTS, MAPS, TILE } from '../src';

export interface Row { quest: string; level: number; at: number; deaths: number; kills: number }
/** Bot chơi như một người mới biết nghe lời: đi theo chỉ dẫn, dùng thuốc, né vùng đỏ. */
export class Bot {
  g: Game; ap = new AutoPilot(); private hunter = new Hunter(); rows: Row[] = []; log: string[] = []; tribs = 0; bountyDone = 0; runs = 0; clears = 0; private stuckT = 0; private lastProg = '';
  constructor(cls: ClassId, seed: number) { this.g = new Game(createCharacter('Bot', cls, 'hoa', new Rng(seed)), seed); }
  get done() { return this.g.c.quest.i >= QUESTS.length; }
  run(maxSec: number, until?: () => boolean): boolean {
    for (let i = 0; i < maxSec * 60; i++) {
      this.g.tick(this.think(i)); this.events();
      if (this.done || until?.()) { this.events(); return true; }
      const c = this.g.c, k = `${c.quest.i}${c.quest.state}${c.quest.step}${c.quest.count}${c.level}${c.exp}`;
      if (k !== this.lastProg) { this.lastProg = k; this.stuckT = 0; } else if (++this.stuckT > 60 * 200) {
        this.log.push(`KẸT ở ${QUESTS[c.quest.i]?.id} ${c.quest.state} bước ${c.quest.step}, ${c.map} (${c.x},${c.y}), hp ${c.hp | 0}/${this.g.stats.hp}, guide ${JSON.stringify(guide(c)).slice(0, 200)}`);
        return false;
      }
    }
    this.log.push('hết giờ'); return false;
  }
  protected events() {
    const g = this.g, c = g.c;
    for (const e of g.drain()) {
      if (e.t === 'talk' && e.npc === 'lam_tich' && currentStep(c)?.type === 'dungeon') { const at = findNpc(c, 'to_linh'); if (c.hpPot < 6 && c.gold > 500 && at && g.combat <= 0 && g.travelCd <= 0) { g.travel(at.map); continue; } // cạn đan thì về mua đã, đừng vào tay không
        if (!g.openDungeon()) this.runs++; continue; }
      if (e.t === 'dun' && e.k === 'clear') this.clears++;
      if (e.t === 'talk') for (let k = 0; k < 4; k++) if (!g.confirmTalk(e.npc).talk.action) break;
      if (e.t === 'reward') this.rows.push({ quest: e.r.quest.id, level: c.level, at: c.playTime, deaths: c.deaths, kills: c.kills });
      if (e.t === 'board' && !c.bounty) g.acceptBounty(bountyOffers(c, c.bounties)[0]);
      if (e.t === 'altar') g.startTrib();
      if (e.t === 'trib' && e.k === 'start') this.tribs++;
      if (e.t === 'bounty') this.bountyDone++;
      if (e.t === 'level') this.build();
    }
  }
  protected build() {
    const g = this.g, c = g.c, main = CLASSES[c.cls].main;
    g.allocate(main, Math.round(c.free * 0.5)); g.allocate('the', Math.round(c.free * 0.7)); g.allocate('than', c.free);
    const o = currentStep(c); if (o?.type === 'learn') g.learn(o.skill); const next = [3, 5].some(i => c.level < g.cls.skills[i].level && c.level >= g.cls.skills[i].level - 1); if (next) return; // để dành điểm cho chiêu sắp mở
    for (const i of [5, 2, 3, 0, 4, 6, 7, 1]) while (g.learn(i));
  }
  protected tidy() {
    const c = this.g.c; this.g.equipBest();
    for (const it of [...c.bag]) if (c.equip[it.slot] && it.quality < 2 && c.bag.length > 6) { const m = findItem(c, it.uid); if (m) { c.bag.splice(c.bag.indexOf(m), 1); c.stones += 1 + m.tier + m.quality * 2; } }
  }
  /** Đi ngang Tô Linh thì mua đan; cạn đan mà còn tiền thì độn thổ về mua, như người chơi thật. */
  protected shop() {
    const g = this.g, c = g.c, at = findNpc(c, 'to_linh'); if (!at || g.dun || g.trib) return;
    if (g.map.id === at.map) { buyPotion(c, 'hpPot', Math.min(15 - c.hpPot, Math.floor(c.gold * 0.6 / 25))); buyPotion(c, 'mpPot', Math.min(10 - c.mpPot, Math.floor(c.gold * 0.3 / 20))); }
    if (c.quest.i > 7 && g.map.id === findNpc(c, forgeNpc(c))?.map) for (const s of SLOTS) for (let it = c.equip[s], n = 0; it && it.plus < 4 && n < 12 && c.gold > 500; n++) if (typeof g.enhance(it.uid) === 'string') break; // rảnh tay thì cường hóa cả bộ lên +4
    if (g.map.id === at.map) return;
    if (c.hpPot === 0 && c.gold > 260 && g.combat <= 0 && g.travelCd <= 0 && c.quest.i > 4) g.travel(at.map);
  }
  /** Đứng cạnh thợ rèn rồi mới cường hóa, đúng luật chơi mạng. */
  private smith(inp: Input, uid: number): Input { const n = findNpc(this.g.c, forgeNpc(this.g.c))!, s = this.ap.step(this.g, n.x, n.y); if (s) return s; this.forge(uid); return inp; }
  protected tele(map: MapId) { this.g.travel(map); }
  protected forge(uid: number) { this.g.enhance(uid); }
  /** Ép bot chỉ săn đúng một con, dùng cho công cụ đo thủ lĩnh. */
  only: { mob: string; rank: number } | null = null;
  protected think(i: number): Input {
    const g = this.g, c = g.c, me = g.me, inp = noInput();
    if (g.deadT > 0) { this.hunter = new Hunter(); return inp; }
    if (i % 120 === 0) {
      this.shop();
      this.tidy(); if (c.free || c.skillPts) this.build();
    }
    if (c.hp < g.stats.hp * 0.5) inp.hpPot = true;
    if (c.mp < g.stats.mp * 0.3) inp.mpPot = true;
    if (g.trib) return this.trib(inp);
    // né đòn boss
    const slam = g.hazards.find(h => h.kind !== 'bolt' && !h.done && h.t < 1 && Math.abs(h.x - me.x) < h.w / 2 + 12 && Math.abs(h.y - me.y) < 60);
    if (slam) { inp.move = this.escape(slam); const A = g.map.arena; if (A && me.x > A.x1 * TILE) inp.move = -1; if (A && me.x > (A.x0 - 1) * TILE && me.x < (A.x0 + 1) * TILE) inp.move = 1; if (slam.t < 0.3 && i % 3 === 0) inp.dash = true; return inp; }
    if (g.shots.some(s => (s.kind === 'gust' || s.kind === 'moon') && Math.abs(s.x - me.x) < 50 && Math.sign(s.vx) === Math.sign(me.x - s.x))) inp.jump = me.onGround;

    const gd = guideOf(g), den = g.map.arena; if (den && !g.dun && gd.act === 'kill' && gd.map === g.map.id && c.hp < g.stats.hp * 0.92 && g.combat <= 0 && me.onGround && Math.abs(me.x / TILE - den.x0) < 12 && !g.mobs.some(m => m.aggro && g.active(m) && Math.abs(m.b.x - me.x) < 200)) return inp; // đứng trước cửa sân trùm thì dưỡng sức cho đầy đã
    if (g.dun && gd.act === 'kill') return this.hunt(inp, { all: true }); if (this.only) return this.hunt(inp, { mob: this.only.mob, lead: this.only.rank === 2 });
    if (gd.act === 'ui' && gd.ui === 'forge') {
      const w = c.equip.vu_khi!, cost = enhanceCost(w);
      if (c.stones >= cost.stones && c.gold >= cost.gold) { if (g.map.id === gd.map) { return this.smith(inp, w.uid); } }
      else if (g.map.safe) { const w2 = g.map.portals.at(-1)!; return this.goto(inp, w2.x, w2.y, true); } else return this.hunt(inp, {});
    }
    if (gd.act === 'grind' && !c.bounty && i % 7 === 0) {
      const b = g.map.props.find(p => p.kind === 'board')!;
      if (b && g.map.id === gd.map) return this.goto(inp, b.x, b.y, true);
    }
    if (gd.act === 'grind' && !c.bounty) { const b = g.map.props.find(p => p.kind === 'board'); if (b && g.map.id === gd.map) return this.goto(inp, b.x, b.y, true); }
    if ((gd.act === 'kill' || gd.act === 'grind') && g.map.id === gd.map) return this.hunt(inp, { mob: gd.mob, lead: gd.lead });
    // đang bị bám thì đánh trả nếu ở gần
    const t = g.targetMob();
    if (t?.aggro && Math.abs(t.b.x - me.x) < 60 && Math.abs(t.b.y - me.y) < 40 && !me.flying) { inp.attack = true; this.skills(inp, t.b.x); return inp; }
    if (gd.map && gd.map !== g.map.id && g.map.safe && g.combat <= 0 && g.travelCd <= 0 && c.seen.includes(gd.map) && c.hpPot > 5) { this.tele(gd.map); return inp; } // mua đan xong thì độn thổ quay lại chỗ đang làm dở
    const w = waypoint(g, gd); if (!w) return inp;
    if (w.prop?.kind === 'bell') return this.goto(inp, w.prop.x, w.prop.y, false);
    if (gd.act === 'use' && c.quest.i === 18 && !me.flying && g.map.id === 'van_hai') { inp.fly = c.mp > 40 && me.onGround; return inp; }
    return this.goto(inp, w.x, w.y, true);
  }
  private goto(inp: Input, x: number, y: number, use: boolean): Input {
    const s = this.ap.step(this.g, x, y);
    if (!s) { inp.interact = use; if (this.g.me.flying && use) inp.fly = this.g.nearby() !== null; return inp; }
    return { ...s, hpPot: inp.hpPot, mpPot: inp.mpPot, jump: s.jump || (inp.jump && !this.g.me.flying) };
  }
  private skills(inp: Input, tx: number) {
    const g = this.g;
    const t = g.mobs.find(m => m.b.x === tx && g.active(m)); if (t) inp.skill = chooseSkill(g, t);
  }
  /** Hướng ra khỏi vùng đỏ gần nhất, có tính cả những vùng đỏ bên cạnh. */
  private escape(h: { x: number; w: number; y: number; t: number }): number {
    const g = this.g, me = g.me, run = Math.sign(me.vx); if (Math.abs(me.vx) > 60 && ((h.x - me.x) * run + h.w / 2 + 10) / 118 < h.t) return run; // đang chạy mà kịp ra thì cứ chạy tiếp
    const bad = (x: number) => g.hazards.some(z => !z.done && z.t < 1 && Math.abs(z.x - x) < z.w / 2 + 12 && Math.abs(z.y - me.y) < 60); for (let k = 1; k < 40; k++) for (const s of [1, -1]) if (!bad(me.x + s * k * 6)) return s; return me.x >= h.x ? 1 : -1;
  }
  private hunt(inp: Input, o: { mob?: string; map?: string; lead?: boolean; all?: boolean }): Input {
    const g = this.g, me = g.me;
    const l = g.mobs.filter(m => g.active(m) && (o.all ? true : o.lead ? (m.rank === 2 && m.type === o.mob) || (m.aggro && Math.abs(m.b.x - me.x) < 60) : m.rank < 2 && (o.mob ? m.type === o.mob || m.aggro : m.type !== 'moc_nhan')));
    if (!l.length) {
      const w = waypoint(g); return w ? this.goto(inp, w.x, w.y, false) : inp;
    }
    this.hunter.t += 1 / 60; const t = this.hunter.aim(g, l); if (t) return this.hunter.fight(g, t, inp); const w = waypoint(g); return w ? this.goto(inp, w.x, w.y, false) : inp;
  }
  private trib(inp: Input): Input {
    const g = this.g, me = g.me, hz = g.hazards.filter(h => !h.done && h.t < 0.9);
    const bad = (x: number) => hz.some(h => Math.abs(h.x - x) < h.w / 2 + 9);
    if (bad(me.x)) {
      for (let k = 1; k < 30; k++) for (const s of [1, -1]) { const x = me.x + s * k * 6; if (x > 40 && x < 43 * TILE && !bad(x)) { inp.move = s; const u = Math.min(...hz.map(h => h.t)); if (u < 0.25 && k > 3) inp.dash = true; return inp; } }
    }
    const t = g.targetMob();
    if (t && !bad(me.x + Math.sign(t.b.x - me.x) * 10)) { inp.attack = true; this.skills(inp, t.b.x); }
    if (g.shots.some(s => !s.mine && Math.abs(s.x - me.x) < 40)) inp.jump = me.onGround;
    return inp;
  }
}
export { isPerfect, MAPS };
