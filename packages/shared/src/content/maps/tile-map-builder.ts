import { EMPTY, ONE_WAY, SOLID } from '../../core/physics';
import type { Lift, TileMap } from '../../core/physics';

/** Dựng địa hình bằng các khối chữ nhật, bệ và đảo nổi. */
export class TileMapBuilder {
  map: TileMap;
  constructor(w: number, h: number, fill = EMPTY) {
    this.map = { w, h, cells: new Uint8Array(w * h).fill(fill) };
  }
  rect(x0: number, y0: number, x1: number, y1: number, tile: number) {
    for (let y = Math.max(0, y0); y <= Math.min(this.map.h - 1, y1); y++) {
      for (let x = Math.max(0, x0); x <= Math.min(this.map.w - 1, x1); x++) {
        this.map.cells[y * this.map.w + x] = tile;
      }
    }
    return this;
  }
  fill(x0: number, y0: number, x1: number, y1: number) {
    return this.rect(x0, y0, x1, y1, SOLID);
  }
  carve(x0: number, y0: number, x1: number, y1: number) {
    return this.rect(x0, y0, x1, y1, EMPTY);
  }
  platforms(...platforms: [number, number, number][]) {
    for (const [x, y, width] of platforms) {
      this.rect(x, y, x + width - 1, y, ONE_WAY);
    }
    return this;
  }
  /** Cột bọt khí đẩy người từ hàng `bottom` lên tới hàng `top`. */
  lift(lift: Lift) {
    (this.map.lifts ??= []).push(lift);
    return this;
  }
  islands(...islands: [number, number, number][]) {
    for (const [x, y, width] of islands) {
      for (let depth = 0; depth < Math.min(5, width / 3); depth++) {
        this.fill(x + depth * depth, y + depth, x + width - 1 - depth * depth, y + depth);
      }
    }
    return this;
  }
}
