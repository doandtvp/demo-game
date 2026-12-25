import * as Phaser from 'phaser';
import { ACT, GameEvent, Hazard, MAPS, MapDef, Mob, MobId, mobName, MOBS, NetGame, npcInfo, npcsOf, NpcId, Other, QUALITIES, SIZE, SOLID, talkTo, tileAt } from '@ctl/shared';
import type { App } from './app';
import { isTouch } from './input';
import { bakeMap, cloud, fxArt, hills, mist, PAL, propArt, sky, sun, SWAY, TreeAt, treeSway } from './art/env';
import { bloodMoon } from './art/places';
import { cell } from './art/ras';
import { fxAnim } from './art/fx';
import { frameAt, HERO } from './art/hero';
import { MobClip, MobSheet, mobSheet, mobTick } from './art/mobs';
import { NPC, npcAtlas, npcKey } from './art/npcs';
import { Actor, Wardrobe } from './view/actor';
import { FxSystem, Numbers } from './view/fxsys';
import { BLOOD, GOLD, SHOTS, SKY, Spells, TEAL, VIO } from './view/spells';

type Img = Phaser.GameObjects.Image; type Txt = Phaser.GameObjects.Text;
interface MobView { s: Img; sh: Img; /** Vòng khí dưới chân thủ lĩnh. */ aura: Img | null; breath: Img | null; block: Img | null; /** Đã mặc đúng hình của bậc mình chưa, và hệ số phóng khi còn mượn hình. */ fit: boolean; up: number; name: Txt; sheet: MobSheet | null; st: Mob['state']; stT: number; one: MobClip | null; oneT: number; walk: number; idle: number; hurt: number; flash: number; hp: number; turn: number; x: number; y: number }
interface PalView { a: Actor; name: Txt; sword: Img; bubble: Img; sh: Img }
const FONT = 'Grenze, serif', LEAD_TINT: Partial<Record<MobId, number>> = { son_tru: 0xffa050, truc_yeu: 0x9cf070, hac_bien: 0xc080ff, thach_linh: 0xff9a60, hong_ho: 0xff8ac8, khoi_loi: 0xffd070, am_binh: 0x7ff0d0 };
/** Miệng Giao Long tính từ gót chân, lúc đang phun. */
const MAW = { x: 62, y: -46 };

export class WorldScene extends Phaser.Scene {
  app!: App; z = 3; fxs!: FxSystem; private sp!: Spells; private nums!: Numbers; private ward!: Wardrobe; private built = ''; private t = 0;
  private bgs: { o: Phaser.GameObjects.TileSprite; f: number; fy: number; drift: number; y: number }[] = []; private skyImg!: Img; private sunImg!: Img; private layers: Img[] = []; private trees: { o: Img; p: number }[] = []; private grass: { o: Img; x: number; y: number; p: number; bend: number }[] = []; private clouds: { o: Img; x: number; y: number; v: number }[] = []; private life: { o: Img; k: 'bird' | 'butterfly' | 'fly'; x: number; y: number; p: number; v: number }[] = []; private rays: Img[] = []; private treeAt = new Map<string, TreeAt[]>();
  private me!: Actor; private meSh!: Img; private sword!: Img; private bubble!: Img; private orbit: Img[] = []; private orbitK = 0; private rune!: Img;
  private mobs = new Map<number, MobView>(); private pals = new Map<number, PalView>(); private npcs: { id: string; s: Img; mark: Img; name: Txt; x: number; y: number; p: number }[] = []; private props: { id: string; s: Img; glow: Img; name: Txt; kind: string }[] = []; private portals: { s: Img; name: Txt; p: MapDef['portals'][number]; t: number }[] = [];
  private shots = new Map<number, { o: Img; t: number; tr: number; kind: string }>(); private drops = new Map<number, { o: Img; ray: Img | null; t: number }>(); private hz = new Map<number, Img[]>(); private bars!: Phaser.GameObjects.Graphics; private amb: { o: Img; vx: number; vy: number; p: number }[] = []; private says = new Map<number, { o: Txt; t: number }>();
  private arrow!: Img; private edge!: Img; private edgeT!: Txt; private tgt!: Img; private dark!: Img; private flashR!: Phaser.GameObjects.Rectangle; private flash = 0; private flashCol = 0xffffff; private trauma = 0; private kick = 0; private cx = 0; private cy = 0; private lead = 0; private punch = 0; private trail = 0; private npcSig = ''; private lowN = 0; private mx = 0; private my = 0; private expN = 0; private expT = 0;
  constructor() { super('world'); }

