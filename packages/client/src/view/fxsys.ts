import * as Phaser from 'phaser';
import { cell } from '../art/ras';
import { Anim, fxAnim, FX_CORE, FX_LATER, FxKey } from '../art/fx';

type Img = Phaser.GameObjects.Image;
export interface FxOpt {
  tint?: number; add?: boolean; depth?: number; scale?: number; sx?: number; sy?: number; end?: number; alpha?: number; rot?: number; vr?: number; vx?: number; vy?: number; g?: number; drag?: number; ox?: number; oy?: number;
  /** Thời gian sống; hoạt ảnh nhiều khung mặc định dùng thời lượng của nó. */ d?: number; delay?: number; from?: number; to?: number;
  /** out: mờ dần, late: chỉ mờ ở cuối, none: giữ nguyên, in: hiện dần rồi mờ. */ fade?: 'out' | 'late' | 'none' | 'in';
  /** Bám theo một điểm chuyển động. */ at?: () => { x: number; y: number }; /** Bị hút về một điểm sau khi tung ra. */ home?: () => { x: number; y: number }; done?: () => void;
}
interface P { o: Img; t: number; d: number; x: number; y: number; vx: number; vy: number; g: number; drag: number; sx: number; sy: number; end: number; a: number; rot: number; vr: number; fade: FxOpt['fade']; anim: Anim | null; from: number; to: number; at?: FxOpt['at']; home?: FxOpt['home']; done?: () => void; fl: number }

