import { LEADERS } from './content/defs';
import type { Game } from './game';
import { TILE } from './physics';
import type { Hazard, Mob, Shot, World } from './world';

/** Cách đánh của lứa quái cấp 13 trở lên, chiêu riêng của thủ lĩnh và hai trùm mới. Mỗi hàm chạy một nhịp cho một con. */
export interface See { p: Game; dx: number; dy: number; d: number; sp: number; dt: number }

const shot = (w: World, m: Mob, kind: Shot['kind'], ang: number, speed: number, o: Partial<Shot> = {}) =>
  w.shots.push({ id: w.nextId(), src: m, kind, x: m.b.x + Math.cos(ang) * 12, y: m.b.y - m.b.h * 0.6, vx: Math.cos(ang) * speed, vy: Math.sin(ang) * speed, life: 1.6, r: 6, mine: false, mult: 0, dmg: m.st.atk, lvl: m.lvl, acc: m.st.acc, target: 0, hit: [], pierce: false, ...o });
const zone = (w: World, m: Mob, kind: Hazard['kind'], x: number, y: number, wide: number, high: number, t: number, mul: number, slow = 0) =>
  w.hazards.push({ id: w.nextId(), src: m, kind, x, y, w: wide, h: high, t, dur: t, pct: 0, dmg: m.st.atk * mul, lvl: m.lvl, done: false, slow });
const aim = (m: Mob, p: Game) => Math.atan2(p.me.y - 13 - (m.b.y - m.b.h * 0.6), p.me.x - m.b.x);

/** Đi quanh nhà khi chưa thấy ai. */
function roam(w: World, m: Mob, sp: number, dt: number) {
  if (m.t <= 0) { m.t = w.rng.range(1, 3); m.phase = w.rng.chance(0.55) ? (w.rng.chance(0.5) ? 1 : -1) : 0; if (m.phase) m.face = m.phase as 1 | -1; }
  if (m.phase && !w.walk(m, m.phase * sp * 0.6, dt, m.x0, m.x1)) { m.phase = -m.phase; m.face = m.phase as 1 | -1; } else if (!m.phase) w.walk(m, 0, dt);
}
const rest = (m: Mob, t: number) => { m.state = 'rest'; m.t = t; };
const wind = (m: Mob, t: number, hits = 0) => { m.state = 'wind'; m.t = t; m.hits = hits; };