  create() {
    const add = (k: string, c: HTMLCanvasElement) => { if (!this.textures.exists(k)) this.textures.addCanvas(k, c); };
    for (const [k, c] of Object.entries(propArt())) add('p_' + k, c); for (const [k, c] of Object.entries(fxArt())) add('f_' + k, c);
    this.fxs = new FxSystem(this); this.fxs.floor = this.floorAt; this.sp = new Spells({ F: this.fxs, me: () => ({ x: this.mx, y: this.my }), shake: v => this.shake(v), flash: (a, c) => { if (a > this.flash) this.flashIt(a, c); }, after: (ms, f) => { const id = this.built; this.time.delayedCall(ms, () => { if (this.built === id) f(); }); }, hazard: (k, x) => this.app.game?.hazards.find((h: Hazard) => h.kind === k && Math.abs(h.x - x) < 2) }); this.setLow(this.app.fxLow); this.nums = new Numbers(this); this.ward = new Wardrobe(this); this.fxs.amount = this.app.fxLow ? 0.45 : 1;
    this.bars = this.add.graphics().setDepth(45); this.me = new Actor(this, this.ward, 'kiem', 30); this.meSh = this.shadow(); this.sword = this.add.image(0, 0, 'f_flysword').setDepth(29).setVisible(false);
    this.bubble = this.add.image(0, 0, 'x_bubble', 0).setDepth(32).setVisible(false); this.rune = this.add.image(0, 0, 'x_rune', 0).setDepth(9.5).setVisible(false); for (let i = 0; i < 6; i++) this.orbit.push(this.add.image(0, 0, 'x_orbit', 0).setDepth(31).setVisible(false));
    this.arrow = this.add.image(0, 0, 'f_arrow').setDepth(60).setVisible(false); this.edge = this.add.image(0, 0, 'f_arrow').setDepth(60).setVisible(false); this.edgeT = this.text('', 7, '#ffe9a8').setDepth(60).setVisible(false); this.tgt = this.add.image(0, 0, 'x_rune', 0).setDepth(18).setTint(0xff6a5a).setVisible(false);
    this.dark = this.add.image(0, 0, 'f_dark_v').setDepth(50).setVisible(false); this.flashR = this.add.rectangle(0, 0, 10, 10, 0xffffff, 0).setScrollFactor(0).setDepth(90);
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => this.click(p)); this.fit(); this.scale.on('resize', () => this.fit());
  }
  private shadow() { return this.add.image(0, 0, 'f_shadow').setDepth(9).setVisible(false); }
  private frames(key: string, a: { c: HTMLCanvasElement; w: number; h: number; cols: number; n: number }) { if (this.textures.exists(key)) return key; const t = this.textures.addCanvas(key, a.c)!; for (let i = 0; i < a.n; i++) { const c = cell(a, i); t.add(i, 0, c.x, c.y, a.w, a.h); } return key; }
  private text(s: string, size: number, col: string, stroke = '#17131f') { return this.add.text(0, 0, s, { fontFamily: FONT, fontSize: `${size * this.z}px`, fontStyle: '600', color: col, stroke, strokeThickness: Math.max(2, this.z * 1.1) }).setScale(1 / this.z).setOrigin(0.5, 1); }
  get vw() { return this.scale.width / this.z; } get vh() { return this.scale.height / this.z; }
  private fit() { const h = this.scale.height, w = this.scale.width, z = Math.max(1, Math.round(Math.min(h / 290, w / 300))); if (z !== this.z) { this.z = z; this.built = ''; } this.nums.fit(this.z); this.cameras.main.setZoom(this.z); this.layoutBg(); }
  private layoutBg() {
    if (!this.skyImg) return; const w = this.scale.width, h = this.scale.height;
    this.skyImg.setPosition(w / 2, h / 2).setDisplaySize(this.vw + 12, this.vh + 12); this.sunImg?.setPosition(w / 2 + this.vw * 0.24, h / 2 - this.vh * 0.26); for (const b of this.bgs) b.o.setPosition(w / 2, h / 2 + this.vh / 2 + b.y).setSize(this.vw + 12, b.o.height); this.flashR.setPosition(w / 2, h / 2).setSize(this.vw + 12, this.vh + 12);
  }
  reset() { this.built = ''; }

  // ---------- Dựng bản đồ ----------
  private killMob(v: MobView, body = true) { if (body) v.s.destroy(); v.sh.destroy(); v.aura?.destroy(); v.breath?.destroy(); v.block?.destroy(); v.name.destroy(); }
  private build(m: MapDef) {
    this.built = m.id;
    for (const o of [this.skyImg, this.sunImg, ...this.bgs.map(b => b.o), ...this.layers, ...this.trees.map(t => t.o), ...this.grass.map(t => t.o), ...this.clouds.map(t => t.o), ...this.life.map(t => t.o), ...this.rays, ...this.amb.map(a => a.o)]) o?.destroy(); this.layers = []; this.bgs = []; this.trees = []; this.grass = []; this.clouds = []; this.life = []; this.rays = []; this.amb = [];
    for (const v of this.mobs.values()) this.killMob(v); this.mobs.clear(); for (const v of this.shots.values()) v.o.destroy(); this.shots.clear(); for (const v of this.drops.values()) { v.o.destroy(); v.ray?.destroy(); } this.drops.clear(); for (const l of this.hz.values()) for (const o of l) o.destroy(); this.hz.clear();
    for (const p of this.props) { p.s.destroy(); p.glow.destroy(); p.name.destroy(); } for (const p of this.portals) { p.s.destroy(); p.name.destroy(); } this.props = []; this.portals = []; this.fxs.clear(); this.nums.clear(); for (const v of this.pals.values()) this.killPal(v); this.pals.clear(); for (const v of this.says.values()) v.o.destroy(); this.says.clear(); this.npcSig = '';
    const T = this.textures, th = m.theme, P = PAL[th], tex = (k: string, f: () => HTMLCanvasElement) => { if (!T.exists(k)) T.addCanvas(k, f()); return k; }, deep = th === 'cave' || th === 'storm' || th === 'crystal' || th === 'ruin', open = !deep, col = parseInt(P.dust.slice(1), 16);
    this.skyImg = this.add.image(0, 0, tex('sky_' + th, () => sky(th))).setScrollFactor(0).setDepth(-100); T.get('sky_' + th).setFilter(Phaser.Textures.FilterMode.LINEAR);
    this.sunImg = this.add.image(0, 0, th === 'ruin' ? tex('sun_blood', bloodMoon) : tex('sun_' + (P.sun ?? 'none'), () => sun(P.sun ?? '#000000'))).setScrollFactor(0).setDepth(-99).setVisible(!!P.sun);
    if (open && th !== 'bamboo') for (let i = 0; i < 6; i++) this.clouds.push({ o: this.add.image(0, 0, tex('cloud' + (i % 3), () => cloud(i % 3 + 1))).setScrollFactor(0).setDepth(-95).setAlpha(0.35 + (i % 3) * 0.16).setScale(0.8 + (i % 2) * 0.5), x: Math.random() * 700, y: 12 + i * 17, v: 2.5 + (i % 3) * 2 });
    for (let l = 0; l < 3; l++) this.bgs.push({ o: this.add.tileSprite(0, 0, 100, 220, tex(`hill_${th}_${l}`, () => hills(th, l))).setOrigin(0.5, 1).setScrollFactor(0).setDepth(-90 + l * 2), f: 0.08 + l * 0.11, fy: 0.03 + l * 0.05, drift: 0, y: [-26, -8, 14][l] });
    for (let l = 0; l < 2; l++) this.bgs.push({ o: this.add.tileSprite(0, 0, 100, 90, tex('mist_' + th, () => mist(th))).setOrigin(0.5, 1).setScrollFactor(0).setDepth(-87 + l * 3), f: 0.14 + l * 0.18, fy: 0.05, drift: 5 + l * 6, y: th === 'clouds' ? 6 - l * 40 : -10 + l * 12 });
    if (!T.exists(`map_${m.id}_b`)) { const b = bakeMap(m); T.addCanvas(`map_${m.id}_b`, b.back); T.addCanvas(`map_${m.id}_f`, b.front); if (isTouch) { const v = document.createElement('canvas'), q = v.getContext('2d')!, W = v.width = b.back.width, H = b.back.height; v.height = 64; for (const k of [b.back, b.front]) { q.drawImage(k, 0, H - 32, W, 32, 0, 32, W, 32); q.save(); q.scale(1, -1); q.drawImage(k, 0, H - 32, W, 32, 0, -32, W, 32); q.restore(); } T.addCanvas(`map_${m.id}_s`, v); } this.treeAt.set(m.id, b.trees); }
    if (isTouch) for (let i = 0; i < 3; i++) this.layers.push(this.add.image(0, m.tiles.h * 16 + i * 64, `map_${m.id}_s`).setOrigin(0).setDepth(0));
    this.layers.push(this.add.image(0, 0, `map_${m.id}_b`).setOrigin(0).setDepth(0), this.add.image(0, 0, `map_${m.id}_f`).setOrigin(0).setDepth(4));
    for (const q of this.treeAt.get(m.id)!) { const k = `tree_${q.kind}_${q.seed}`; let w = 0, h = 0; if (!T.exists(k)) { const s = treeSway(q.kind, q.seed), t = T.addCanvas(k, s.c)!; for (let i = 0; i < SWAY; i++) t.add(i, 0, i * s.w, 0, s.w, s.h); w = s.w; h = s.h; } this.trees.push({ o: this.add.image(q.x, q.y, k, 0).setOrigin(0.5, 1).setDepth(1), p: q.x * 0.013 }); void w; void h; }
    this.plant(m, P.top, P.topHi);
    for (const p of m.portals) { const x = p.x * 16 + 8, y = p.y * 16; this.portals.push({ p, t: Math.random() * 2, s: this.add.image(x, y - 25, 'x_portal', 0).setDepth(5), name: this.text(p.name ?? MAPS[p.to].name, 7, '#cfeaff').setPosition(x, y - 58).setDepth(44) }); }
    for (const p of m.props) { const x = p.x * 16 + 8, y = p.y * 16, air = p.kind === 'bell' || p.kind === 'ring'; this.props.push({ id: p.id, kind: p.kind, s: this.add.image(x, air ? y - 16 : y + 1, 'p_stele').setOrigin(0.5, air ? 0.5 : 1).setDepth(p.kind === 'ring' ? 32 : 10), glow: this.add.image(x, y - 14, 'f_glowGold').setDepth(9).setBlendMode('ADD'), name: this.text(p.name, 7, '#ffe9b8').setPosition(x, y - 42).setDepth(44) }); }
    const kind = { village: 'petal', field: 'dot', bamboo: 'leaf', cave: 'dot', storm: 'dot', clouds: 'petal', sect: 'petal', maple: 'leaf', ruin: 'dot', crystal: 'dot' }[th];
    for (let i = 0; i < 34; i++) { const up = deep; this.amb.push({ o: this.add.image(Math.random() * this.vw, Math.random() * this.vh, 'f_' + kind).setTint(col).setAlpha(0.3 + Math.random() * 0.5).setDepth(i % 3 ? 7 : 42).setScale(kind === 'dot' ? 0.34 + Math.random() * 0.4 : 1), vx: up ? 4 : 10 + Math.random() * 16, vy: up ? -6 - Math.random() * 10 : 8 + Math.random() * 14, p: Math.random() * 6 }); }
    if (open) { for (let i = 0; i < 4; i++) this.life.push({ k: 'bird', o: this.add.image(0, 0, 'x_bird', 0).setScrollFactor(0).setDepth(-88), x: Math.random() * 900 - 200 + (i % 2) * 14, y: 40 + (i >> 1) * 30 + (i % 2) * 7, p: Math.random() * 6, v: 13 + (i >> 1) * 5 }); for (let i = 0; i < 5; i++) this.life.push({ k: 'butterfly', o: this.add.image(0, 0, 'x_butterfly', 0).setDepth(33).setTint([0xffd46a, 0x9fdcff, 0xffb0cc][i % 3]), x: Math.random() * m.tiles.w * 16, y: 0, p: Math.random() * 60, v: 0.6 + Math.random() * 0.5 }); }
    const bug = { bamboo: 0xd8ff7a, cave: 0x8ab0ff, crystal: 0x7ff0e4, ruin: 0xff7a5a }[th as string]; if (bug) for (let i = 0; i < 16; i++) this.life.push({ k: 'fly', o: this.add.image(0, 0, 'f_glow').setDepth(33).setBlendMode('ADD').setTint(bug).setScale(0.14), x: Math.random() * m.tiles.w * 16, y: (0.35 + Math.random() * 0.6) * m.tiles.h * 16, p: Math.random() * 60, v: 0.4 + Math.random() * 0.5 });
    if (th === 'bamboo' || th === 'clouds' || th === 'maple') for (let i = 0; i < 5; i++) this.rays.push(this.add.image(0, 0, 'f_ray').setDepth(6).setBlendMode('ADD').setTint(col).setOrigin(0.5, 0));
    this.dark.setVisible(deep && th !== 'storm').setAlpha({ cave: 1, crystal: 0.5, ruin: 0.4 }[th as string] ?? 1); const g = this.app.game!; this.cx = g.me.x; this.cy = g.me.y - 30; this.lead = 0; this.meSh.setAlpha(0.35); const kinds = new Set<MobId>([...m.mobs.map(s => s.mob), ...(m.rooms ?? []).flatMap(r => r.waves.flat().map(w => w.mob))]); kinds.delete('tam_ma'); for (const r of [0, 1, 2] as const) for (const k of kinds) if (k !== 'tam_ma' && (!r || (!MOBS[k].boss && k !== 'moc_nhan' && (r === 1 || LEAD_TINT[k])))) mobSheet(k, r, false); if (m.id === 'do_kiep') this.ward.get({ cls: g.c.cls, robe: 0, weapon: 0, shadow: true }, true); this.layoutBg();
  }
  /** Cỏ mọc trên mặt đất trống, rung theo gió và rạp xuống khi có người đi qua. */
  private plant(m: MapDef, lo: string, hi: string) {
    if (['cave', 'storm', 'crystal', 'sect'].includes(m.theme)) return; const T = m.tiles, c = [lo, hi].map(s => parseInt(s.slice(1), 16));
    for (let x = 1; x < T.w - 1; x++) for (let y = 2; y < T.h; y++) if (tileAt(T, x, y) === SOLID && tileAt(T, x, y - 1) === 0) { const r = Math.abs(Math.sin(x * 127.1 + y * 311.7) * 43758.5453) % 1; if (r > 0.42 && this.grass.length < 260) this.grass.push({ o: this.add.image(x * 16 + r * 14, y * 16 + 1, 'x_grass', 0).setOrigin(0.5, 1).setTint(c[r > 0.75 ? 1 : 0]).setDepth(r > 0.85 ? 34 : 7).setScale(r > 0.6 ? 1 : -0.85, 0.7 + r * 0.45), x: x * 16 + r * 14, y: y * 16, p: x * 0.21, bend: 0 }); break; }
  }
  private buildNpcs() {
    const g = this.app.game!, l = npcsOf(g.c, g.map), sig = g.map.id + l.map(n => n.id + n.x).join(); if (sig === this.npcSig) return; this.npcSig = sig;
    for (const n of this.npcs) { n.s.destroy(); n.mark.destroy(); n.name.destroy(); }
    this.npcs = l.map((n, i) => { const x = n.x * 16 + 8, y = n.y * 16; const k = npcKey(n.id, g.c.cls); this.frames('n_' + k, npcAtlas(k)); return { id: n.id, x, y, p: i * 1.3, s: this.add.image(x, y, 'n_' + k, 0).setOrigin(NPC.fx / NPC.w, NPC.fy / NPC.h).setDepth(12), mark: this.add.image(x, y - 54, 'f_mark').setDepth(46), name: this.text(npcInfo(n.id, g.c.cls).name, 7.5, '#bff5c8').setPosition(x, y - 43).setDepth(44) }; });
  }
  private click(p: Phaser.Input.Pointer) {
    const g = this.app.game; if (!g || this.app.ui.blocking) return; const w = this.cameras.main.getWorldPoint(p.x, p.y);
    const m = g.mobs.find(k => g.active(k) && Math.abs(k.b.x - w.x) < k.b.w / 2 + 10 && w.y < k.b.y + 8 && w.y > k.b.y - k.b.h - 12); if (m) { this.app.keys.pick = m.id; return; }
    if (this.app.link && this.app.ui.social.at(w.x, w.y)) { void this.app.ui.social.openPanel(); return; }
    const n = this.npcs.find(k => Math.abs(k.x - w.x) < 16 && w.y < k.y + 6 && w.y > k.y - 54); if (n) this.app.goNpc(n.id as NpcId, Math.floor(n.x / 16), n.y / 16);
  }

  // ---------- Hiệu ứng ----------
  private shake(v: number) { this.trauma = Math.min(1, Math.max(this.trauma, v)); }
  private flashIt(a: number, c: number) { this.flash = a; this.flashCol = c; }
  private wave(x: number, y: number, r: number, tint: number, d = 0.4) { this.sp.wave(x, y, r, tint, d); }
  private dust(x: number, y: number, dir = 0, s = 1) { this.sp.dust(x, y, dir, s); }
  private get meAt() { return () => ({ x: this.mx, y: this.my }); }
  on(e: GameEvent) {
    const g = this.app.game!, me = g.me, face = me.face, F = this.fxs;
    switch (e.t) {
      case 'dmg':
        if (e.mine) {
          const q = g.mobs.find(m => m.id === e.mob), hx = e.x + (Math.random() - 0.5) * 8, hy = e.y + (q ? q.b.h : 20) * (0.35 + Math.random() * 0.25); this.nums.add(String(e.n), e.x, e.y - 6, e.crit ? 14.5 : 11, e.crit ? 0xfff0a0 : e.el ? 0xd8ffd8 : 0xffffff, e.crit ? 0xff9a2a : e.el ? 0x74e890 : 0xe8e0ff, e.crit ? 1 : 0.8, e.crit ? 1.5 : 1.25);
          F.play(e.crit ? 'crit' : 'hit', hx, hy, { rot: Math.random() * 1.2 - 0.6, scale: e.crit ? 0.85 : 0.8, tint: e.el ? 0xc0ffc8 : 0xffffff }); F.burst('spark', hx, hy, e.crit ? 12 : 4, e.crit ? 190 : 130, { tint: e.crit ? 0xffd23a : 0xffffff, add: true, dir: Math.sign(e.x - me.x) > 0 ? 0 : Math.PI, spread: 2.2, up: 30, d: 0.32 });
          const v = e.mob === undefined ? undefined : this.mobs.get(e.mob); if (v) { v.flash = 0.07; if (v.st !== 'wind' && v.st !== 'act') { v.one = 'hurt'; v.oneT = 0; } }
          if (e.crit) { this.shake(0.34); this.punch = Math.max(this.punch, 0.018); this.app.freeze = 42; } else this.shake(0.1);
        } else { this.nums.add('-' + e.n, e.x, e.y - 2, 13, 0xffb0a0, 0xff3a3a, 0.9, 1.5); this.shake(0.42); this.me.squash(-2.4); F.play('hit', me.x, me.y - 16, { tint: 0xff7070 }); F.burst('spark', me.x, me.y - 16, 7, 120, { tint: 0xff5a5a, add: true }); this.flashIt(0.12, 0xff2030); }
        break;
      case 'miss': this.nums.add(e.mine ? 'Hụt' : 'Né!', e.x, e.y, 9, e.mine ? 0xc8d0dc : 0xb0ecff); if (!e.mine) this.ghost(0x8ae0ff); break;
      case 'heal': { const c = e.mp ? 0x7ab8ff : 0x6fe88a; this.nums.add('+' + e.n, me.x, me.y - 36, 12, 0xffffff, c, 1); this.wave(me.x, me.y, 26, c, 0.5); for (let i = 0; i < 12 * F.amount; i++) F.img('spark', (Math.random() - 0.5) * 24, -Math.random() * 8, { at: this.meAt, tint: c, add: true, vy: -34 - Math.random() * 40, d: 0.9, delay: Math.random() * 0.4 }); break; }
      case 'motion':
        if (e.m === 'dash') { for (let i = 0; i < 5; i++) this.time.delayedCall(i * 36, () => this.ghost(0x8ae0ff)); this.dust(me.x, me.y, -face, 1.3); F.play('wave', me.x - face * 6, me.y - 14, { tint: 0xcfefff, rot: Math.PI / 2, scale: 0.34, d: 0.25 }); }
        else if (e.m === 'airjump') { this.me.flip(); F.play('wave', me.x, me.y, { tint: 0xcfefff, scale: 0.42, d: 0.34, depth: 26 }); F.burst('spark', me.x, me.y, 8, 90, { tint: 0xd8f4ff, add: true, up: -20, g: 40, d: 0.4 }); }
        else if (e.m === 'jump') { this.me.squash(1.5); this.dust(me.x, me.y, 0, 0.9); } else if (e.m === 'land') { this.me.squash(-2.2); for (const s of [-1, 1]) this.dust(me.x + s * 5, me.y, s, 0.8); }
        break;
      case 'swing': this.me.swing(e.combo); if (g.c.cls === 'kiem' && e.combo === 2) { F.play('sweep', me.x + face * 10, me.y - 17, { at: undefined, tint: GOLD, sx: face, delay: 0.09, d: 0.2 }); if (me.onGround) this.dust(me.x + face * 4, me.y, -face); } else if (g.c.cls === 'phap') F.play('hit', face * 20, -20, { at: this.meAt, tint: VIO, scale: 0.55, delay: 0.08 }); break;
      case 'cast': this.me.cast(e.skill); this.sp.cast(g.c.cls, e.skill, this.meAt, face); if (g.c.cls === 'kiem' && e.skill === 1) this.orbitK = 0; if (g.c.cls === 'kiem' && e.skill === 3) for (let i = 0; i < 8; i++) this.time.delayedCall(i * 42, () => this.ghost(0x8ae0ff)); this.kick = -face * 2; break;
      case 'fx': this.sp.event(e); break;
      case 'die': this.dieFx(e); break;
      case 'exp': this.expN += e.n; if (this.expT <= 0) this.expT = 0.22; break;
      case 'level': this.flashIt(0.3, 0xfff0c0); this.shake(0.3); F.play('rune', 0, 0, { at: this.meAt, tint: GOLD, d: 1.7, fade: 'in', scale: 1.05, depth: 26 }); for (const [dx, s, dl] of [[0, 1.1, 0], [-19, 0.6, 0.12], [19, 0.6, 0.12], [-34, 0.36, 0.22], [34, 0.36, 0.22]]) F.play('beam', dx, 2, { at: this.meAt, tint: GOLD, d: 1.3, fade: 'in', scale: s, delay: dl, depth: dx ? 26 : 32, alpha: dx ? 0.8 : 0.55 }); for (let i = 0; i < 3; i++) F.play('wave', me.x, me.y, { tint: i % 2 ? 0xffffff : GOLD, scale: 1.3, d: 0.8, delay: i * 0.16, depth: 26 }); for (let i = 0; i < 34 * F.amount; i++) F.img('spark', (Math.random() - 0.5) * 70, -Math.random() * 6, { at: this.meAt, tint: GOLD, add: true, vy: -50 - Math.random() * 90, d: 1.2, delay: Math.random() * 0.7 }); break;
      case 'secret': F.burst('spark', me.x, me.y - 10, 34, 170, { tint: GOLD, add: true, d: 1, g: 60 }); this.wave(me.x, me.y, 64, GOLD, 0.8); F.play('beam', me.x, me.y, { tint: GOLD, d: 1, fade: 'in' }); break;
      case 'prop': { const x = e.prop.x * 16 + 8, y = e.prop.y * 16 - 16; F.play('hit', x, y, { tint: 0xfff0c0, scale: 1.1 }); this.wave(x, y + 8, 38, 0xffe6a0, 0.5); F.burst('spark', x, y, 14, 110, { tint: 0xfff0c0, add: true, d: 0.7, g: 0 }); break; }
      case 'boss': this.shake(0.8); this.flashIt(0.4, e.k === 'rage' ? 0xff3040 : 0x2a1040); { const b = g.mobs.find(m => m.type === e.mob && g.active(m)); if (b) { for (let i = 0; i < 4; i++) F.play('roar', b.b.x + b.face * b.b.w * 0.86, b.b.y - b.b.h * 1.25, { tint: e.k === 'rage' ? 0xff5068 : { huyet_phap: 0xff7088, giao_long: 0x9ff0ff }[e.mob as string] ?? 0xc8b0ff, delay: i * 0.13 }); const v = this.mobs.get(b.id); if (v?.sheet?.clip.howl) { v.one = 'howl'; v.oneT = 0; } } } break;
      case 'spawnLead': this.shake(0.4); this.flashIt(0.16, 0x401828); break;
      case 'dun': if (e.k === 'open') { this.flashIt(0.2, 0xc8fff4); this.wave(me.x, me.y, 70, TEAL, 0.8); } if (e.k === 'room') this.shake(0.3); if (e.k === 'wave') this.shake(0.2); if (e.k === 'clear') { this.flashIt(0.7, 0xfff4d0); F.play('beam', 0, 0, { at: this.meAt, tint: GOLD, d: 2.2, fade: 'in', scale: 1.5, depth: 26 }); F.play('rune', 0, 0, { at: this.meAt, tint: GOLD, d: 2.2, fade: 'in', scale: 1.2, depth: 26 }); F.burst('spark', me.x, me.y - 20, 50, 240, { tint: GOLD, add: true, d: 1.4, g: 60 }); } break;
      case 'trib': if (e.k === 'wave') { this.flashIt(0.7, 0xe0d0ff); this.shake(0.5); } if (e.k === 'win') { this.flashIt(1, 0xfff4d0); this.shake(0.9); for (let i = 0; i < 4; i++) F.play('wave', me.x, me.y, { tint: i % 2 ? 0xfff4d0 : GOLD, scale: 1.45, d: 1, delay: i * 0.32, depth: 26, alpha: 0.75 }); F.play('beam', 0, 0, { at: this.meAt, tint: GOLD, d: 2.6, fade: 'in', scale: 1.8, depth: 26 }); F.play('rune', 0, 0, { at: this.meAt, tint: GOLD, d: 2.8, fade: 'in', scale: 1.5, depth: 26 }); F.burst('spark', me.x, me.y - 20, 60, 260, { tint: GOLD, add: true, d: 1.6, g: 40 }); } if (e.k === 'lose') this.flashIt(0.8, 0x400818); break;
      case 'map': this.flashIt(1, 0x0c0a14); break;
    }
  }
  private dieFx(e: Extract<GameEvent, { t: 'die' }>) {
    const F = this.fxs, v = this.mobs.get(e.mob), boss = !!MOBS[e.type].boss, lead = e.rank === 2, n = boss ? 14 : lead ? 11 : e.rank ? 8 : 4;
    if (v) { this.mobs.delete(e.mob); if (v.sheet) { const c = v.sheet.clip.die, s = v.s; this.time.addEvent({ delay: c.dur * 1000 / c.n, repeat: c.n - 1, callback: (() => { let i = 0; return () => { if (!s.active) return; if (++i >= c.n) s.destroy(); else s.setFrame(c.at + i, false, false); }; })() }); s.setFrame(c.at, false, false).clearTint().setTintMode(Phaser.TintModes.MULTIPLY).setAlpha(1); this.layers.push(s); } else v.s.destroy(); this.killMob(v, false); }
    F.burst('spark', e.x, e.y - 12, boss ? 50 : lead ? 36 : e.rank ? 24 : 9, boss ? 240 : lead ? 190 : 130, { tint: lead ? LEAD_TINT[e.type] ?? GOLD : e.rank ? GOLD : 0xd8c8ff, add: true, d: 0.6, g: 60 }); this.wave(e.x, e.y, boss ? 110 : lead ? 74 : 30, e.rank || boss ? GOLD : 0xc8b8ff, boss ? 0.9 : lead ? 0.7 : 0.4);
    for (let i = 0; i < n; i++) { const a = Math.random() * 6.28; F.img('mote', e.x, e.y - 12, { scale: 1, vx: Math.cos(a) * 90, vy: Math.sin(a) * 60 - 60, drag: 3, d: 1.6, delay: i * 0.03, fade: 'none', home: () => ({ x: this.mx, y: this.my - 16 }) }); }
    if (boss) { this.shake(1); this.flashIt(0.9, 0xffffff); this.app.freeze = 160; for (let i = 0; i < 6; i++) F.play('boom', e.x + (Math.random() - 0.5) * 80, e.y - 20 - Math.random() * 30, { delay: i * 0.13, scale: 0.8 + Math.random() * 0.5 }); } else if (lead) { this.shake(0.8); this.flashIt(0.35, 0xffe0a0); this.app.freeze = 120; F.play('beam', e.x, e.y, { tint: LEAD_TINT[e.type] ?? GOLD, d: 1.1, fade: 'in', scale: 1.2, depth: 26 }); for (let i = 0; i < 3; i++) F.play('boom', e.x + (Math.random() - 0.5) * 46, e.y - 12 - Math.random() * 24, { delay: i * 0.12, scale: 0.7 }); } else if (e.rank) { this.shake(0.5); this.app.freeze = 70; }
  }
  private ghost(tint: number) { const g = this.app.game; if (!g || !this.me.look) return; const s = this.me.s, i = this.add.image(s.x, s.y, s.texture.key, s.frame.name).setOrigin(s.originX, s.originY).setScale(s.scaleX, s.scaleY).setDepth(28).setTint(tint).setTintMode(Phaser.TintModes.FILL).setAlpha(0.5); this.tweens.add({ targets: i, alpha: 0, duration: 300, onComplete: () => i.destroy() }); }

  // ---------- Vẽ mỗi khung ----------
  update(_t: number, ms: number) {
    const dt = Math.min(0.05, ms / 1000); this.app.update(ms); this.t += dt; this.ward.tick(5); mobTick(7); this.fxs.warm(3);
    const g = this.app.game; if (!g) return; if (this.built !== g.map.id) this.build(g.map); this.buildNpcs();
    const a = this.app.alpha, L = (p: number, q: number) => p + (q - p) * a, me = g.me, net = g instanceof NetGame ? g : null, x = L(g.px, me.x) + (net?.ox ?? 0), y = L(g.py, me.y) + (net?.oy ?? 0), run = this.app.ui.blocking && !net ? 0.25 : this.app.freeze > 0 ? 0.12 : 1, vt = dt * run; this.mx = x; this.my = y;
    this.drawMe(x, y, vt); this.drawMobs(a, vt); if (net) this.drawPals(net, a, vt, x, y); this.drawThings(a, vt); this.fxs.update(vt); if (this.expT > 0 && (this.expT -= dt) <= 0) { this.nums.add(`+${this.expN} exp`, x - 22, y - 46, 9, 0xf0dcff, 0xb88aff, 1.1, 1.1, true); this.expN = 0; } this.nums.update(vt); this.camera(x, y, dt); this.drawGuide(); this.scenery(dt, x, y);
    if (this.dark.visible) this.dark.setPosition(x, y - 14).setDisplaySize(this.vw * 2.1, this.vw * 2.1); this.flash = Math.max(0, this.flash - dt * 2.6); this.flashR.setFillStyle(this.flashCol, Math.min(1, this.flash));
    // máy yếu thì tự bớt hạt
    if (ms > 26) { if (++this.lowN > 150 && this.fxs.amount > 0.35) { this.fxs.amount = 0.35; this.lowN = 0; } } else this.lowN = Math.max(0, this.lowN - 1);
  }
  /** Mặt đất đầu tiên bên dưới một điểm. */
  private floorAt = (x: number, y: number) => { const T = this.app.game?.map.tiles; if (!T) return 1e9; const c = Math.floor(x / 16); for (let r = Math.max(0, Math.ceil((y - 3) / 16)), n = 0; n < 9 && r < T.h; r++, n++) if (tileAt(T, c, r) !== 0) return r * 16 - 1; return 1e9; };
  setLow(low: boolean) { this.fxs.amount = low ? 0.45 : 1; this.lowN = 0; }
  private scenery(dt: number, x: number, y: number) {
    const g = this.app.game!, cam = this.cameras.main, w = this.scale.width, h = this.scale.height, sx = cam.scrollX + w / 2 - this.vw / 2, sy = cam.scrollY + h / 2 - this.vh / 2, mapH = g.map.tiles.h * 16, t = this.t, L0 = w / 2 - this.vw / 2, T0 = h / 2 - this.vh / 2;
    for (const b of this.bgs) { b.o.tilePositionX = sx * b.f + t * b.drift; b.o.y = h / 2 + this.vh / 2 + b.y + Math.max(-20, Math.min(90, (mapH - this.vh - sy) * b.fy)); }
    for (const c of this.clouds) { const W = this.vw + 260, px = ((c.x + t * c.v - sx * 0.04) % W + W) % W; c.o.setPosition(L0 + px - 130, T0 + c.y); }
    const gust = 1 + 0.5 * Math.sin(t * 0.37) + 0.3 * Math.sin(t * 0.83); for (const q of this.trees) if (Math.abs(q.o.x - sx - this.vw / 2) < this.vw / 2 + 110) q.o.setFrame(Math.floor(((t * 0.3 + q.p + gust * 0.05) % 1 + 1) % 1 * SWAY), false, false);
    for (const q of this.grass) { const on = Math.abs(q.x - sx - this.vw / 2) < this.vw / 2 + 14; if (q.o.visible !== on) q.o.setVisible(on); if (!on) continue; const d = q.x - x; if (Math.abs(d) < 9 && Math.abs(q.y - y) < 6 && Math.abs(g.me.vx) > 20) q.bend = d < 0 ? -0.35 : 0.35; q.bend = Math.abs(q.bend) < dt ? 0 : q.bend - Math.sign(q.bend) * dt; q.o.setFrame(q.bend ? (q.bend < 0 ? 12 : 13) : Math.floor(((t * 0.55 - q.p * 0.3) % 1 + 1) % 1 * 12), false, false); }
    for (const p of this.amb) { p.o.x += (p.vx * gust + Math.sin(t * 1.5 + p.p) * 9) * dt; p.o.y += p.vy * dt; if (p.o.texture.key !== 'f_dot') p.o.rotation = Math.sin(t * 2 + p.p) * 0.9; if (p.o.x > sx + this.vw + 8) p.o.x -= this.vw + 14; if (p.o.x < sx - 8) p.o.x += this.vw + 14; if (p.o.y > sy + this.vh + 8) p.o.y -= this.vh + 14; if (p.o.y < sy - 8) p.o.y += this.vh + 14; }
    for (const q of this.life) {
      if (q.k === 'bird') { const W = this.vw + 500, px = ((q.x + t * q.v - sx * 0.06) % W + W) % W; q.o.setPosition(L0 + px - 100, T0 + q.y + Math.sin(t * 0.6 + q.p) * 5).setFrame(Math.sin(t * 0.8 + q.p) > 0.45 ? 2 : Math.floor((t + q.p) / 0.09) % 8, false, false); }
      else if (q.k === 'butterfly') { const u = t * q.v + q.p; if (!q.y || Math.abs(q.x - x) > this.vw) { q.x = x + (Math.random() - 0.5) * this.vw * 1.6; q.y = y - 30; } q.y += (y - 34 - q.y) * dt * 0.1; q.o.setPosition(q.x + Math.sin(u) * 46 + Math.sin(u * 2.7) * 12, q.y + Math.sin(u * 1.9) * 16 + Math.sin(u * 7) * 2.4).setFrame(Math.floor(t / 0.06 + q.p) % 6, false, false); }
      else { const u = t * q.v + q.p; q.o.setPosition(q.x + Math.sin(u) * 26, q.y + Math.cos(u * 1.3) * 16).setAlpha(Math.max(0, Math.sin(u * 2.3)) * 0.9); }
    }
    this.rays.forEach((o, i) => { const W = this.vw + 160, px = ((i * 137 - sx * 0.5) % W + W) % W; o.setPosition(sx + px - 80, sy - 8).setScale(1 + (i % 3) * 0.5, this.vh / 200).setRotation(0.32).setAlpha(0.1 + 0.07 * Math.sin(t * 0.5 + i * 1.7)); });
  }
  /** Bóng đổ xuống mặt đất gần nhất bên dưới. */
  private drop(sh: Img, x: number, y: number, w: number) { const T = this.app.game!.map.tiles, c = Math.floor(x / 16); let r = Math.max(0, Math.ceil((y - 3) / 16)), n = 0; while (n < 9 && r < T.h && tileAt(T, c, r) === 0) { r++; n++; } if (n >= 9 || r >= T.h) { sh.setVisible(false); return; } const d = r * 16 - y, k = Math.max(0.3, 1 - d / 150); sh.setVisible(true).setPosition(x, r * 16 + 0.5).setScale(w / 24 * k, k).setAlpha(0.34 * k); }
  private drawMe(x: number, y: number, dt: number) {
    const g = this.app.game!, m = g.me, c = g.c, A = this.me, t = this.t; A.dress({ cls: c.cls, robe: c.equip.ao?.tier ?? 0, weapon: c.equip.vu_khi?.tier ?? 0 }, !A.look);
    const by = y + (m.flying ? Math.sin(t * 3) * 1.8 : 0), was = A.seated; A.update(x, by, m.face, { dead: g.deadT > 0 || !!g.trib?.over && !g.trib.won, dash: m.dashT > 0, hurt: g.hurtT > 0.06 && g.deadT <= 0, flying: m.flying, ground: m.onGround, vx: m.vx, vy: m.vy, calm: g.combat <= 0 && !this.app.ui.blocking }, dt);
    const s = A.s; if (g.invul > 0 && g.hurtT <= 0 && m.dashT <= 0 && g.deadT <= 0 && !g.trib?.over) s.setAlpha(Math.sin(t * 40) > 0 ? 0.55 : 1); else s.setAlpha(c.cls === 'phap' && A.clip === 'cast4' && m.dashT > 0 ? 0.08 : 1); if (g.hurtT > 0.21) s.setTint(0xffe0e0).setTintMode(Phaser.TintModes.FILL); else if (g.hurtT > 0.08) s.setTint(0xffa8a8).setTintMode(Phaser.TintModes.MULTIPLY); else if (g.slowT > 0) s.setTint(0xd0c0e4).setTintMode(Phaser.TintModes.MULTIPLY); else s.clearTint().setTintMode(Phaser.TintModes.MULTIPLY);
    this.drop(this.meSh, x, y, 26); this.sword.setVisible(m.flying).setPosition(x, by + 3).setScale(m.face, 1).setRotation(m.vy * 0.0014 * m.face);
    if ((this.trail -= dt) <= 0) {
      if (m.flying) { this.trail = 0.03; this.fxs.img('glow', x - m.face * 20, by + 4, { tint: SKY, add: true, scale: 0.2, end: 0.2, vx: -m.face * 30, d: 0.6, depth: 28, alpha: 0.55 }); } else if (A.clip === 'run' && m.onGround) { this.trail = 0.17; this.dust(x - m.face * 6, y, -m.face, 0.62); } else if (A.seated) { this.trail = 0.16; const a = Math.random() * 6.28; this.fxs.img('spark', x + Math.cos(a) * 34, y - 16 + Math.sin(a) * 26, { tint: 0xa8f0d0, add: true, vx: -Math.cos(a) * 30, vy: -Math.sin(a) * 22, d: 1.1, fade: 'in' }); } else this.trail = 0.05;
    }
    if (A.seated && !was) this.wave(x, y, 34, 0xa8f0d0, 0.7); this.rune.setVisible(A.seated).setPosition(x, y).setTint(0x8fe8c0).setScale(0.5).setAlpha(0.5 + Math.sin(t * 2) * 0.15).setFrame(Math.floor(t / 0.11) % 16, false, false);
    const on = g.shield > 0; this.orbitK = on ? Math.min(1, this.orbitK + dt * 2.4) : Math.max(0, this.orbitK - dt * 4); this.bubble.setVisible(on).setPosition(x, y - 17).setFrame(Math.floor(t / 0.075) % 16, false, false).setAlpha(Math.min(1, g.shield) * this.orbitK * (0.7 + Math.sin(t * 5) * 0.12));
    this.orbit.forEach((o, i) => { const a = t * 3.4 + i * 1.047, k = this.orbitK, R = 27 + (1 - k) * 46, near = Math.sin(a) > 0; o.setVisible(k > 0.02); if (k > 0.02) { o.setPosition(x + Math.cos(a) * R, y - 16 + Math.sin(a) * R * 0.3 - (1 - k) * 30).setDepth(near ? 33 : 27).setAlpha(k * (near ? 1 : 0.65)).setScale(near ? 1 : 0.85).setRotation(Math.cos(a) * 0.3); if (near && Math.random() < 6 * dt) this.fxs.img('spark', o.x, o.y + 10, { tint: SKY, add: true, vy: 16, d: 0.35 }); } });
  }
  // ---------- Người chơi khác ----------
  private killPal(v: PalView) { v.a.destroy(); v.name.destroy(); v.sword.destroy(); v.bubble.destroy(); v.sh.destroy(); }
  private drawPals(g: NetGame, a: number, dt: number, mx: number, my: number) {
    const b = this.bars, crowd = g.others.size > 12;
    for (const o of g.others.values()) {
      let v = this.pals.get(o.id); if (!v) this.pals.set(o.id, v = { a: new Actor(this, this.ward, o.cls, 27), name: this.text(o.name, 7, '#dfe8ff').setDepth(44), sword: this.add.image(0, 0, 'f_flysword').setDepth(26).setVisible(false), bubble: this.add.image(0, 0, 'x_bubble', 0).setDepth(28).setVisible(false), sh: this.shadow() });
      const x = o.px + (o.x - o.px) * a, y = o.py + (o.y - o.py) * a, mate = !!o.party && o.party === g.party, by = y + (o.flying ? Math.sin(this.t * 3 + o.id) * 1.8 : 0); v.a.dress({ cls: o.cls, robe: o.robe, weapon: o.weapon }); for (const e of o.acts) this.palAct(o, v, e); o.acts.length = 0;
      v.a.update(x, by, o.face, { dead: o.dead, dash: o.dash, hurt: false, flying: o.flying, ground: o.ground, vx: o.vx, vy: o.vy, calm: true }, dt); v.a.s.setAlpha(o.dead ? 0.7 : o.dash && o.cls === 'phap' && v.a.clip === 'cast4' ? 0.08 : 1); this.drop(v.sh, x, y, 24);
      v.sword.setVisible(o.flying).setPosition(x, by + 3).setScale(o.face, 1); v.bubble.setVisible(o.shield).setPosition(x, y - 17).setAlpha(0.6).setFrame(Math.floor(this.t / 0.075) % 16, false, false);
      // khu đông thì chỉ hiện tên người ở gần và đồng đội cho đỡ rối
      v.name.setPosition(x, y - 41).setVisible(mate || !crowd || Math.abs(x - mx) + Math.abs(y - my) < 130).setColor(mate ? '#8dffa8' : '#dfe8ff'); if (mate || o.hp < 100) b.fillStyle(0x17131f, 0.9).fillRect(x - 11, y - 41, 22, 4).fillStyle(mate ? 0x5fe07f : 0x9ab8e0).fillRect(x - 10, y - 40, 20 * Math.max(0, o.hp / 100), 2);
    }
    for (const [id, v] of this.pals) if (!g.others.has(id)) { this.killPal(v); this.pals.delete(id); }
    for (const [id, q] of this.says) { const o = id ? [...g.others.values()].find(p => p.char === id) : { x: mx, y: my }; q.t -= dt; if (q.t <= 0 || !o) { q.o.destroy(); this.says.delete(id); } else q.o.setPosition(o.x, o.y - (id ? 54 : 46)).setAlpha(Math.min(1, q.t * 2)); }
  }
  private palAct(o: Other, v: PalView, e: { k: number; n: number }) {
    const near = this.pals.size < 14; if (e.k === ACT.swing) { v.a.swing(e.n); if (near && o.cls === 'kiem' && e.n === 2) this.fxs.play('sweep', o.x + o.face * 10, o.y - 17, { tint: GOLD, sx: o.face, delay: 0.09, d: 0.2, alpha: 0.6 }); }
    if (e.k === ACT.cast) { v.a.cast(e.n); if (near) this.sp.cast(o.cls, e.n, () => o, o.face, 0.6); else this.wave(o.x, o.y, 30, o.cls === 'kiem' ? SKY : VIO); }
    if (e.k === ACT.airjump) { v.a.flip(); this.fxs.play('wave', o.x, o.y, { tint: 0xcfefff, scale: 0.4, d: 0.34, depth: 26 }); }
  }
  /** Lời nói hiện trên đầu. id 0 là chính mình. */
  say(id: number, text: string) { this.says.get(id)?.o.destroy(); const l = [...text], t = this.text(l.length > 42 ? l.slice(0, 40).join('') + '…' : text, 7.5, '#17302c', '#f2f7ea').setDepth(72); this.says.set(id, { o: t, t: Math.min(7, 3 + l.length * 0.06) }); }

  // ---------- Quái ----------
  private mobFrame(v: MobView, m: Mob, dt: number): number {
    const C = v.sheet!.clip, ai = m.def.ai, fly = ai === 'fly' || ai === 'bomb';
    if (m.state !== v.st) {
      const was = v.st; v.st = m.state; v.stT = 0; const p = (k: MobClip) => { v.one = C[k] ? k : 'act'; v.oneT = 0; };
      if (m.state === 'wind') p(ai === 'boss' && m.hits === 2 ? 'howl' : ai === 'blood' && m.hits === 3 ? 'howl' : ai === 'dragon' && m.hits % 2 ? 'howl' : ai === 'dragon' && m.hits === 2 ? 'tail' : 'wind');
      else if (m.state === 'act') { if (ai === 'blink') v.one = null; else p(C.rush ? 'rush' : 'act'); }
      else if (m.state === 'rest' && was === 'wind') { if (v.one !== 'howl' && v.one !== 'tail') p('act'); }
      else if (v.one !== 'hurt' && v.one !== 'howl' && v.one !== 'act' && v.one !== 'tail') v.one = null;
      if (was === 'act' && (ai === 'charge' || ai === 'guard' || ai === 'leap')) { v.one = null; this.sp.dust(v.x, v.y, m.face, 1.1); if (ai === 'leap') this.sp.dust(v.x, v.y, -m.face, 1.1); }
    }
    if (m.root > 0) return C.idle.at; v.stT += dt; if (m.hurt > 0 && v.hurt <= 0 && m.type === 'moc_nhan') { v.one = 'hurt'; v.oneT = 0; } v.hurt = m.hurt;
    if (v.one) { const c = C[v.one], hold = (v.one === 'wind' || v.one === 'howl') && m.state === 'wind'; v.oneT += dt; if (c.loop ? m.state === 'act' : hold || v.oneT < c.dur) return c.at + (c.loop ? Math.floor(v.oneT / c.dur * c.n) % c.n : Math.min(c.n - 1, Math.floor(v.oneT / c.dur * c.n))); v.one = null; }
    const walk = Math.abs(m.b.vx) > 4 || (fly && m.state === 'chase'), sp = fly ? 1 : Math.max(0.5, Math.min(2.4, Math.abs(m.b.vx) / Math.max(20, m.def.speed) * 1.15)) * (m.slow > 0 && fly ? 0.5 : 1);
    if (walk) { v.walk += dt * sp / C.walk.dur; return C.walk.at + Math.floor(v.walk % 1 * C.walk.n); } v.idle += dt / C.idle.dur; return C.idle.at + Math.floor(v.idle % 1 * C.idle.n);
  }
  /** Lấy hình cho một con: bản của bậc nó nếu đã nướng xong, chưa thì mượn bản thường phóng lên. */
  private wear(v: MobView, m: Mob, near: boolean) {
    if (m.type === 'tam_ma' || v.fit) return; let sheet = mobSheet(m.type, m.rank, near && (!m.rank || !mobSheet(m.type, 0, false))), key = `m_${m.type}_${m.rank}`; v.fit = !!sheet;
    if (!sheet) { if (v.sheet || !m.rank) return; sheet = mobSheet(m.type, 0, false); key = `m_${m.type}_0`; if (!sheet) return; }
    this.frames(key, sheet.atlas); v.sheet = sheet; v.up = v.fit ? 1 : SIZE[m.rank]; v.s.setTexture(key, 0).setOrigin(sheet.fx / sheet.w, sheet.fy / sheet.h).setVisible(true);
  }
  private newMob(m: Mob): MobView {
    const g = this.app.game!, me = m.type === 'tam_ma', key = me ? this.ward.get({ cls: g.c.cls, robe: 0, weapon: 0, shadow: true }, true)! : 'f_dot', col = m.rank === 2 ? '#ff9d6a' : m.rank ? '#ffb84d' : m.lvl > g.c.level + 2 ? '#ff8a7a' : '#f0e8e0';
    const v: MobView = { sheet: null, fit: me, up: 1, s: this.add.image(0, 0, key, 0).setDepth(m.def.boss ? 19 : 20).setVisible(me), sh: this.shadow(), aura: null, breath: null, block: null, name: this.text(mobName(m.type, m.rank), m.rank === 2 ? 9 : m.rank ? 8 : 7, col).setDepth(44), st: m.state, stT: 0, one: null, oneT: 0, walk: Math.random(), idle: Math.random(), hurt: 0, flash: 0, hp: m.hp / m.st.hp, turn: m.face, x: 0, y: 0 };
    if (me) v.s.setOrigin(HERO.fx / HERO.w, HERO.fy / HERO.h); if (m.rank === 2) v.aura = this.add.image(0, 0, this.fxs.tex('aura'), 0).setDepth(19).setOrigin(0.5, 74 / 84).setTint(LEAD_TINT[m.type] ?? 0xffb060);
    if (m.spawn > 0.2) { this.fxs.play('wave', m.b.x, m.homeY, { tint: m.rank === 2 ? 0xffb060 : 0xb8a8e8, scale: m.rank === 2 ? 1.1 : 0.5, depth: 17 }); if (m.rank === 2) { this.fxs.play('beam', m.b.x, m.homeY, { tint: LEAD_TINT[m.type] ?? 0xffb060, d: 1.2, fade: 'in', scale: 1.1, depth: 18 }); this.shake(0.35); } }
    this.mobs.set(m.id, v); return v;
  }
  private drawMobs(a: number, dt: number) {
    const g = this.app.game!, b = this.bars, t = this.t; b.clear(); const seen = new Set<number>(); let tx = 0, ty = 0, tw = 0;
    for (const m of g.mobs) {
      if (!g.active(m)) continue; seen.add(m.id); const v = this.mobs.get(m.id) ?? this.newMob(m), shadow = m.type === 'tam_ma', cls = g.c.cls, ai = m.def.ai, boss = !!m.def.boss, lead = m.rank === 2, fly = ai === 'fly' || ai === 'bomb';
      const x = m.px + (m.b.x - m.px) * a, y = m.py + (m.b.y - m.py) * a; v.x = x; v.y = y; let f = 0; if (!v.fit) this.wear(v, m, Math.abs(x - this.mx) < this.vw * 0.62); if (!shadow && !v.sheet) { v.name.setVisible(false); continue; }
      if (shadow) { if (m.state !== v.st) { v.st = m.state; v.stT = 0; } v.stT += dt; v.walk += dt * Math.abs(m.b.vx) / 118; f = m.state === 'wind' ? frameAt(cls, 'atk2', Math.min(0.12, v.stT * 0.4)) : m.state === 'rest' && v.stT < 0.38 ? frameAt(cls, 'atk2', 0.13 + v.stT) : Math.abs(m.b.vx) > 8 ? frameAt(cls, 'run', v.walk) : frameAt(cls, 'idle', t); if (Math.random() < dt * 14) this.fxs.img('glow', x + (Math.random() - 0.5) * 18, y - Math.random() * 30, { tint: 0xff3050, add: true, scale: 0.2, vy: -24, d: 0.7 }); }
      else f = this.mobFrame(v, m, dt);
      v.turn += (m.face - v.turn) * Math.min(1, dt * (ai === 'dragon' ? 9 : 20)); if (Math.abs(m.face - v.turn) < 0.12) v.turn = m.face; const tr = Math.abs(v.turn) < 0.3 ? 0.3 * Math.sign(v.turn || m.face) : v.turn, swell = ai === 'bomb' && m.state === 'wind' ? 1 + v.stT * 0.45 : 1, jit = m.state === 'wind' ? Math.sin(t * 60) * (swell > 1 ? 1.6 : 0.7) : 0, pop = m.spawn > 0 ? 1 - m.spawn / 0.4 : 1;
      v.s.setPosition(x + jit, y + 0.5).setFrame(f, false, false).setScale(tr * v.up * swell, v.up * swell * (0.4 + 0.6 * pop)).setAlpha(pop * (ai === 'blink' && m.state === 'act' ? 0.35 : 1)); v.flash = Math.max(0, v.flash - dt); this.drop(v.sh, x, fly ? y - 6 : y, m.b.w * (ai === 'dragon' ? 2.1 : 1.5));
      const tint = (c: number, fill = false) => v.s.setTint(c).setTintMode(fill ? Phaser.TintModes.FILL : Phaser.TintModes.MULTIPLY), rage = boss && m.phase === 1; if (v.flash > 0 || (swell > 1 && Math.sin(v.stT * (18 + v.stT * 60)) > 0.3)) tint(0xffffff, true); else if (m.root > 0) tint(0x9fdcff); else if (m.slow > 0) tint(0xb8e0ff); else if (m.burn > 0) tint(0xffb080); else if (m.rank === 1) tint(0xffe2a8); else if (rage) tint(0xffa8a8); else v.s.clearTint().setTintMode(Phaser.TintModes.MULTIPLY);
      if (m.root > 0 && !boss) { v.block ??= this.add.image(0, 0, 'x_block', 0).setDepth(21).setOrigin(0.5, 38 / 40); v.block.setVisible(true).setPosition(x, y + 2).setDisplaySize(m.b.w * 1.9 + 14, m.b.h * 1.35 + 12).setAlpha(0.85); } else v.block?.setVisible(false);
      if (m.burn > 0 && Math.random() < dt * 16) this.fxs.img('glow', x + (Math.random() - 0.5) * m.b.w, y - Math.random() * m.b.h, { tint: Math.random() < 0.5 ? 0xff8a30 : 0xffc850, add: true, scale: 0.18, vy: -42, d: 0.45 }); if (m.rank && Math.random() < dt * (lead ? 16 : 7)) this.fxs.img('spark', x + (Math.random() - 0.5) * m.b.w * 1.6, y - Math.random() * m.b.h, { tint: lead ? LEAD_TINT[m.type] ?? GOLD : GOLD, add: true, vy: -26, d: 0.7 }); if (rage && Math.random() < dt * 26) this.fxs.img('glow', x + (Math.random() - 0.5) * m.b.w * 1.4, y - 8 - Math.random() * m.b.h, { tint: 0xff3048, add: true, scale: 0.26, vy: -40, d: 0.7, depth: 18 });
      v.aura?.setPosition(x, fly ? y + 14 : y + 2).setScale(m.b.w / 46 + 0.25).setFrame(Math.floor(t / 0.0625) % 16, false, false).setAlpha(0.62 * pop); this.mobFx(v, m, x, y, dt);
      const isT = m.id === g.target, top = y - (m.type === 'moc_nhan' ? 42 : m.b.h + (fly ? 16 : 14) + (lead ? 7 : 0)), big = boss || (lead && m.aggro), show = isT || m.hp < m.st.hp || m.rank > 0, k = Math.max(0, m.hp / m.st.hp); v.hp = k > v.hp ? k : Math.max(k, v.hp - dt * 0.55); v.name.setPosition(x, top - (show && !big ? 5 : 0)).setVisible(show && !boss);
      if (show && !big) { const w = lead ? 46 : m.rank ? 34 : 26, h = lead ? 4 : 3; b.fillStyle(m.rank ? 0x4a2c14 : 0x17131f, 0.95).fillRect(x - w / 2 - 1, top - 4, w + 2, h + 2).fillStyle(0xfff0c8).fillRect(x - w / 2, top - 3, w * v.hp, h).fillStyle(m.rank ? 0xffa030 : 0xe04a4a).fillRect(x - w / 2, top - 3, w * k, h).fillStyle(0xffffff, 0.35).fillRect(x - w / 2, top - 3, w * k, 1); }
      if (m.state === 'wind' && !boss && m.hits !== 3) { const q = Math.min(1, v.stT / 0.12), hh = 7 * q; b.fillStyle(0x17131f, 0.9).fillRect(x - 2.5, top - 22, 5, 14).fillStyle(0xff5040).fillRect(x - 1.5, top - 21 + 7 - hh, 3, hh).fillRect(x - 1.5, top - 12, 3, 3); }
      if (isT) { tx = x; ty = fly ? y + 6 : y; tw = m.b.w; }
    }
    this.tgt.setVisible(tx > 0).setPosition(tx, ty + 1).setScale((tw + 20) / 114).setFrame(Math.floor(t / 0.06) % 16, false, false).setAlpha(0.8 + Math.sin(t * 6) * 0.2); for (const [id, v] of this.mobs) if (!seen.has(id)) { this.killMob(v); this.mobs.delete(id); }
  }
  /** Hiệu ứng bám theo thân quái: hơi băng của Giao Long, gió xoáy của khôi lỗi, tàn ảnh lúc lao. */
  private mobFx(v: MobView, m: Mob, x: number, y: number, dt: number) {
    const ai = m.def.ai, act = m.state === 'act', F = this.fxs, t = this.t;
    if (ai === 'dragon') {
      if (act && !v.breath) v.breath = this.add.image(0, 0, F.tex('breath'), 0).setDepth(35).setOrigin(0, 30 / 92);
      if (v.breath) { const q = Math.min(1, v.stT / 0.18); v.breath.setVisible(act); if (act) { v.breath.setPosition(x + m.face * MAW.x, y + MAW.y).setScale(m.face * q * 0.8, (0.5 + q * 0.5) * 0.95).setRotation(m.face * 0.16).setFrame(Math.floor(t / 0.032) % 10, false, false); if (Math.random() < dt * 40) F.img('spark', x + m.face * (80 + Math.random() * 110), y - 4 - Math.random() * 14, { tint: 0xd8f8ff, add: true, vx: m.face * 80, vy: -30, d: 0.5 }); this.shake(0.12); } }
      if (m.state === 'wind' && m.hits === 1 && Math.random() < dt * 50) { const a = (Math.random() - 0.5) * 1.6, d = 46 + Math.random() * 30; F.img('spark', x + m.face * (MAW.x + Math.cos(a) * d), y + MAW.y + Math.sin(a) * d, { tint: 0x9ff0ff, add: true, vx: -m.face * Math.cos(a) * d * 2.6, vy: -Math.sin(a) * d * 2.6, d: 0.36, fade: 'late', depth: 36 }); }
    }
    if (!act) return;
    if (ai === 'spin' && (v.stT % 0.12) < dt) { F.play('sweep', x, y - m.b.h * 0.5, { sx: v.stT % 0.24 < 0.12 ? 1 : -1, tint: 0xffe0a0, scale: m.b.w / 34, sy: 0.6, d: 0.16, alpha: 0.75 }); this.sp.dust(x, y, Math.random() < 0.5 ? 1 : -1, 0.8); }
    if ((ai === 'blood' || ai === 'guard' || ai === 'charge') && (v.stT % 0.06) < dt) { const i = this.add.image(v.s.x, v.s.y, v.s.texture.key, v.s.frame.name).setOrigin(v.s.originX, v.s.originY).setScale(v.s.scaleX, v.s.scaleY).setDepth(18).setAlpha(0.4).setTint(ai === 'blood' ? 0xff4058 : ai === 'guard' ? 0x8affe0 : 0xd8c8ff).setTintMode(Phaser.TintModes.FILL); this.tweens.add({ targets: i, alpha: 0, duration: 240, onComplete: () => i.destroy() }); }
  }
  private drawThings(a: number, dt: number) {
    const g = this.app.game!, c = g.c, t = this.t, me = g.me, F = this.fxs, live = new Set<number>();
    for (const s of g.shots) {
      live.add(s.id); let v = this.shots.get(s.id); const S = SHOTS[s.kind], A = fxAnim(S.k), k = S.s ?? 1;
      if (!v) this.shots.set(s.id, v = { o: this.add.image(s.x, s.y, F.tex(S.k), 0).setDepth(35).setOrigin(S.o?.[0] ?? A.ox, S.o?.[1] ?? A.oy).setAlpha(s.pal ? 0.6 : 1), t: 0, tr: 0, kind: s.kind }); v.t += dt; const x = s.x + s.vx * a / 60, y = s.y + s.vy * a / 60, grow = Math.min(1, 0.4 + v.t * 7), flat = S.turn === false; v.o.setPosition(x, y + (S.dy ?? 0)).setFrame(Math.floor(v.t / A.dur * A.n) % A.n, false, false);
      if (flat) v.o.setScale((s.vx < 0 ? -1 : 1) * grow * k, grow * (S.sy ?? k)); else v.o.setRotation(Math.atan2(s.vy, s.vx)).setScale(grow * k * (s.kind === 'orb' && s.r > 7 ? 1.4 : 1));
      if ((v.tr -= dt) <= 0) { const cut = s.kind === 'slash' || s.kind === 'moon', tall = s.kind === 'slash' ? 44 : s.kind === 'moon' ? 24 : 7; v.tr = 0.028 / F.amount; if (s.kind === 'gust') this.dust(x - Math.sign(s.vx) * 8, y + 9, -Math.sign(s.vx), 0.7); else F.img(cut ? 'spark' : 'glow', x - s.vx * 0.02, y + (Math.random() - 0.5) * tall, { tint: S.col, add: true, scale: cut ? 1 : 0.2 + s.r * 0.012, end: 0.3, d: 0.32, vx: s.vx * 0.1, vy: s.kind === 'fire' || s.kind === 'fox' ? -22 : 0, depth: 34, alpha: s.pal ? 0.5 : 0.9 }); }
    }
    for (const [id, v] of this.shots) if (!live.has(id)) { const c2 = SHOTS[v.kind].hit; if (c2 !== undefined) F.play('hit', v.o.x, v.o.y, { scale: 0.6, tint: c2 }); v.o.destroy(); this.shots.delete(id); }
    live.clear(); for (const d of g.drops) {
      live.add(d.id); let v = this.drops.get(d.id); if (!v) { const q = d.item?.quality ?? 0; v = { o: this.add.image(0, 0, 'p_' + d.kind).setDepth(22), ray: q > 0 ? this.add.image(0, 0, 'x_beam', 0).setDepth(21).setOrigin(0.5, 1).setTint(parseInt(QUALITIES[q].color.slice(1), 16)).setScale(0.3 + q * 0.08, 0.22 + q * 0.1) : null, t: 0 }; this.drops.set(d.id, v); if (d.item) v.o.setTint(parseInt(QUALITIES[q].color.slice(1), 16)); }
      v.t += dt; const k = Math.min(1, v.t / 0.16), y = d.b.y - 4 + (d.b.onGround || d.b.vy === 0 ? Math.sin(t * 4 + d.id) * 1.4 : 0); v.o.setPosition(d.b.x, y).setScale(k * (d.kind === 'gold' ? Math.cos(t * 5 + d.id) || 0.2 : 1), k).setRotation(d.kind === 'gold' ? 0 : Math.max(-1, Math.min(1, d.b.vx * 0.01))); v.ray?.setPosition(d.b.x, d.b.y + 1).setAlpha(k * (0.55 + Math.sin(t * 3 + d.id) * 0.15)).setFrame(Math.floor(t / 0.05) % 12, false, false); if (Math.random() < dt * 0.9) F.img('spark', d.b.x + (Math.random() - 0.5) * 8, y - 3, { add: true, d: 0.35, fade: 'in', tint: 0xfff4c8 });
    }
    for (const [id, v] of this.drops) if (!live.has(id)) { F.play('hit', v.o.x, v.o.y, { scale: 0.4, tint: GOLD }); v.o.destroy(); v.ray?.destroy(); this.drops.delete(id); }
    live.clear(); for (const h of g.hazards) {
      live.add(h.id); const col = { bolt: 0xc8b0ff, slam: 0xff5a48, myBolt: 0xff5a48, sword: TEAL, spike: 0xffa860, blood: BLOOD, blast: 0xff8a40 }[h.kind], fall = h.kind === 'bolt' || h.kind === 'sword'; let l = this.hz.get(h.id);
      if (!l) { l = [this.add.image(h.x, h.y, 'x_rune', 0).setDepth(17).setTint(col)]; if (fall || h.kind === 'blood') l.push(this.add.image(h.x, h.y, 'f_beam').setOrigin(0.5, 1).setDepth(16).setTint(col).setBlendMode('ADD').setDisplaySize(h.w, fall ? 240 : 150)); this.hz.set(h.id, l); }
      const k = 1 - Math.max(0, h.t) / h.dur; l[0].setDisplaySize(h.w * (1.5 - k * 0.45), Math.max(12, h.w * 0.3)).setFrame(Math.floor(t / 0.03) % 16, false, false).setAlpha(h.done ? 0 : 0.45 + k * 0.55 + Math.sin(t * 30) * 0.12 * k); l[1]?.setAlpha(h.done ? 0 : 0.08 + k * 0.3); if (h.done) continue;
      this.bars.fillStyle(col, 0.85).fillRect(h.x - h.w / 2 * k, h.y, h.w * k, 2).lineStyle(1, col, 0.8).strokeRect(h.x - h.w / 2, h.y - 1, h.w, 3);
      if (h.kind === 'blood' && Math.random() < dt * (10 + k * 30)) F.img('dot', h.x + (Math.random() - 0.5) * h.w, h.y - 1, { tint: 0xe02848, vy: -20 - k * 50, d: 0.5, scale: 0.6 }); if (h.kind === 'spike' && Math.random() < dt * (8 + k * 24)) F.img('dot', h.x + (Math.random() - 0.5) * h.w, h.y - 1, { tint: 0xb8a890, vy: -30 - k * 40, g: 200, d: 0.4, scale: 0.6 });
    }
    for (const [id, l] of this.hz) if (!live.has(id)) { l.forEach(o => o.destroy()); this.hz.delete(id); }
    const near = g.nearby();
    for (const p of this.props) {
      const d = g.map.props.find(k => k.id === p.id)!, st = g.propState(d), on = st === 'on', key = { herb: st === 'done' ? 'herb_done' : 'herb', bell: 'bell', lamp: st === 'done' ? 'lamp_on' : 'lamp', stele: p.id === 'stele_ma' ? 'stele_ma' : 'stele', chest: st === 'done' ? 'chest_done' : 'chest', board: 'board', altar: 'altar', jade: 'jade', cocoon: st === 'done' ? 'cocoon_done' : 'cocoon', ring: st === 'done' ? 'ring_done' : 'ring' }[d.kind];
      p.s.setTexture('p_' + key).setVisible(!((d.kind === 'ring' && st === 'off') || (d.kind === 'jade' && st !== 'on'))); if (d.kind === 'ring' && on) p.s.setRotation(t * 0.8).setScale(1 + Math.sin(t * 3) * 0.05); if (d.kind === 'jade') p.s.y = d.y * 16 - 6 + Math.sin(t * 2.4) * 3; if (d.kind === 'bell') p.s.setRotation(Math.sin(t * 2 + d.x) * (st === 'done' ? 0.25 : 0.08)); if (d.kind === 'herb') p.s.setRotation(Math.sin(t * 1.8 + d.x) * 0.07); if (d.kind === 'chest' && on) { const q = (t * 0.45 + d.x * 0.1) % 1; p.s.setRotation(q > 0.82 ? Math.sin(q * 160) * 0.05 : 0); }
      const lit = (on && d.kind !== 'board') || (d.kind === 'lamp' && st === 'done'); p.glow.setVisible(lit).setAlpha(d.kind === 'herb' ? 0.24 + Math.sin(t * 3) * 0.1 : 0.45 + Math.sin(t * 3) * 0.2 + (d.kind === 'lamp' ? Math.sin(t * 17 + d.x) * 0.05 : 0)).setScale(d.kind === 'lamp' ? 2.4 : d.kind === 'ring' ? 1.1 : 0.9); if (lit && d.kind !== 'lamp' && Math.random() < dt * 2.4) F.img('spark', p.s.x + (Math.random() - 0.5) * 20, d.y * 16 - 6 - Math.random() * 10, { tint: GOLD, add: true, vy: -18, d: 0.9, fade: 'in' }); p.name.setVisible(near?.kind === 'prop' && near.prop.id === p.id && d.kind !== 'herb');
    }
    for (const p of this.portals) { const lock = g.gate(p.p), n = Math.abs(me.x - p.s.x); p.t += dt * (lock ? 0.3 : n < 60 ? 1.8 : 1); p.s.setFrame(Math.floor(p.t / 1.3 * 18) % 18, false, false).setTint(lock ? 0x8a6a78 : 0xffffff).setAlpha(lock ? 0.4 : 0.95).setScale(1 + Math.sin(t * 2) * 0.03, 1 + Math.cos(t * 2) * 0.03); p.name.setAlpha(Math.max(0, Math.min(1, (150 - n) / 40))).setColor(lock ? '#c09aa4' : '#cfeaff'); if (!lock && n < this.vw && Math.random() < dt * 7) { const q = Math.random() * 6.28; F.img('spark', p.s.x + Math.cos(q) * 26, p.s.y + Math.sin(q) * 34, { tint: 0x9fe4ff, add: true, vx: -Math.cos(q) * 30, vy: -Math.sin(q) * 38, d: 0.7, fade: 'in', depth: 6 }); } }
    for (const n of this.npcs) { const talk = Math.abs(me.x - n.x) < 46, k = talkTo(c, n.id as NpcId).action, dir = n.id === 'dai_nguu' || n.id === 'hoa_lao' ? 1 : me.x < n.x ? -1 : 1; n.s.setFrame(Math.floor(((t + n.p) / NPC.dur % 1) * NPC.n), false, false).setScale(dir, 1); void talk; n.mark.setVisible(!!k).setTexture(k === 'accept' ? 'f_mark' : 'f_markDone').setY(n.y - 66 + Math.abs(Math.sin(t * 3.4)) * -4).setScale(1 + Math.max(0, -Math.sin(t * 6.8)) * 0.08, 1 - Math.max(0, -Math.sin(t * 6.8)) * 0.1); }
  }
  private camera(x: number, y: number, dt: number) {
    const g = this.app.game!, m = g.map, cam = this.cameras.main, W = m.tiles.w * 16, H = m.tiles.h * 16, me = g.me, moving = Math.abs(me.vx) > 20;
    // nhìn trước theo hướng chạy, đuổi theo mượt hai nấc
    this.lead += ((moving ? me.face * 34 : me.face * 16) - this.lead) * (1 - Math.exp(-dt * (moving ? 2.6 : 1.4))); this.cx += (x + this.lead - this.cx) * (1 - Math.exp(-dt * 9)); const dy = y - 34 - this.cy, fast = me.onGround || me.flying || Math.abs(dy) > 46; this.cy += dy * (1 - Math.exp(-dt * (fast ? 7 : 2.2)));
    const low = isTouch && this.vh > this.vw ? this.vh * 0.17 : 0, hw = this.vw / 2, hh = this.vh / 2, cx = W < this.vw ? W / 2 : Math.max(hw, Math.min(W - hw, this.cx)), cy = H + low < this.vh ? H + low - hh : Math.max(hh, Math.min(H + low - hh, this.cy));
    this.trauma = Math.max(0, this.trauma - dt * 1.9); this.kick *= Math.exp(-dt * 12); this.punch *= Math.exp(-dt * 11); const s = this.trauma ** 2 * 9, t = this.t, nx = (Math.sin(t * 71) + Math.sin(t * 47 + 1)) * 0.5 * s + this.kick, ny = (Math.sin(t * 83 + 2) + Math.sin(t * 59)) * 0.5 * s, r = (v: number) => Math.round(v * this.z) / this.z;
    cam.setScroll(r(cx + nx) - cam.width / 2, r(cy + ny) - cam.height / 2).setZoom(this.z * (1 + this.punch));
  }
  private drawGuide() {
    const g = this.app.game!, w = this.app.way, cam = this.cameras.main; this.arrow.setVisible(false); this.edge.setVisible(false); this.edgeT.setVisible(false); if (!w || g.trib) return;
    const gx = w.x * 16 + (Number.isInteger(w.x) ? 8 : 0), gy = w.y * 16, npc = this.app.gd?.act === 'talk' && !w.portal, hunt = !w.portal && (this.app.gd?.act === 'kill' || this.app.gd?.act === 'grind');
    const mx = cam.scrollX + cam.width / 2, my = cam.scrollY + cam.height / 2, hw = this.vw / 2, hh = this.vh / 2, inside = Math.abs(gx - mx) < hw - 8 && gy - 30 > my - hh + 10 && gy < my + hh + 10;
    if (inside) { if (!npc && !hunt) this.arrow.setVisible(true).setPosition(gx, gy - (w.portal || this.app.gd?.act === 'ui' ? 72 : 46) + Math.sin(this.t * 5) * 3); return; }
    const dx = gx - mx, dy = gy - 20 - my, sc = Math.min((hw - 22) / Math.max(1, Math.abs(dx)), (hh * 0.5) / Math.max(1, Math.abs(dy))), css = window.devicePixelRatio > 1 ? this.z / Math.min(2, window.devicePixelRatio) : this.z, ey = my + dy * sc;
    let ex = mx + dx * sc; if ((ey - my + hh) * css < 250) ex = Math.min(ex, mx + hw - 285 / css); if ((ey - my + hh) * css < 135) ex = Math.max(ex, mx - hw + 320 / css); // né bảng nhiệm vụ và ô nhân vật
    this.edge.setVisible(true).setPosition(ex + Math.sin(this.t * 6) * 2 * Math.sign(dx), ey).setRotation(Math.atan2(dy, dx) - Math.PI / 2); this.edgeT.setVisible(true).setText(`${Math.round(Math.hypot(gx - g.me.x, gy - g.me.y) / 16)} bước`).setPosition(ex, ey - 9);
  }
}
