import type { ClassId, GameEvent, Hazard } from '@ctl/shared';
import { PHYS } from '@ctl/shared';
import type { FxKey } from '../art/fx';
import type { FxSystem } from './fxsys';

export const ICE = 0xa8e4ff, GOLD = 0xffd870, SKY = 0x7fd4ff, VIO = 0xc79bff, WIND = 0x8ef0c8, EMBER = 0xff9a50, BLOOD = 0xff4058, TEAL = 0x7ff0e4;
type P = { x: number; y: number };
/** Những gì phần chiêu thức cần từ cảnh chơi. */
export interface Stage { F: FxSystem; me: () => P; shake(v: number): void; flash(a: number, c: number): void; /** Hẹn giờ, tự hủy khi đã sang khu khác. */ after(ms: number, f: () => void): void; hazard(k: Hazard['kind'], x: number): Hazard | undefined }
const COL: Record<ClassId, number[]> = { kiem: [SKY, SKY, SKY, SKY, SKY, 0xbfe8ff], phap: [EMBER, 0x9fe0ff, VIO, WIND, VIO, 0xff8a40] };

/** Hình của từng loại đạn: tấm khung, màu đuôi, cỡ, và có xoay theo hướng bay không. */
export const SHOTS: Record<string, { k: FxKey; col: number; s?: number; sy?: number; dy?: number; turn?: false; hit?: number; o?: [number, number] }> = {
  orb: { k: 'orb', col: VIO, hit: VIO, o: [0.62, 0.5] }, slash: { k: 'slash', col: SKY, s: 0.95, o: [0.8, 0.5] }, fire: { k: 'fire', col: 0xff8a38, o: [0.68, 0.5] }, venom: { k: 'venom', col: 0xa0f060, hit: 0xa0f060, o: [0.63, 0.5] }, gust: { k: 'gust', col: 0xa894e8, turn: false, dy: 9, o: [0.75, 0.93] }, dark: { k: 'dark', col: 0xff4a6a, hit: 0xff6a80, o: [0.6, 0.5] },
  lance: { k: 'fsword', col: SKY, s: 0.62, hit: SKY, o: [0.8, 0.5] }, fox: { k: 'fox', s: 0.62, col: 0xff8ac0, hit: 0xff9ad0 }, web: { k: 'web', col: 0xf0e4ec, s: 0.9, turn: false, hit: 0xffffff, o: [0.5, 0.5] }, blood: { k: 'blood', col: BLOOD, s: 0.8, hit: BLOOD },
  // trăng khuyết vẽ thấp đúng bằng tầm nó đánh trúng, để nhìn là biết nhảy qua được
  moon: { k: 'moon', col: BLOOD, s: 0.62, sy: 0.36, dy: -2, turn: false, hit: BLOOD, o: [0.84, 0.5] },
};

/** Phần trình diễn của chiêu thức: người tung chiêu, vùng nổ, đòn của trùm. Không đụng tới luật chơi. */
export class Spells {
  constructor(private s: Stage) {}
  wave(x: number, y: number, r: number, tint: number, d = 0.4) { this.s.F.play('wave', x, y, { tint, scale: r / 57, d, depth: 26 }); }
  glow(x: number, y: number, s: number, tint: number, d = 0.25, a = 1) { this.s.F.img('glow', x, y, { tint, add: true, scale: s, end: 1.5, d, alpha: a * 0.42, depth: 25 }); }
  dust(x: number, y: number, dir = 0, s = 1) { this.s.F.play('dust', x, y, { vx: dir * 26, scale: s, depth: 27, sx: dir < 0 ? -1 : 1 }); }
  /** Bụi đá hất sang hai bên. */
  private spray(x: number, y: number, n: number, sp: number) { for (const s of [-1, 1]) for (let i = 0; i < n; i++) this.s.F.play('dust', x + s * (8 + i * 11), y, { vx: s * (sp + i * 24), scale: 1 + i * 0.22, delay: i * 0.03, depth: 27, d: 0.55 }); }

