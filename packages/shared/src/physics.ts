/** Vật lý đi cảnh dùng chung cho game, tìm đường và (sau này) máy chủ. Đơn vị: pixel, giây. */
export const TILE = 16;
export const DT = 1 / 60;

export const PHYS = {
  run: 118, gravity: 900, jump: 325, airJump: 300, maxFall: 420,
  dash: 330, dashTime: 0.18, dashCd: 1.1, fly: 165, bodyW: 10, bodyH: 26,
} as const;

export const EMPTY = 0, SOLID = 1, ONEWAY = 2;

export interface TileMap { w: number; h: number; tiles: Uint8Array }

export function tileAt(m: TileMap, x: number, y: number): number {
  if (x < 0 || x >= m.w) return SOLID;
  if (y < 0 || y >= m.h) return EMPTY;
  return m.tiles[y * m.w + x];
}

/** x là tâm, y là gót chân. */
export interface Body {
  x: number; y: number; vx: number; vy: number; w: number; h: number;
  onGround: boolean; drop: number; wall: number;
}

export interface Motion extends Body {
  face: 1 | -1; air: number; coyote: number; jumpBuf: number; dashT: number; dashCd: number; flying: boolean;
}

export interface MoveInput { move: number; jump: boolean; down: boolean; dash?: boolean; moveY?: number }

export function makeBody(x: number, y: number, w = 14, h = 16): Body {
  return { x, y, vx: 0, vy: 0, w, h, onGround: false, drop: 0, wall: 0 };
}
export function makeMotion(x: number, y: number): Motion {
  return {
    ...makeBody(x, y, PHYS.bodyW, PHYS.bodyH),
    face: 1, air: 1, coyote: 0, jumpBuf: 0, dashT: 0, dashCd: 0, flying: false,
  };
}

const EPS = 0.01;

export function moveBody(m: TileMap, b: Body, dt: number): void {
  const half = b.w / 2;
  b.wall = 0;
  if (b.vx !== 0) {
    const dir = b.vx > 0 ? 1 : -1;
    let nx = b.x + b.vx * dt;
    const tx = Math.floor((nx + dir * (half - EPS)) / TILE);
    const r0 = Math.floor((b.y - b.h + EPS) / TILE), r1 = Math.floor((b.y - EPS) / TILE);
    for (let r = r0; r <= r1; r++) {
      if (tileAt(m, tx, r) === SOLID) {
        nx = dir > 0 ? tx * TILE - half : (tx + 1) * TILE + half;
        b.vx = 0; b.wall = dir;
        break;
      }
    }
    b.x = nx;
  }
  const c0 = Math.floor((b.x - half + EPS) / TILE), c1 = Math.floor((b.x + half - EPS) / TILE);
  let ny = b.y + b.vy * dt;
  b.onGround = false;
  if (b.vy >= 0) {
    scan: for (let r = Math.ceil((b.y - EPS) / TILE); r * TILE <= ny; r++) {
      for (let c = c0; c <= c1; c++) {
        const t = tileAt(m, c, r);
        if (t === SOLID || (t === ONEWAY && b.drop <= 0)) {
          ny = r * TILE; b.vy = 0; b.onGround = true;
          break scan;
        }
      }
    }
  } else {
    const r = Math.floor((ny - b.h) / TILE);
    for (let c = c0; c <= c1; c++) {
      if (tileAt(m, c, r) === SOLID) { ny = (r + 1) * TILE + b.h; b.vy = 0; break; }
    }
  }
  b.y = ny;
  if (b.drop > 0) b.drop -= dt;
}

export function onOneWay(m: TileMap, b: Body): boolean {
  const r = Math.round(b.y / TILE);
  const c0 = Math.floor((b.x - b.w / 2 + EPS) / TILE), c1 = Math.floor((b.x + b.w / 2 - EPS) / TILE);
  let one = false;
  for (let c = c0; c <= c1; c++) {
    const t = tileAt(m, c, r);
    if (t === SOLID) return false;
    if (t === ONEWAY) one = true;
  }
  return one;
}

export type MotionEvent = 'jump' | 'airjump' | 'land' | 'dash' | 'drop';

/** Một bước di chuyển của nhân vật. Trả về sự kiện để phát hình/âm thanh. */
export function stepMotion(
  m: TileMap, b: Motion, inp: MoveInput, ab: { doubleJump: boolean }, dt: number,
): MotionEvent | null {
  let ev: MotionEvent | null = null;
  const move = Math.max(-1, Math.min(1, inp.move));
  b.dashCd = Math.max(0, b.dashCd - dt);
  if (Math.abs(move) > 0.05 && b.dashT <= 0) b.face = move > 0 ? 1 : -1;

  if (b.flying) {
    b.vx = move * PHYS.fly;
    b.vy = Math.max(-1, Math.min(1, inp.moveY ?? 0)) * PHYS.fly * 0.9;
    b.drop = 0.05; // bay xuyên qua bục một chiều
    moveBody(m, b, dt);
    b.onGround = false; b.air = 1; b.coyote = 0; b.jumpBuf = 0;
    return null;
  }

  if (inp.dash && b.dashCd <= 0) { b.dashT = PHYS.dashTime; b.dashCd = PHYS.dashCd; ev = 'dash'; }
  if (b.dashT > 0) {
    b.dashT -= dt;
    b.vx = b.face * PHYS.dash; b.vy = 0;
    moveBody(m, b, dt);
    return ev;
  }
  b.vx = move * PHYS.run;
  b.coyote = b.onGround ? 0.09 : Math.max(0, b.coyote - dt);
  b.jumpBuf = inp.jump ? 0.12 : Math.max(0, b.jumpBuf - dt);
  if (b.jumpBuf > 0) {
    if (inp.down && b.onGround && onOneWay(m, b)) {
      b.drop = 0.16; b.jumpBuf = 0; b.coyote = 0; ev = 'drop';
    } else if (b.coyote > 0) {
      b.vy = -PHYS.jump; b.coyote = 0; b.jumpBuf = 0; ev = 'jump';
    } else if (ab.doubleJump && b.air > 0) {
      b.vy = -PHYS.airJump; b.air--; b.jumpBuf = 0; ev = 'airjump';
    }
  }
  b.vy = Math.min(PHYS.maxFall, b.vy + PHYS.gravity * dt);
  const wasAir = !b.onGround;
  const fall = b.vy;
  moveBody(m, b, dt);
  if (b.onGround) {
    b.air = 1;
    if (wasAir && fall > 160 && !ev) ev = 'land';
  }
  return ev;
}
