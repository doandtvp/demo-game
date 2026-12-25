import * as Phaser from 'phaser';
import { ACT, GameEvent, MAPS, MapDef, NetGame, NPCS, npcsOf, Other, portalLock, QUALITIES, talkTo } from '@ctl/shared';
import type { App } from './app';
import { bakeMap, fxArt, hills, mist, PAL, propArt, sky, sun } from './art/env';
import { HERO, heroStrip, HF } from './art/hero';
import { MOB_ART, npcSheet, Sheet } from './art/mobs';

type Img = Phaser.GameObjects.Image; type Txt = Phaser.GameObjects.Text;
interface Fx { o: Img | Txt; t: number; d: number; f: (k: number, dt: number) => void }
interface MobView { s: Img; name: Txt; sheet: Sheet; anim: number }
interface Anim { k: string; t: number; d: number; n: number }
interface PalView { s: Img; name: Txt; sword: Img; aura: Img; key: string; anim: Anim; run: number }
const FONT = '"Be Vietnam Pro", sans-serif';

export class WorldScene extends Phaser.Scene {
  app!: App; z = 3; private built = ''; private bgs: { o: Phaser.GameObjects.TileSprite; f: number; fy: number; drift: number; y: number }[] = []; private skyImg!: Img; private sunImg!: Img; private layers: Img[] = [];
  private me!: Img; private meKey = ''; private sword!: Img; private mobs = new Map<number, MobView>(); private npcs: { id: string; s: Img; mark: Img; name: Txt; x: number; y: number }[] = []; private props: { id: string; s: Img; glow: Img; name: Txt; kind: string }[] = []; private portals: { s: Img; name: Txt; p: MapDef['portals'][number] }[] = [];
  private shots = new Map<number, Img>(); private drops = new Map<number, Img>(); private hz = new Map<number, Img[]>(); private fx: Fx[] = []; private bars!: Phaser.GameObjects.Graphics; private amb: { o: Img; vx: number; vy: number; p: number }[] = [];
  private arrow!: Img; private edge!: Img; private edgeT!: Txt; private tgt!: Img; private dark!: Img; private flash = 0; private flashCol = 0xffffff; private flashR!: Phaser.GameObjects.Rectangle; private shake = 0; private anim: Anim = { k: '', t: 0, d: 0, n: 0 }; private pals = new Map<number, PalView>(); private says = new Map<number, { o: Txt; t: number }>(); private runT = 0; private cx = 0; private cy = 0; private sheets = new Map<string, Sheet>(); private shield: Img[] = []; private t = 0; private trail = 0; private npcSig = '';
  constructor() { super('world'); }

