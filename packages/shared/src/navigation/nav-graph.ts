/**
 * Tìm đường trên bản đồ đi cảnh. Mỗi cạnh nhảy được tạo bằng cách mô phỏng đúng hàm vật lý
 * của game, nên đường tìm ra luôn đi được thật. Dùng cho nút "Chỉ đường", quái và bot kiểm thử.
 */
import { MAPS } from '../content/maps/maps';
import { EMPTY, makeMotion, PHYSICS, SOLID, stepMotion, TICK_SECONDS, TILE, tileAt } from '../core/physics';
import type { Motion, MoveInput, TileMap } from '../core/physics';
import type { MapId } from '../core/types';

type EdgeKind = 'walk' | 'jump' | 'jump2' | 'fall' | 'drop' | 'lift';
interface Edge {
  to: number;
  kind: EdgeKind;
  targetX: number;
  cost: number;
}
export interface NavGraph {
  tiles: TileMap;
  edges: Map<number, Edge[]>;
  doubleJump: boolean;
}
export type PathStep = { kind: EdgeKind | 'fly'; from: number; to: number; targetX: number; targetY: number };

/** Một bước nhảy hay rơi lâu nhất bấy nhiêu nhịp; đi cột bọt khí thì cộng thêm thời gian bốc lên. */
const MAX_AIR_TICKS = 170;
/** Đứng trong cột bọt, cách đáy cột nhiều nhất bấy nhiêu hàng thì nhảy lên là vào. */
const LIFT_ENTRY_ROWS = 3;
/** Từ cột bọt bước sang được những ô cách mép cột nhiều nhất bấy nhiêu. */
const LIFT_EXIT_REACH = 4;

export const columnCenter = (column: number) => column * TILE + TILE / 2;

export function isStandable(tiles: TileMap, x: number, y: number): boolean {
  return (
    x >= 0 &&
    x < tiles.w &&
    y > 1 &&
    y < tiles.h &&
    tileAt(tiles, x, y) !== EMPTY &&
    tileAt(tiles, x, y - 1) !== SOLID &&
    tileAt(tiles, x, y - 2) !== SOLID
  );
}

function simulateEdge(
  tiles: TileMap,
  x: number,
  y: number,
  dx: number,
  kind: EdgeKind,
  targetRow = y,
): { node: number; t: number } | null {
  const motion = makeMotion(columnCenter(x), y * TILE);
  motion.onGround = true;
  const step = { kind, targetX: columnCenter(x + dx), targetY: targetRow * TILE };
  const maxTicks = MAX_AIR_TICKS + ((y - targetRow) * TILE) / (PHYSICS.lift * TICK_SECONDS);
  let left = false;
  for (let i = 0; i < maxTicks; i++) {
    stepMotion(tiles, motion, inputForEdge(motion, step, i === 0), { doubleJump: kind === 'jump2' }, TICK_SECONDS);
    if (motion.y > (tiles.h + 1) * TILE) return null;
    if (!motion.onGround) {
      left = true;
    } else if (left) {
      if (Math.abs(motion.x - step.targetX) > 6) return null; // chưa tới cột đích thì coi như cạnh không ổn định
      const column = Math.floor(motion.x / TILE);
      const row = Math.round(motion.y / TILE);
      return isStandable(tiles, column, row) ? { node: row * tiles.w + column, t: (i + 1) * TICK_SECONDS } : null;
    } else if (kind === 'fall' && i > 40) return null;
  }
  return null;
}

/** Phím bấm để thực hiện một cạnh; bộ mô phỏng và người đi đường dùng chung hàm này. */
export function inputForEdge(
  motion: Motion,
  { kind, targetX, targetY }: Pick<PathStep, 'kind' | 'targetX' | 'targetY'>,
  first: boolean,
): MoveInput {
  const move = Math.max(-1, Math.min(1, (targetX - motion.x) / (PHYSICS.run * TICK_SECONDS)));
  // bọt đẩy qua khỏi mặt sàn rồi mới bước sang, sớm hơn là đập đầu vào mép sàn
  if (kind === 'lift') return { move: motion.y < targetY - 2 ? move : 0, jump: first, down: false };
  if (kind === 'drop') return { move: 0, jump: first, down: true };
  if (kind === 'jump') return { move, jump: first, down: false };
  if (kind === 'jump2') {
    return { move, jump: first || (!motion.onGround && motion.airJumpsLeft > 0 && motion.vy >= 0), down: false };
  }
  return { move, jump: false, down: false };
}

