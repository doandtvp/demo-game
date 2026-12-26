/** Qua cổng, độn thổ, ra vào bí cảnh. */
import { dungeonRunsLeft, spendDungeonRun } from '../character/daily';
import type { Portal } from '../content/maps/map-types';
import { DUNGEON_ROOMS, MAPS, PRIVATE_MAPS } from '../content/maps/maps';
import type { MapId } from '../core/types';
import { currentStep, portalLock, progressAtLeast } from '../quests/quest-progress';
import { Dungeon, DUNGEON_LIVES } from '../world/dungeon';
import type { World } from '../world/world';
import type { Game } from './game';
import { nearestInteractable } from './interaction';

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
  if (player.world.dungeon && portal.to !== 'bi_canh') return leaveDungeon(player);
  player.enterMap(portal.to, portal.toX, portal.toY);
}

/** Lý do cổng chưa qua được: do nhiệm vụ, hoặc do phòng bí cảnh chưa dọn xong. */
export function portalLockReason(player: Game, portal: Portal): string | null {
  const roomsCleared = player.dungeonView?.roomsCleared ?? 0;
  if (portal.roomsToClear && roomsCleared < portal.roomsToClear) return portal.lockedText!;
  return portalLock(player.character, portal);
}

/** Vào bí cảnh. Bước nhiệm vụ yêu cầu vào thì không tốn lượt trong ngày. */
export function openDungeon(player: Game): string | null {
  const character = player.character;
  if (player.dungeonView || player.tribulation) return 'Ngươi đang ở trong đó rồi';
  if (!progressAtLeast(character, 'q27+')) return 'Kiếm Trủng chưa mở cho người ngoài';
  if (player.combatTimer > 0) return 'Đang giao chiến, hãy lui ra trước';
  const free = currentStep(character)?.type === 'dungeon';
  if (!free && dungeonRunsLeft(character) <= 0) {
    return 'Hôm nay ngươi đã hết lượt. Sau nửa đêm trận pháp mới tụ lại';
  }
  const level = Math.max(12, Math.min(20, character.level));
  let world: World;
  if (player.host) {
    world = player.host.openDungeon(player, level);
  } else {
    world = player.createWorld(MAPS.bi_canh);
    world.dungeon = new Dungeon(world, level);
  }
  if (!free) {
    spendDungeonRun(character);
  }
  player.dungeonLives = DUNGEON_LIVES;
  const room = DUNGEON_ROOMS[Math.min(3, world.dungeon!.roomsCleared)];
  player.enterMap('bi_canh', room.entryX, room.y, world);
  player.invulnerableTimer = 2;
  player.emit({ type: 'dungeon', phase: 'enter', level: world.dungeon!.level });
  return null;
}

export function leaveDungeon(player: Game) {
  if (!player.world.dungeon) return;
  if (player.deadTimer > 0 || player.character.hp <= 0) {
    player.deadTimer = 0;
    player.character.hp = Math.round(player.stats.hp * 0.5);
  }
  player.combatTimer = 0;
  const { map, x, y } = PRIVATE_MAPS.bi_canh!;
  player.enterMap(map, x, y);
  player.emit({ type: 'dungeon', phase: 'exit' });
}