/** Hồng Vĩ Hồ: ném ba đốm hồ hỏa, rồi tan thành khói hiện ra sau lưng mà vồ. */
export function aiBlink(w: World, m: Mob, s: See) {
  const { p, dx, dy, d, sp, dt } = s;
  if (m.state === 'act') { w.walk(m, 0, dt); if (m.t <= 0) { m.face = p.me.x > m.b.x ? 1 : -1; wind(m, 0.34, 1); } return; }
  if (m.state === 'wind') {
    w.walk(m, 0, dt); if (m.t > 0) return;
    if (m.hits === 1) { w.strike(m, 30, 1.15); return rest(m, 1); }
    const a = aim(m, p); for (const k of [-0.2, 0, 0.2]) shot(w, m, 'fox', a + k, 150, { r: 6, life: 1.4, dmg: m.st.atk * 0.62 });
    return rest(m, 0.7);
  }
  if (m.state === 'rest') { w.walk(m, 0, dt); if (m.t <= 0) m.state = m.aggro ? 'chase' : 'idle'; return; }
  if (!m.aggro) return roam(w, m, sp, dt);
  m.state = 'chase'; m.face = dx > 0 ? 1 : -1;
  if (Math.abs(dy) < 40 && d < m.def.reach && m.b.onGround) {
    if (d < 100 && w.rng.chance(0.42)) { // tới sau lưng người chơi nếu chỗ đó đứng được
      const x = p.me.x - p.me.face * 26; if (x > m.x0 - 70 && x < m.x1 + 70 && w.floorAt(x, m.b.y) && w.fits(m, x, m.b.y)) { w.emit({ t: 'fx', k: 'smoke', x: m.b.x, y: m.b.y - 10 }); m.b.x = m.px = x; w.emit({ t: 'fx', k: 'smoke', x, y: m.b.y - 10 }); m.state = 'act'; m.t = 0.22; return; }
    }
    return wind(m, 0.5);
  }
  w.walk(m, d > 70 ? m.face * sp * 1.3 : 0, dt);
}
/** Huyết Văn Chu: nhún mình nhảy chụp xuống chỗ người chơi, rơi xuống thì phun tơ làm chậm. */
export function aiLeap(w: World, m: Mob, s: See) {
  const { p, dx, dy, d, sp, dt } = s;
  if (m.state === 'act') {
    const k = Math.min(1, 1 - m.t / 0.46); m.b.x = m.homeX! + (m.tx - m.homeX!) * k; m.b.y = m.phase - Math.sin(Math.PI * k) * 52;
    w.ram(m, 1.2, q => Math.abs(q.me.x - m.b.x) < m.b.w / 2 + 7 && Math.abs(q.me.y - m.b.y) < 22);
    if (m.t <= 0) { m.b.y = m.phase; m.b.vy = 0; rest(m, 1); } return;
  }
  if (m.state === 'wind') {
    w.walk(m, 0, dt); if (m.t > 0) return;
    if (m.hits === 1) { shot(w, m, 'web', aim(m, p), 170, { r: 7, dmg: m.st.atk * 0.5, slow: 2.2 }); return rest(m, 0.9); }
    const to = Math.max(m.x0 - 80, Math.min(m.x1 + 80, p.me.x)); m.homeX = m.b.x; m.tx = w.canLeap(m, to) ? to : m.b.x; m.phase = m.b.y; m.hits = 0; m.state = 'act'; m.t = 0.46; return;
  }
  if (m.state === 'rest') { w.walk(m, 0, dt); if (m.t <= 0) { m.state = m.aggro ? 'chase' : 'idle'; m.phase = 0; } return; }
  if (!m.aggro) return roam(w, m, sp, dt);
  m.state = 'chase'; m.face = dx > 0 ? 1 : -1;
  if (Math.abs(dy) < 40 && d < m.def.reach && m.b.onGround) return w.rng.chance(d > 60 ? 0.45 : 0.2) ? wind(m, 0.42, 1) : wind(m, 0.55);
  w.walk(m, d > 14 ? m.face * sp * 1.3 : 0, dt);
}
/** Mộc Khôi Lỗi: chém một nhát, hoặc xoay tít như chong chóng rồi choáng. */
export function aiSpin(w: World, m: Mob, s: See) {
  const { p, dx, dy, d, sp, dt } = s;
  if (m.state === 'act') {
    m.face = p.me.x > m.b.x ? 1 : -1; w.walk(m, m.face * 96 * (m.slow > 0 ? 0.5 : 1), dt); m.seed += dt; if (m.seed > 0.5) { m.seed = 0; m.hits = 0; }
    w.ram(m, 0.75, q => Math.abs(q.me.x - m.b.x) < m.b.w / 2 + 18 && Math.abs(q.me.y - m.b.y) < 30); if (m.t <= 0) { m.seed = 0; rest(m, 1.9); } return;
  }
  if (m.state === 'wind') { w.walk(m, 0, dt); if (m.t > 0) return; if (m.hits === 1) { m.state = 'act'; m.t = 1.5; m.hits = 0; m.seed = 0; return; } w.strike(m, m.def.reach, 1); return rest(m, 0.7); }
  if (m.state === 'rest') { w.walk(m, 0, dt); if (m.t <= 0) m.state = m.aggro ? 'chase' : 'idle'; return; }
  if (!m.aggro) return roam(w, m, sp, dt);
  m.state = 'chase'; m.face = dx > 0 ? 1 : -1;
  if (Math.abs(dy) < 36 && m.b.onGround && d < 70 && w.rng.chance(0.012 + (d < 40 ? 0.02 : 0))) return wind(m, 0.7, 1);
  if (d < m.def.reach + 4 && Math.abs(dy) < 34 && m.b.onGround) return wind(m, 0.42);
  w.walk(m, d > 10 ? m.face * sp * 1.35 : 0, dt);
}
/** Âm Binh: đi sau khiên, đâm giáo dài. Khiên chỉ hở lúc vung giáo và lúc thở. Phần đỡ đòn nằm ở World.damageMob. */
export function aiGuard(w: World, m: Mob, s: See) {
  const { dx, dy, d, sp, dt } = s;
  if (m.state === 'act') { const ok = w.walk(m, m.face * 150, dt); w.ram(m, 1.3, q => Math.abs(q.me.x - m.b.x - m.face * 14) < 22 && Math.abs(q.me.y - m.b.y) < 26); if (m.t <= 0 || !ok) rest(m, 1.1); return; }
  if (m.state === 'wind') { w.walk(m, 0, dt); if (m.t > 0) return; if (m.hits === 1) { m.state = 'act'; m.t = 0.42; m.hits = 0; return; } w.strike(m, m.def.reach, 1); return rest(m, 0.85); }
  if (m.state === 'rest') { w.walk(m, 0, dt); if (m.t <= 0) m.state = m.aggro ? 'chase' : 'idle'; return; }
  if (!m.aggro) return roam(w, m, sp, dt);
  m.state = 'chase'; // quay người chậm: chạy vòng ra sau là đánh được lưng
  const want = dx > 0 ? 1 : -1; if (want !== m.face) { m.seed += dt; if (m.seed > 0.55) { m.face = want; m.seed = 0; } } else m.seed = 0;
  if (want === m.face && Math.abs(dy) < 34 && m.b.onGround) { if (d < m.def.reach) return wind(m, 0.5); if (d > 60 && d < 100 && w.rng.chance(0.02)) return wind(m, 0.55, 1); }
  w.walk(m, d > 30 && want === m.face ? m.face * sp : 0, dt);
}
/** Quỷ Đăng: lững lờ bay lại gần, phồng lên rồi nổ. Nổ xong tự tàn. */
export function aiBomb(w: World, m: Mob, s: See) {
  const { p, dx, dy, d, sp, dt } = s, b = m.b;
  if (m.state === 'wind') {
    b.vx = 0; if (m.t > 0) return; w.emit({ t: 'fx', k: 'boom', x: b.x, y: b.y - 12, r: 54 });
    for (const q of w.players) if (q.active(m) && Math.abs(q.me.x - b.x) < 56 && Math.abs(q.me.y - 13 - (b.y - 12)) < 54) q.hurtPlayer(m.st.atk * 1.1, false, m.lvl, 9999, m);
    m.hp = Math.min(m.hp, m.st.hp * 0.35); return rest(m, 2.4);
  }
  if (m.state === 'rest') { b.y += (m.homeY - 30 - b.y) * Math.min(1, dt * 2); if (m.t <= 0) m.state = m.aggro ? 'chase' : 'idle'; return; }
  const bob = Math.sin(w.time * 2 + m.homeY) * 5;
  if (m.aggro) {
    m.state = 'chase'; m.face = dx > 0 ? 1 : -1; b.x += d > 12 ? m.face * sp * 1.25 * dt : 0; const wy = p.me.y - 8 + bob; b.y += Math.max(-70 * dt, Math.min(70 * dt, wy - b.y));
    if (d < 34 && Math.abs(dy) < 40) { m.state = 'wind'; m.t = 0.75; w.hazards.push({ id: w.nextId(), src: m, kind: 'blast', x: b.x, y: m.homeY > p.me.y + 20 ? p.me.y : Math.max(b.y, p.me.y), w: 108, h: 0, t: 0.75, dur: 0.75, pct: 0, dmg: 0, lvl: 0, done: false }); }
    return;
  }
  if (m.t <= 0) { m.t = w.rng.range(1.5, 3.5); m.phase = w.rng.chance(0.5) ? 1 : -1; m.state = 'idle'; }
  m.face = m.phase >= 0 ? 1 : -1; b.x += m.face * sp * 0.4 * dt; b.y += Math.max(-50 * dt, Math.min(50 * dt, m.homeY - 34 + bob - b.y)); if (b.x < m.x0) { b.x = m.x0; m.phase = 1; } if (b.x > m.x1) { b.x = m.x1; m.phase = -1; }
}
/** Huyết Nguyệt Giáo Đồ: giữ khoảng cách, vẽ huyết trận dưới chân hoặc phóng huyết châm. */
export function aiCast(w: World, m: Mob, s: See) {
  const { p, dx, dy, d, sp, dt } = s;
  if (m.state === 'wind') {
    w.walk(m, 0, dt); if (m.t > 0) return;
    if (m.hits === 1) { const a = aim(m, p); for (const k of [-0.13, 0.13]) shot(w, m, 'blood', a + k, 210, { r: 5, dmg: m.st.atk * 0.7 }); return rest(m, 0.9); }
    zone(w, m, 'blood', p.me.x, w.groundY(p.me.x, p.me.y), 52, 70, 0.85, 1.25); return rest(m, 1.8);
  }
  if (m.state === 'rest') { w.walk(m, d < 80 ? -Math.sign(dx) * sp : 0, dt); if (m.t <= 0) m.state = m.aggro ? 'chase' : 'idle'; return; }
  if (!m.aggro) return roam(w, m, sp, dt);
  m.state = 'chase'; m.face = dx > 0 ? 1 : -1;
  if (d < m.def.reach && Math.abs(dy) < 60 && m.b.onGround) return wind(m, 0.55, w.rng.chance(0.45) && Math.abs(dy) < 34 ? 1 : 0);
  w.walk(m, m.face * sp * 1.2, dt);
}

