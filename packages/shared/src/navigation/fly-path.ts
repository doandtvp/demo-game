/** Tìm đường khi ngự kiếm. */
import { SOLID, TILE, tileAt } from '../core/physics';
import type { TileMap } from '../core/physics';
import { columnCenter } from './nav-graph';
import type { PathStep } from './nav-graph';

/** Đường bay: tìm theo ô lưới, thân người cao 2 ô. */
export function findFlyPath(tiles: TileMap, x0: number, y0: number, x1: number, y1: number): PathStep[] | null {
  const cell = (px: number, py: number) =>
    Math.max(1, Math.min(tiles.h - 1, Math.floor((py - 1) / TILE))) * tiles.w +
    Math.max(0, Math.min(tiles.w - 1, Math.floor(px / TILE)));
  const free = (column: number, row: number) =>
    column >= 1 &&
    column < tiles.w - 1 &&
    row >= 1 &&
    row < tiles.h &&
    tileAt(tiles, column, row) !== SOLID &&
    tileAt(tiles, column, row - 1) !== SOLID;
  const start = cell(x0, y0);
  const goal = cell(x1, y1);
  const prev = new Map<number, number>([[start, start]]);
  const queue = [start];
  for (let i = 0; i < queue.length && !prev.has(goal); i++) {
    const column = queue[i] % tiles.w;
    const row = Math.floor(queue[i] / tiles.w);
    for (const [dx, dy] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
      [1, 1],
      [1, -1],
      [-1, 1],
      [-1, -1],
    ]) {
      const next = (row + dy) * tiles.w + column + dx;
      if (prev.has(next) || !free(column + dx, row + dy)) continue;
      if (dx && dy && (!free(column + dx, row) || !free(column, row + dy))) continue;
      prev.set(next, queue[i]);
      queue.push(next);
    }
  }
  if (!prev.has(goal)) return null;
  const out: PathStep[] = [];
  for (let cell = goal; cell !== start; cell = prev.get(cell)!) {
    out.push({
      kind: 'fly',
      from: prev.get(cell)!,
      to: cell,
      targetX: columnCenter(cell % tiles.w),
      targetY: (Math.floor(cell / tiles.w) + 1) * TILE - 1,
    });
  }
  return out.reverse();
}
