/**
 * Tìm đường trên bản đồ đi cảnh. Mỗi cạnh nhảy được tạo bằng cách mô phỏng đúng hàm vật lý
 * của game, nên đường tìm ra luôn đi được thật. Dùng cho nút "Chỉ đường", quái và bot kiểm thử.
 */
import { DT, EMPTY, Motion, MoveInput, PHYS, SOLID, TILE, TileMap, makeMotion, stepMotion, tileAt } from './physics';

type EdgeKind = 'walk' | 'jump' | 'jump2' | 'fall' | 'drop';
interface Edge { to: number; kind: EdgeKind; tx: number; cost: number }
export interface NavGraph { map: TileMap; edges: Map<number, Edge[]>; doubleJump: boolean }
export type PathStep = { kind: EdgeKind | 'fly'; from: number; to: number; tx: number; ty: number };

const cx = (c: number) => c * TILE + TILE / 2;

export function standable(m: TileMap, x: number, y: number): boolean {
  return x >= 0 && x < m.w && y > 1 && y < m.h
    && tileAt(m, x, y) !== EMPTY && tileAt(m, x, y - 1) !== SOLID && tileAt(m, x, y - 2) !== SOLID;
}

function simulate(m: TileMap, x: number, y: number, dx: number, kind: EdgeKind): { node: number; t: number } | null {
  const b = makeMotion(cx(x), y * TILE);
  b.onGround = true;
  const tx = cx(x + dx);
  let left = false;
  for (let i = 0; i < 170; i++) {
    stepMotion(m, b, driveInput(b, tx, kind, i === 0), { doubleJump: kind === 'jump2' }, DT);
    if (b.y > (m.h + 1) * TILE) return null;
    if (!b.onGround) left = true;
    else if (left) {
      if (Math.abs(b.x - tx) > 6) return null; // chưa tới cột đích thì coi như cạnh không ổn định
      const c = Math.floor(b.x / TILE), r = Math.round(b.y / TILE);
      return standable(m, c, r) ? { node: r * m.w + c, t: (i + 1) * DT } : null;
    } else if (kind === 'fall' && i > 40) return null;
  }
  return null;
}

/** Phím bấm để thực hiện một cạnh; bộ mô phỏng và người đi đường dùng chung hàm này. */
function driveInput(b: Motion, tx: number, kind: EdgeKind | 'fly', first: boolean): MoveInput {
  const move = Math.max(-1, Math.min(1, (tx - b.x) / (PHYS.run * DT)));
  if (kind === 'drop') return { move: 0, jump: first, down: true };
  if (kind === 'jump') return { move, jump: first, down: false };
  if (kind === 'jump2') return { move, jump: first || (!b.onGround && b.air > 0 && b.vy >= 0), down: false };
  return { move, jump: false, down: false };
}

export function buildNav(m: TileMap, doubleJump: boolean): NavGraph {
  const edges = new Map<number, Edge[]>();
  for (let y = 2; y < m.h; y++) for (let x = 0; x < m.w; x++) {
    if (!standable(m, x, y)) continue;
    const id = y * m.w + x;
    const best = new Map<number, Edge>();
    const add = (e: Edge) => {
      const o = best.get(e.to);
      if (e.to !== id && (!o || e.cost < o.cost)) best.set(e.to, e);
    };
    for (const d of [-1, 1]) {
      if (standable(m, x + d, y)) add({ to: id + d, kind: 'walk', tx: cx(x + d), cost: TILE / PHYS.run });
      else for (const k of [1, 2, 3]) {
        const r = simulate(m, x, y, d * k, 'fall');
        if (r) { add({ to: r.node, kind: 'fall', tx: cx(x + d * k), cost: r.t }); break; }
      }
    }
    if (tileAt(m, x, y) !== SOLID) {
      const r = simulate(m, x, y, 0, 'drop');
      if (r) add({ to: r.node, kind: 'drop', tx: cx(x), cost: r.t + 0.1 });
    }
    for (const kind of (doubleJump ? ['jump', 'jump2'] : ['jump']) as EdgeKind[]) {
      const reach = kind === 'jump' ? 5 : 8;
      for (let dx = -reach; dx <= reach; dx++) {
        const r = simulate(m, x, y, dx, kind);
        if (!r) continue;
        const ry = Math.floor(r.node / m.w);
        if (ry === y && Math.abs(dx) <= 2) continue;
        add({ to: r.node, kind, tx: cx(x + dx), cost: r.t + (kind === 'jump' ? 0.12 : 0.25) });
      }
    }
    edges.set(id, [...best.values()]);
  }
  return { map: m, edges, doubleJump };
}

