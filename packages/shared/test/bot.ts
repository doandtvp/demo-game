import { AutoPilot, waypoint } from '../src/autopilot';
import { bountyOffers, CLASSES, ClassId, createCharacter, findItem, findNpc, Game, guide, Input, isPerfect, noInput, QUESTS, Rng, enhanceCost, MAPS, TILE } from '../src';

export interface Row { quest: string; level: number; at: number; deaths: number; kills: number }
/** Bot chơi như một người mới biết nghe lời: đi theo chỉ dẫn, dùng thuốc, né vùng đỏ. */
export class Bot {
  g: Game; ap = new AutoPilot(); rows: Row[] = []; log: string[] = []; tribs = 0; bountyDone = 0; private stuckT = 0; private lastProg = '';
  constructor(cls: ClassId, seed: number) { this.g = new Game(createCharacter('Bot', cls, 'hoa', new Rng(seed)), seed); }
  get done() { return this.g.c.quest.i >= QUESTS.length; }
  run(maxSec: number, until?: () => boolean): boolean {
    for (let i = 0; i < maxSec * 60; i++) {
      this.g.tick(this.think(i)); this.events();
      if (this.done || until?.()) { this.events(); return true; }
      const c = this.g.c, k = `${c.quest.i}${c.quest.state}${c.quest.step}${c.quest.count}${c.level}${c.exp}`;
      if (k !== this.lastProg) { this.lastProg = k; this.stuckT = 0; } else if (++this.stuckT > 60 * 150) {
        this.log.push(`KẸT ở ${QUESTS[c.quest.i]?.id} ${c.quest.state} bước ${c.quest.step}, ${c.map} (${c.x},${c.y}), hp ${c.hp | 0}/${this.g.stats.hp}, guide ${JSON.stringify(guide(c)).slice(0, 200)}`);
        return false;
      }
    }
    this.log.push('hết giờ'); return false;
  }
  protected events() {
    const g = this.g, c = g.c;
    for (const e of g.drain()) {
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
    for (const i of [2, 1, 0]) while (g.learn(i));
  }
  protected tidy() {
    const c = this.g.c; this.g.equipBest();
    for (const it of [...c.bag]) if (c.equip[it.slot] && it.quality < 2 && c.bag.length > 6) { const m = findItem(c, it.uid); if (m) { c.bag.splice(c.bag.indexOf(m), 1); c.stones += 1 + m.tier + m.quality * 2; } }
  }
  /** Đứng cạnh thợ rèn rồi mới cường hóa, đúng luật chơi mạng. */
  private smith(inp: Input, uid: number): Input { const n = findNpc(this.g.c, 'dai_nguu')!, s = this.ap.step(this.g, n.x, n.y); if (s) return s; this.forge(uid); return inp; }
  protected forge(uid: number) { this.g.enhance(uid); }
  protected think(i: number): Input {
    const g = this.g, c = g.c, me = g.me, inp = noInput();
    if (g.deadT > 0) return inp;
    if (i % 120 === 0) {
      this.tidy(); if (c.free || c.skillPts) this.build();
    }
    if (c.hp < g.stats.hp * 0.5) inp.hpPot = true;
    if (c.mp < g.stats.mp * 0.3) inp.mpPot = true;
    if (g.trib) return this.trib(inp);
    // né đòn boss
    const slam = g.hazards.find(h => h.kind === 'slam' && !h.done && Math.abs(h.x - me.x) < h.w / 2 + 14);
    if (slam) { inp.move = me.x >= slam.x ? 1 : -1; const A = g.map.arena!; if (me.x > A.x1 * TILE) inp.move = -1; if (me.x < (A.x0 + 1) * TILE) inp.move = 1; if (slam.t < 0.3 && i % 3 === 0) inp.dash = true; return inp; }
    if (g.shots.some(s => s.kind === 'gust' && Math.abs(s.x - me.x) < 46 && Math.sign(s.vx) === Math.sign(me.x - s.x))) inp.jump = me.onGround;

    const gd = guide(c);
    if (gd.act === 'ui' && gd.ui === 'forge') {
      const w = c.equip.vu_khi!, cost = enhanceCost(w);
      if (c.stones >= cost.stones && c.gold >= cost.gold) { if (g.map.id === 'thanh_van') { return this.smith(inp, w.uid); } }
      else return this.hunt(inp, { map: gd.map });
    }
    if (gd.act === 'grind' && !c.bounty && i % 7 === 0) {
      const b = g.map.props.find(p => p.kind === 'board')!;
      if (b && g.map.id === gd.map) return this.goto(inp, b.x, b.y, true);
    }
    if (gd.act === 'grind' && !c.bounty) { const b = g.map.props.find(p => p.kind === 'board'); if (b && g.map.id === gd.map) return this.goto(inp, b.x, b.y, true); }
    if ((gd.act === 'kill' || gd.act === 'grind') && g.map.id === gd.map) return this.hunt(inp, { mob: gd.mob });
    // đang bị bám thì đánh trả nếu ở gần
    const t = g.targetMob();
    if (t?.aggro && Math.abs(t.b.x - me.x) < 60 && Math.abs(t.b.y - me.y) < 40 && !me.flying) { inp.attack = true; this.skills(inp, t.b.x); return inp; }
    const w = waypoint(g, gd); if (!w) return inp;
    if (w.prop?.kind === 'bell') { const s = { bell1: [68, 15], bell2: [38, 15], bell3: [102, 24] }[w.prop.id]!; return this.goto(inp, s[0], s[1], false); }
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
    if (Math.abs(tx - g.me.x) > (g.c.cls === 'kiem' ? 70 : 150)) return;
    for (const k of [2, 1, 0]) if (g.c.skills[k] && g.cds[k] <= 0 && g.c.mp >= g.cls.skills[k].mp && !(k === 1 && g.c.hp > g.stats.hp * 0.8 && g.c.cls === 'kiem')) { inp.skill = k; break; }
  }
  private hunt(inp: Input, o: { mob?: string; map?: string }): Input {
    const g = this.g, me = g.me;
    const l = g.mobs.filter(m => g.active(m) && (o.mob ? m.type === o.mob || m.aggro : m.type !== 'moc_nhan'));
    if (!l.length) {
      if (o.map === 'thanh_van' && g.map.id === 'thanh_van') return this.goto(inp, 93, 22, true);
      const w = waypoint(g); return w ? this.goto(inp, w.x, w.y, false) : inp;
    }
    const d = (m: typeof l[0]) => Math.abs(m.b.x - me.x) + Math.abs(m.homeY - me.y) * 3 - (m.aggro ? 60 : 0);
    const t = l.sort((a, b) => d(a) - d(b))[0];
    if (Math.abs(t.b.x - me.x) < 170 && Math.abs(t.homeY - me.y) < 40 && !me.flying) {
      inp.pick = t.id; inp.attack = true; this.skills(inp, t.b.x); return inp;
    }
    const c = Math.round((t.b.x - 8) / TILE), r = Math.round(t.homeY / TILE);
    const s = this.ap.step(g, c, r, 40);
    if (!s) { if (me.flying) inp.fly = true; else { inp.pick = t.id; inp.attack = true; } return inp; }
    return { ...s, hpPot: inp.hpPot, mpPot: inp.mpPot };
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
