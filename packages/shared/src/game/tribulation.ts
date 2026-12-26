/** Thiên kiếp ở Độ Kiếp Đài: ba đợt sét, đợt cuối có tâm ma. */
import { breakthrough, isReadyForTribulation } from '../character/character';
import { PRIVATE_MAPS } from '../content/maps/maps';
import { TILE } from '../core/physics';
import { progressAtLeast } from '../quests/quest-progress';
import { createHazard } from '../world/entities';
import { addMob } from '../world/spawning';
import type { Game } from './game';

export interface Tribulation {
  time: number;
  wave: 0 | 1 | 2 | 3;
  nextStrikeTimer: number;
  /** Đã ngã ngũ, còn bấy nhiêu giây thì rời đài. */
  endTimer: number;
  won: boolean;
}

export function startTribulation(player: Game): string | null {
  const character = player.character;
  if (character.realm) return 'Ngươi đã qua cửa này rồi';
  if (!progressAtLeast(character, 'q18+')) return 'Đài đá lạnh ngắt. Chưa tới lúc.';
  if (!isReadyForTribulation(character)) return 'Linh khí chưa viên mãn';
  if (character.tribulationCooldown > 0) {
    return `Thiên kiếp chưa tụ lại, chờ ${Math.ceil(character.tribulationCooldown)} giây`;
  }
  player.enterMap('do_kiep', 22, 21);
  character.hp = player.stats.hp;
  character.mp = player.stats.mp;
  player.tribulation = { time: 0, wave: 0, nextStrikeTimer: 0, endTimer: 0, won: false };
  player.emit({ type: 'tribulation', phase: 'start' });
  return null;
}

/** Đợt nào bắt đầu từ giây thứ mấy; 0 là lúc nghỉ giữa hai đợt. */
const WAVES: [from: number, wave: Tribulation['wave']][] = [
  [52, 3],
  [48, 0],
  [26, 2],
  [22, 0],
  [2.5, 1],
  [0, 0],
];
const PLATFORM = { left: 3 * TILE, right: 43 * TILE, y: 21 * TILE };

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
  const [, wave] = WAVES.find(([from]) => tribulation.time >= from)!;
  if (wave && wave !== tribulation.wave) {
    startWave(player, wave);
  }
  tribulation.wave = wave;
  if (!wave || tribulation.nextStrikeTimer > 0) return;
  const strike = [chasingBolts, patternedBolts, demonBolts][wave - 1];
  tribulation.nextStrikeTimer = strike(player, tribulation.time);
}

function startWave(player: Game, wave: Tribulation['wave']) {
  player.emit({ type: 'tribulation', phase: 'wave', wave });
  player.tribulation!.nextStrikeTimer = 0.6;
  if (wave === 3) {
    const at = player.motion.x > 23 * TILE ? 10 : 34; // hiện ra ở phía xa người chơi
    addMob(player.world, 'tam_ma', 4, 40, 21, { at, owner: player }).aggressive = true;
  }
}

// Mỗi kiểu giáng sét trả về số giây tới lần giáng kế tiếp.

/** Đợt 1: sét nhắm vào chỗ đứng, về sau thêm một tia đánh lệch. */
function chasingBolts(player: Game, time: number): number {
  const { rng, motion } = player;
  dropLightning(player, motion.x + rng.range(-12, 12));
  if (time <= 11) return 1.35;
  dropLightning(player, motion.x + rng.pick([-1, 1]) * rng.range(44, 80));
  return 1.15;
}

/** Đợt 2: một trong ba thế sét. */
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

/** Đợt 3: sét thưa và nhẹ hơn, vì còn phải đánh tâm ma. */
function demonBolts(player: Game): number {
  dropLightning(player, player.motion.x + player.rng.range(-30, 30), { delay: 1, hpFraction: 0.13 });
  return 2.6;
}

function dropLightning(player: Game, x: number, { delay = 0.85, width = 34, hpFraction = 0.17 } = {}) {
  player.world.hazards.push(
    createHazard({
      id: player.world.nextId(),
      kind: 'bolt',
      x: Math.max(PLATFORM.left, Math.min(PLATFORM.right, x)),
      y: PLATFORM.y,
      w: width,
      h: 400,
      timer: delay + player.latency,
      hpFraction,
      level: 10,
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
  const { map, x, y } = PRIVATE_MAPS.do_kiep!;
  player.enterMap(map, x - 1, y);
}
