/** Vật lý đi cảnh dùng chung cho game, tìm đường và (sau này) máy chủ. Đơn vị: pixel, giây. */
export const TILE = 16;
export const TICK_SECONDS = 1 / 60;

export const PHYSICS = {
  run: 118,
  gravity: 900,
  jump: 325,
  airJump: 300,
  maxFall: 420,
  dash: 330,
  dashTime: 0.18,
  dashCooldown: 1.1,
  fly: 165,
  /** Cột bọt khí đẩy người lên nhanh chừng này. */
  lift: 260,
  bodyWidth: 10,
  bodyHeight: 26,
} as const;

export const EMPTY = 0;
export const SOLID = 1;
export const ONE_WAY = 2;

/** Cột bọt khí: ai lọt vào thì bị đẩy lên tới hàng `top`. Tính theo ô, cột x1 cũng nằm trong. */
export interface Lift {
  x0: number;
  x1: number;
  top: number;
  bottom: number;
}
export interface TileMap {
  w: number;
  h: number;
  cells: Uint8Array;
  lifts?: Lift[];
}

export function tileAt(tiles: TileMap, x: number, y: number): number {
  if (x < 0 || x >= tiles.w) return SOLID;
  if (y < 0 || y >= tiles.h) return EMPTY;
  return tiles.cells[y * tiles.w + x];
}

/** x là tâm, y là gót chân. */
export interface Body {
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  onGround: boolean;
  dropTimer: number;
  wallSide: number;
}

export interface Motion extends Body {
  face: 1 | -1;
  airJumpsLeft: number;
  coyoteTimer: number;
  jumpBuffer: number;
  dashTimer: number;
  /** Lướt theo hướng đang nhìn, hay lùi lại phía sau. */
  dashDirection: 1 | -1;
  dashCooldown: number;
  flying: boolean;
}

export interface MoveInput {
  move: number;
  jump: boolean;
  down: boolean;
  dash?: boolean;
  moveY?: number;
}

export function makeBody(x: number, y: number, w = 14, h = 16): Body {
  return { x, y, vx: 0, vy: 0, w, h, onGround: false, dropTimer: 0, wallSide: 0 };
}
export function makeMotion(x: number, y: number): Motion {
  return {
    ...makeBody(x, y, PHYSICS.bodyWidth, PHYSICS.bodyHeight),
    face: 1,
    airJumpsLeft: 1,
    coyoteTimer: 0,
    jumpBuffer: 0,
    dashTimer: 0,
    dashDirection: 1,
    dashCooldown: 0,
    flying: false,
  };
}

const EPSILON = 0.01;

export function moveBody(tiles: TileMap, body: Body, dt: number): void {
  const half = body.w / 2;
  body.wallSide = 0;
  if (body.vx !== 0) {
    const dir = body.vx > 0 ? 1 : -1;
    let nx = body.x + body.vx * dt;
    const tx = Math.floor((nx + dir * (half - EPSILON)) / TILE);
    const firstRow = Math.floor((body.y - body.h + EPSILON) / TILE);
    const lastRow = Math.floor((body.y - EPSILON) / TILE);
    for (let row = firstRow; row <= lastRow; row++) {
      if (tileAt(tiles, tx, row) === SOLID) {
        nx = dir > 0 ? tx * TILE - half : (tx + 1) * TILE + half;
        body.vx = 0;
        body.wallSide = dir;
        break;
      }
    }
    body.x = nx;
  }
  const firstColumn = Math.floor((body.x - half + EPSILON) / TILE);
  const lastColumn = Math.floor((body.x + half - EPSILON) / TILE);
  let ny = body.y + body.vy * dt;
  body.onGround = false;
  if (body.vy >= 0) {
    scan: for (let row = Math.ceil((body.y - EPSILON) / TILE); row * TILE <= ny; row++) {
      for (let column = firstColumn; column <= lastColumn; column++) {
        const tile = tileAt(tiles, column, row);
        if (tile === SOLID || (tile === ONE_WAY && body.dropTimer <= 0)) {
          ny = row * TILE;
          body.vy = 0;
          body.onGround = true;
          break scan;
        }
      }
    }
  } else {
    const row = Math.floor((ny - body.h) / TILE);
    for (let column = firstColumn; column <= lastColumn; column++) {
      if (tileAt(tiles, column, row) === SOLID) {
        ny = (row + 1) * TILE + body.h;
        body.vy = 0;
        break;
      }
    }
  }
  body.y = ny;
  if (body.dropTimer > 0) {
    body.dropTimer -= dt;
  }
}