/** Hiệu ứng và hạt: mọi hình đều lấy từ kho và trả lại kho, không tạo mới trong lúc đánh. */
export class FxSystem {
  private live: P[] = []; private free = new Map<number, Img[]>(); private spare: P[] = []; made = 0;
  /** Hệ số số lượng hạt, giảm khi máy yếu. */ amount = 1; /** Độ cao mặt đất gần nhất bên dưới một điểm, để hạt nảy lên thay vì chui xuống đất. */ floor: (x: number, y: number) => number = () => 1e9;
  constructor(private s: Phaser.Scene) { for (const k of FX_CORE) this.tex(k); }
  private later = [...FX_LATER];
  /** Nướng dần các hiệu ứng nặng, mỗi khung hình một ít. */
  warm(ms: number) { const k = this.later[0]; if (k && fxAnim(k).step(ms)) { this.tex(k); this.later.shift(); } }
  /** Khóa ảnh của một hoạt ảnh, bảo đảm đã sẵn sàng. */
  tex(k: FxKey) { const key = 'x_' + k; if (!this.s.textures.exists(key)) this.load(key, fxAnim(k)); return key; }
  private load(key: string, a: Anim) { const t = this.s.textures.addCanvas(key, a.atlas.c)!; for (let i = 0; i < a.n; i++) { const c = cell(a.atlas, i); t.add(i, 0, c.x, c.y, a.w, a.h); } }
  get count() { return this.live.length; }
  private take(depth: number): Img { const l = this.free.get(depth), o = l?.pop(); if (o) return o.setVisible(true); this.made++; return this.s.add.image(0, 0, 'f_dot').setDepth(depth); }
  private give(p: P) { p.o.setVisible(false); const k = p.o.depth; let l = this.free.get(k); if (!l) this.free.set(k, l = []); l.push(p.o); p.done?.(); p.at = p.home = p.done = undefined; p.anim = null; this.spare.push(p); }
  private spawn(tex: string, frame: number | undefined, anim: Anim | null, x: number, y: number, o: FxOpt): Img {
    const i = this.take((o.depth ?? 40) + (o.add ? 0.5 : 0)); i.setTexture(tex, frame).setOrigin(o.ox ?? anim?.ox ?? 0.5, o.oy ?? anim?.oy ?? 0.5).setBlendMode(o.add ? 'ADD' : 'NORMAL').setTintMode(Phaser.TintModes.MULTIPLY); if (o.tint !== undefined) i.setTint(o.tint); else i.clearTint();
    const p = this.spare.pop() ?? {} as P, s = o.scale ?? 1; Object.assign(p, { o: i, t: -(o.delay ?? 0), d: o.d ?? anim?.dur ?? 0.4, x, y, vx: o.vx ?? 0, vy: o.vy ?? 0, g: o.g ?? 0, drag: o.drag ?? 0, sx: s * (o.sx ?? 1), sy: s * (o.sy ?? 1), end: o.end ?? 1, a: o.alpha ?? 1, rot: o.rot ?? 0, vr: o.vr ?? 0, fade: o.fade ?? (anim && !anim.loop ? 'none' : 'out'), anim, from: o.from ?? 0, to: o.to ?? (anim?.n ?? 1), at: o.at, home: o.home, done: o.done, fl: 1e9 });
    this.live.push(p); this.draw(p); return i;
  }
  /** Hình tĩnh trong bộ f_*. */
  img(k: string, x: number, y: number, o: FxOpt = {}) { return this.spawn('f_' + k, undefined, null, x, y, o); }
  /** Hoạt ảnh nhiều khung trong bộ x_*. Luôn vẽ đè bình thường: cộng sáng làm mất màu trên nền trời sáng. */
  play(k: FxKey, x: number, y: number, o: FxOpt = {}) { return this.spawn(this.tex(k), o.from ?? 0, fxAnim(k), x, y, o.add ? { ...o, add: false } : o); }
  /** Chùm hạt bắn ra. */
  burst(k: string, x: number, y: number, n: number, sp: number, o: FxOpt & { up?: number; spread?: number; dir?: number } = {}) {
    n = Math.ceil(n * this.amount); if (this.live.length > 420) n = Math.ceil(n / 3); const sd = o.spread ?? Math.PI * 2, dir = o.dir ?? 0;
    const g = o.g ?? 200, fl = g > 0 ? this.floor(x, y) : 1e9; for (let i = 0; i < n; i++) { const a = dir + (Math.random() - 0.5) * sd, v = sp * (0.35 + Math.random() * 0.65); this.img(k, x, y, { ...o, vx: Math.cos(a) * v, vy: Math.sin(a) * v - (o.up ?? sp * 0.3), g, drag: o.drag ?? 1.4, d: (o.d ?? 0.45) * (0.65 + Math.random() * 0.7) }); this.live[this.live.length - 1].fl = fl; }
  }
  private draw(p: P) {
    const o = p.o, k = Math.min(1, Math.max(0, p.t / p.d)); if (p.t < 0) { o.setVisible(false); return; } if (!o.visible) o.setVisible(true);
    if (p.at) { const q = p.at(); o.setPosition(q.x + p.x, q.y + p.y); } else o.setPosition(p.x, p.y);
    const s = 1 + (p.end - 1) * k; o.setScale(p.sx * s, p.sy * s).setRotation(p.rot);
    o.setAlpha(p.a * (p.fade === 'none' ? 1 : p.fade === 'late' ? (k > 0.7 ? (1 - k) / 0.3 : 1) : p.fade === 'in' ? Math.min(1, k * 5) * (k > 0.65 ? (1 - k) / 0.35 : 1) : 1 - k * k));
    if (p.anim) { const n = p.to - p.from, i = p.anim.loop ? Math.floor(p.t / p.anim.dur * n) % n : Math.min(n - 1, Math.floor(k * n)); o.setFrame(p.from + i, false, false); }
  }
  update(dt: number) {
    const l = this.live; let w = 0;
    for (let i = 0; i < l.length; i++) {
      const p = l[i]; p.t += dt; if (p.t >= p.d) { this.give(p); continue; }
      if (p.t > 0) {
        if (p.home && p.t > 0.32) { const q = p.home(), dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy) || 1, sp = 120 + (p.t - 0.32) * 900; if (d < 9) { p.t = p.d; this.give(p); continue; } p.vx += (dx / d * sp - p.vx) * Math.min(1, dt * 12); p.vy += (dy / d * sp - p.vy) * Math.min(1, dt * 12); }
        else { p.vy += p.g * dt; if (p.drag) { const f = Math.max(0, 1 - p.drag * dt); p.vx *= f; p.vy *= f; } }
        p.x += p.vx * dt; p.y += p.vy * dt; if (p.y > p.fl && p.vy > 0) { p.y = p.fl; p.vy *= -0.45; p.vx *= 0.6; } p.rot += p.vr * dt;
      }
      this.draw(p); l[w++] = p;
    }
    l.length = w;
  }
  clear() { for (const p of this.live) { p.done = undefined; this.give(p); } this.live.length = 0; }
}

