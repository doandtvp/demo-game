import * as Phaser from 'phaser';
import type { ClassId } from '@ctl/shared';
import { cell, Oven } from '../art/ras';
import { CLIP, ClipName, frameAt, HERO, HeroLook, heroOven, TRAIL, trailAtlas } from '../art/hero';

type Img = Phaser.GameObjects.Image;
/** Kho hình của các bộ trang phục: nướng dần từng chút mỗi khung hình. */
export class Wardrobe {
  private jobs = new Map<string, Oven>(); private trails = new Map<ClassId, ReturnType<typeof trailAtlas>['at']>();
  constructor(private s: Phaser.Scene) {}
  private add(k: string, o: Oven) { const a = o.atlas!, t = this.s.textures.addCanvas(k, a.c)!; for (let i = 0; i < a.n; i++) { const c = cell(a, i); t.add(i, 0, c.x, c.y, a.w, a.h); } }
  /** Trả về khóa ảnh nếu đã sẵn sàng, chưa thì xếp hàng. now: phải có ngay. */
  get(o: HeroLook, now = false): string | null { const k = `hero_${o.cls}_${o.robe}_${o.weapon}${o.shadow ? '_s' : ''}`; if (this.s.textures.exists(k)) return k; let j = this.jobs.get(k); if (!j) this.jobs.set(k, j = heroOven(o)); if (now) { j.step(1e9); this.add(k, j); this.jobs.delete(k); return k; } return null; }
  tick(ms: number) { for (const [k, j] of this.jobs) { if (j.step(ms)) { this.add(k, j); this.jobs.delete(k); } return; } }
  trail(cls: ClassId) { let a = this.trails.get(cls); if (!a) { const q = trailAtlas(cls); this.add('trail_' + cls, { atlas: q.atlas, step: () => true }); this.trails.set(cls, a = q.at); } return a; }
}
export interface Pose { dead: boolean; dash: boolean; hurt: boolean; flying: boolean; ground: boolean; vx: number; vy: number; calm: boolean }

/** Một người trên màn hình: máy trạng thái chọn đoạn hoạt ảnh, co giãn, quay người, vệt kiếm và bóng. */
export class Actor {
  s: Img; tr: Img; clip: ClipName = 'idle'; t = 0; look = ''; private one: ClipName | null = null; private oneT = 0; private combo = 0; private sq = 0; private sv = 0; private turn = 1; private rest = 0; private air = false; private run = Math.random(); cls: ClassId;
  constructor(sc: Phaser.Scene, private w: Wardrobe, cls: ClassId, depth: number) { this.cls = cls; this.s = sc.add.image(0, 0, 'f_dot').setDepth(depth).setOrigin(HERO.fx / HERO.w, HERO.fy / HERO.h).setVisible(false); w.trail(cls); this.tr = sc.add.image(0, 0, 'trail_' + cls, 0).setDepth(depth + 0.6).setOrigin(TRAIL.fx / TRAIL.w, TRAIL.fy / TRAIL.h).setVisible(false); }
  dress(o: HeroLook, now = false) { if (o.cls !== this.cls) { this.cls = o.cls; this.w.trail(o.cls); this.tr.setTexture('trail_' + o.cls, 0); } const k = this.w.get(o, now) ?? (this.look ? null : this.w.get({ cls: o.cls, robe: 0, weapon: 0 }, true)); if (k && k !== this.look) { this.look = k; this.s.setTexture(k, 0).setOrigin(HERO.fx / HERO.w, HERO.fy / HERO.h).setVisible(true); } }
  swing(n: number) { this.combo = n; this.one = ('atk' + n) as ClipName; this.oneT = 0; this.rest = 0; }
  cast(n: number) { this.one = ('cast' + Math.max(0, Math.min(5, n))) as ClipName; this.oneT = 0; this.rest = 0; }
  flip() { this.one = 'flip'; this.oneT = 0; }
  /** Nhún theo lực: dương là vươn ra, âm là lún xuống. */
  squash(v: number) { this.sv += v; }
  get acting() { return !!this.one && this.one !== 'flip' && this.one !== 'land'; }
  private pick(p: Pose, dt: number): [ClipName, number] {
    if (p.dead) { this.one = null; return ['dead', this.clip === 'dead' ? this.t + dt : 0]; }
    if (p.dash && this.one !== (this.cls === 'kiem' ? 'cast3' : 'cast4')) { this.one = null; return ['dash', this.clip === 'dash' ? this.t + dt : 0]; }
    const moving = Math.abs(p.vx) > 14, C = CLIP[this.cls];
    if (this.one) {
      this.oneT += dt; const k = this.one, atk = k.startsWith('atk'), d = C[k].dur;
      if (this.oneT >= d || (k === 'land' && moving) || (k.startsWith('cast') && this.oneT > Math.min(0.34, d * 0.7) && Math.abs(p.vx) > 60) || (k === 'flip' && p.ground)) this.one = null;
      else return [atk ? (!p.ground && !p.flying ? `atkA${this.combo}` : moving ? `atkR${this.combo}` : k) as ClipName : k, this.oneT];
    }
    if (p.hurt) return ['hurt', this.clip === 'hurt' ? this.t + dt : 0];
    if (p.flying) return ['fly', this.clip === 'fly' ? this.t + dt : 0];
    if (!p.ground && Math.abs(p.vy) > 12) { this.air = true; const c = p.vy < 40 ? 'jump' : 'fall'; return [c, this.clip === c ? this.t + dt : 0]; }
    if (this.air) { this.air = false; if (!moving) { this.one = 'land'; this.oneT = 0; return ['land', 0]; } }
    if (moving) { this.rest = 0; this.run += dt * Math.abs(p.vx) / 118; return ['run', this.run]; }
    this.rest = p.calm ? this.rest + dt : 0; const c = this.rest > 14 ? 'sit' : 'idle'; return [c, this.clip === c ? this.t + dt : 0];
  }
  update(x: number, y: number, face: number, p: Pose, dt: number) {
    if (!this.look) return; const [c, t] = this.pick(p, dt); this.clip = c; this.t = t; const f = frameAt(this.cls, c, t);
    // lò xo co giãn và quay người mềm
    this.sv += (-this.sq * 420 - this.sv * 22) * dt; this.sq += this.sv * dt; const q = Math.max(-0.16, Math.min(0.16, this.sq)); this.turn += (face - this.turn) * Math.min(1, dt * 26); if (Math.abs(face - this.turn) < 0.12 || p.dash) this.turn = face; const sx = Math.abs(this.turn) < 0.3 ? 0.3 * Math.sign(this.turn || face) : this.turn;
    this.s.setPosition(x, y).setFrame(f, false, false).setScale(sx * (1 - q * 0.8), 1 + q);
    const at = this.w.trail(this.cls)[c]; if (at === undefined) this.tr.setVisible(false); else this.tr.setVisible(true).setFrame(at + f - CLIP[this.cls][c].at, false, false).setPosition(x, y).setScale(face, 1);
  }
  get seated() { return this.clip === 'sit'; }
  destroy() { this.s.destroy(); this.tr.destroy(); }
}