/** Ô mà nhân vật đang đứng, tính cả khi chỉ nửa thân còn trên mép bục. */
export function cellOf(m: TileMap, b: { x: number; y: number; w: number }): number {
  const r = Math.round(b.y / TILE), c = Math.floor(b.x / TILE);
  if (standable(m, c, r)) return r * m.w + c;
  for (const e of [b.x - b.w / 2 + 0.01, b.x + b.w / 2 - 0.01]) { const k = Math.floor(e / TILE); if (standable(m, k, r)) return r * m.w + k; }
  return r * m.w + c;
}

/** Ô đứng được ngay dưới một điểm. */
export function nodeBelow(m: TileMap, px: number, py: number): number | null {
  const c = Math.max(0, Math.min(m.w - 1, Math.floor(px / TILE)));
  for (const off of [0, -1, 1]) {
    for (let r = Math.max(2, Math.round((py - 4) / TILE)); r < m.h; r++) {
      if (standable(m, c + off, r)) return r * m.w + c + off;
      if (tileAt(m, c + off, r) === SOLID) break;
    }
  }
  return null;
}

class Heap {
  private a: [number, number][] = [];
  get size() { return this.a.length; }
  push(k: number, v: number) {
    const a = this.a; a.push([k, v]);
    for (let i = a.length - 1; i > 0;) { const p = (i - 1) >> 1; if (a[p][0] <= a[i][0]) break; [a[p], a[i]] = [a[i], a[p]]; i = p; }
  }
  pop(): [number, number] {
    const a = this.a, top = a[0], last = a.pop()!;
    if (a.length) {
      a[0] = last;
      for (let i = 0; ;) {
        let s = i; const l = 2 * i + 1;
        if (l < a.length && a[l][0] < a[s][0]) s = l;
        if (l + 1 < a.length && a[l + 1][0] < a[s][0]) s = l + 1;
        if (s === i) break;
        [a[s], a[i]] = [a[i], a[s]]; i = s;
      }
    }
    return top;
  }
}

export function findPath(g: NavGraph, from: number, to: number): PathStep[] | null {
  if (from === to) return [];
  const w = g.map.w, dist = new Map([[from, 0]]), prev = new Map<number, { p: number; e: Edge }>();
  const h = new Heap(); h.push(0, from);
  while (h.size) {
    const [d, n] = h.pop();
    if (n === to) break;
    if (d > (dist.get(n) ?? Infinity)) continue;
    for (const e of g.edges.get(n) ?? []) {
      const nd = d + e.cost;
      if (nd < (dist.get(e.to) ?? Infinity)) { dist.set(e.to, nd); prev.set(e.to, { p: n, e }); h.push(nd, e.to); }
    }
  }
  if (!prev.has(to)) return null;
  const out: PathStep[] = [];
  for (let n = to; n !== from;) {
    const { p, e } = prev.get(n)!;
    out.push({ kind: e.kind, from: p, to: n, tx: e.tx, ty: Math.floor(n / w) * TILE });
    n = p;
  }
  return out.reverse();
}

/** Đi từ một ô tới mọi ô khác mất bao nhiêu giây. Ô không có trong bảng là không tới được. */
export function travelTimes(g: NavGraph, from: number): Map<number, number> {
  const dist = new Map([[from, 0]]), h = new Heap(); h.push(0, from);
  while (h.size) {
    const [d, n] = h.pop(); if (d > dist.get(n)!) continue;
    for (const e of g.edges.get(n) ?? []) { const nd = d + e.cost; if (nd < (dist.get(e.to) ?? Infinity)) { dist.set(e.to, nd); h.push(nd, e.to); } }
  }
  return dist;
}

/** Từ x0 tới x1 có một mạch sàn liền ở đúng hàng này không, để cứ thế mà bước chứ không rơi. */
export function levelFloor(m: TileMap, x0: number, x1: number, row: number): boolean {
  const a = Math.floor(Math.min(x0, x1) / TILE), b = Math.floor(Math.max(x0, x1) / TILE); for (let c = a; c <= b; c++) if (!standable(m, c, row)) return false; return true;
}

