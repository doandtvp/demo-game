/** Diễn biến của thiên kiếp. Đợt nào, lúc nào, ở đâu nằm trong content/tribulations.ts. */
import { breakthrough, isReadyForTribulation } from '../character/character';
import { MAPS, PRIVATE_MAPS } from '../content/maps/maps';
import { altarOf, TRIBULATIONS } from '../content/tribulations';
import { progressAtLeast } from '../quests/quest-progress';
import type { Game } from './game';
import { STRIKES } from './tribulation-strikes';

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
