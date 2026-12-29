import { describe, expect, test } from 'vitest';
import { DUNGEON_RUNS_PER_DAY, dungeonRunsLeft, leaveDungeon, MAPS, QUESTS, TILE } from '@ctl/shared';
import type { Character } from '@ctl/shared';
import { createZone, runZone, seatVeteran } from './helpers/zone-seats';

describe('bí cảnh', () => {
  test('cùng tổ đội vào chung một lượt, đội khác có lượt riêng, ra cổng thì về tông môn', () => {
    const zone = createZone('tien_mon');
    const first = seatVeteran(zone, 1, 'p1');
    const second = seatVeteran(zone, 2, 'p1');
    const loner = seatVeteran(zone, 3);
    for (const seat of [first, second, loner]) {
      zone.runCommand(seat, 'dungeon', ['bi_canh']);
    }
    expect(first.game.world).toBe(second.game.world);
    expect(first.game.world).not.toBe(loner.game.world);
    expect(first.game.map.id).toBe('bi_canh');
    expect(first.game.world.players.length).toBe(2);
    expect(dungeonRunsLeft(first.game.character)).toBe(DUNGEON_RUNS_PER_DAY - 1);

    // hai người trong một thế giới vẫn chỉ chạy một nhịp
    const timeLeftBefore = first.game.dungeonView!.timeLeft;
    runZone(zone, 300);
    const elapsed = timeLeftBefore - first.game.dungeonView!.timeLeft;
    expect(elapsed).toBeGreaterThan(4.5);
    expect(elapsed).toBeLessThan(5.5);
    expect(first.game.mobs[0].stats.hp).toBeGreaterThan(loner.game.mobs[0].stats.hp * 1.5);

    leaveDungeon(second.game);
    expect(second.game.map.id).toBe('tien_mon');
    expect(second.game.world).toBe(zone.world);
    expect(first.game.map.id).toBe('bi_canh');
    zone.removeSeat(first.key);
    expect(first.game.character.map).toBe('tien_mon');
  });
  test('quái bí cảnh theo cấp người mở cửa, đồng đội cấp cao đứng ngoài không kéo lên', () => {
    const zone = createZone('tien_mon');
    const opener = seatVeteran(zone, 1, 'p1');
    const strongFriend = seatVeteran(zone, 2, 'p1');
    strongFriend.game.character.level = 30;
    strongFriend.game.drainEvents();
    zone.runCommand(opener, 'dungeon', ['bi_canh']);
    expect(opener.game.dungeonView!.level).toBe(15);
    expect(strongFriend.game.drainEvents()).toContainEqual(expect.objectContaining({ phase: 'call', level: 15 }));
  });
  test('mọi người trong bí cảnh cùng mất mạng thì trận đứng chờ, một người về là chạy tiếp', () => {
    const zone = createZone('tien_mon');
    const seats = [seatVeteran(zone, 1, 'p1'), seatVeteran(zone, 2, 'p1')];
    for (const seat of seats) {
      zone.runCommand(seat, 'dungeon', ['bi_canh']);
    }
    const timeLeft = () => seats[0].game.dungeonView!.timeLeft;
    let now = runZone(zone, 60);
    const timeBefore = timeLeft();
    seats[0].isAway = true;
    now = runZone(zone, 60, now);
    expect(timeLeft()).toBeLessThan(timeBefore);
    seats[1].isAway = true;
    const timeWhenPaused = timeLeft();
    now = runZone(zone, 600, now);
    expect(timeLeft()).toBe(timeWhenPaused);
    seats[1].isAway = false;
    runZone(zone, 60, now);
    expect(timeLeft()).toBeLessThan(timeWhenPaused);
  });
  test('vào ký ức thì mỗi người một lượt, đồng đội không vào chung và không bị gọi', () => {
    const zone = createZone('tien_mon');
    const seats = [seatVeteran(zone, 1, 'p1'), seatVeteran(zone, 2, 'p1')];
    const step = QUESTS.findIndex(({ id }) => id === 'q57');
    const memoryStep = QUESTS[step].steps.findIndex(({ type }) => type === 'dungeon');
    const master = MAPS.tien_mon.npcs.find(({ id, sect, from }) => id === 'su_ton' && sect === 'thien_kiem' && from)!;
    for (const { game } of seats) {
      Object.assign(game.character, { level: 28, realm: 3 } satisfies Partial<Character>);
      game.character.quest = { index: step, state: 'active', step: memoryStep, count: 0, used: [] };
      game.motion.x = master.x * TILE;
      game.motion.y = master.y * TILE;
      game.drainEvents();
    }
    for (const seat of seats) {
      zone.runCommand(seat, 'dungeon', ['ky_uc']);
    }
    const [first, second] = seats.map(({ game }) => game);
    expect([first.map.id, second.map.id]).toEqual(['ky_uc', 'ky_uc']);
    expect(first.world).not.toBe(second.world);
    expect(second.drainEvents().some(event => event.type === 'dungeon' && event.phase === 'call')).toBe(false);
  });
  test('đánh xong phòng cuối thì cả đội đều có thưởng riêng', () => {
    const zone = createZone('tien_mon');
    const seats = [seatVeteran(zone, 1, 'p1'), seatVeteran(zone, 2, 'p1')];
    for (const seat of seats) {
      zone.runCommand(seat, 'dungeon', ['bi_canh']);
    }
    const [{ game: leader }, { game: teammate }] = seats;
    const { world } = leader;
    const dungeon = world.dungeon!;
    let now = 1000;
    for (let round = 0; round < 600 && !dungeon.outcome; round++) {
      for (const { game } of seats) {
        game.character.hp = game.stats.hp;
        if (dungeon.room < dungeon.roomsCleared) {
          const nextRoom = dungeon.rooms[dungeon.roomsCleared];
          game.motion.x = nextRoom.entryX * TILE + 40;
          game.motion.y = nextRoom.y * TILE;
        }
      }
      now = runZone(zone, 20, now);
      for (const mob of [...world.mobs]) {
        if (mob.state !== 'dead') {
          world.damageMob(mob, 1e9, false, false, leader);
        }
      }
    }
    expect(dungeon.outcome).toBe(1);
    expect([leader, teammate].map(({ character }) => character.dungeonClears)).toEqual([1, 1]);
    expect(teammate.character.bag.length).toBeGreaterThanOrEqual(4);
  });
});
