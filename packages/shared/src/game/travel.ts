/** Qua cổng, độn thổ, ra vào bí cảnh. */
import { dungeonRunsLeft, spendDungeonRun } from '../character/daily';
import { dungeonLevel, dungeonRoom, DUNGEONS } from '../content/dungeons';
import type { Portal } from '../content/maps/map-types';
import { MAPS, PRIVATE_MAPS } from '../content/maps/maps';
import type { Character, DungeonId, MapId } from '../core/types';
import { currentStep, portalLock } from '../quests/quest-progress';
import { Dungeon } from '../world/dungeon';
import type { World } from '../world/world';
import type { Game } from './game';
import { nearestInteractable } from './interaction';
import { isDungeonOpen } from './npc-services';

const TRAVEL_COOLDOWN = 15;

/** Độn thổ tới bản đồ đã từng đến. */
export function travel(player: Game, id: MapId): string | null {
  if (player.tribulation) return 'Đang độ kiếp';
  if (player.dungeonView) return 'Đang trong bí cảnh, hãy ra bằng cổng';
  if (player.combatTimer > 0) return 'Đang giao chiến, hãy lui ra trước';
  if (player.travelCooldown > 0) {
    return `Linh khí chưa hồi, chờ ${Math.ceil(player.travelCooldown)} giây`;
  }
  if (!player.character.visitedMaps.includes(id)) return 'Chưa từng đặt chân tới đây';
  const { x, y } = MAPS[id].entrance;
  player.motion.flying = false;
  player.enterMap(id, x, y);
  player.travelCooldown = TRAVEL_COOLDOWN;
  return null;
}

/** Chơi một mình mở bảng thì thế giới dừng, nhưng người chơi hay ngồi chờ độn thổ ngay trong bản đồ. */
export function recoverTravel(player: Game, seconds: number) {
  player.travelCooldown = Math.max(0, player.travelCooldown - seconds);
}

export function usePortal(player: Game) {
  if (player.world.replica) return;
  const nearest = nearestInteractable(player);
  if (nearest?.kind !== 'portal') return;
  const { portal } = nearest;
  const text = portalLockReason(player, portal);
  if (text) {
    player.portalLockTimer = 1;
    return player.emit({ type: 'locked', text });
  }
  if (player.world.dungeon && portal.to !== player.map.id) return leaveDungeon(player);
  player.enterMap(portal.to, portal.toX, portal.toY);
}

/** Lý do cổng chưa qua được: do nhiệm vụ, hoặc do phòng bí cảnh chưa dọn xong. */
export function portalLockReason(player: Game, portal: Portal): string | null {
  const roomsCleared = player.dungeonView?.roomsCleared ?? 0;
  if (portal.roomsToClear && roomsCleared < portal.roomsToClear) return portal.lockedText!;
  return portalLock(player.character, portal);
}

/** Lượt này có tốn lượt trong ngày không. Bước nhiệm vụ đòi vào thì miễn. */
export function isFreeEntry(character: Character, id: DungeonId): boolean {
  const step = currentStep(character);
  return !DUNGEONS[id].isDaily || (step?.type === 'dungeon' && step.map === id);
}

/** Vào bí cảnh hoặc sân riêng của trùm. Trả về lý do nếu chưa vào được. */
export function openDungeon(player: Game, id: DungeonId): string | null {
  const { character } = player;
  const { texts, lives } = DUNGEONS[id];
  if (player.dungeonView || player.tribulation) return 'Ngươi đang ở trong đó rồi';
  if (!isDungeonOpen(character, id)) return texts.closed;
  if (player.combatTimer > 0) return 'Đang giao chiến, hãy lui ra trước';
  const isFree = isFreeEntry(character, id);
  if (!isFree && dungeonRunsLeft(character) <= 0) {
    return 'Hôm nay ngươi đã hết lượt. Sau nửa đêm trận pháp mới tụ lại';
  }
  const level = dungeonLevel(id, character.level);
  let world: World;
  if (player.host) {
    world = player.host.openDungeon(player, id, level);
  } else {
    world = player.createWorld(MAPS[id]);
    world.dungeon = new Dungeon(id, world, level);
  }
  if (!isFree) {
    spendDungeonRun(character);
  }
  player.dungeonLives = lives;
  const room = dungeonRoom(id, world.dungeon!.roomsCleared);
  player.enterMap(id, room.entryX, room.y, world);
  player.invulnerableTimer = 2;
  player.emit({ type: 'dungeon', map: id, phase: 'enter', level: world.dungeon!.level });
  return null;
}

/** Phá xong thì có nơi dẫn đi tiếp, không thì về chỗ người mở cửa. */
function placeAfter({ id, outcome }: Dungeon): { map: MapId; x: number; y: number } {
  const { leadsTo } = DUNGEONS[id];
  return outcome === 1 && leadsTo ? { map: leadsTo, ...MAPS[leadsTo].entrance } : PRIVATE_MAPS[id]!;
}

export function leaveDungeon(player: Game) {
  const { dungeon } = player.world;
  if (!dungeon) return;
  if (player.deadTimer > 0 || player.character.hp <= 0) {
    player.deadTimer = 0;
    player.character.hp = Math.round(player.stats.hp * 0.5);
  }
  player.combatTimer = 0;
  const { map, x, y } = placeAfter(dungeon);
  player.enterMap(map, x, y);
  player.emit({ type: 'dungeon', map: dungeon.id, phase: 'exit' });
}