const GLYPH: Record<string, string[]> = Object.fromEntries(Object.entries({
  0: '.###. ##.## ##.## ##.## ##.## ##.## ##.## .###.', 1: '..##. .###. ####. ..##. ..##. ..##. ..##. .####', 2: '.###. ##.## ...## ..### .###. ###.. ##... #####', 3: '####. ...## ...## .###. ...## ...## ##.## .###.', 4: '...## ..### .#### ##.## ##### ##### ...## ...##', 5: '##### ##... ####. ##.## ...## ...## ##.## .###.', 6: '.###. ##... ##... ####. ##.## ##.## ##.## .###.', 7: '##### ##### ...## ..### ..##. .###. .##.. .##..', 8: '.###. ##.## ##.## .###. ##.## ##.## ##.## .###.', 9: '.###. ##.## ##.## ##.## .#### ...## ...## .###.', '-': '.... .... .... #### #### .... .... ....', '+': '..... ..#.. ..#.. ##### ##### ..#.. ..#.. .....',
}).map(([k, v]) => [k, v.split(' ')]));
/** Chữ số sát thương: một tấm chữ dùng chung nên trăm con số cũng chỉ là một lượt vẽ. */
export class Numbers {
  private live: { o: Phaser.GameObjects.BitmapText; t: number; d: number; x: number; y: number; vx: number; s: number; pop: number }[] = []; private pool: Phaser.GameObjects.BitmapText[] = []; private key = ''; private lastT = 0; private row = 0; private t = 0;
  constructor(private s: Phaser.Scene) {}
  /** Vẽ lại bảng chữ khi mức phóng đổi. */
  fit(z: number) {
    const key = 'num' + z; if (key === this.key) return; this.key = key; for (const p of [...this.live.map(q => q.o), ...this.pool]) p.destroy(); this.live = []; this.pool = []; if (this.s.cache.bitmapFont.exists(key)) return;
    const chars = [...new Set('0123456789+-.,% !exphạtHụNéThoátBCíđỡ')], px = 16 * z, pad = Math.ceil(z * 2.4), c = document.createElement('canvas'), g = c.getContext('2d')!, font = `700 ${px * 1.12}px Grenze, serif`, u = Math.max(1, Math.round(z * 1.55)); g.font = font; const wd = chars.map(k => (GLYPH[k] ? (GLYPH[k][0].length + 0.6) * u : Math.ceil(g.measureText(k).width))), H = Math.ceil(px * 1.5) + pad * 2; c.width = wd.reduce((a, b) => a + b + pad * 2, 0); c.height = H; g.font = font; g.textBaseline = 'alphabetic'; g.lineJoin = 'round';
    let x = 0, xml = `<font><info face="n" size="${px}"/><common lineHeight="${H}"/><chars count="${chars.length}">`; const gr = g.createLinearGradient(0, H * 0.25, 0, H * 0.8); gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.55, '#ffffff'); gr.addColorStop(1, '#c4c4c4');
    chars.forEach((k, i) => { const w = wd[i] + pad * 2, base = pad + px * 1.12, G = GLYPH[k]; if (G) { const X = Math.round(x + pad), Y = Math.round(base - 8 * u), cells = (dx: number, dy: number, e: number) => G.forEach((row, r) => [...row].forEach((v, q) => v === '#' && g.fillRect(X + q * u + dx - e, Y + r * u + dy - e, u + e * 2, u + e * 2))); g.fillStyle = '#1c0f0a'; cells(0, 0, u * 0.75); cells(0, u * 0.7, u * 0.75); g.fillStyle = gr; cells(0, 0, 0); } else { g.lineWidth = z * 2.6; g.strokeStyle = '#1a1220'; g.strokeText(k, x + pad, base + z * 0.5); g.fillStyle = gr; g.fillText(k, x + pad, base); } xml += `<char id="${k.charCodeAt(0)}" x="${x}" y="0" width="${w}" height="${H}" xoffset="0" yoffset="0" xadvance="${wd[i] + z * 0.4}"/>`; x += w; });
    const t = this.s.textures.addCanvas(key, c)!; t.setFilter(Phaser.Textures.FilterMode.LINEAR); this.s.cache.bitmapFont.add(key, { data: Phaser.GameObjects.BitmapText.ParseXMLBitmapFont(new DOMParser().parseFromString(xml + '</chars></font>', 'text/xml'), t.get()), texture: key, frame: null });
  }
  add(text: string, x: number, y: number, size: number, top: number, bot = top, d = 0.8, pop = 1.35, solo = false) {
    if (this.live.length > 40) { const q = this.live.shift()!; q.o.setVisible(false); this.pool.push(q.o); }
    if (!solo) { this.row = this.t - this.lastT < 0.2 ? (this.row + 1) % 6 : 0; this.lastT = this.t; } const row = solo ? 0 : this.row, side = row % 2 ? 1 : -1, o = this.pool.pop() ?? this.s.add.bitmapText(0, 0, this.key, '').setOrigin(0.5, 0.6).setDepth(70); o.setText(text).setFontSize(size).setTint(top, top, bot, bot).setVisible(true).setAlpha(1);
    this.live.push({ o, t: 0, d, x: x + side * Math.ceil(row / 2) * 8, y: y - row * 6, vx: solo ? 0 : side * (6 + Math.random() * 10), s: 1, pop }); o.setPosition(x, y);
  }
  update(dt: number) {
    this.t += dt; let w = 0; for (const p of this.live) { p.t += dt; const k = p.t / p.d; if (k >= 1) { p.o.setVisible(false); this.pool.push(p.o); continue; } const u = Math.min(1, p.t / 0.09), s = u < 1 ? 0.4 + (p.pop - 0.4) * u : 1 + (p.pop - 1) * Math.exp(-(p.t - 0.09) * 14); p.o.setPosition(p.x + p.vx * k, p.y - 24 * (1 - (1 - k) ** 3)).setScale(s).setAlpha(k > 0.65 ? (1 - k) / 0.35 : 1); this.live[w++] = p; } this.live.length = w;
  }
  clear() { for (const p of this.live) { p.o.setVisible(false); this.pool.push(p.o); } this.live.length = 0; }
}
