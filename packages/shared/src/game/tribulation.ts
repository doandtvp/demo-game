/** Diễn biến của thiên kiếp. Đợt nào, lúc nào, ở đâu nằm trong content/tribulations.ts. */
import { breakthrough, isReadyForTribulation } from '../character/character';
import { REALMS } from '../character/progression';
import { MAPS, PRIVATE_MAPS } from '../content/maps/maps';
import { altarOf, TRIBULATIONS } from '../content/tribulations';
import type { StrikeKind } from '../content/tribulations';
import { TILE } from '../core/physics';
import { progressAtLeast } from '../quests/quest-progress';
import { createHazard } from '../world/entities';
import { addMob } from '../world/spawning';
import type { Game } from './game';

export interface Tribulation {
  time: number;
  /** Đợt thứ mấy, 0 là lúc nghỉ giữa hai đợt. */
  wave: number;
  nextStrikeTimer: number;
  /** Đã ngã ngũ, còn bấy nhiêu giây thì rời đài. */
  endTimer: number;
  won: boolean;
}

export function startTribulation(player: Game): string | null {
  const { character } = player;
  const { realm } = character;
  // mỗi đài chỉ dùng cho một lần độ kiếp
  if (!TRIBULATIONS[realm] || altarOf(realm).map !== player.map.id) return 'Ngươi đã qua cửa này rồi';
  const { map, requiredQuest, lockedText } = TRIBULATIONS[realm];
  if (!progressAtLeast(character, requiredQuest)) return lockedText;
  if (!isReadyForTribulation(character)) return 'Linh khí chưa viên mãn';
  if (character.tribulationCooldown > 0) {
    return `Thiên kiếp chưa tụ lại, chờ ${Math.ceil(character.tribulationCooldown)} giây`;
  }
  const { x, y } = MAPS[map].entrance;
  player.enterMap(map, x, y);
  character.hp = player.stats.hp;
  character.mp = player.stats.mp;
  player.tribulation = { time: 0, wave: 0, nextStrikeTimer: 0, endTimer: 0, won: false };
  player.emit({ type: 'tribulation', phase: 'start' });
  return null;
}

/** Luật của lần độ kiếp đang diễn ra. */
const currentTribulation = (player: Game) => TRIBULATIONS[player.character.realm];

/** Một kiểu giáng sét. `strike` trả về số giây tới lần giáng kế tiếp. */
interface Strike {
  start?: (player: Game) => void;
  strike: (player: Game, time: number) => number;
}
const STRIKES: Record<StrikeKind, Strike> = {
  chase: { strike: chasingBolts },
  pattern: { strike: patternedBolts },
  demon: { start: summonHeartDemon, strike: demonBolts },
};

export function tickTribulation(player: Game, dt: number) {
  const tribulation = player.tribulation!;
  if (tribulation.endTimer > 0) {
    tribulation.endTimer -= dt;
    if (tribulation.endTimer <= 0) {
      endTribulation(player);
    }
    return;
  }
  tribulation.time += dt;
  tribulation.nextStrikeTimer -= dt;
  const { waves } = currentTribulation(player);
  const index = waves.findIndex(({ from, until }) => tribulation.time >= from && tribulation.time < until);
  const wave = index + 1;
  const isNewWave = wave && wave !== tribulation.wave;
  tribulation.wave = wave;
  if (!wave) return;
  const { start, strike } = STRIKES[waves[index].strike];
  if (isNewWave) {
    player.emit({ type: 'tribulation', phase: 'wave', wave });
    tribulation.nextStrikeTimer = 0.6;
    start?.(player);
  }
  if (tribulation.nextStrikeTimer <= 0) {
    tribulation.nextStrikeTimer = strike(player, tribulation.time);
  }
}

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

/** Tâm ma hiện ra ở phía xa người chơi. */
function summonHeartDemon(player: Game) {
  const { left, right, y } = currentTribulation(player).platform;
  const at = player.motion.x > ((left + right) / 2) * TILE ? left + 7 : right - 9;
  const level = REALMS[player.character.realm].topLevel;
  addMob(player.world, 'tam_ma', left + 1, right - 3, y, { at, owner: player, level }).aggressive = true;
}

/** Sét thưa và nhẹ hơn, vì còn phải đánh tâm ma. */
function demonBolts(player: Game): number {
  dropLightning(player, player.motion.x + player.rng.range(-30, 30), { delay: 1, hpFraction: 0.13 });
  return 2.6;
}

function dropLightning(player: Game, x: number, { delay = 0.85, width = 34, hpFraction = 0.17 } = {}) {
  const { platform } = currentTribulation(player);
  player.world.hazards.push(
    createHazard({
      id: player.world.nextId(),
      kind: 'bolt',
      x: Math.max(platform.left * TILE, Math.min(platform.right * TILE, x)),
      y: platform.y * TILE,
      w: width,
      h: 400,
      timer: delay + player.latency,
      hpFraction,
      level: REALMS[player.character.realm].topLevel,
    }),
  );
}

export function winTribulation(player: Game) {
  const tribulation = player.tribulation;
  if (!tribulation || tribulation.endTimer > 0) return;
  tribulation.won = true;
  tribulation.endTimer = 3.2;
  player.world.hazards = [];
  player.invulnerableTimer = 5;
  player.emit({ type: 'tribulation', phase: 'win' });
}

export function loseTribulation(player: Game) {
  const tribulation = player.tribulation;
  if (!tribulation || tribulation.endTimer > 0) return;
  tribulation.endTimer = 2.6;
  player.character.hp = 1;
  player.invulnerableTimer = 5;
  player.world.hazards = [];
  player.emit({ type: 'tribulation', phase: 'lose' });
}

export function endTribulation(player: Game) {
  const tribulation = player.tribulation!;
  const character = player.character;
  const { map, x, y } = PRIVATE_MAPS[currentTribulation(player).map]!;
  player.tribulation = null;
  if (tribulation.won) {
    breakthrough(character);
    player.refreshStats();
    player.emit({ type: 'level', level: character.level });
    player.advanceQuest({ type: 'tribulation' });
  } else {
    character.exp = Math.round(character.exp * 0.9);
    character.tribulationCooldown = 45;
    character.hp = Math.round(player.stats.hp * 0.6);
  }
  player.enterMap(map, x - 1, y);
}
