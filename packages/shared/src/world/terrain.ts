/** Thân quái so với địa hình: có lọt không, có nền không, trượt dọc vách. */
import { SOLID, TILE, tileAt } from '../core/physics';
import { isFlying } from './entities';
import type { Mob } from './entities';
import type { World } from './world';

export const isWithin = (a: { x: number; y: number }, b: { x: number; y: number }, dx: number, dy: number) =>
  Math.abs(a.x - b.x) < dx && Math.abs(a.y - b.y) < dy;

/** Thân con quái đặt ở đây có vừa không, hay lấn vào tường. */
export function canFit(world: World, mob: Mob, x: number, y: number): boolean {
  const half = mob.body.w / 2 - 2;
  const lastColumn = Math.floor((x + half) / TILE);
  const lastRow = Math.floor((y - 2) / TILE);
  for (let row = Math.floor((y - mob.body.h + 3) / TILE); row <= lastRow; row++) {
    for (let column = Math.floor((x - half) / TILE); column <= lastColumn; column++) {
      if (tileAt(world.map.tiles, column, row) === SOLID) return false;
    }
  }
  return true;
}

/** Từ chỗ đang đứng nhảy tới x có vướng khối đất nào không, và chỗ đáp có nền không. */
export function canLeap(world: World, mob: Mob, x: number): boolean {
  const steps = Math.ceil(Math.abs(x - mob.body.x) / 12);
  for (let step = 1; step <= steps; step++) {
    if (!canFit(world, mob, mob.body.x + ((x - mob.body.x) * step) / steps, mob.body.y)) return false;
  }
  return hasFloorAt(world, x, mob.body.y);
}

/** Chỗ này có đất ngang tầm y và không vướng tường không. */
export function hasFloorAt(world: World, x: number, y: number): boolean {
  const column = Math.floor(x / TILE);
  const row = Math.round(y / TILE);
  const tiles = world.map.tiles;
  return (
    tileAt(tiles, column, row) !== 0 &&
    tileAt(tiles, column, row - 1) !== SOLID &&
    tileAt(tiles, column, row - 2) !== SOLID
  );
}

/** Giữa hai điểm không có khối đất đặc nào chắn. */
export function hasClearLine(world: World, from: { x: number; y: number }, to: { x: number; y: number }): boolean {
  const steps = Math.ceil(Math.hypot(to.x - from.x, to.y - from.y) / (TILE / 2));
  for (let step = 1; step < steps; step++) {
    const x = from.x + ((to.x - from.x) * step) / steps;
    const y = from.y + ((to.y - from.y) * step) / steps;
    if (tileAt(world.map.tiles, Math.floor(x / TILE), Math.floor(y / TILE)) === SOLID) return false;
  }
  return true;
}

/** Hai vách gần nhất bên trái và bên phải, ở ngay trên hàng đất y. */
export function wallsAround(world: World, x: number, y: number): [left: number, right: number] {
  const { tiles } = world.map;
  const row = Math.round(y / TILE) - 1;
  let left = Math.floor(x / TILE);
  let right = left;
  while (left > 0 && tileAt(tiles, left - 1, row) !== SOLID) {
    left--;
  }
  while (right < tiles.w - 1 && tileAt(tiles, right + 1, row) !== SOLID) {
    right++;
  }
  return [left * TILE, (right + 1) * TILE];
}

/** Mặt đất ngay bên dưới một điểm. */
export function groundYBelow(world: World, x: number, y: number): number {
  return floorYBelow(world, x, y) + 2;
}

export function floorYBelow(world: World, x: number, y: number): number {
  for (let row = Math.ceil((y - 4) / TILE); row < world.map.tiles.h; row++) {
    if (tileAt(world.map.tiles, Math.floor(x / TILE), row) !== 0) return row * TILE - 2;
  }
  return y;
}

/** Vừa dời chỗ mà lấn vào tường thì trượt dọc theo vách. Con bay đang đuổi thì bốc lên để vượt qua. */
export function slideAlongWalls(world: World, mob: Mob, x: number, y: number, dt: number) {
  const body = mob.body;
  if (canFit(world, mob, body.x, body.y)) return;
  const fly = isFlying(mob);
  if (canFit(world, mob, x, body.y)) {
    body.x = x;
    if (fly && mob.aggressive && canFit(world, mob, x, y - 90 * dt)) {
      body.y = y - 90 * dt;
    }
  } else if (canFit(world, mob, body.x, y)) {
    body.y = y;
  } else if (canFit(world, mob, x, y)) {
    body.x = x;
    body.y = y;
  } else {
    body.x = x + Math.sign((mob.minX + mob.maxX) / 2 - x) * 60 * dt;
    body.y = y - (fly ? 60 * dt : 0);
  }
}
