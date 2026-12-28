/** Mỗi kiểu giáng sét của thiên kiếp một hàm; đợt nào dùng kiểu nào nằm trong content/tribulations.ts. */
import { REALMS } from '../character/progression';
import { TRIBULATIONS } from '../content/tribulations';
import type { StrikeKind } from '../content/tribulations';
import { TILE } from '../core/physics';
import { createHazard } from '../world/entities';
import type { Hazard } from '../world/entities';
import { addMob } from '../world/spawning';
import type { Game } from './game';

/** Mưa lửa chia sân làm bấy nhiêu khoảng, mỗi lần chừa lại vài khoảng. */
const FIRESTORM_CELLS = 8;
const FIRESTORM_SAFE_CELLS = 3;

/** Một kiểu giáng sét. `strike` trả về số giây tới lần giáng kế tiếp. */
interface Strike {
  start?: (player: Game) => void;
  strike: (player: Game, time: number) => number;
}
export const STRIKES: Record<StrikeKind, Strike> = {
  chase: { strike: chasingBolts },
  pattern: { strike: patternedBolts },
  ember: { strike: burningBolts },
  firestorm: { strike: firestorm },
  demon: { start: summonHeartDemon, strike: demonBolts },
};

/** Sét nhắm vào chỗ đứng, về sau thêm một tia đánh lệch. */
function chasingBolts(player: Game, time: number): number {
  const { rng, motion } = player;
  dropLightning(player, motion.x + rng.range(-12, 12));
  if (time <= 11) return 1.35;
  dropLightning(player, motion.x + rng.pick([-1, 1]) * rng.range(44, 80));
  return 1.15;
}

/** Một trong ba thế sét. */
function patternedBolts(player: Game): number {
  const { rng } = player;
  const pattern = rng.int(0, 2);
  if (pattern === 0) {
    // quét ngang sân
    const direction = rng.pick([1, -1]);
    for (let i = 0; i < 13; i++) {
      const column = direction > 0 ? 3.5 + i * 3.1 : 42.5 - i * 3.1;
      dropLightning(player, column * TILE, { delay: 0.7 + i * 0.13, width: 32 });
    }
    return 2.9;
  }
  if (pattern === 1) {
    // giáng khắp sân, chừa một khe an toàn
    const gap = rng.int(1, 7);
    for (let i = 0; i < 9; i++) {
      if (i !== gap && i !== gap + 1) {
        dropLightning(player, (4.5 + i * 4.6) * TILE, { delay: 1.25, width: 70 });
      }
    }
    return 2.3;
  }
  // đuổi theo hướng đang chạy
  for (let i = 0; i < 4; i++) {
    player.schedule(i * 0.42, () => {
      if (player.tribulation && player.tribulation.endTimer <= 0) {
        dropLightning(player, player.motion.x + player.motion.vx * 0.35, { delay: 0.75 });
      }
    });
  }
  return 2.5;
}

/** Sét đánh xong để lại lửa: chạy vòng quanh một chỗ thì hết chỗ đứng. */
function burningBolts(player: Game, time: number): number {
  const { rng, motion } = player;
  const ember: BoltOptions = { kind: 'fire', delay: 0.9, width: 44, hpFraction: 0.13, linger: 2.6, lingerPower: 0.35 };
  dropLightning(player, motion.x + rng.range(-10, 10), ember);
  if (time <= 13) return 1.6;
  dropLightning(player, motion.x + rng.pick([-1, 1]) * rng.range(80, 130), ember);
  return 1.5;
}

/** Lửa trút kín sân, chỉ chừa vài khoảng, và lần nào cũng phải đổi chỗ. */
function firestorm(player: Game): number {
  const { rng, motion } = player;
  const { left, right } = TRIBULATIONS[player.character.realm].platform;
  const cellWidth = ((right - left) * TILE) / FIRESTORM_CELLS;
  const lastCell = FIRESTORM_CELLS - 1;
  const standing = Math.max(0, Math.min(lastCell, Math.floor((motion.x - left * TILE) / cellWidth)));
  const isOnField = (cell: number) => cell >= 0 && cell <= lastCell;
  const safe = new Set([rng.pick([standing - 1, standing + 1].filter(isOnField))]);
  while (safe.size < FIRESTORM_SAFE_CELLS) {
    const cell = rng.int(0, lastCell);
    if (cell !== standing) {
      safe.add(cell);
    }
  }
  for (let cell = 0; cell <= lastCell; cell++) {
    if (safe.has(cell)) continue;
    const x = left * TILE + (cell + 0.5) * cellWidth;
    dropLightning(player, x, { kind: 'fire', delay: 1.9, width: cellWidth - 6, hpFraction: 0.16, linger: 0.9 });
  }
  return 3.4;
}

/** Tâm ma hiện ra ở phía xa người chơi. */
function summonHeartDemon(player: Game) {
  const { left, right, y } = TRIBULATIONS[player.character.realm].platform;
  const at = player.motion.x > ((left + right) / 2) * TILE ? left + 7 : right - 9;
  const level = REALMS[player.character.realm].topLevel;
  addMob(player.world, 'tam_ma', left + 1, right - 3, y, { at, owner: player, level }).aggressive = true;
}

/** Sét thưa và nhẹ hơn, vì còn phải đánh tâm ma. */
function demonBolts(player: Game): number {
  dropLightning(player, player.motion.x + player.rng.range(-30, 30), { delay: 1, hpFraction: 0.13 });
  return 2.6;
}

interface BoltOptions extends Partial<Pick<Hazard, 'kind' | 'hpFraction' | 'linger' | 'lingerPower'>> {
  delay?: number;
  width?: number;
}
function dropLightning(player: Game, x: number, { delay = 0.85, width = 34, ...options }: BoltOptions = {}) {
  const { platform } = TRIBULATIONS[player.character.realm];
  player.world.hazards.push(
    createHazard({
      id: player.world.nextId(),
      kind: 'bolt',
      x: Math.max(platform.left * TILE, Math.min(platform.right * TILE, x)),
      y: platform.y * TILE,
      w: width,
      h: 400,
      timer: delay + player.latency,
      hpFraction: 0.17,
      level: REALMS[player.character.realm].topLevel,
      ...options,
    }),
  );
}
