import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  clock,
  currentGuide,
  DUNGEON_RUNS_PER_DAY,
  dungeonRunsLeft,
  DUNGEONS,
  Game,
  MAPS,
  questIndex,
  QUESTS,
  TILE,
} from '../src';
import type { DungeonId } from '../src';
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
  expect(openDungeon(game, 'bi_canh')).toBeNull();
  return game;
};
/** Dọn từng phòng cho tới khi có kết quả. */
function clearDungeon(game: Game) {
  const dungeon = game.world.dungeon!;
  const { rooms } = game.map;
  for (let round = 0; round < 400 && !dungeon.outcome; round++) {
    if (dungeon.room < dungeon.roomsCleared) {
      const nextRoom = rooms![Math.min(rooms!.length - 1, dungeon.roomsCleared)];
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
    expect(openDungeon(game, 'bi_canh')).toBeNull();
    leaveDungeon(game);
    expect(openDungeon(game, 'bi_canh')).toContain('hết lượt');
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
    for (let life = 0; life < DUNGEONS.bi_canh.lives; life++) {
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
    expect(openDungeon(game, 'bi_canh')).toBeTruthy();
    const index = QUESTS.findIndex(quest => quest.steps.some(({ type }) => type === 'dungeon'));
    const step = QUESTS[index].steps.findIndex(({ type }) => type === 'dungeon');
    character.quest = { index, state: 'active', step, count: 0, used: [] };
    const runsBefore = dungeonRunsLeft(character);
    expect(openDungeon(game, 'bi_canh')).toBeNull();
    expect(dungeonRunsLeft(character)).toBe(runsBefore);
  });
  it('tải lại trang giữa bí cảnh thì đứng ở tông môn', () => {
    const { character } = enterDungeon();
    const reloaded = new Game(JSON.parse(JSON.stringify(character)), 1);
    expect(reloaded.map.id).toBe('tien_mon');
  });
});

describe('sân riêng của trùm', () => {
  /** Mượn đỉnh độ kiếp làm sân một phòng, không tính lượt trong ngày. */
  const arena = 'do_kiep' as DungeonId;
  const level: [number, number] = [16, 16];
  const original = { ...MAPS.do_kiep };
  beforeEach(() => {
    const room = { name: 'Đỉnh', x0: 20, x1: 26, y: 21, entryX: 6, waves: [[{ mob: 'giao_long' as const, count: 1 }]] };
    const exit = { x: 40, y: 21, to: 'truc_lam' as const, toX: 144, toY: 8, roomsToClear: 1, name: 'Ra ngoài' };
    Object.assign(MAPS.do_kiep, { rooms: [room], levels: level, portals: [exit] });
    DUNGEONS[arena] = { ...DUNGEONS.bi_canh, isDaily: false, lives: 1, hpScale: { mob: 1, leader: 1 } };
  });
  afterEach(() => {
    delete (DUNGEONS as Partial<typeof DUNGEONS>)[arena];
    delete MAPS.do_kiep.rooms;
    Object.assign(MAPS.do_kiep, original);
  });

  it('vào lại bao nhiêu lần cũng được, trùm đúng cấp của sân, xong thì về đúng chỗ', () => {
    const game = startVeteranAt('truc_lam', 144, 8);
    const runsBefore = dungeonRunsLeft(game.character);
    for (let visit = 0; visit < DUNGEON_RUNS_PER_DAY + 1; visit++) {
      expect(openDungeon(game, arena)).toBeNull();
      expect(game.map.id).toBe(arena);
      clearDungeon(game);
      expect(game.dungeonView!.outcome).toBe(1);
      expect(game.dungeonView!.level).toBe(16);
      expect(currentGuide(game).portal).toBe(MAPS.do_kiep.portals[0]);
      leaveDungeon(game);
      expect(game.map.id).toBe('truc_lam');
    }
    expect(dungeonRunsLeft(game.character)).toBe(runsBefore);
  });
  it('phá xong nơi này không tính cho bước nhiệm vụ đòi nơi khác', () => {
    const game = startVeteranAt('truc_lam', 144, 8);
    const index = QUESTS.findIndex(quest => quest.steps.some(({ type }) => type === 'dungeon'));
    const step = QUESTS[index].steps.findIndex(({ type }) => type === 'dungeon');
    game.character.quest = { index, state: 'active', step, count: 0, used: [] };
    expect(openDungeon(game, arena)).toBeNull();
    clearDungeon(game);
    expect(game.character.quest).toMatchObject({ index, step, count: 0 });
  });
});
