import { afterEach, describe, expect, it } from 'vitest';
import {
  clock,
  DUNGEON_LIVES,
  DUNGEON_RUNS_PER_DAY,
  dungeonRunsLeft,
  Game,
  MAPS,
  questIndex,
  QUESTS,
  TILE,
} from '../src';
import { hurtPlayer } from '../src/game/combat';
import { leaveDungeon, openDungeon, portalLockReason } from '../src/game/travel';
import { killMob, startVeteranAt, wait } from './helpers/test-games';

const realNow = clock.now;
afterEach(() => {
  clock.now = realNow;
});
const setClock = (day: number, hour: number, minute = 0) => {
  const time = Date.UTC(2026, 5, day, hour, minute);
  clock.now = () => time;
};
const standAtDungeonDoor = () => startVeteranAt('tien_mon', 64, 32);
const enterDungeon = () => {
  const game = standAtDungeonDoor();
  expect(openDungeon(game)).toBeNull();
  return game;
};
/** Dọn từng phòng cho tới khi có kết quả. */
function clearDungeon(game: Game) {
  const dungeon = game.world.dungeon!;
  const { rooms } = MAPS.bi_canh;
  for (let round = 0; round < 400 && !dungeon.outcome; round++) {
    if (dungeon.room < dungeon.roomsCleared) {
      const nextRoom = rooms![Math.min(3, dungeon.roomsCleared)];
      game.motion.x = nextRoom.entryX * TILE + 60;
      game.motion.y = nextRoom.y * TILE;
    }
    wait(game, 0.5, () => {
      game.character.hp = game.stats.hp;
    });
    for (const mob of [...game.mobs]) {
      if (mob.state !== 'dead') {
        killMob(game, mob);
      }
    }
  }
}

describe('bí cảnh', () => {
  it('mỗi ngày hai lượt, qua nửa đêm giờ Việt Nam thì có lại', () => {
    setClock(1, 5);
    const game = enterDungeon();
    expect(dungeonRunsLeft(game.character)).toBe(DUNGEON_RUNS_PER_DAY - 1);
    leaveDungeon(game);
    expect(game.map.id).toBe('tien_mon');
    expect(openDungeon(game)).toBeNull();
    leaveDungeon(game);
    expect(openDungeon(game)).toContain('hết lượt');
    setClock(1, 16, 59);
    expect(dungeonRunsLeft(game.character)).toBe(0);
    setClock(1, 17, 1);
    expect(dungeonRunsLeft(game.character)).toBe(DUNGEON_RUNS_PER_DAY);
  });
  it('cửa phòng sau khóa tới khi dọn sạch, dọn hết thì có thưởng', () => {
    const game = enterDungeon();
    const { character } = game;
    expect(game.dungeonView!.roomsCleared).toBe(0);
    const secondRoomDoor = MAPS.bi_canh.portals.find(portal => portal.roomsToClear === 1)!;
    expect(portalLockReason(game, secondRoomDoor)).toBeTruthy();
    const itemsBefore = character.bag.length;
    const stonesBefore = character.stones;
    clearDungeon(game);
    expect(game.dungeonView!.outcome).toBe(1);
    expect(portalLockReason(game, secondRoomDoor)).toBeNull();
    expect(character.dungeonClears).toBe(1);
    expect(character.bag.length).toBeGreaterThanOrEqual(itemsBefore + 2);
    expect(character.stones).toBeGreaterThan(stonesBefore);
    leaveDungeon(game);
    expect(game.map.id).toBe('tien_mon');
  });
  it('ngã hết số mạng thì bị đưa ra ngoài', () => {
    const game = enterDungeon();
    for (let life = 0; life < DUNGEON_LIVES; life++) {
      expect(game.map.id).toBe('bi_canh');
      game.invulnerableTimer = 0;
      hurtPlayer(game, 1e9, true, 99, 9999);
      wait(game, 4);
    }
    expect(game.map.id).toBe('tien_mon');
    expect(game.character.hp).toBeGreaterThan(0);
  });
  it('hết giờ thì bị đưa ra ngoài', () => {
    const game = enterDungeon();
    game.world.dungeon!.timeLeft = 1;
    const events = wait(game, 8, () => {
      game.character.hp = game.stats.hp;
    });
    expect(events.some(event => event.type === 'dungeon' && event.phase === 'timeout')).toBe(true);
    expect(game.map.id).toBe('tien_mon');
  });
  it('chưa tới nhiệm vụ thì chưa vào được, bước nhiệm vụ thì không tốn lượt', () => {
    const game = standAtDungeonDoor();
    const { character } = game;
    character.quest = { index: questIndex('q24'), state: 'active', step: 0, count: 0, used: [] };
    expect(openDungeon(game)).toBeTruthy();
    const index = QUESTS.findIndex(quest => quest.steps.some(({ type }) => type === 'dungeon'));
    const step = QUESTS[index].steps.findIndex(({ type }) => type === 'dungeon');
    character.quest = { index, state: 'active', step, count: 0, used: [] };
    const runsBefore = dungeonRunsLeft(character);
    expect(openDungeon(game)).toBeNull();
    expect(dungeonRunsLeft(character)).toBe(runsBefore);
  });
  it('tải lại trang giữa bí cảnh thì đứng ở tông môn', () => {
    const { character } = enterDungeon();
    const reloaded = new Game(JSON.parse(JSON.stringify(character)), 1);
    expect(reloaded.map.id).toBe('tien_mon');
  });
});
