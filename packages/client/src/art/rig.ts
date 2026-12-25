import { clamp01, dark, flat, lerp, mixc, Ramp, Ras, rgb, smooth } from './ras';

/** Tư thế của bộ xương người. Góc: 0 là phía trước mặt, dương là xuống dưới. Chân tính theo vị trí bàn chân, đầu gối tự gập. */
export interface Pose {
  x: number; y: number; lean: number; hx: number; hy: number; ffx: number; ffy: number; fbx: number; fby: number;
  a1: number; a2: number; b1: number; b2: number; w: number; spin: number; eye: number; sit: number; wv: number; glow: number;
}
export const BASE: Pose = { x: 0, y: 0, lean: 0.03, hx: 0, hy: 0, ffx: 3.4, ffy: 0, fbx: -3.6, fby: 0, a1: 1.75, a2: 1.05, b1: 1.9, b2: 1.45, w: 0.5, spin: 0, eye: 0, sit: 0, wv: 1, glow: 0 };
export type Key = [t: number, p: Partial<Pose>, ease?: 'in' | 'out' | 'io' | 'snap'];
const EASE = { in: (t: number) => t * t, out: (t: number) => 1 - (1 - t) ** 3, io: smooth, snap: (t: number) => 1 - (1 - t) ** 5 };
/** Nội suy giữa các tư thế khóa; trường nào không ghi thì giữ theo tư thế gốc. */
export function keys(base: Pose, l: Key[]): (t: number) => Pose {
  const full = l.map(([t, p, e]) => ({ t, p: { ...base, ...p }, e: e ?? 'io' }));
  return t => {
    let i = 0; while (i < full.length - 2 && t > full[i + 1].t) i++; const a = full[i], b = full[Math.min(i + 1, full.length - 1)], k = EASE[b.e](clamp01((t - a.t) / (b.t - a.t || 1))), o = {} as Pose;
    for (const f of Object.keys(BASE) as (keyof Pose)[]) o[f] = f === 'eye' || f === 'sit' ? (k < 0.5 ? a.p[f] : b.p[f]) : lerp(a.p[f], b.p[f], k);
    return o;
  };
}
export interface Look {
  robe: Ramp; pants: Ramp; skin: Ramp; hair: Ramp; sash: Ramp; boot: Ramp; collar: number; eye: number; glint: boolean;
  weapon?: { kind: 'sword' | 'staff'; tier: number; blade: Ramp; glow: number };
  /** Kiểu tóc và phụ kiện riêng, vẽ sau đầu. h: tâm đầu, hand: tay trước, handB: tay sau. */
  bald?: boolean; loose?: number; knot?: boolean; wide?: number; behind?: (r: Ras, j: Joints, t: number) => void; front?: (r: Ras, j: Joints, t: number) => void; face?: (r: Ras, j: Joints, t: number) => void;
}
type P2 = { x: number; y: number };
export interface Joints { hip: P2; chest: P2; head: P2; hand: P2; handB: P2; elbow: P2; tip: P2; grip: P2; footF: P2; footB: P2; at: (x: number, y: number) => P2; rot: number }
const UP = 4.8, LO = 4.8, LEG = 5.95;