function onOneWay(tiles: TileMap, body: Body): boolean {
  const row = Math.round(body.y / TILE);
  const firstColumn = Math.floor((body.x - body.w / 2 + EPSILON) / TILE);
  const lastColumn = Math.floor((body.x + body.w / 2 - EPSILON) / TILE);
  let hasOneWay = false;
  for (let column = firstColumn; column <= lastColumn; column++) {
    const tile = tileAt(tiles, column, row);
    if (tile === SOLID) return false;
    if (tile === ONE_WAY) {
      hasOneWay = true;
    }
  }
  return hasOneWay;
}

const isInLift = ({ lifts }: TileMap, { x, y }: Body) =>
  !!lifts?.some(
    ({ x0, x1, top, bottom }) => x >= x0 * TILE && x < (x1 + 1) * TILE && y > top * TILE && y <= bottom * TILE,
  );

/** Cột bọt đẩy người lên đều đều; giữ phím xuống thì chìm qua được. */
function riseInLift(motion: Motion): MotionEvent | null {
  if (motion.vy <= -PHYSICS.lift) return null;
  const isCaught = motion.vy > 0;
  motion.vy = -PHYSICS.lift;
  motion.airJumpsLeft = 1;
  return isCaught ? 'lift' : null;
}

export type MotionEvent = 'jump' | 'airjump' | 'land' | 'dash' | 'drop' | 'lift';

/** Một bước di chuyển của nhân vật. Trả về sự kiện để phát hình/âm thanh. */
export function stepMotion(
  tiles: TileMap,
  motion: Motion,
  input: MoveInput,
  abilities: { doubleJump: boolean },
  dt: number,
): MotionEvent | null {
  let event: MotionEvent | null = null;
  const move = Math.max(-1, Math.min(1, input.move));
  motion.dashCooldown = Math.max(0, motion.dashCooldown - dt);
  if (Math.abs(move) > 0.05 && motion.dashTimer <= 0) {
    motion.face = move > 0 ? 1 : -1;
  }

  if (motion.flying) {
    motion.vx = move * PHYSICS.fly;
    motion.vy = Math.max(-1, Math.min(1, input.moveY ?? 0)) * PHYSICS.fly * 0.9;
    motion.dropTimer = 0.05; // bay xuyên qua bục một chiều
    moveBody(tiles, motion, dt);
    motion.onGround = false;
    motion.airJumpsLeft = 1;
    motion.coyoteTimer = 0;
    motion.jumpBuffer = 0;
    return null;
  }

  if (input.dash && motion.dashCooldown <= 0) {
    motion.dashTimer = PHYSICS.dashTime;
    motion.dashDirection = 1;
    motion.dashCooldown = PHYSICS.dashCooldown;
    event = 'dash';
  }
  if (motion.dashTimer > 0) {
    motion.dashTimer -= dt;
    motion.vx = motion.face * motion.dashDirection * PHYSICS.dash;
    motion.vy = 0;
    moveBody(tiles, motion, dt);
    return event;
  }
  motion.vx = move * PHYSICS.run;
  motion.coyoteTimer = motion.onGround ? 0.09 : Math.max(0, motion.coyoteTimer - dt);
  motion.jumpBuffer = input.jump ? 0.12 : Math.max(0, motion.jumpBuffer - dt);
  if (motion.jumpBuffer > 0) {
    if (input.down && motion.onGround && onOneWay(tiles, motion)) {
      motion.dropTimer = 0.16;
      motion.jumpBuffer = 0;
      motion.coyoteTimer = 0;
      event = 'drop';
    } else if (motion.coyoteTimer > 0) {
      motion.vy = -PHYSICS.jump;
      motion.coyoteTimer = 0;
      motion.jumpBuffer = 0;
      event = 'jump';
    } else if (abilities.doubleJump && motion.airJumpsLeft > 0) {
      motion.vy = -PHYSICS.airJump;
      motion.airJumpsLeft--;
      motion.jumpBuffer = 0;
      event = 'airjump';
    }
  }
  motion.vy = Math.min(PHYSICS.maxFall, motion.vy + PHYSICS.gravity * dt);
  if (!input.down && isInLift(tiles, motion)) {
    event = riseInLift(motion) ?? event;
  }
  const wasAir = !motion.onGround;
  const fall = motion.vy;
  moveBody(tiles, motion, dt);
  if (motion.onGround) {
    motion.airJumpsLeft = 1;
    if (wasAir && fall > 160 && !event) {
      event = 'land';
    }
  }
  return event;
}