  /** Chiêu của một người bất kỳ: vòng trận dưới chân và phần trang trí riêng từng chiêu. */
  cast(cls: ClassId, i: number, at: () => P, face: number, a = 1) {
    const F = this.s.F, col = COL[cls][i] ?? SKY, { x, y } = at(), K = cls === 'kiem', lunge = K ? i === 3 : i === 4, big = i > 0 && !lunge, fwd = face > 0 ? 0 : Math.PI;
    if (!lunge) {
      F.play('rune', 0, 0, { at, tint: col, d: big ? 1.1 : 0.5, fade: 'in', scale: i === 5 ? 0.95 : big ? 0.72 : 0.46, depth: 26, alpha: a }); this.wave(x, y, big ? 50 : 32, col, 0.45); this.glow(x, y - 16, 0.9, col, 0.3, 0.7 * a);
      // linh khí tụ về người
      for (let k = 0; k < (big ? 16 : 8) * F.amount; k++) { const g = Math.random() * 6.28, d = 34 + Math.random() * 26; F.img('spark', x + Math.cos(g) * d, y - 18 + Math.sin(g) * d * 0.8, { tint: col, add: true, vx: -Math.cos(g) * d * 2.6, vy: -Math.sin(g) * d * 2, d: 0.34, alpha: a, fade: 'late', delay: Math.random() * 0.12 }); }
    }
    if (K) {
      if (i === 0) { this.dust(x - face * 6, y, -face, 1.2); F.play('sweep', x + face * 8, y - 18, { tint: SKY, sx: face, scale: 0.92, delay: 0.11, d: 0.22, alpha: a }); F.burst('spark', x + face * 16, y - 16, 8, 170, { tint: 0xd8f6ff, add: true, dir: fwd, spread: 1, up: 0, g: 0, d: 0.3 }); }
      if (i === 1) for (let k = 0; k < 3; k++) F.play('wave', 0, -k * 11, { at, tint: SKY, scale: 0.5, d: 0.5, delay: k * 0.1, depth: 32, alpha: a });
      if (i === 2) { F.play('beam', 0, 0, { at, tint: SKY, d: 0.7, fade: 'in', scale: 0.8, depth: 26, alpha: 0.8 * a }); F.play('rune', x + face * 62, y - 132, { tint: SKY, d: 1.15, fade: 'in', scale: 1.15, depth: 39, alpha: a }); }
      if (i === 3) { // Truy Ảnh: vệt kiếm căng dọc đường lướt, nhát chém nở ở cuối đường
        const L = PHYS.dash * 0.36; for (const s of [-1, 1]) this.dust(x - face * 6, y, s, 1.1); F.play('streak', x + face * L * 0.55, y - 15, { sx: face * (L * 1.2 / 168), d: 0.4, delay: 0.06, depth: 34, alpha: a }); F.play('streak', x + face * L * 0.5, y - 25, { sx: face * 0.55, sy: 0.4, d: 0.3, delay: 0.13, depth: 33, alpha: 0.8 * a });
        for (let k = 0; k < 14 * F.amount; k++) F.img('spark', x + face * Math.random() * L, y - 6 - Math.random() * 26, { tint: SKY, add: true, vx: face * (60 + Math.random() * 120), d: 0.4, delay: Math.random() * 0.34, alpha: a });
        this.s.after(330, () => { const q = at(); F.play('sweep', q.x + face * 14, q.y - 18, { sx: face * 1.15, scale: 1.15, tint: GOLD, d: 0.22, alpha: a }); F.burst('spark', q.x + face * 12, q.y - 16, 10, 210, { tint: 0xffe8b0, add: true, dir: fwd, spread: 1.4, up: 0, g: 0, d: 0.32 }); });
      }
      if (i === 4) { F.play('rune', -face * 10, -44, { at, tint: SKY, d: 0.95, fade: 'in', scale: 0.62, sy: 2.4, depth: 27, alpha: a }); for (let k = 0; k < 6; k++) F.play('hit', -face * 10 + face * (k % 3) * 9, -34 - (k % 2) * 12, { at, tint: SKY, scale: 0.42, delay: 0.14 + k * 0.09, depth: 34, alpha: a }); }
      if (i === 5) F.play('beam', 0, 0, { at, tint: 0xcfeaff, d: 1, fade: 'in', scale: 1.25, depth: 26, alpha: 0.8 * a });
      return;
    }
    if (i === 0) { F.play('fire', face * 16, -20, { at, d: 0.16, scale: 0.5, end: 1.8, sx: face, fade: 'none' }); F.burst('spark', x + face * 18, y - 18, 12, 150, { tint: 0xffb060, add: true, dir: fwd, spread: 1.2, up: 0, g: -60, d: 0.35 }); }
    if (i === 1) for (const s of [-1, 1]) this.dust(x + s * 8, y, s);
    if (i === 2) F.play('beam', 0, 0, { at, tint: VIO, d: 1.1, fade: 'in', scale: 0.7, depth: 26, alpha: 0.7 * a });
    if (i === 3) { for (const s of [-1, 1]) this.dust(x + s * 8, y, s, 1.1); F.play('sweep', x + face * 12, y - 22, { sx: face, tint: WIND, scale: 1.05, delay: 0.3, d: 0.24, alpha: a }); for (let k = 0; k < 12 * F.amount; k++) { const g = Math.random() * 6.28; F.img('leaf', x + Math.cos(g) * 26, y - 14 + Math.sin(g) * 14, { tint: 0xa8f0c0, vx: face * 90 - Math.cos(g) * 60, vy: -30 - Math.random() * 40, vr: 9, d: 0.7, alpha: a }); } }
    if (i === 5) { F.play('beam', 0, 0, { at, tint: 0xff9a50, d: 1.2, fade: 'in', scale: 1.1, depth: 26, alpha: 0.75 * a }); for (let k = 0; k < 20 * F.amount; k++) F.img('glow', (Math.random() - 0.5) * 44, -4 - Math.random() * 10, { at, tint: k % 2 ? 0xff8a30 : 0xffd060, add: true, scale: 0.16, vy: -70 - Math.random() * 60, d: 0.8, delay: Math.random() * 0.6, alpha: a }); }
  }