/** Tính vị trí các khớp trong khung (ox, oy là gót chân). */
export function solve(p: Pose, ox: number, oy: number, reach = 17): Joints & { kneeF: P2; kneeB: P2; elbowB: P2; shF: P2; shB: P2 } {
  const hip0 = { x: p.x, y: -12.2 + p.y }, piv = { x: hip0.x, y: hip0.y - 4 }, cs = Math.cos(p.spin), sn = Math.sin(p.spin);
  const T = (x: number, y: number): P2 => { const dx = x - piv.x, dy = y - piv.y; return { x: ox + piv.x + dx * cs - dy * sn, y: oy + piv.y + dx * sn + dy * cs }; };
  const dx = Math.sin(p.lean), dy = -Math.cos(p.lean), up = (k: number, f = 0): [number, number] => [hip0.x + dx * k - dy * f, hip0.y + dy * k + dx * f];
  const ch = up(9), hd = up(16.2), shF: [number, number] = up(8.2, 0.4), shB: [number, number] = up(8.4, -1.6);
  const arm = (s: [number, number], a: number, b: number) => { const e: [number, number] = [s[0] + Math.cos(a) * UP, s[1] + Math.sin(a) * UP]; return [e, [e[0] + Math.cos(b) * LO, e[1] + Math.sin(b) * LO] as [number, number]] as const; };
  const leg = (fx: number, fy: number, off: number) => {
    const h = { x: hip0.x + off, y: hip0.y + 0.5 }; let tx = p.x + fx - h.x, ty = fy - 1.6 - h.y; const m = LEG * 2 - 0.15, l0 = Math.hypot(tx, ty) || 1, l = Math.min(m, l0); tx *= l / l0; ty *= l / l0;
    const a = Math.atan2(ty, tx), k = Math.acos(clamp01(l / (2 * LEG))); return [[h.x + Math.cos(a - k) * LEG, h.y + Math.sin(a - k) * LEG], [h.x + tx, h.y + ty]] as const;
  };
  const [eF, hF] = arm(shF, p.a1, p.a2), [eB, hB] = arm(shB, p.b1, p.b2), [kF, fF] = leg(p.ffx, p.ffy, 0.8), [kB, fB] = leg(p.fbx, p.fby, -1), Q = (v: readonly number[]) => T(v[0], v[1]), hand = Q(hF), w = p.w + p.spin;
  return { hip: T(hip0.x, hip0.y), chest: Q(ch), head: T(hd[0] + p.hx, hd[1] + p.hy), shF: Q(shF), shB: Q(shB), elbow: Q(eF), elbowB: Q(eB), hand, handB: Q(hB), kneeF: Q(kF), kneeB: Q(kB), footF: Q(fF), footB: Q(fB), grip: hand, tip: { x: hand.x + Math.cos(w) * reach, y: hand.y + Math.sin(w) * reach }, at: T, rot: p.spin };
}