export function reachable(g: NavGraph, from: number): Set<number> {
  const seen = new Set([from]), st = [from];
  while (st.length) for (const e of g.edges.get(st.pop()!) ?? []) if (!seen.has(e.to)) { seen.add(e.to); st.push(e.to); }
  return seen;
}

/** Đường bay: tìm theo ô lưới, thân người cao 2 ô. */
export function findFlyPath(m: TileMap, x0: number, y0: number, x1: number, y1: number): PathStep[] | null {
  const cell = (px: number, py: number) => Math.max(1, Math.min(m.h - 1, Math.floor((py - 1) / TILE))) * m.w + Math.max(0, Math.min(m.w - 1, Math.floor(px / TILE)));
  const free = (c: number, r: number) => c >= 1 && c < m.w - 1 && r >= 1 && r < m.h && tileAt(m, c, r) !== SOLID && tileAt(m, c, r - 1) !== SOLID;
  const s = cell(x0, y0), t = cell(x1, y1), prev = new Map<number, number>([[s, s]]), q = [s];
  for (let i = 0; i < q.length && !prev.has(t); i++) {
    const c = q[i] % m.w, r = Math.floor(q[i] / m.w);
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const n = (r + dy) * m.w + c + dx;
      if (prev.has(n) || !free(c + dx, r + dy)) continue;
      if (dx && dy && (!free(c + dx, r) || !free(c, r + dy))) continue;
      prev.set(n, q[i]); q.push(n);
    }
  }
  if (!prev.has(t)) return null;
  const out: PathStep[] = [];
  for (let n = t; n !== s; n = prev.get(n)!) {
    out.push({ kind: 'fly', from: prev.get(n)!, to: n, tx: cx(n % m.w), ty: (Math.floor(n / m.w) + 1) * TILE - 1 });
  }
  return out.reverse();
}

/** Đi theo một đường đã tìm. Gọi mỗi nhịp để lấy phím cần bấm. */
export class PathFollower {
  i = 0; private started = false; private left = false; private stuck = 0; private lx = 0; private ly = 0;
  constructor(public steps: PathStep[]) {}
  get done() { return this.i >= this.steps.length; }
  /** null nghĩa là bị kẹt hoặc lệch đường, cần tìm lại. */
  next(m: TileMap, b: Motion): MoveInput | null {
    if (this.done) return { move: 0, jump: false, down: false };
    const s = this.steps[this.i];
    this.stuck = Math.abs(b.x - this.lx) + Math.abs(b.y - this.ly) < 0.05 ? this.stuck + 1 : 0;
    this.lx = b.x; this.ly = b.y;
    if (this.stuck > 45) return null;
    if (s.kind === 'fly') {
      const dx = s.tx - b.x, dy = s.ty - b.y, last = this.i === this.steps.length - 1;
      if (Math.hypot(dx, dy) < (last ? 5 : 9)) { this.i++; return this.next(m, b); }
      const lim = PHYS.fly * DT;
      return { move: clamp1(dx / lim), moveY: clamp1(dy / (lim * 0.9)), jump: false, down: false };
    }
    const at = cellOf(m, b);
    if (s.kind === 'walk') {
      if (!b.onGround) return { move: 0, jump: false, down: false };
      if (at === s.to) { this.i++; return this.next(m, b); }
      if (at !== s.from) return null;
      return driveInput(b, s.tx, 'walk', false);
    }
    if (!this.started) {
      if (!b.onGround) return { move: 0, jump: false, down: false };
      if (at !== s.from) return null;
      const c = cx(s.from % m.w);
      if (Math.abs(b.x - c) > 0.4) return driveInput(b, c, 'walk', false);
      this.started = true; this.left = false;
      return driveInput(b, s.tx, s.kind, true);
    }
    if (!b.onGround) this.left = true;
    else if (this.left) {
      this.started = false; this.i++;
      return at === s.to ? this.next(m, b) : null;
    }
    return driveInput(b, s.tx, s.kind, false);
  }
}
const clamp1 = (v: number) => Math.max(-1, Math.min(1, v));