  create() {
    const add = (k: string, c: HTMLCanvasElement) => { if (!this.textures.exists(k)) this.textures.addCanvas(k, c); };
    for (const [k, c] of Object.entries(propArt())) add('p_' + k, c); for (const [k, c] of Object.entries(fxArt())) add('f_' + k, c);
    for (const [k, f] of Object.entries(MOB_ART)) this.sheet('m_' + k, f()); for (const k of Object.keys(NPCS)) this.sheet('n_' + k, npcSheet(k as keyof typeof NPCS));
    this.heroTex('shadow_kiem', { cls: 'kiem', robe: 0, weapon: 0, shadow: true }); this.heroTex('shadow_phap', { cls: 'phap', robe: 0, weapon: 0, shadow: true });
    this.bars = this.add.graphics().setDepth(45); this.me = this.add.image(0, 0, 'shadow_kiem').setDepth(30).setVisible(false); this.sword = this.add.image(0, 0, 'f_flysword').setDepth(29).setVisible(false);
    this.arrow = this.add.image(0, 0, 'f_arrow').setDepth(60).setVisible(false); this.edge = this.add.image(0, 0, 'f_arrow').setDepth(60).setVisible(false); this.edgeT = this.text('', 7, '#ffe9a8').setDepth(60).setVisible(false); this.tgt = this.add.image(0, 0, 'f_target').setDepth(18).setVisible(false);
    this.dark = this.add.image(0, 0, 'f_dark_v').setDepth(50).setVisible(false); this.flashR = this.add.rectangle(0, 0, 10, 10, 0xffffff, 0).setScrollFactor(0).setDepth(90);
    for (let i = 0; i < 6; i++) this.shield.push(this.add.image(0, 0, 'f_sword').setDepth(31).setVisible(false).setScale(0.5));
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => this.click(p));
    this.fit(); this.scale.on('resize', () => this.fit());
  }
  private sheet(k: string, s: Sheet) { const t = this.textures.addCanvas(k, s.c)!; for (let i = 0; i < s.n; i++) t.add(i, 0, i * s.w, 0, s.w, s.h); this.sheets.set(k, s); }
  private heroTex(k: string, o: Parameters<typeof heroStrip>[0]) { if (this.textures.exists(k)) return; const c = heroStrip(o), t = this.textures.addCanvas(k, c)!; for (let i = 0; i < c.width / HERO.w; i++) t.add(i, 0, i * HERO.w, 0, HERO.w, HERO.h); }
  private text(s: string, size: number, col: string, stroke = '#17131f') { return this.add.text(0, 0, s, { fontFamily: FONT, fontSize: `${size * this.z}px`, fontStyle: '600', color: col, stroke, strokeThickness: Math.max(2, this.z * 1.1) }).setScale(1 / this.z).setOrigin(0.5, 1); }
  get vw() { return this.scale.width / this.z; } get vh() { return this.scale.height / this.z; }
  private fit() { const h = this.scale.height, w = this.scale.width; const z = Math.max(1, Math.round(Math.min(h / 290, w / 300))); if (z !== this.z) { this.z = z; this.built = ''; } this.cameras.main.setZoom(this.z); this.layoutBg(); }
  private layoutBg() {
    if (!this.skyImg) return; const w = this.scale.width, h = this.scale.height;
    this.skyImg.setPosition(w / 2, h / 2).setDisplaySize(this.vw + 4, this.vh + 4); this.sunImg?.setPosition(w / 2 + this.vw * 0.24, h / 2 - this.vh * 0.26); for (const b of this.bgs) b.o.setPosition(w / 2, h / 2 + this.vh / 2 + b.y).setSize(this.vw + 4, b.o.height); this.flashR.setPosition(w / 2, h / 2).setSize(this.vw + 4, this.vh + 4);
  }
  reset() { this.built = ''; this.meKey = ''; }

  // ---------- Dựng bản đồ ----------
  private build(m: MapDef) {
    this.built = m.id;
    for (const o of [this.skyImg, this.sunImg, ...this.bgs.map(b => b.o), ...this.layers]) o?.destroy(); this.layers = []; this.bgs = [];
    for (const v of this.mobs.values()) { v.s.destroy(); v.name.destroy(); } this.mobs.clear(); for (const l of [this.shots, this.drops]) { for (const o of l.values()) o.destroy(); l.clear(); } for (const l of this.hz.values()) for (const o of l) o.destroy(); this.hz.clear();
    for (const p of this.props) { p.s.destroy(); p.glow.destroy(); p.name.destroy(); } for (const p of this.portals) { p.s.destroy(); p.name.destroy(); } this.props = []; this.portals = []; for (const a of this.amb) a.o.destroy(); this.amb = []; for (const f of this.fx) f.o.destroy(); this.fx = []; for (const v of this.pals.values()) this.killPal(v); this.pals.clear(); for (const v of this.says.values()) v.o.destroy(); this.says.clear(); this.npcSig = '';
    const T = this.textures, th = m.theme, P = PAL[th], tex = (k: string, f: () => HTMLCanvasElement) => { if (!T.exists(k)) T.addCanvas(k, f()); return k; };
    this.skyImg = this.add.image(0, 0, tex('sky_' + th, () => sky(th))).setScrollFactor(0).setDepth(-100); T.get('sky_' + th).setFilter(Phaser.Textures.FilterMode.LINEAR);
    this.sunImg = this.add.image(0, 0, tex('sun_' + (P.sun ?? 'none'), () => sun(P.sun ?? '#000000'))).setScrollFactor(0).setDepth(-99).setVisible(!!P.sun);
    for (let l = 0; l < 3; l++) this.bgs.push({ o: this.add.tileSprite(0, 0, 100, 220, tex(`hill_${th}_${l}`, () => hills(th, l))).setOrigin(0.5, 1).setScrollFactor(0).setDepth(-90 + l * 2), f: 0.08 + l * 0.11, fy: 0.03 + l * 0.05, drift: 0, y: [-26, -8, 14][l] });
    for (let l = 0; l < 2; l++) this.bgs.push({ o: this.add.tileSprite(0, 0, 100, 90, tex('mist_' + th, () => mist(th))).setOrigin(0.5, 1).setScrollFactor(0).setDepth(-87 + l * 3), f: 0.14 + l * 0.18, fy: 0.05, drift: 5 + l * 6, y: th === 'clouds' ? 6 - l * 40 : -10 + l * 12 });
    if (!T.exists(`map_${m.id}_b`)) { const b = bakeMap(m); T.addCanvas(`map_${m.id}_b`, b.back); T.addCanvas(`map_${m.id}_f`, b.front); }
    this.layers.push(this.add.image(0, 0, `map_${m.id}_b`).setOrigin(0).setDepth(0), this.add.image(0, 0, `map_${m.id}_f`).setOrigin(0).setDepth(8));
    for (const p of m.portals) { const x = p.x * 16 + 8, y = p.y * 16; this.portals.push({ p, s: this.add.image(x, y - 24, 'f_portal').setDepth(5).setBlendMode('ADD'), name: this.text(MAPS[p.to].name, 7, '#cfeaff').setPosition(x, y - 50).setDepth(44) }); }
    for (const p of m.props) { const x = p.x * 16 + 8, y = p.y * 16, air = p.kind === 'bell' || p.kind === 'ring'; this.props.push({ id: p.id, kind: p.kind, s: this.add.image(x, air ? y - 16 : y + 1, 'p_stele').setOrigin(0.5, air ? 0.5 : 1).setDepth(p.kind === 'ring' ? 32 : 10), glow: this.add.image(x, y - 14, 'f_glowGold').setDepth(9).setBlendMode('ADD'), name: this.text(p.name, 7, '#ffe9b8').setPosition(x, y - 42).setDepth(44) }); }
    const kind = { village: 'petal', field: 'dot', bamboo: 'leaf', cave: 'dot', storm: 'dot', clouds: 'petal' }[th], col = parseInt(P.dust.slice(1), 16);
    for (let i = 0; i < 34; i++) { const up = th === 'cave' || th === 'storm'; this.amb.push({ o: this.add.image(Math.random() * this.vw, Math.random() * this.vh, 'f_' + kind).setTint(col).setAlpha(0.3 + Math.random() * 0.5).setDepth(i % 3 ? 7 : 42).setScale(kind === 'dot' ? 0.34 + Math.random() * 0.4 : 1), vx: up ? 4 : 10 + Math.random() * 16, vy: up ? -6 - Math.random() * 10 : 8 + Math.random() * 14, p: Math.random() * 6 }); }
    this.dark.setVisible(th === 'cave'); const g = this.app.game!; this.cx = g.me.x; this.cy = g.me.y - 30; this.layoutBg();
  }
  private buildNpcs() {
    const g = this.app.game!, l = npcsOf(g.c, g.map), sig = g.map.id + l.map(n => n.id + n.x).join(); if (sig === this.npcSig) return; this.npcSig = sig;
    for (const n of this.npcs) { n.s.destroy(); n.mark.destroy(); n.name.destroy(); }
    this.npcs = l.map(n => { const sh = this.sheets.get('n_' + n.id)!, x = n.x * 16 + 8, y = n.y * 16; return { id: n.id, x, y, s: this.add.image(x, y + 1, 'n_' + n.id, 0).setOrigin(0.5, (sh.fy + 1) / sh.h).setDepth(12), mark: this.add.image(x, y - 50, 'f_mark').setDepth(46), name: this.text(NPCS[n.id].name, 7.5, '#bff5c8').setPosition(x, y - 37).setDepth(44) }; });
  }
  private click(p: Phaser.Input.Pointer) {
    const g = this.app.game; if (!g || this.app.ui.blocking) return; const w = this.cameras.main.getWorldPoint(p.x, p.y);
    const m = g.mobs.find(k => g.active(k) && Math.abs(k.b.x - w.x) < k.b.w / 2 + 10 && w.y < k.b.y + 8 && w.y > k.b.y - k.b.h - 12); if (m) { this.app.keys.pick = m.id; return; }
    if (this.app.link && this.app.ui.social.at(w.x, w.y)) { void this.app.ui.social.openPanel(); return; }
    const n = this.npcs.find(k => Math.abs(k.x - w.x) < 16 && w.y < k.y + 6 && w.y > k.y - 50); if (n) this.app.goNpc(n.id as keyof typeof NPCS, Math.floor(n.x / 16), n.y / 16);
  }

  // ---------- Hiệu ứng ----------
  private pop(k: string, x: number, y: number, d: number, f: (o: Img, k: number, dt: number) => void, o: { tint?: number; add?: boolean; depth?: number; scale?: number; ox?: number; oy?: number } = {}) {
    const i = this.add.image(x, y, 'f_' + k).setDepth(o.depth ?? 40).setScale(o.scale ?? 1).setOrigin(o.ox ?? 0.5, o.oy ?? 0.5); if (o.tint !== undefined) i.setTint(o.tint); if (o.add) i.setBlendMode('ADD');
    f(i, 0, 0); this.fx.push({ o: i, t: 0, d, f: (kk, dt) => f(i, kk, dt) }); return i;
  }
  private burst(k: string, x: number, y: number, n: number, sp: number, tint: number, d = 0.45, grav = 200, scale = 1) {
    for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, v = sp * (0.4 + Math.random() * 0.6); let vx = Math.cos(a) * v, vy = Math.sin(a) * v - sp * 0.3; this.pop(k, x, y, d * (0.7 + Math.random() * 0.6), (o, q, dt) => { vy += grav * dt; o.x += vx * dt; o.y += vy * dt; vx *= 0.97; o.setAlpha(1 - q * q); }, { tint, scale }); }
  }
  private numN = 0; private numT = 0;
  /** Số sát thương bay lên. Các số ra sát nhau thì xếp bậc để không đè lên nhau. */
  private num(s: string, x: number, y: number, size: number, col: string, d = 0.8) { this.numN = this.t - this.numT < 0.22 ? (this.numN + 1) % 5 : 0; this.numT = this.t; y -= this.numN * 9; x += (this.numN % 2 ? 1 : -1) * Math.ceil(this.numN / 2) * 7; const t = this.text(s, size, col).setPosition(x, y).setDepth(70), y0 = y, b = 1 / this.z; this.fx.push({ o: t, t: 0, d, f: k => { t.y = y0 - 22 * (1 - (1 - k) ** 3); t.setAlpha(k > 0.6 ? (1 - k) / 0.4 : 1); t.setScale(b * (k < 0.12 ? 0.6 + k * 5 : 1.2 - Math.min(0.2, (k - 0.12) * 1.2))); } }); }
  private flashIt(a: number, c: number) { this.flash = a; this.flashCol = c; }
  private ring(x: number, y: number, r: number, tint: number, d = 0.4) { this.pop('ringfx', x, y, d, (o, k) => o.setScale((0.2 + k * 0.9) * r / 46).setAlpha(1 - k), { tint, add: true }); }
  on(e: GameEvent) {
    const g = this.app.game!, me = g.me, face = me.face;
    switch (e.t) {
      case 'dmg': {
        if (e.mine) { this.num(String(e.n), e.x, e.y - 4, e.crit ? 13 : 9, e.crit ? '#ffd23a' : e.el ? '#9dffb8' : '#ffffff', e.crit ? 1 : 0.75); this.burst('spark', e.x, e.y + 14, e.crit ? 7 : 3, 110, e.crit ? 0xffd23a : 0xffffff, 0.3, 100); if (e.crit) { this.shake = Math.max(this.shake, 2.4); this.app.freeze = 38; } }
        else { this.num('-' + e.n, e.x, e.y, 11, '#ff5a5a', 0.9); this.shake = Math.max(this.shake, 3); this.burst('spark', me.x, me.y - 14, 5, 90, 0xff5a5a); }
        break;
      }
      case 'miss': this.num(e.mine ? 'Hụt' : 'Né!', e.x, e.y, 8, e.mine ? '#b8c0cc' : '#8ae0ff'); break;
      case 'heal': this.num('+' + e.n, me.x, me.y - 32, 10, e.mp ? '#7ab8ff' : '#6fe88a', 1); this.burst('dot', me.x, me.y - 14, 12, 50, e.mp ? 0x7ab8ff : 0x6fe88a, 0.8, -90, 0.7); break;
      case 'motion':
        if (e.m === 'dash') { this.anim = { k: 'dash', t: 0, d: 0.2, n: 0 }; for (let i = 0; i < 4; i++) this.time.delayedCall(i * 45, () => this.ghost()); }
        else if (e.m === 'airjump') { this.ring(me.x, me.y, 18, 0xbfeaff, 0.35); this.burst('dot', me.x, me.y, 8, 60, 0xd8f4ff, 0.4, -20, 0.6); } else if (e.m === 'land' || e.m === 'jump') for (const s of [-1, 1]) this.pop('puff', me.x + s * 4, me.y - 2, 0.3, (o, k, dt) => { o.x += s * 40 * dt; o.setScale(0.35 + k * 0.35).setAlpha(0.6 * (1 - k)); });
        break;
      case 'swing': this.anim = { k: 'atk', t: 0, d: e.combo === 2 ? 0.36 : 0.28, n: e.combo };
        if (g.c.cls === 'kiem') this.time.delayedCall(70, () => this.pop('arc' + e.combo, me.x + face * 12, me.y - 16, 0.18, (o, k) => o.setPosition(me.x + face * (12 + k * 8), me.y - 16).setAlpha(1 - k * k).setScale(face * (0.95 + k * 0.2), 0.95 + k * 0.2), { add: true, depth: 41 })); break;
      case 'cast': this.anim = { k: 'cast', t: 0, d: 0.34, n: 0 }; this.ring(me.x, me.y - 14, 26, g.c.cls === 'kiem' ? 0x7fd4ff : 0xc79bff); this.burst('spark', me.x, me.y - 22, 8, 80, g.c.cls === 'kiem' ? 0x9fe4ff : 0xd8b8ff, 0.4, -60); break;
      case 'fx': this.fxEvent(e); break;
      case 'die': { const v = this.mobs.get(e.mob); if (v) { const s = v.s; v.name.destroy(); this.mobs.delete(e.mob); s.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL); this.fx.push({ o: s, t: 0, d: 0.4, f: k => { s.setAlpha(1 - k); s.y -= 0.3; s.scaleY = Math.abs(s.scaleX) * (1 - k * 0.4); } }); }
        this.burst('dot', e.x, e.y - 12, e.elite || e.type === 'lang_vuong' ? 40 : 14, e.type === 'lang_vuong' ? 160 : 80, 0xa88af0, 0.7, -70, 0.8); if (e.type === 'lang_vuong') { this.shake = 10; this.flashIt(0.8, 0xffffff); } break; }
      case 'exp': this.num(`+${e.n} exp`, me.x + 4, me.y - 44, 7, '#d8b8ff', 1.1); break;
      case 'level': this.ring(me.x, me.y - 14, 70, 0xffe08a, 0.8); this.ring(me.x, me.y - 14, 46, 0xffffff, 0.6); for (let i = 0; i < 7; i++) this.pop('beam', me.x - 21 + i * 7, me.y + 2, 0.9, (o, k) => o.setScale(0.6, 0.3 + Math.sin(k * 3.1) * (0.8 - Math.abs(i - 3) * 0.15)).setAlpha((1 - k) * 0.7), { tint: 0xffe08a, add: true, oy: 1 }); this.burst('spark', me.x, me.y - 14, 26, 150, 0xffe08a, 0.9, -40); break;
      case 'secret': this.burst('spark', me.x, me.y - 10, 30, 130, 0xffe08a, 1, -30); this.ring(me.x, me.y - 14, 60, 0xffe08a, 0.7); break;
      case 'prop': this.ring(e.prop.x * 16 + 8, e.prop.y * 16 - 16, 36, 0xffe6a0, 0.5); this.burst('spark', e.prop.x * 16 + 8, e.prop.y * 16 - 16, 12, 90, 0xfff0c0, 0.6, 0); break;
      case 'boss': this.shake = 7; this.flashIt(0.35, e.k === 'rage' ? 0xff3040 : 0x2a1040); break;
      case 'trib': if (e.k === 'wave') this.flashIt(0.7, 0xe0d0ff); if (e.k === 'win') { this.flashIt(1, 0xfff4d0); this.shake = 8; this.burst('spark', me.x, me.y - 20, 50, 220, 0xffe08a, 1.6, -60); } if (e.k === 'lose') this.flashIt(0.8, 0x400818); break;
      case 'map': this.flashIt(1, 0x0c0a14); break;
    }
  }
  private ghost() { const g = this.app.game; if (!g) return; const s = this.me; const i = this.add.image(s.x, s.y, s.texture.key, s.frame.name).setOrigin(s.originX, s.originY).setScale(s.scaleX, s.scaleY).setDepth(28).setTint(0x8ae0ff).setTintMode(Phaser.TintModes.FILL).setAlpha(0.5); this.fx.push({ o: i, t: 0, d: 0.3, f: k => i.setAlpha(0.5 * (1 - k)) }); }
  private fxEvent(e: Extract<GameEvent, { t: 'fx' }>) {
    const { x, y } = e, r = e.r ?? 30;
    if (e.k === 'boom') { this.pop('glow', x, y, 0.3, (o, k) => o.setScale(1 + k * 1.2).setAlpha(1 - k), { tint: 0xff9040, add: true }); this.ring(x, y, r, 0xffb060); this.burst('dot', x, y, 16, 150, 0xffa040, 0.5, 120); this.shake = Math.max(this.shake, 3); }
    if (e.k === 'puff') this.burst('dot', x, y, 5, 50, 0xd8c8ff, 0.3);
    if (e.k === 'ice') { for (let i = -2; i <= 2; i++) this.pop('ice', x + i * 24, y + 2, 1.1, (o, k) => o.setScale(1, Math.min(1, k * 8) * (1 - Math.abs(i) * 0.14)).setAlpha(k > 0.7 ? (1 - k) / 0.3 : 1), { oy: 1, depth: 26 }); this.ring(x, y - 10, r, 0xa8e4ff); this.burst('spark', x, y - 14, 14, 90, 0xd8f6ff, 0.6, 60); }
    if (e.k === 'thunder' || e.k === 'bolt' || e.k === 'myBolt') { const own = e.k === 'thunder'; this.pop('bolt' + Math.floor(Math.random() * 3), x, y + 2, 0.28, (o, k) => o.setAlpha(1 - k * k).setScale(own ? 1 : 1.3 * (r / 17), own ? 0.9 : 1.6), { oy: 1, add: true, depth: 43 }); this.pop('glow', x, y - 4, 0.35, (o, k) => o.setScale(2 - k, 0.7).setAlpha(1 - k), { tint: 0xc8b8ff, add: true }); this.burst('spark', x, y - 4, 8, 120, 0xe8e0ff, 0.4); this.shake = Math.max(this.shake, own ? 2 : 3.4); if (!own) this.flash = Math.max(this.flash, 0.16); }
    if (e.k === 'swords') for (let i = 0; i < 6; i++) { const sx = x - 52 + Math.random() * 104; this.pop('sword', sx, y - 130, 0.26, (o, k) => { o.y = y - 130 + Math.min(1, k * 1.6) * 108; o.setAlpha(k > 0.75 ? (1 - k) * 4 : 1); }, { depth: 41 }); }
    if (e.k === 'slam') { this.shake = 7; for (const s of [-1, 1]) for (let i = 0; i < 6; i++) this.pop('puff', x + s * i * 8, y - 3, 0.5, (o, k, dt) => { o.x += s * (40 + i * 14) * dt; o.y -= 14 * dt; o.setScale(0.6 + k).setAlpha(0.8 * (1 - k)); }, { tint: 0xb8a8d8 }); this.burst('dot', x, y - 6, 18, 170, 0x9a8ac8, 0.6, 320); }
    if (e.k === 'shadowSwing') this.pop('arc0', x, y, 0.2, (o, k) => o.setScale(r, 1).setAlpha(1 - k), { tint: 0xff4a6a, add: true });
  }

  // ---------- Vẽ mỗi khung ----------
  update(_t: number, ms: number) {
    const dt = Math.min(0.05, ms / 1000); this.app.update(ms); this.t += dt;
    const g = this.app.game; if (!g) return; if (this.built !== g.map.id) this.build(g.map); this.buildNpcs();
    const a = this.app.alpha, L = (p: number, q: number) => p + (q - p) * a, me = g.me, net = g instanceof NetGame ? g : null, x = L(g.px, me.x) + (net?.ox ?? 0), y = L(g.py, me.y) + (net?.oy ?? 0);
    this.drawMe(x, y, dt); this.drawMobs(a, dt); if (net) this.drawPals(net, a, dt, x, y); this.drawThings(a); this.drawFx(dt); this.camera(x, y, dt); this.drawGuide();
    const cam = this.cameras.main, sx = cam.scrollX + cam.width / 2 - this.vw / 2, sy = cam.scrollY + cam.height / 2 - this.vh / 2, mapH = g.map.tiles.h * 16;
    for (const b of this.bgs) { b.o.tilePositionX = sx * b.f + this.t * b.drift; b.o.y = this.scale.height / 2 + this.vh / 2 + b.y + Math.max(-20, Math.min(90, (mapH - this.vh - sy) * b.fy)); }
    for (const p of this.amb) { p.o.x += (p.vx + Math.sin(this.t * 1.5 + p.p) * 9) * dt; p.o.y += p.vy * dt; if (p.o.x > sx + this.vw + 8) p.o.x -= this.vw + 14; if (p.o.x < sx - 8) p.o.x += this.vw + 14; if (p.o.y > sy + this.vh + 8) p.o.y -= this.vh + 14; if (p.o.y < sy - 8) p.o.y += this.vh + 14; }
    if (this.dark.visible) this.dark.setPosition(x, y - 14).setDisplaySize(this.vw * 2.1, this.vw * 2.1);
    this.flash = Math.max(0, this.flash - dt * 2.6); this.flashR.setFillStyle(this.flashCol, Math.min(1, this.flash));
  }
  private drawMe(x: number, y: number, dt: number) {
    const g = this.app.game!, m = g.me, c = g.c, k = `hero_${c.cls}_${c.equip.ao?.tier ?? 0}_${c.equip.vu_khi?.tier ?? 0}`;
    if (k !== this.meKey) { this.heroTex(k, { cls: c.cls, robe: c.equip.ao?.tier ?? 0, weapon: c.equip.vu_khi?.tier ?? 0 }); this.me.setTexture(k, 0).setOrigin(HERO.fx / HERO.w, HERO.fy / HERO.h).setVisible(true); this.meKey = k; }
    const an = this.anim; an.t += dt; if (an.t >= an.d) an.k = ''; this.runT = Math.abs(m.vx) > 12 ? this.runT + dt * Math.abs(m.vx) / 118 : 0;
    const f = this.pose({ dead: g.deadT > 0, dash: m.dashT > 0, hurt: g.hurtT > 0.1, flying: m.flying, ground: m.onGround, vx: m.vx, vy: m.vy }, an, this.runT);
    this.me.setPosition(x, y + (m.flying ? Math.sin(this.t * 3) * 1.5 : 0)).setFrame(f).setScale(m.face, 1); if (g.invul > 0 && g.hurtT <= 0 && m.dashT <= 0 && g.deadT <= 0 && !g.trib?.over) this.me.setAlpha(Math.sin(this.t * 40) > 0 ? 0.55 : 1); else this.me.setAlpha(1);
    if (g.hurtT > 0.15) this.me.setTint(0xff7070).setTintMode(Phaser.TintModes.MULTIPLY); else this.me.clearTint();
    this.sword.setVisible(m.flying).setPosition(x, y + 2 + Math.sin(this.t * 3) * 1.5).setScale(m.face, 1).setRotation(m.vy * 0.0012 * m.face);
    if (m.flying && (this.trail -= dt) <= 0) { this.trail = 0.04; this.pop('dot', x - m.face * 20, y + 3 + Math.random() * 3, 0.6, (o, q, d) => { o.x -= m.face * 24 * d; o.setAlpha(0.8 * (1 - q)); }, { tint: 0x9fe4ff, add: true, depth: 28 }); }
    this.shield.forEach((s, i) => { const on = g.shield > 0, an2 = this.t * 4 + i * 1.047; s.setVisible(on); if (on) s.setPosition(x + Math.cos(an2) * 24, y - 14 + Math.sin(an2) * 7).setDepth(Math.sin(an2) > 0 ? 31 : 27).setAlpha(Math.min(1, g.shield)); });
  }
  /** Chọn khung hình cho một nhân vật, dùng chung cho mình và người chơi khác. */
  private pose(m: { dead: boolean; dash: boolean; hurt: boolean; flying: boolean; ground: boolean; vx: number; vy: number }, an: Anim, run: number): number {
    if (m.dead) return HF.dead[0]; if (m.dash) return HF.dash[0]; if (an.k === 'atk') return HF.atk[an.n * 2 + (an.t < 0.08 ? 0 : 1)]; if (an.k === 'cast') return HF.cast[an.t < 0.12 ? 0 : 1]; if (m.hurt) return HF.hurt[0];
    if (m.flying) return HF.fly[Math.floor(this.t * 5) % 2]; if (!m.ground && Math.abs(m.vy) > 20) return m.vy < 0 ? HF.jump[0] : HF.fall[0]; if (Math.abs(m.vx) > 12) return HF.run[Math.floor(run * 11) % 6]; return HF.idle[Math.floor(this.t * 3.4) % 4];
  }
  // ---------- Người chơi khác ----------
  private killPal(v: PalView) { v.s.destroy(); v.name.destroy(); v.sword.destroy(); v.aura.destroy(); }
  private drawPals(g: NetGame, a: number, dt: number, mx: number, my: number) {
    const b = this.bars, crowd = g.others.size > 12;
    for (const o of g.others.values()) {
      let v = this.pals.get(o.id); if (!v) this.pals.set(o.id, v = { s: this.add.image(0, 0, 'shadow_kiem').setDepth(27).setOrigin(HERO.fx / HERO.w, HERO.fy / HERO.h), name: this.text(o.name, 7, '#dfe8ff').setDepth(44), sword: this.add.image(0, 0, 'f_flysword').setDepth(26).setVisible(false), aura: this.add.image(0, 0, 'f_glow').setDepth(26).setBlendMode('ADD').setTint(0x7fd4ff).setVisible(false), key: '', anim: { k: '', t: 0, d: 0, n: 0 }, run: Math.random() });
      const k = `hero_${o.cls}_${o.robe}_${o.weapon}`; if (v.key !== k) { this.heroTex(k, { cls: o.cls, robe: o.robe, weapon: o.weapon }); v.s.setTexture(k, 0); v.key = k; }
      const x = o.px + (o.x - o.px) * a, y = o.py + (o.y - o.py) * a, mate = !!o.party && o.party === g.party, an = v.anim; an.t += dt; if (an.t >= an.d) an.k = ''; v.run = Math.abs(o.vx) > 12 ? v.run + dt * Math.abs(o.vx) / 118 : 0;
      for (const e of o.acts) this.palAct(o, v, e, x, y); o.acts.length = 0;
      v.s.setPosition(x, y + (o.flying ? Math.sin(this.t * 3 + o.id) * 1.5 : 0)).setFrame(this.pose({ dead: o.dead, dash: o.dash, hurt: false, flying: o.flying, ground: o.ground, vx: o.vx, vy: o.vy }, an, v.run)).setScale(o.face, 1).setAlpha(o.dead ? 0.6 : 1);
      v.sword.setVisible(o.flying).setPosition(x, y + 2).setScale(o.face, 1); v.aura.setVisible(o.shield).setPosition(x, y - 14).setAlpha(0.35 + Math.sin(this.t * 6) * 0.1).setScale(1.3);
      // khu đông thì chỉ hiện tên người ở gần và đồng đội cho đỡ rối
      v.name.setPosition(x, y - 34).setVisible(mate || !crowd || Math.abs(x - mx) + Math.abs(y - my) < 130).setColor(mate ? '#8dffa8' : '#dfe8ff'); if (mate || o.hp < 100) b.fillStyle(0x17131f, 0.9).fillRect(x - 11, y - 34, 22, 4).fillStyle(mate ? 0x5fe07f : 0x9ab8e0).fillRect(x - 10, y - 33, 20 * Math.max(0, o.hp / 100), 2);
    }
    for (const [id, v] of this.pals) if (!g.others.has(id)) { this.killPal(v); this.pals.delete(id); }
    for (const [id, q] of this.says) { const o = id ? [...g.others.values()].find(p => p.char === id) : { x: mx, y: my }; q.t -= dt; if (q.t <= 0 || !o) { q.o.destroy(); this.says.delete(id); } else q.o.setPosition(o.x, o.y - (id ? 48 : 40)).setAlpha(Math.min(1, q.t * 2)); }
  }
  private palAct(o: Other, v: PalView, e: { k: number; n: number }, x: number, y: number) {
    const c = o.cls === 'kiem' ? 0x7fd4ff : 0xc79bff;
    if (e.k === ACT.swing) { v.anim = { k: 'atk', t: 0, d: e.n === 2 ? 0.36 : 0.28, n: e.n }; if (o.cls === 'kiem') this.time.delayedCall(70, () => this.pop('arc' + e.n, o.x + o.face * 12, o.y - 16, 0.18, (q, k) => q.setPosition(o.x + o.face * (12 + k * 8), o.y - 16).setAlpha(0.7 * (1 - k * k)).setScale(o.face * (0.95 + k * 0.2), 0.95 + k * 0.2), { add: true, depth: 41 })); }
    if (e.k === ACT.cast) { v.anim = { k: 'cast', t: 0, d: 0.34, n: 0 }; this.ring(x, y - 14, 24, c); }
    if (e.k === ACT.airjump) this.ring(x, y, 16, 0xbfeaff, 0.35);
  }
  /** Lời nói hiện trên đầu. id 0 là chính mình. */
  say(id: number, text: string) { this.says.get(id)?.o.destroy(); const l = [...text], t = this.text(l.length > 42 ? l.slice(0, 40).join('') + '…' : text, 7.5, '#17302c', '#f2f7ea').setDepth(72); this.says.set(id, { o: t, t: Math.min(7, 3 + l.length * 0.06) }); }

  private drawMobs(a: number, dt: number) {
    const g = this.app.game!, b = this.bars; b.clear(); const seen = new Set<number>(); let tx = 0, ty = 0;
    for (const m of g.mobs) {
      if (!g.active(m)) continue; seen.add(m.id); let v = this.mobs.get(m.id);
      if (!v) { const shadow = m.type === 'tam_ma', key = shadow ? 'shadow_' + g.c.cls : 'm_' + m.type, sheet: Sheet = shadow ? { c: null!, w: HERO.w, h: HERO.h, fx: HERO.fx, fy: HERO.fy, n: 25 } : this.sheets.get(key)!; v = { sheet, anim: Math.random(), s: this.add.image(0, 0, key, 0).setDepth(m.def.ai === 'boss' ? 19 : 20).setOrigin(sheet.fx / sheet.w, sheet.fy / sheet.h), name: this.text((m.elite ? 'Tinh Anh ' : '') + m.def.name, m.elite ? 8 : 7, m.elite ? '#ffb84d' : m.def.level > g.c.level + 2 ? '#ff8a7a' : '#f0e8e0').setDepth(44) }; this.mobs.set(m.id, v); }
      const x = m.px + (m.b.x - m.px) * a, y = m.py + (m.b.y - m.py) * a, sc = m.elite ? 1.3 : 1, walk = Math.abs(m.b.vx) > 4 || m.def.ai === 'fly'; v.anim += dt * (walk ? 8 : 0); let f = 0;
      if (m.type === 'tam_ma') f = m.state === 'wind' ? HF.atk[0] : m.state === 'rest' && m.t > 0.75 ? HF.atk[1] : walk ? HF.run[Math.floor(v.anim * 1.3) % 6] : HF.idle[Math.floor(this.t * 3) % 4];
      else if (m.type === 'moc_nhan') f = m.hurt > 0.08 ? 5 : m.hurt > 0 ? 4 : 0; else f = m.root > 0 ? 0 : m.state === 'wind' ? 4 : m.state === 'act' || (m.state === 'rest' && m.t > (m.def.ai === 'boss' ? 0.9 : 0.55) && m.def.ai !== 'charge') ? 5 : Math.floor(v.anim) % 4;
      const jit = m.state === 'wind' ? Math.sin(this.t * 60) * 0.8 : 0; v.s.setPosition(x + jit, y + 1).setFrame(f).setScale(m.face * sc, sc).setAlpha(m.spawn > 0 ? 1 - m.spawn / 0.4 : 1);
      if (m.hurt > 0.07) v.s.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL); else if (m.root > 0) v.s.setTint(0x7fd0ff).setTintMode(Phaser.TintModes.MULTIPLY); else if (m.slow > 0) v.s.setTint(0xb0dcff).setTintMode(Phaser.TintModes.MULTIPLY); else if (m.burn > 0) v.s.setTint(0xffa070).setTintMode(Phaser.TintModes.MULTIPLY); else if (m.elite) v.s.setTint(0xffd890).setTintMode(Phaser.TintModes.MULTIPLY); else if (m.type === 'lang_vuong' && m.phase) v.s.setTint(0xff9a9a).setTintMode(Phaser.TintModes.MULTIPLY); else v.s.clearTint();
      const isT = m.id === g.target, top = y - m.b.h - (m.type === 'moc_nhan' ? 12 : 9), show = isT || m.hp < m.st.hp || m.elite; v.name.setPosition(x, top - (show ? 5 : 0)).setVisible(show && m.def.ai !== 'boss');
      if (show && m.def.ai !== 'boss') { const w = m.elite ? 34 : 24; b.fillStyle(0x17131f, 0.9).fillRect(x - w / 2 - 1, top - 4, w + 2, 5).fillStyle(m.elite ? 0xffa030 : 0xe04a4a).fillRect(x - w / 2, top - 3, w * Math.max(0, m.hp / m.st.hp), 3).fillStyle(0xffffff, 0.35).fillRect(x - w / 2, top - 3, w * Math.max(0, m.hp / m.st.hp), 1); }
      if (m.state === 'wind' && m.def.ai !== 'boss') b.fillStyle(0xff5040).fillRect(x - 1, top - 20, 3, 7).fillRect(x - 1, top - 11, 3, 3);
      if (isT) { tx = x; ty = m.def.ai === 'fly' ? y + 6 : y; }
    }
    this.tgt.setVisible(tx > 0).setPosition(tx, ty); for (const [id, v] of this.mobs) if (!seen.has(id)) { v.s.destroy(); v.name.destroy(); this.mobs.delete(id); }
  }
  private pool<T>(l: Map<number, T>, ids: Set<number>, kill: (o: T) => void) { for (const [id, o] of l) if (!ids.has(id)) { kill(o); l.delete(id); } }
  private drawThings(a: number) {
    const g = this.app.game!, c = g.c, t = this.t, me = g.me;
    for (const s of g.shots) { let o = this.shots.get(s.id); if (!o) this.shots.set(s.id, o = this.add.image(s.x, s.y, 'f_' + s.kind).setDepth(35).setAlpha(s.pal ? 0.6 : 1)); o.setPosition(s.x + s.vx * a / 60, s.y + s.vy * a / 60).setRotation(s.kind === 'gust' ? 0 : Math.atan2(s.vy, s.vx)); if (s.kind === 'gust') o.setScale(Math.sign(s.vx), 1 + Math.sin(t * 30) * 0.12); if (s.kind !== 'gust' && Math.random() < 0.5) this.pop('dot', s.x, s.y, 0.3, (q, k) => q.setAlpha(0.7 * (1 - k)).setScale(1 - k), { add: true, depth: 34, tint: { orb: 0xc79bff, slash: 0x9fe4ff, fire: 0xff9040, venom: 0xa0f060, dark: 0xff4a6a, gust: 0xffffff }[s.kind] }); }
    this.pool(this.shots, new Set(g.shots.map(s => s.id)), o => o.destroy());
    for (const d of g.drops) { let o = this.drops.get(d.id); if (!o) { o = this.add.image(0, 0, 'p_' + d.kind).setDepth(22); this.drops.set(d.id, o); } o.setPosition(d.b.x, d.b.y - 4 + Math.sin(t * 4 + d.id) * 1.2); if (d.item) o.setTint(parseInt(QUALITIES[d.item.quality].color.slice(1), 16)); }
    this.pool(this.drops, new Set(g.drops.map(d => d.id)), o => o.destroy());
    for (const h of g.hazards) { let l = this.hz.get(h.id); if (!l) { const bolt = h.kind === 'bolt', w = h.w; l = [this.add.image(h.x, h.y, 'f_glow').setDepth(17).setTint(bolt ? 0xb8a0ff : 0xff4040).setBlendMode('ADD')]; if (bolt) l.push(this.add.image(h.x, h.y, 'f_beam').setOrigin(0.5, 1).setDepth(16).setTint(0xc8b0ff).setBlendMode('ADD').setDisplaySize(w, 240)); this.hz.set(h.id, l); }
      const k = 1 - Math.max(0, h.t) / h.dur; l[0].setDisplaySize(h.w * 1.5, 22).setAlpha(h.done ? 0 : 0.4 + k * 0.6 + Math.sin(t * 30) * 0.12 * k); l[1]?.setAlpha(h.done ? 0 : 0.08 + k * 0.3); if (!h.done) { this.bars.fillStyle(h.kind === 'bolt' ? 0xc8b0ff : 0xff5048, 0.85).fillRect(h.x - h.w / 2 * k, h.y, h.w * k, 2).lineStyle(1, h.kind === 'bolt' ? 0xc8b0ff : 0xff5048, 0.8).strokeRect(h.x - h.w / 2, h.y - 1, h.w, 3); } }
    this.pool(this.hz, new Set(g.hazards.map(h => h.id)), l => l.forEach(o => o.destroy()));
    const near = g.nearby();
    for (const p of this.props) {
      const d = g.map.props.find(k => k.id === p.id)!, st = g.propState(d), on = st === 'on', key = { herb: st === 'done' ? 'herb_done' : 'herb', bell: 'bell', lamp: st === 'done' ? 'lamp_on' : 'lamp', stele: p.id === 'stele_ma' ? 'stele_ma' : 'stele', chest: st === 'done' ? 'chest_done' : 'chest', board: 'board', altar: 'altar', jade: 'jade', ring: st === 'done' ? 'ring_done' : 'ring' }[d.kind];
      p.s.setTexture('p_' + key).setVisible(!((d.kind === 'ring' && st === 'off') || (d.kind === 'jade' && st !== 'on'))); if (d.kind === 'ring' && on) p.s.setRotation(t * 0.8).setScale(1 + Math.sin(t * 3) * 0.05); if (d.kind === 'jade') p.s.y = d.y * 16 - 6 + Math.sin(t * 2.4) * 3; if (d.kind === 'bell') p.s.setRotation(Math.sin(t * 2 + d.x) * (st === 'done' ? 0.25 : 0.08));
      const lit = (on && d.kind !== 'board') || (d.kind === 'lamp' && st === 'done'); p.glow.setVisible(lit).setAlpha(0.45 + Math.sin(t * 3) * 0.2).setScale(d.kind === 'lamp' ? 2.4 : d.kind === 'ring' ? 1.1 : 0.9); p.name.setVisible(near?.kind === 'prop' && near.prop.id === p.id && d.kind !== 'herb');
    }
    for (const p of this.portals) { const lock = portalLock(c, p.p); p.s.setRotation(t * 1.6).setScale(0.62 + Math.sin(t * 2) * 0.04, 0.72).setTint(lock ? 0x8a6a78 : 0xffffff).setAlpha(lock ? 0.4 : 0.9); p.name.setAlpha(Math.abs(me.x - p.s.x) < 130 ? 1 : 0).setColor(lock ? '#c09aa4' : '#cfeaff'); }
    for (const n of this.npcs) { n.s.setFrame(Math.floor(t * 2.2 + n.x) % 9 === 8 ? 3 : Math.floor(t * 1.6 + n.x) % 2 ? 2 : 0).setScale(me.x < n.x ? -1 : 1, 1); const k = talkTo(c, n.id as keyof typeof NPCS).action; n.mark.setVisible(!!k).setTexture(k === 'accept' ? 'f_mark' : 'f_markDone').setY(n.y - 57 + Math.sin(t * 4) * 2); }
  }
  private drawFx(dt: number) { const run = this.app.ui.blocking ? 0.3 : 1; for (const f of this.fx) { f.t += dt * run; f.f(Math.min(1, f.t / f.d), dt * run); if (f.t >= f.d) f.o.destroy(); } if (this.fx.length) this.fx = this.fx.filter(f => f.t < f.d); }
  private camera(x: number, y: number, dt: number) {
    const g = this.app.game!, m = g.map, cam = this.cameras.main, W = m.tiles.w * 16, H = m.tiles.h * 16, k = 1 - Math.exp(-dt * 6);
    this.cx += (x + g.me.face * 22 - this.cx) * k; this.cy += (y - 34 - this.cy) * (1 - Math.exp(-dt * 8)); const hw = this.vw / 2, hh = this.vh / 2, cx = W < this.vw ? W / 2 : Math.max(hw, Math.min(W - hw, this.cx)), cy = H < this.vh ? H - hh : Math.max(hh, Math.min(H - hh, this.cy));
    this.shake = Math.max(0, this.shake - dt * 16); const s = this.shake, r = (v: number) => Math.round(v * this.z) / this.z; cam.setScroll(r(cx + (Math.random() - 0.5) * s) - cam.width / 2, r(cy + (Math.random() - 0.5) * s) - cam.height / 2);
  }
  private drawGuide() {
    const g = this.app.game!, w = this.app.way, cam = this.cameras.main; this.arrow.setVisible(false); this.edge.setVisible(false); this.edgeT.setVisible(false); if (!w || g.trib) return;
    const gx = w.x * 16 + (Number.isInteger(w.x) ? 8 : 0), gy = w.y * 16, npc = this.app.gd?.act === 'talk' && !w.portal, hunt = !w.portal && (this.app.gd?.act === 'kill' || this.app.gd?.act === 'grind');
    const mx = cam.scrollX + cam.width / 2, my = cam.scrollY + cam.height / 2, hw = this.vw / 2, hh = this.vh / 2, inside = Math.abs(gx - mx) < hw - 8 && gy - 30 > my - hh + 10 && gy < my + hh + 10;
    if (inside) { if (!npc && !hunt) this.arrow.setVisible(true).setPosition(gx, gy - (w.portal || this.app.gd?.act === 'ui' ? 64 : 46) + Math.sin(this.t * 5) * 3); return; }
    const dx = gx - mx, dy = gy - 20 - my, sc = Math.min((hw - 22) / Math.max(1, Math.abs(dx)), (hh * 0.5) / Math.max(1, Math.abs(dy))), css = window.devicePixelRatio > 1 ? this.z / Math.min(2, window.devicePixelRatio) : this.z, ey = my + dy * sc;
    let ex = mx + dx * sc; if ((ey - my + hh) * css < 250) ex = Math.min(ex, mx + hw - 285 / css); if ((ey - my + hh) * css < 135) ex = Math.max(ex, mx - hw + 320 / css); // né bảng nhiệm vụ và ô nhân vật
    this.edge.setVisible(true).setPosition(ex + Math.sin(this.t * 6) * 2 * Math.sign(dx), ey).setRotation(Math.atan2(dy, dx) - Math.PI / 2); this.edgeT.setVisible(true).setText(`${Math.round(Math.hypot(gx - g.me.x, gy - g.me.y) / 16)} bước`).setPosition(ex, ey - 9);
  }
}