/** Dây mềm (tóc, dải lụa, vạt áo) mô phỏng bằng các hạt nối nhau, neo vào bộ xương. */
class Chain {
  p: { x: number; y: number; ox: number; oy: number }[] = [];
  constructor(private n: number, private len: number, private grav: number, private drag: number, private rest: P2) {}
  step(ax: number, ay: number, wind: readonly [number, number], dt: number) {
    if (!this.p.length) for (let i = 0; i <= this.n; i++) { const x = ax + this.rest.x * i * this.len, y = ay + this.rest.y * i * this.len; this.p.push({ x, y, ox: x, oy: y }); }
    const p = this.p; p[0].x = ax; p[0].y = ay; const f = Math.pow(this.drag, dt * 60);
    for (let i = 1; i < p.length; i++) { const q = p[i], k = i / this.n, vx = (q.x - q.ox) * f, vy = (q.y - q.oy) * f; q.ox = q.x; q.oy = q.y; q.x += vx + wind[0] * dt * dt * (0.6 + k * 0.6); q.y += vy + (this.grav + wind[1] * (0.6 + k * 0.6)) * dt * dt; }
    for (let r = 0; r < 4; r++) for (let i = 1; i < p.length; i++) { const a = p[i - 1], b = p[i], dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy) || 1, k = (l - this.len) / l; if (i === 1) { b.x -= dx * k; b.y -= dy * k; } else { a.x += dx * k * 0.5; a.y += dy * k * 0.5; b.x -= dx * k * 0.5; b.y -= dy * k * 0.5; } }
  }
}
export interface Clip { n: number; dur: number; loop?: boolean; pose: (t: number) => Pose; wind?: (t: number) => readonly [number, number] }
interface Soft { hair: P2[]; rib: P2[]; tail: P2[]; sash: P2[] }
/** Chạy thử cả đoạn hoạt ảnh để lấy chuyển động của vải và tóc ở từng khung. */
function simulate(c: Clip, ox: number, oy: number): Soft[] {
  const ch = { hair: new Chain(4, 3.1, 520, 0.9, { x: -0.25, y: 0.97 }), rib: new Chain(4, 2.7, 260, 0.91, { x: -0.6, y: 0.8 }), tail: new Chain(3, 3.6, 620, 0.88, { x: -0.2, y: 0.98 }), sash: new Chain(3, 2.3, 520, 0.88, { x: 0.05, y: 1 }) }, out: Soft[] = [];
  const sub = 5, dt = c.dur / c.n / sub, go = (t: number) => {
    const q = c.pose(t), j = solve(q, ox, oy), w = c.wind?.(t) ?? [-24, 0], r = q.spin, cs = Math.cos(r), sn = Math.sin(r), hd = (x: number, y: number): [number, number] => [j.head.x + x * cs - y * sn, j.head.y + x * sn + y * cs], hp = (x: number, y: number): [number, number] => [j.hip.x + x * cs - y * sn, j.hip.y + x * sn + y * cs];
    ch.hair.step(...hd(-5, -1.5), w, dt); ch.rib.step(...hd(-4.6, -6), [w[0] * 1.5, w[1]], dt); ch.tail.step(...hp(-3.2, 0), w, dt); ch.sash.step(...hp(1.6, 0), w, dt);
  };
  const warm = c.loop ? 3 : 0; for (let i = 0; i < 40 && !c.loop; i++) go(0);
  for (let k = 0; k <= warm; k++) for (let i = 0; i < c.n; i++) {
    if (k === warm) out.push({ hair: [], rib: [], tail: [], sash: [] }); for (let s = 1; s <= sub; s++) { go((i + (c.loop ? s / sub : (s - 1) / sub)) / c.n); }
    if (k === warm) for (const f of ['hair', 'rib', 'tail', 'sash'] as const) { let l = ch[f].p.map(p => ({ x: p.x, y: p.y })); if (f !== 'rib') l = l.map(p => ({ x: p.x, y: Math.min(p.y, oy) })); out[i][f] = l; }
  }
  return out;
}