  event(e: Extract<GameEvent, { t: 'fx' }>) {
    const { x, y } = e, r = e.r ?? 30, F = this.s.F, S = this.s;
    switch (e.k) {
      case 'boom': F.play('boom', x, y, { scale: r / 44 }); this.glow(x, y, 2.6, 0xff9040, 0.35); F.burst('spark', x, y, 14, 210, { tint: 0xffc060, add: true, d: 0.55, g: 260 }); S.shake(0.34); break;
      case 'puff': F.play('hit', x, y, { tint: 0xd8c8ff, scale: 0.6 }); F.burst('dot', x, y, 4, 70, { tint: 0xd8c8ff, d: 0.3, scale: 0.6 }); break;
      case 'ice': F.play('ice', x, y + 1, { depth: 27 }); F.play('rune', x, y, { tint: ICE, d: 1.1, fade: 'in', depth: 26 }); this.glow(x, y - 14, 2.4, 0x80d0ff, 0.4, 0.8); F.burst('spark', x, y - 16, 18, 130, { tint: 0xe0f8ff, add: true, d: 0.7, g: 90 }); S.shake(0.26); S.after(900, () => F.burst('dot', x, y - 14, 14, 110, { tint: 0xc8f0ff, d: 0.6, g: 260, scale: 0.7 })); break;
      case 'thunder': case 'bolt': case 'myBolt': {
        const own = e.k === 'thunder', v = Math.floor(Math.random() * 3) * 9; F.play('bolt', x, y + 1, { from: v, to: v + 9, depth: 43, scale: own ? 0.85 : 1.15, sx: Math.random() < 0.5 ? 1 : -1, fade: 'none', d: own ? 0.26 : 0.34 }); F.play('zap', x, y + 2, { depth: 42, scale: own ? 0.9 : r / 17 }); this.glow(x, y - 8, own ? 1.8 : 2.8, 0xa890ff, 0.3); this.wave(x, y, own ? 34 : 50, 0xd8ccff, 0.35); F.burst('spark', x, y - 4, 10, 190, { tint: 0xe8e0ff, add: true, dir: -Math.PI / 2, spread: 2.4, up: 0, d: 0.45, g: 320 });
        F.img('dot', x, y, { tint: 0x2a1c40, sx: 7, sy: 0.7, d: 1.2, alpha: 0.5, depth: 9 }); S.shake(own ? 0.24 : 0.42); S.flash(own ? 0.06 : 0.16, 0xd8ccff); break;
      }
      case 'swords': for (let i = 0; i < 5; i++) { const sx = x - 54 + (i + Math.random()) * 21.6, dl = Math.random() * 0.09, H = 118; F.play('lance', sx, y - H, { delay: dl, d: 0.13, vy: H / 0.13, fade: 'none', depth: 41, done: () => { if (F.count < 380) { F.play('lance', sx, y + 5, { d: 0.42, fade: 'late', depth: 26, alpha: 0.8 }); F.play('hit', sx, y - 6, { tint: SKY, scale: 0.7 }); this.dust(sx, y, 0, 0.7); } } }); if (i === 2) S.shake(0.2); } break;
      case 'slam': S.shake(r > 42 ? 0.85 : 0.5); F.play('slam', x, y + 2, { depth: 27, scale: r / 46 }); this.wave(x, y, r * 2.2, 0xe8d8ff, 0.5); this.spray(x, y, 4, 60); break;
      case 'shadowSwing': F.play('sweep', x, y, { sx: r, tint: 0xff4a6a, scale: 0.7 }); break;

      // ----- chiêu từ cấp 12 -----
      case 'domain': { // kiếm trận đứng yên sáu giây, thanh kiếm lớn trấn giữa
        const k = r / 100; F.play('domain', x, y, { d: 6, fade: 'late', depth: 8, scale: k }); F.play('pillar', x, y + 2, { depth: 17, fade: 'none', delay: 0.22, d: 0.42, done: () => F.play('pillar', x, y + 2, { depth: 17, from: 13, d: 5.3, fade: 'late', alpha: 0.92 }) });
        S.after(360, () => { S.shake(0.5); this.wave(x, y, r * 1.1, 0xdff4ff, 0.6); this.spray(x, y, 3, 50); F.burst('spark', x, y - 10, 22, 190, { tint: 0xd8f6ff, add: true, dir: -Math.PI / 2, spread: 2.6, up: 0, d: 0.6, g: 220 }); });
        for (let i = 1; i <= 9; i++) S.after(600 * i, () => { this.wave(x, y, r * 0.96, SKY, 0.5); for (let j = 0; j < 5 * F.amount; j++) F.img('spark', x + (Math.random() - 0.5) * r * 1.8, y - 2, { tint: 0xc8f0ff, add: true, vy: -40 - Math.random() * 50, d: 0.7 }); }); break;
      }
      case 'tornado': { // đi từ sát người ra xa, cuốn lá và bụi theo
        const v = r * 104; F.play('tornado', x + r * 16, y + 2, { vx: v, delay: 0.1, d: 1.75, fade: 'late', depth: 36, alpha: 0.94 }); for (let i = 0; i < 8; i++) S.after(140 + i * 190, () => { const cx = x + r * (18 + i * 19); this.dust(cx, y, i % 2 ? 1 : -1, 1.1); for (let j = 0; j < 3 * F.amount; j++) { const g = Math.random() * 6.28; F.img('leaf', cx + Math.cos(g) * 30, y - 10 - Math.random() * 80, { tint: j % 2 ? 0x9fe070 : 0xe8c878, vx: v - Math.cos(g) * 90, vy: -40, vr: 10, d: 0.6 }); } }); S.shake(0.2); break;
      }
      case 'blink': { // khe không gian mở ở hai đầu quãng thuấn di
        F.play('rift', x, y - 16, { depth: 33 }); F.burst('spark', x, y - 16, 12, 130, { tint: 0xd8b8ff, add: true, g: 0, d: 0.45 }); const m = S.me(), mine = Math.abs(m.x - x) < 14 && Math.abs(m.y - y) < 14;
        S.after(300, () => { const q = mine ? S.me() : { x: x + r * PHYS.dash * 0.34, y }; F.play('rift', q.x, q.y - 16, { depth: 33 }); F.burst('spark', q.x, q.y - 16, 12, 130, { tint: 0xd8b8ff, add: true, g: 0, d: 0.45 }); }); break;
      }
      case 'field': F.play('field', x, y + 2, { depth: 36, scale: r / 60 }); this.glow(x, y - 16, 2.2, 0xb090ff, 0.35); S.shake(0.3); F.burst('spark', x, y - 16, 16, 200, { tint: 0xe8dcff, add: true, g: 0, d: 0.5 }); break;
      case 'meteor': { // báo trước điểm rơi rồi tảng đá mới lao xuống
        const s = Math.random() < 0.5 ? 1 : -1, d = 0.72, L = 330; F.play('rune', x, y, { tint: 0xff7a3a, d: 1, fade: 'in', scale: r / 57, depth: 26 }); this.wave(x, y, r, 0xffb070, 0.9); F.play('meteor', x - s * 0.52 * L, y - 0.854 * L, { sx: s, vx: s * 0.52 * L / d, vy: 0.854 * L / d, delay: 0.95 - d, d, fade: 'none', depth: 41 });
        for (let i = 0; i < 10 * F.amount; i++) F.img('glow', x + (Math.random() - 0.5) * r * 1.6, y - 2, { tint: 0xff9040, add: true, scale: 0.16, vy: -50 - Math.random() * 40, d: 0.7, delay: Math.random() * 0.6 }); break;
      }
      case 'impact': F.play('impact', x, y + 2, { depth: 40, scale: r / 88 }); F.play('embers', x, y + 2, { depth: 26, d: 1.7, fade: 'late' }); this.glow(x, y - 30, 4, 0xff9a40, 0.5); this.wave(x, y, r * 1.2, 0xffd8a0, 0.5); F.burst('spark', x, y - 12, 30, 280, { tint: 0xffc060, add: true, d: 0.8, g: 300, dir: -Math.PI / 2, spread: 2.8 }); this.spray(x, y, 4, 80); S.shake(0.9); S.flash(0.32, 0xffd0a0); break;

      // ----- quái, thủ lĩnh, trùm -----
      case 'guard': F.play('guard', x, y, { sx: Math.sign(r) || 1, depth: 36, scale: 0.8 }); F.burst('spark', x, y, 6, 150, { tint: 0xffe4a0, add: true, dir: r > 0 ? 0 : Math.PI, spread: 1.6, up: 10, g: 160, d: 0.3 }); break;
      case 'smoke': F.play('smoke', x, y, { depth: 36, scale: 0.72, tint: 0xffd8e8 }); F.burst('dot', x, y, 6, 60, { tint: 0xffb0cc, g: -20, d: 0.6, scale: 0.6 }); break;
      case 'omen': F.play('omen', x, y - 14, { depth: 47 }); S.shake(0.16); break;
      case 'spike': { const h = S.hazard('spike', x)?.h ?? 50; F.play('spike', x, y + 2, { depth: 27, sx: r / 20, sy: h / 52 }); this.dust(x, y, x % 2 ? 1 : -1, 1); F.burst('dot', x, y - 6, 5, 130, { tint: 0xa89cb8, d: 0.5, g: 320, scale: 0.7 }); S.shake(0.16); break; }
      case 'blood': { const h = S.hazard('blood', x)?.h ?? 70; F.play('gore', x, y + 2, { depth: 36, sx: r / 24, sy: h / 138 }); F.burst('dot', x, y - 10, 5, 140, { tint: 0xd02040, d: 0.5, g: 300, scale: 0.6, up: 60 }); S.shake(0.18); break; }
      case 'sword': F.play('relic', x, y + 2, { depth: 27, d: 0.6 }); this.dust(x, y, x % 2 ? 1 : -1, 1); this.wave(x, y, 34, TEAL, 0.35); F.burst('spark', x, y - 6, 6, 160, { tint: 0xc8fff4, add: true, dir: -Math.PI / 2, spread: 2, up: 0, g: 260, d: 0.4 }); S.shake(0.22); break;
    }
  }
}