// ---------- Thủ lĩnh ----------
/** Chiêu riêng của thủ lĩnh, chen vào giữa cách đánh thường. Trả về true nếu nhịp này đã dùng cho chiêu. */
export function leadMove(w: World, m: Mob, s: See): boolean {
  const L = LEADERS[m.type]!, { p, dt } = s, fly = m.def.ai === 'fly' || m.def.ai === 'bomb'; m.cd -= dt;
  if (m.state === 'wind' && m.hits === 3) { if (!fly) w.walk(m, 0, dt); if (m.t > 0) return true; cast(w, m, L.moves[m.mv], p, L.shot ?? 'dark'); m.hits = 0; rest(m, 0.9); return true; }
  if (m.cd > 0 || !m.aggro || (m.state !== 'chase' && m.state !== 'rest') || (!fly && !m.b.onGround)) return false;
  m.cd = w.rng.range(4.2, 6) * (m.hp < m.st.hp * 0.4 ? 0.7 : 1);
  const low = m.hp < m.st.hp * 0.7, able = L.moves.map((k, i) => ({ k, i })).filter(o => o.k !== 'call' || (low && w.minions(m) < 2)); const o = w.rng.pick(able.length ? able : [{ k: L.moves[0], i: 0 }]);
  m.mv = o.i; m.face = s.dx > 0 ? 1 : -1; wind(m, o.k === 'quake' ? 0.55 : 0.75, 3); w.emit({ t: 'fx', k: 'omen', x: m.b.x, y: m.b.y - m.b.h - 10 });
  return true;
}
function cast(w: World, m: Mob, k: string, p: Game, kind: Shot['kind']) {
  if (k === 'quake') { w.emit({ t: 'fx', k: 'slam', x: m.b.x, y: m.homeY, r: 46 }); for (const i of [-3, -2, -1, 1, 2, 3]) w.later(Math.abs(i) * 0.16, () => { if (m.state !== 'dead' && w.floorAt(m.b.x + i * 46, m.homeY)) zone(w, m, 'spike', m.b.x + i * 46, m.homeY, 40, 46, 0.62, 1); }); }
  if (k === 'rain') for (let i = 0; i < 6; i++) w.later(i * 0.24, () => { if (m.state === 'dead') return; const q = w.players.filter(z => z.active(m) && z.deadT <= 0 && Math.abs(z.me.x - m.b.x) < 320); if (!q.length) return; const t = w.rng.pick(q), x = t.me.x + (i % 2 ? w.rng.range(-60, 60) : 0); zone(w, m, 'spike', x, w.groundY(x, t.me.y), 38, 60, 0.8, 0.95); });
  if (k === 'volley') { const a = aim(m, p); for (let i = -2; i <= 2; i++) shot(w, m, kind, kind === 'gust' ? (i < 0 ? Math.PI : 0) : a + i * 0.22, 140 + (kind === 'gust' ? Math.abs(i) * 40 : 0), { r: 8, life: 2, dmg: m.st.atk * 0.7, pierce: kind === 'gust', ...(kind === 'gust' ? { y: m.homeY - 9, vy: 0 } : {}) }); }
  if (k === 'call') for (const i of [-1, 1]) { const n = w.addMob(m.type, m.x0 / TILE, m.x1 / TILE - 1, m.homeY / TILE, { at: Math.max(m.x0 / TILE, Math.min(m.x1 / TILE - 1, m.b.x / TILE + i * 3)), rank: 0, level: m.lvl - 1, once: true }); n.aggro = true; n.boss = m.id; }
}