const SWORD_WOOD = flat('#6b4a2f'), GOLD = rgb('#e8bc54'), WHITE = 0xffffffff;
function weapon(r: Ras, k: Look, x: number, y: number, a: number, lift: number) {
  const W = k.weapon!, c = Math.cos(a), s = Math.sin(a), at = (d: number, n = 0): [number, number] => [x + c * d - s * n, y + s * d + c * n]; r.part();
  if (W.kind === 'sword') {
    const L = 17 + Math.min(4, W.tier), wd = [1.15, 1, 1.35, 1.1, 1.5, 1.2][W.tier]; r.cap(...at(-3.4), 0.9, ...at(0.5), 0.9, SWORD_WOOD); r.cap(...at(3), wd, ...at(L), 0.55, W.blade); r.line(...at(4), ...at(L - 2), W.glow); r.line(...at(2, -2.2), ...at(2, 2.2), GOLD); r.dot(...at(-4.4), GOLD);
    if (W.tier === 2) r.dot(...at(6), rgb('#ff6a7a')).dot(...at(9), rgb('#ff6a7a')); if (W.tier === 3) r.dot(...at(L + 1), WHITE);
    if (W.tier === 4) { for (const d of [6, 10, 14]) r.line(...at(d, 1.4), ...at(d + 2, 2.6), rgb('#ffd060')); r.line(...at(2.4, -3.2), ...at(0.8, -4), GOLD).line(...at(2.4, 3.2), ...at(0.8, 4), GOLD); }
    if (W.tier === 5) { r.line(...at(2.2, -3), ...at(4.4, -4), rgb('#d8fff8')).line(...at(2.2, 3), ...at(4.4, 4), rgb('#d8fff8')).dot(...at(2.2), rgb('#5cf0dc')); for (const d of [7, 11, 15]) r.dot(...at(d), rgb('#2cb8b0')); }
    r.line(...at(-4.4), at(-4.4)[0] - 1, at(-4.4)[1] + 3, k.sash[1]);
  } else {
    r.cap(...at(-10), 0.8, ...at(11), 0.95, SWORD_WOOD); r.line(...at(-9, -0.6), ...at(10, -0.6), rgb('#9a7248'));
    const T = at(14); if (W.tier === 0) r.line(...at(11), ...at(14, 2.6), SWORD_WOOD[0], 2).line(...at(11), ...at(14, -2.6), SWORD_WOOD[0], 2); if (W.tier === 1) r.line(...at(10), ...at(16, 3), rgb('#7fb85c')).line(...at(10), ...at(16, -3), rgb('#7fb85c'));
    if (W.tier === 2) r.line(...at(11), ...at(18, 3), rgb('#4b5a86'), 2).line(...at(11), ...at(18, -3), rgb('#4b5a86'), 2); if (W.tier === 3) for (let i = 0; i < 12; i++) { const q = i / 12 * 6.283; r.dot(T[0] + Math.cos(q) * 4.6, T[1] + Math.sin(q) * 4.6, GOLD); }
    if (W.tier === 4) { const F: Ramp = [rgb('#a83018'), rgb('#f07030'), rgb('#ffd070')]; for (const n of [-1, 1]) r.part().poly([...at(10, 0), ...at(13, n * 4.4), ...at(19, n * 5.4), ...at(15, n * 2)], F, 0.7); r.part().poly([...at(15, -1.4), ...at(21), ...at(15, 1.4)], F, 0.6); }
    if (W.tier === 5) { for (let i = 0; i < 20; i++) { const q = a + 0.85 + i / 19 * 4.58; r.dot(T[0] + Math.cos(q) * 5.6, T[1] + Math.sin(q) * 5.6, rgb('#c8fff4')).dot(T[0] + Math.cos(q) * 4.8, T[1] + Math.sin(q) * 4.8, rgb('#4cb8b4')); } }
    r.ell(T[0], T[1], 2.6 + lift, 2.6 + lift, W.blade).dot(T[0] - 1, T[1] - 1, WHITE).dot(T[0], T[1] - 1, WHITE);
  }
}

