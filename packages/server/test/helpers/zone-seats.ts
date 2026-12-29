/** Dựng một khu và xếp người vào chỗ mà không cần mạng. */
import { QUESTS, TILE } from '@ctl/shared';
import type { Character, ClassId, MapId } from '@ctl/shared';
import type { Seat } from '../../src/zone/seat';
import { Zone } from '../../src/zone/zone';
import { newCharacter } from './network-simulation';

export const TICK_MS = 1000 / 60;
export const createZone = (mapId: MapId = 'linh_dien') => new Zone(mapId, { onSnapshot() {}, onLeaving() {} }, 3);

export function seatPlayer(zone: Zone, id: number, { party = '', level = 3, classId = 'kiem' as ClassId } = {}): Seat {
  const character = newCharacter('Người ' + id, classId, id);
  character.map = zone.mapId;
  character.level = level;
  const seat = zone.addSeat('k' + id, id, character);
  seat.game.partyId = party;
  return seat;
}
/** Nhân vật đã xong cốt truyện, đứng cạnh Lâm Tịch để vào bí cảnh. */
export function seatVeteran(zone: Zone, id: number, party = ''): Seat {
  const seat = seatPlayer(zone, id, { party, level: 15 });
  const { game } = seat;
  Object.assign(game.character, {
    realm: 1,
    doubleJump: true,
    canFly: true,
    quest: { index: QUESTS.length, state: 'offer', step: 0, count: 0, used: [] },
  } satisfies Partial<Character>);
  game.refreshStats();
  game.character.hp = game.stats.hp;
  game.motion.x = 61 * TILE;
  game.motion.y = 32 * TILE;
  return seat;
}
/** Đặt mọi người ngay cạnh một con quái thường và trả về con quái đó. */
export function placeBesideMob(zone: Zone, seats: Seat[]) {
  const mob = zone.world.mobs.find(candidate => candidate.def.ai === 'walk' && !candidate.rank)!;
  for (const { game } of seats) {
    game.motion.x = mob.body.x;
    game.motion.y = mob.body.y;
  }
  return mob;
}
/** Chạy khu bấy nhiêu nhịp với đồng hồ đều đặn, bắt đầu từ startMs. Trả về giờ cuối cùng. */
export function runZone(zone: Zone, ticks: number, startMs = 1000): number {
  let now = startMs;
  for (let i = 0; i < ticks; i++) {
    now += TICK_MS;
    zone.step(now);
  }
  return now;
}