export function buildNavGraph(tiles: TileMap, doubleJump: boolean): NavGraph {
  const edges = new Map<number, Edge[]>();
  for (let y = 2; y < tiles.h; y++) {
    for (let x = 0; x < tiles.w; x++) {
      if (!isStandable(tiles, x, y)) continue;
      const id = y * tiles.w + x;
      const best = new Map<number, Edge>();
      const add = (edge: Edge) => {
        const known = best.get(edge.to);
        if (edge.to !== id && (!known || edge.cost < known.cost)) {
          best.set(edge.to, edge);
        }
      };
      for (const direction of [-1, 1]) {
        if (isStandable(tiles, x + direction, y)) {
          add({ to: id + direction, kind: 'walk', targetX: columnCenter(x + direction), cost: TILE / PHYSICS.run });
        } else {
          for (const reach of [1, 2, 3]) {
            const landing = simulateEdge(tiles, x, y, direction * reach, 'fall');
            if (landing) {
              add({ to: landing.node, kind: 'fall', targetX: columnCenter(x + direction * reach), cost: landing.t });
              break;
            }
          }
        }
      }
      if (tileAt(tiles, x, y) !== SOLID) {
        const landing = simulateEdge(tiles, x, y, 0, 'drop');
        if (landing) {
          add({ to: landing.node, kind: 'drop', targetX: columnCenter(x), cost: landing.t + 0.1 });
        }
      }
      for (const kind of (doubleJump ? ['jump', 'jump2'] : ['jump']) as EdgeKind[]) {
        const reach = kind === 'jump' ? 5 : 8;
        for (let dx = -reach; dx <= reach; dx++) {
          const landing = simulateEdge(tiles, x, y, dx, kind);
          if (!landing) continue;
          const ry = Math.floor(landing.node / tiles.w);
          if (ry === y && Math.abs(dx) <= 2) continue;
          add({
            to: landing.node,
            kind,
            targetX: columnCenter(x + dx),
            cost: landing.t + (kind === 'jump' ? 0.12 : 0.25),
          });
        }
      }
      edges.set(id, [...best.values()]);
    }
  }
  addLiftEdges(tiles, edges);
  return { tiles: tiles, edges, doubleJump };
}

/** Từ đáy cột bọt khí lên mọi mặt sàn hai bên cột. */
function addLiftEdges(tiles: TileMap, edges: Map<number, Edge[]>) {
  for (const { x0, x1, top, bottom } of tiles.lifts ?? []) {
    for (let x = x0; x <= x1; x++) {
      const y = firstStandableRow(tiles, x, bottom);
      if (y === null) continue;
      for (let row = top; row < bottom; row++) {
        for (let column = x0 - LIFT_EXIT_REACH; column <= x1 + LIFT_EXIT_REACH; column++) {
          if (!isStandable(tiles, column, row)) continue;
          const landing = simulateEdge(tiles, x, y, column - x, 'lift', row);
          if (landing?.node !== row * tiles.w + column) continue;
          edges.get(y * tiles.w + x)!.push({
            to: landing.node,
            kind: 'lift',
            targetX: columnCenter(column),
            cost: landing.t + 0.2,
          });
        }
      }
    }
  }
}

/** Mặt sàn ngay dưới đáy cột bọt, đủ gần để nhảy một cái là vào. */
function firstStandableRow(tiles: TileMap, x: number, bottom: number): number | null {
  for (let row = bottom - 1; row <= bottom + LIFT_ENTRY_ROWS; row++) {
    if (isStandable(tiles, x, row)) return row;
  }
  return null;
}

/** Ô mà nhân vật đang đứng, tính cả khi chỉ nửa thân còn trên mép bục. */
export function standingNode(tiles: TileMap, b: { x: number; y: number; w: number }): number {
  const row = Math.round(b.y / TILE);
  const column = Math.floor(b.x / TILE);
  if (isStandable(tiles, column, row)) return row * tiles.w + column;
  for (const footX of [b.x - b.w / 2 + 0.01, b.x + b.w / 2 - 0.01]) {
    const footColumn = Math.floor(footX / TILE);
    if (isStandable(tiles, footColumn, row)) return row * tiles.w + footColumn;
  }
  return row * tiles.w + column;
}