/** Vẽ một người ở một thời điểm. */
export function drawBody(r: Ras, k: Look, p: Pose, s: Soft, ox: number, oy: number, t: number) {
  const j = solve(p, ox, oy, k.weapon?.kind === 'staff' ? 14 : 17 + Math.min(4, k.weapon?.tier ?? 0)), { hip, chest, head } = j, W = k.wide ?? 0, dk = dark(k.robe, 0.74), cs = Math.cos(p.spin), sn = Math.sin(p.spin);
  const H = (x: number, y: number): [number, number] => [head.x + x * cs - y * sn, head.y + x * sn + y * cs], hd = (x: number, y: number, c: number) => { const q = H(x, y); r.dot(q[0], q[1], c); };
  const sleeve = (e: P2, h: P2, c: Ramp, sh: P2) => {
    r.part(); r.cap(sh.x, sh.y, 2.1 + W * 0.2, e.x, e.y, 2, c); const a = Math.atan2(h.y - e.y, h.x - e.x), wx = lerp(e.x, h.x, 0.72), wy = lerp(e.y, h.y, 0.72), dn = Math.abs(Math.cos(a)), px = -Math.sin(a), py = Math.cos(a), sg = py < 0 ? -1 : 1;
    r.cap(e.x, e.y, 2, wx, wy, 2.3, c); r.poly([e.x, e.y, wx, wy, wx + px * sg * 2.6, wy + py * sg * 2.6 + dn * 2.2, lerp(e.x, wx, 0.3) + px * sg * 1.6, lerp(e.y, wy, 0.3) + py * sg * 1.6 + dn * 1.2], c, 1);
    r.ell(h.x, h.y, 1.5, 1.5, k.skin);
  };
  const chain = (l: P2[], r0: number, r1: number, c: Ramp) => { r.part(); for (let i = 1; i < l.length; i++) r.cap(l[i - 1].x, l[i - 1].y, lerp(r0, r1, (i - 1) / (l.length - 1)), l[i].x, l[i].y, lerp(r0, r1, i / (l.length - 1)), c); };
  k.behind?.(r, j, t);
  if (p.wv < 0.5 && k.weapon && p.sit) weapon(r, k, ox - 12, oy - (k.weapon.kind === 'sword' ? 25 : 15) + Math.sin(t * 6.283) * 1.5, k.weapon.kind === 'sword' ? Math.PI / 2 : -Math.PI / 2, 0);
  if (!k.bald) chain(s.hair, 2.7 + (k.loose ?? 0), 0.9, k.hair);
  if (k.knot !== false) for (let i = 1; i < s.rib.length; i++) r.line(s.rib[i - 1].x, s.rib[i - 1].y, s.rib[i].x, s.rib[i].y, i < 3 ? k.sash[1] : k.sash[2], i === 2 ? 2 : 1);
  sleeve(j.elbowB, j.handB, dk, j.shB);
  // vạt sau
  if (!p.sit) { r.part(); const q = s.tail; r.poly([hip.x + 2, hip.y - 1.5, hip.x - 4.2 - W * 0.4, hip.y - 1.5, q[1].x - 1.8, q[1].y, q[3].x - 1.6, q[3].y, q[3].x + 3, q[3].y + 0.6, q[1].x + 4, q[1].y], dk, 1.2); }
  if (p.sit) { r.part().ell(hip.x, hip.y + 2.2, 9.5, 3.6, dk).part().cap(hip.x - 6, hip.y + 2.6, 2.6, hip.x + 5, hip.y + 2, 3, k.robe).part().cap(hip.x + 7, hip.y + 2.4, 2.4, hip.x - 2, hip.y + 3.4, 2.2, k.robe).ell(hip.x - 4, hip.y + 4, 2, 1.4, k.boot); }
  else for (const f of [0, 1] as const) { // chân sau rồi chân trước, mỗi chân kéo theo một tà áo
    const kn = f ? j.kneeF : j.kneeB, ft = f ? j.footF : j.footB, c = f ? k.robe : dk, b = f ? k.boot : dark(k.boot, 0.75), a = Math.atan2(ft.y - kn.y, ft.x - kn.x), fy = f ? p.ffy : p.fby, toe = fy > -0.6 ? p.spin + 0.02 : a - 1.5, hx = hip.x + (f ? 0.8 : -1), hy = hip.y + 0.5;
    r.part().cap(hx, hy, 2.4, kn.x, kn.y, 2, k.pants).cap(kn.x, kn.y, 2, ft.x, ft.y, 1.5, k.pants); r.part().cap(lerp(kn.x, ft.x, 0.62), lerp(kn.y, ft.y, 0.62), 1.7, ft.x, ft.y, 1.6, b).cap(ft.x, ft.y + 0.3, 1.5, ft.x + Math.cos(toe) * 2.6, ft.y + Math.sin(toe) * 2.6 + 0.4, 1.2, b);
    r.part().cap(hx - (f ? 0 : 0.6), hy - 0.5, 3.4 + W * 0.3, lerp(hx, kn.x, 0.92), lerp(hy, kn.y, 0.92), 3.1, c).cap(kn.x, kn.y, 3, lerp(kn.x, ft.x, 0.34), lerp(kn.y, ft.y, 0.34), 3, c); r.line(hx + 1.6, hy, kn.x + 1.4, kn.y + 1.4, c[2]);
  }
  // thân
  r.part().cap(hip.x, hip.y - 0.5, 3.8 + W * 0.5, chest.x, chest.y + 0.6, 4.1 + W * 0.6, k.robe); const nk = j.at(p.x + Math.sin(p.lean) * 11, -12.2 + p.y - Math.cos(p.lean) * 11), bt = { x: hip.x - 1.5 * cs, y: hip.y - 2.4 };
  r.line(nk.x + 1.8, nk.y + 0.4, bt.x, bt.y, k.collar, 1).line(nk.x + 2.8, nk.y + 0.8, bt.x + 1.4, bt.y, k.robe[2], 1);
  const bx = Math.cos(p.lean + p.spin) * (4 + W * 0.5), by = Math.sin(p.lean + p.spin) * (4 + W * 0.5); r.part().cap(hip.x - bx, hip.y - by - 1.2, 1.05, hip.x + bx, hip.y + by - 1.2, 1.05, k.sash);
  if (!p.sit) for (let i = 1; i < s.sash.length; i++) r.line(s.sash[i - 1].x, s.sash[i - 1].y, s.sash[i].x, s.sash[i].y, k.sash[i === 1 ? 0 : 1], i === 1 ? 1 : 2);
  // đầu
  r.part().cap(nk.x, nk.y + 0.5, 1.6, nk.x, nk.y - 1, 1.6, k.skin); r.part().ell(head.x, head.y, 6.2, 5.9, k.skin);
  if (!k.bald) {
    r.part().ell(...H(-1.5, -4), 6.1, 3.8, k.hair, p.spin).cap(...H(-5, -2.5), 2.1, ...H(-4.8, 2.4), 1.5, k.hair).cap(...H(3.4, -4), 1.5, ...H(5.4, -2.4), 0.7, k.hair).cap(...H(-0.4, -4), 1.5, ...H(0.6, -2.8), 0.6, k.hair);
    r.cap(...H(-2.4, -1), 0.8, ...H(-2.2, 3.6), 0.6, k.hair); for (let i = 0; i < 5; i++) hd(-3.4 + i, -6.2 + (i === 0 ? 1 : 0), k.hair[2]);
    if (k.knot !== false) { r.part().ell(...H(-2.4, -9), 2.6, 2.3, k.hair); r.part().cap(...H(-4.4, -7.1), 0.8, ...H(-0.4, -7.3), 0.8, k.sash); hd(-0.2, -9, GOLD); hd(0.8, -9.3, GOLD); hd(-5.2, -8.4, GOLD); hd(-2.6, -10.4, k.hair[2]); }
  }
  if (p.eye === 1) { for (const [x, y] of [[0.4, 0.6], [1.4, 1], [2.4, 0.6], [4, 0.6], [5, 0.8]]) hd(x, y, k.eye); }
  else { for (const [x, w] of [[1, 2], [4.4, 1]] as const) { for (let i = 0; i < w; i++) for (let y = -1; y < 2; y++) hd(x + i, y + 0.7, k.eye); if (k.glint && w > 1) hd(x, -0.3, WHITE); } if (p.eye === 2) { hd(0.4, -2, k.eye); hd(1.4, -1.8, k.eye); hd(2.4, -1.6, k.eye); hd(4.4, -1.8, k.eye); hd(5.2, -2, k.eye); } }
  if (k.glint) { hd(-0.6, 2, mixc(k.skin[1], rgb('#f08070'), 0.5)); hd(0.4, 2, mixc(k.skin[1], rgb('#f08070'), 0.5)); hd(3, 3, rgb('#c0685c')); if (p.eye === 2) hd(4, 3, rgb('#c0685c')); }
  k.face?.(r, j, t);
  if (k.weapon && p.wv >= 0.5) weapon(r, k, j.hand.x, j.hand.y, p.w + p.spin, p.glow);
  sleeve(j.elbow, j.hand, k.robe, j.shF); k.front?.(r, j, t);
}
/** Vẽ cả đoạn: trả về hàm vẽ khung thứ i. */
export function clipPainter(c: Clip, k: Look, ox: number, oy: number) { const s = simulate(c, ox, oy); return (r: Ras, i: number) => { const t = i / c.n; drawBody(r, k, c.pose(t), s[i], ox, oy, t); }; }