// ---------- Trùm ----------
/** Huyết Nguyệt Hộ Pháp: chém áp sát, trăng khuyết bay sát đất, cột máu chừa một khe, dịch chuyển khi nổi điên. */
export function aiBlood(w: World, m: Mob, s: See) {
  const A = w.map.arena!, lo = A.x0 * TILE + 20, hi = (A.x1 + 1) * TILE - 20, { p, dx, d, sp, dt } = s, rage = m.phase === 1;
  if (m.state === 'act') { // lướt chém
    m.b.x = Math.max(lo, Math.min(hi, m.b.x + m.face * 330 * dt)); w.ram(m, 1.25, q => Math.abs(q.me.x - m.b.x) < 24 && Math.abs(q.me.y - m.b.y) < 34); if (m.t <= 0) rest(m, rage ? 0.55 : 0.85); return;
  }
  if (m.state === 'wind') {
    w.fall(m, dt); m.b.vx = 0; if (m.t > 0) return;
    if (m.hits === 1) { m.state = 'act'; m.t = 0.42; m.hits = 0; return; }
    if (m.hits === 2) { for (const [i, y] of (rage ? [[0, 12], [0.42, 40], [0.84, 12]] : [[0, 12], [0.6, 12]])) w.later(i, () => { if (m.state !== 'dead') shot(w, m, 'moon', 0, 0, { x: m.b.x + m.face * 22, y: m.homeY - y, vx: m.face * 200, vy: 0, r: 11, life: 2.8, pierce: true, dmg: m.st.atk * 0.95, acc: 9999 }); }); return rest(m, 1.2); }
    if (m.hits === 3) { // cột máu dựng khắp sân, luôn chừa một khe
      const n = Math.floor((hi - lo) / 52), gap = Math.max(1, Math.min(n - 2, Math.floor((p.me.x - lo) / 52) + w.rng.pick([-2, -1, 1, 2]))); for (let i = 0; i < n; i++) if (i !== gap && i !== gap + 1) zone(w, m, 'blood', lo + 26 + i * 52, m.homeY, 50, 150, rage ? 1.15 : 1.4, 1.4); return rest(m, rage ? 1.6 : 2);
    }
    w.strike(m, m.def.reach, 1, 40); return rest(m, rage ? 0.65 : 0.95);
  }
  if (m.state === 'rest') { w.fall(m, dt); m.b.vx = 0; if (m.t <= 0) m.state = 'chase'; return; }
  if (!m.aggro) { w.walk(m, 0, dt, lo, hi); m.face = dx > 0 ? 1 : -1; return; }
  if (m.state === 'idle') { rest(m, 1.2); w.cry(m, 'roar'); m.cd = 2; return; }
  m.face = dx > 0 ? 1 : -1; m.cd -= dt;
  if (m.cd <= 0) {
    m.cd = w.rng.range(2.4, 3.6) * (rage ? 0.72 : 1); m.mv = (m.mv + 1) % 5;
    if (m.mv === 4) return wind(m, 0.9, 3); if (m.mv % 2 === 1) return wind(m, rage ? 0.5 : 0.65, 2);
    if (rage && d > 120) { const x = Math.max(lo, Math.min(hi, p.me.x - p.me.face * 40)); w.emit({ t: 'fx', k: 'smoke', x: m.b.x, y: m.b.y - 20 }); m.b.x = m.px = x; w.emit({ t: 'fx', k: 'smoke', x, y: m.b.y - 20 }); m.face = p.me.x > x ? 1 : -1; return wind(m, 0.4); }
    return wind(m, 0.5, 1);
  }
  if (d < m.def.reach && Math.abs(s.dy) < 44) return wind(m, 0.45);
  w.walk(m, d > 34 ? m.face * sp * (rage ? 1.35 : 1.05) : 0, dt, lo, hi);
}
/** Thủ Kiếm Giao Long: cắn, quật đuôi ra sau, hơi băng quét dài phía trước, và gọi kiếm cổ rơi. */
export function aiDragon(w: World, m: Mob, s: See) {
  const A = w.map.arena!, lo = A.x0 * TILE + 44, hi = (A.x1 + 1) * TILE - 44, { dx, d, sp, dt } = s, rage = m.phase === 1;
  if (m.state === 'act') { // phun hơi băng: từng nhịp quét về phía trước
    w.walk(m, 0, dt); m.seed -= dt; if (m.seed <= 0) { m.seed = 0.24; m.hits = 0; } w.ram(m, 0.5, q => { const x = (q.me.x - m.b.x) * m.face; return x > 10 && x < 190 && q.me.y > m.homeY - 40; });
    if (m.t <= 0) rest(m, rage ? 1 : 1.5); return;
  }
  if (m.state === 'wind') {
    w.fall(m, dt); m.b.vx = 0; if (m.t > 0) return;
    if (m.hits === 1) { m.state = 'act'; m.t = 1.3; m.seed = 0; m.hits = 0; return; }
    if (m.hits === 2) { m.face = -m.face as 1 | -1; w.strike(m, 78, 1.1, 44); w.emit({ t: 'fx', k: 'slam', x: m.b.x + m.face * 50, y: m.homeY, r: 40 }); return rest(m, 0.8); }
    if (m.hits === 3) { for (let i = 0; i < (rage ? 9 : 6); i++) w.later(i * 0.26, () => { if (m.state === 'dead') return; const q = w.players.filter(z => z.active(m) && z.deadT <= 0); if (!q.length) return; const t = w.rng.pick(q), x = Math.max(lo - 20, Math.min(hi + 20, t.me.x + (i % 3 ? w.rng.range(-90, 90) : 0))); zone(w, m, 'sword', x, m.homeY, 34, 200, 0.85, 1.1); }); return rest(m, 1.4); }
    w.strike(m, 58, 1, 46); return rest(m, rage ? 0.5 : 0.8);
  }
  if (m.state === 'rest') { w.fall(m, dt); m.b.vx = 0; if (m.t <= 0) m.state = 'chase'; return; }
  if (m.state === 'idle') { m.aggro = true; rest(m, 1.4); w.cry(m, 'roar'); m.cd = 2.4; return; }
  const want = dx > 0 ? 1 : -1; m.cd -= dt;
  if (want !== m.face) { if (d < 90 && m.cd < 1.5 && w.rng.chance(0.05)) { m.cd += 1; return wind(m, 0.5, 2); } m.seed += dt; if (m.seed > 0.5) { m.face = want; m.seed = 0; } w.walk(m, 0, dt, lo, hi); return; }
  m.seed = 0;
  if (m.cd <= 0) { m.cd = w.rng.range(3, 4.4) * (rage ? 0.72 : 1); m.mv = (m.mv + 1) % 2; return m.mv ? wind(m, rage ? 0.8 : 1, 1) : wind(m, 0.8, 3); }
  if (d < 62 && Math.abs(s.dy) < 50) return wind(m, 0.5);
  w.walk(m, d > 48 ? m.face * sp * (rage ? 1.3 : 1) : 0, dt, lo, hi);
}