/** Ô đứng được ngay dưới một điểm. */
export function nodeBelow(tiles: TileMap, px: number, py: number): number | null {
  const column = Math.max(0, Math.min(tiles.w - 1, Math.floor(px / TILE)));
  for (const off of [0, -1, 1]) {
    for (let row = Math.max(2, Math.round((py - 4) / TILE)); row < tiles.h; row++) {
      if (isStandable(tiles, column + off, row)) return row * tiles.w + column + off;
      if (tileAt(tiles, column + off, row) === SOLID) break;
    }
  }
  return null;
}

class Heap {
  private entries: [number, number][] = [];
  get size() {
    return this.entries.length;
  }
  push(priority: number, value: number) {
    const a = this.entries;
    a.push([priority, value]);
    for (let i = a.length - 1; i > 0;) {
      const parent = (i - 1) >> 1;
      if (a[parent][0] <= a[i][0]) break;
      [a[parent], a[i]] = [a[i], a[parent]];
      i = parent;
    }
  }
  pop(): [number, number] {
    const a = this.entries;
    const top = a[0];
    const last = a.pop()!;
    if (a.length) {
      a[0] = last;
      for (let i = 0; ;) {
        let smallest = i;
        const left = 2 * i + 1;
        if (left < a.length && a[left][0] < a[smallest][0]) {
          smallest = left;
        }
        if (left + 1 < a.length && a[left + 1][0] < a[smallest][0]) {
          smallest = left + 1;
        }
        if (smallest === i) break;
        [a[smallest], a[i]] = [a[i], a[smallest]];
        i = smallest;
      }
    }
    return top;
  }
}

export function findPath(graph: NavGraph, from: number, to: number): PathStep[] | null {
  if (from === to) return [];
  const w = graph.tiles.w;
  const dist = new Map([[from, 0]]);
  const prev = new Map<number, { p: number; e: Edge }>();
  const heap = new Heap();
  heap.push(0, from);
  while (heap.size) {
    const [time, node] = heap.pop();
    if (node === to) break;
    if (time > (dist.get(node) ?? Infinity)) continue;
    for (const edge of graph.edges.get(node) ?? []) {
      const nd = time + edge.cost;
      if (nd < (dist.get(edge.to) ?? Infinity)) {
        dist.set(edge.to, nd);
        prev.set(edge.to, { p: node, e: edge });
        heap.push(nd, edge.to);
      }
    }
  }
  if (!prev.has(to)) return null;
  const out: PathStep[] = [];
  for (let node = to; node !== from;) {
    const { p: previous, e: edge } = prev.get(node)!;
    out.push({
      kind: edge.kind,
      from: previous,
      to: node,
      targetX: edge.targetX,
      targetY: Math.floor(node / w) * TILE,
    });
    node = previous;
  }
  return out.reverse();
}

/** Đi từ một ô tới mọi ô khác mất bao nhiêu giây. Ô không có trong bảng là không tới được. */
export function travelTimes(graph: NavGraph, from: number): Map<number, number> {
  const dist = new Map([[from, 0]]);
  const heap = new Heap();
  heap.push(0, from);
  while (heap.size) {
    const [time, node] = heap.pop();
    if (time > dist.get(node)!) continue;
    for (const edge of graph.edges.get(node) ?? []) {
      const nd = time + edge.cost;
      if (nd < (dist.get(edge.to) ?? Infinity)) {
        dist.set(edge.to, nd);
        heap.push(nd, edge.to);
      }
    }
  }
  return dist;
}

/** Từ x0 tới x1 có một mạch sàn liền ở đúng hàng này không, để cứ thế mà bước chứ không rơi. */
export function isLevelFloor(tiles: TileMap, x0: number, x1: number, row: number): boolean {
  const a = Math.floor(Math.min(x0, x1) / TILE);
  const b = Math.floor(Math.max(x0, x1) / TILE);
  for (let column = a; column <= b; column++) {
    if (!isStandable(tiles, column, row)) return false;
  }
  return true;
}

export function reachableNodes(graph: NavGraph, from: number): Set<number> {
  const seen = new Set([from]);
  const st = [from];
  while (st.length) {
    for (const edge of graph.edges.get(st.pop()!) ?? []) {
      if (!seen.has(edge.to)) {
        seen.add(edge.to);
        st.push(edge.to);
      }
    }
  }
  return seen;
}

const navCache = new Map<string, NavGraph>();

export function navGraphFor(id: MapId, doubleJump: boolean): NavGraph {
  const cacheKey = id + doubleJump;
  let graph = navCache.get(cacheKey);
  if (!graph) {
    navCache.set(cacheKey, (graph = buildNavGraph(MAPS[id].tiles, doubleJump)));
  }
  return graph;
}
