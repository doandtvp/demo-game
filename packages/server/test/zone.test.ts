import { describe, expect, test } from 'vitest';
import {
  castSkill,
  CLASSES,
  DUNGEON_RUNS_PER_DAY,
  dungeonRunsLeft,
  hurtPlayer,
  leaveDungeon,
  MAPS,
  noInput,
  packInput,
  partyExpBonus,
  QUESTS,
  SNAPSHOT_INTERVAL_TICKS,
  TILE,
} from '@ctl/shared';
import type { Character, ClassId, MapId } from '@ctl/shared';
import type { Seat } from '../src/zone/seat';
import { Zone } from '../src/zone/zone';
import { NetworkSimulation, newCharacter } from './helpers/network-simulation';

const TICK_MS = 1000 / 60;
const createZone = (mapId: MapId = 'linh_dien') => new Zone(mapId, { onSnapshot() {}, onLeaving() {} }, 3);

function seatPlayer(zone: Zone, id: number, { party = '', level = 3, classId = 'kiem' as ClassId } = {}): Seat {
  const character = newCharacter('Người ' + id, classId, id);
  character.map = zone.mapId;
  character.level = level;
  const seat = zone.addSeat('k' + id, id, character);
  seat.game.partyId = party;
  return seat;
}
/** Nhân vật đã xong cốt truyện, đứng cạnh Lâm Tịch để vào bí cảnh. */
function seatVeteran(zone: Zone, id: number, party = ''): Seat {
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
function placeBesideMob(zone: Zone, seats: Seat[]) {
  const mob = zone.world.mobs.find(candidate => candidate.def.ai === 'walk' && !candidate.rank)!;
  for (const { game } of seats) {
    game.motion.x = mob.body.x;
    game.motion.y = mob.body.y;
  }
  return mob;
}
/** Chạy khu bấy nhiêu nhịp với đồng hồ đều đặn, bắt đầu từ startMs. Trả về giờ cuối cùng. */
function runZone(zone: Zone, ticks: number, startMs = 1000): number {
  let now = startMs;
  for (let i = 0; i < ticks; i++) {
    now += TICK_MS;
    zone.step(now);
  }
  return now;
}
const gainedExp = ({ game }: Seat) =>
  game.drainEvents().reduce((sum, event) => sum + (event.type === 'exp' ? event.amount : 0), 0);
const killsOf = (seats: Seat[]) => seats.map(seat => seat.game.character.kills);

describe('chia công hạ quái', () => {
  test('chung tổ đội: chia exp và cùng được tính nhiệm vụ, người ngoài thì không', () => {
    const zone = createZone();
    const killer = seatPlayer(zone, 1, { party: 'p1' });
    const teammate = seatPlayer(zone, 2, { party: 'p1' });
    const outsider = seatPlayer(zone, 3);
    const everyone = [killer, teammate, outsider];
    const mob = placeBesideMob(zone, everyone);
    const soloExp = mob.stats.exp;
    zone.world.damageMob(mob, 1e6, false, false, killer.game);
    const [killerExp, teammateExp, outsiderExp] = everyone.map(gainedExp);
    expect(killsOf(everyone)).toEqual([1, 1, 0]);
    expect(outsiderExp).toBe(0);
    expect(killerExp).toBe(teammateExp);
    expect(killerExp).toBeLessThanOrEqual(Math.ceil(soloExp * partyExpBonus(2)));
    expect(zone.world.mobs.filter(({ state }) => state === 'dead').length).toBe(1);
  });
  test('không cùng đội: exp chia theo sát thương, góp quá ít thì không được tính', () => {
    const zone = createZone();
    const killer = seatPlayer(zone, 1);
    const helper = seatPlayer(zone, 2);
    const mob = placeBesideMob(zone, [killer, helper]);
    zone.world.damageMob(mob, Math.max(1, Math.floor(mob.stats.hp * 0.1)), false, false, helper.game);
    zone.world.damageMob(mob, 1e6, false, false, killer.game);
    expect(killsOf([killer, helper])).toEqual([1, 0]);
  });
  test('đồng đội ở xa không hưởng ké', () => {
    const zone = createZone();
    const killer = seatPlayer(zone, 1, { party: 'p1' });
    const farTeammate = seatPlayer(zone, 2, { party: 'p1' });
    const mob = placeBesideMob(zone, [killer]);
    farTeammate.game.motion.x = mob.body.x + 700;
    zone.world.damageMob(mob, 1e6, false, false, killer.game);
    expect(killsOf([farTeammate])).toEqual([0]);
  });
});

describe('Cầm Tu nuôi cả đội', () => {
  test('khúc hồi máu và tăng công tới đồng đội đứng gần, người ngoài và đồng đội ở xa thì không', () => {
    const zone = createZone();
    const musician = seatPlayer(zone, 1, { party: 'p1', level: 18, classId: 'cam' });
    const teammate = seatPlayer(zone, 2, { party: 'p1' });
    const outsider = seatPlayer(zone, 3);
    const farTeammate = seatPlayer(zone, 4, { party: 'p1' });
    const everyone = [musician, teammate, outsider, farTeammate];
    const { x, y } = musician.game.motion;
    for (const { game } of everyone) {
      Object.assign(game.motion, { x, y });
      game.character.hp = Math.round(game.stats.hp / 2);
    }
    farTeammate.game.motion.x = x + 900;
    const startHp = everyone.map(({ game }) => game.character.hp);

    const { game } = musician;
    const { skills } = game.classDef;
    game.character.skills = skills.map(() => 1);
    game.character.mp = game.stats.mp = 500;
    castSkill(
      game,
      skills.findIndex(({ heal, attackBoost }) => heal && attackBoost),
    );
    runZone(zone, 60);
    const isHealed = everyone.map((seat, i) => seat.game.character.hp > startHp[i]);
    expect(isHealed).toEqual([true, true, false, false]);
    expect(everyone.map(seat => seat.game.boostTimer > 0)).toEqual([true, true, false, false]);
  });
});

describe('phím bấm gửi lên', () => {
  test('gửi phím nhanh gấp 10 lần không chạy nhanh hơn', () => {
    const distanceWith = (inputsPerTick: number) => {
      const zone = createZone('thanh_van');
      const seat = seatPlayer(zone, 1);
      const { motion } = seat.game;
      motion.x = 20 * TILE;
      let sequence = 1;
      for (let tick = 0; tick < 180; tick++) {
        for (let i = 0; i < inputsPerTick; i++) {
          seat.receiveInputs(sequence++, packInput({ ...noInput(), move: 1 }));
        }
        zone.step(1000 + tick * TICK_MS);
      }
      return motion.x - 20 * TILE;
    };
    const honest = distanceWith(1);
    expect(honest).toBeGreaterThan(200);
    expect(distanceWith(10)).toBeLessThan(honest * 1.2);
  });
  test('máy chủ khựng lại thì hàng đợi phím vẫn rút về ngắn', () => {
    const zone = createZone('thanh_van');
    const seat = seatPlayer(zone, 1);
    const totalInputs = 600;
    for (let i = 0; i < totalInputs; i++) {
      seat.receiveInputs(i + 1, packInput(noInput()));
      const isFrozen = i >= 200 && i <= 230;
      if (!isFrozen) {
        zone.step(1000 + (i + 1) * TICK_MS);
      }
    }
    expect(totalInputs - seat.acknowledged).toBeLessThan(8);
  });
  test('bù trễ: quái vung tay lâu thêm đúng bằng độ trễ của người bị nhắm, khai gian cũng có trần', () => {
    const measure = (ticksLate: unknown) => {
      const zone = createZone();
      const seat = seatPlayer(zone, 1);
      const { game } = seat;
      const mob = placeBesideMob(zone, [seat]);
      for (let sequence = 1; sequence <= 80; sequence++) {
        seat.receiveInputs(sequence, packInput(noInput()), ticksLate);
      }
      game.invulnerableTimer = 1e9;
      game.character.hp = 1e9;
      let windup = 0;
      for (let tick = 0; tick < 600; tick++) {
        game.motion.x = mob.body.x + 6;
        game.motion.y = mob.body.y;
        mob.aggressive = true;
        zone.world.tick(1 / 60);
        if (mob.state === 'wind') {
          windup = Math.max(windup, mob.stateTimer);
        }
      }
      return { latency: game.latency, windup };
    };
    const onTime = measure(0);
    const late = measure(12);
    const cheating = measure(1e9);
    expect(onTime.latency).toBe(0);
    expect(measure('x').latency).toBe(0);
    expect(onTime.windup).toBeGreaterThan(0.2);
    expect(late.latency).toBeCloseTo(0.2, 2);
    expect(late.windup - onTime.windup).toBeCloseTo(0.2, 2);
    expect(cheating.latency).toBeLessThanOrEqual(0.35);
    expect(cheating.windup - onTime.windup).toBeCloseTo(0.35, 2);
  });
});

test('thoát giữa thiên kiếp vẫn chịu phạt như thua', () => {
  const zone = createZone('truc_lam');
  const { game, key } = seatPlayer(zone, 1);
  const { character } = game;
  game.tribulation = { time: 5, wave: 1, nextStrikeTimer: 1, endTimer: 0, won: false };
  character.exp = 1000;
  zone.removeSeat(key);
  expect(character.exp).toBe(900);
  expect(character.tribulationCooldown).toBeGreaterThan(0);
  expect(character.map).toBe('truc_lam');
  expect(character.hp).toBeGreaterThan(0);
});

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

describe('chơi qua đường truyền có độ trễ', () => {
  test.each<{ classIds: ClassId[] }>([{ classIds: ['kiem', 'phap', 'the'] }, { classIds: ['cung', 'cam', 'anh'] }])(
    'trễ 150 ms có dao động: nhân vật không bị giật lại, vẫn làm được nhiệm vụ ($classIds)',
    ({ classIds }) => {
      const simulation = new NetworkSimulation(75, 20);
      const bots = classIds.map((classId, i) => simulation.addPlayer(newCharacter(`Trễ ${i}`, classId, i + 1)));
      simulation.run(150);
      for (const { netGame } of bots) {
        expect(netGame.corrections).toBe(0);
        expect(netGame.character.quest.index).toBeGreaterThanOrEqual(3);
      }
    },
    60_000,
  );
  test.each(['cau_hon', 'di_hinh'])('Ảnh Tu ra sau lưng địch bằng %s: máy khách đoán đúng chỗ đáp', skillId => {
    const simulation = new NetworkSimulation(75, 20);
    const character = newCharacter('Ảnh', 'anh', 1);
    Object.assign(character, { map: 'linh_dien', level: 20, skills: [5, 5, 5, 5, 5, 5, 0, 0, 0], mp: 200 });
    const bot = simulation.addPlayer(character);
    const { game } = bot.serverSide!();
    // thủ lĩnh thì Câu Hồn mới kéo mình tới; giữ nó đứng im cho máy khách và máy chủ thấy cùng một chỗ
    const mob = game.mobs.find(({ rank }) => rank === 2)!;
    Object.assign(mob, { hp: 1e6, rootTimer: 30, face: -1 });
    Object.assign(game.motion, { x: mob.body.x - 80, y: mob.homeY });
    const input = noInput();
    bot.think = () => ({ ...input });
    simulation.run(1);
    bot.netGame.corrections = 0;
    input.targetId = mob.id;
    input.skill = CLASSES.anh.skills.findIndex(({ id }) => id === skillId);
    input.attack = true;
    simulation.run(1.5);
    expect(bot.netGame.corrections).toBe(0);
    expect(bot.netGame.motion.x).toBeGreaterThan(mob.body.x + 10);
    expect(bot.netGame.motion.face).toBe(-1);
    expect(mob.hp).toBeLessThan(1e6);
  });
  test('ngã rồi hồi sinh về đầu bản đồ thì không bị coi là máy khách đoán sai', () => {
    const simulation = new NetworkSimulation(75, 20);
    const bot = simulation.addPlayer(newCharacter('Ngã', 'kiem', 1));
    simulation.run(5);
    // mỗi vòng ngã lệch một nhịp so với lúc máy chủ gửi ảnh chụp
    for (let round = 0; round < SNAPSHOT_INTERVAL_TICKS; round++) {
      const player = bot.serverSide!().game;
      player.invulnerableTimer = 0;
      hurtPlayer(player, 1e6, true);
      const isDown = () => bot.netGame.deadTimer > 0;
      expect(simulation.run(1, isDown)).toBe(true);
      simulation.run(1); // mấy bước đã đi trước khi biết mình ngã thì bị sửa là đúng
      bot.netGame.corrections = 0;
      expect(simulation.run(4, () => !isDown())).toBe(true);
      expect(bot.netGame.character.hp).toBeGreaterThan(0);
      expect(bot.netGame.corrections).toBe(0);
      simulation.tick();
    }
  });
  test('lên Hội Tiên Phong thì nói chuyện được với sư tôn và nhận nhiệm vụ mới', () => {
    const questIndex = QUESTS.findIndex(({ steps }) =>
      steps.some(step => step.type === 'talk' && step.npc === 'su_ton'),
    );
    const { x, y } = MAPS.tien_mon.npcs.find(({ id }) => id === 'su_ton')!;
    const character = newCharacter('Bái sư', 'kiem', 4);
    Object.assign(character, {
      level: 12,
      realm: 1,
      doubleJump: true,
      canFly: true,
      map: 'tien_mon',
      x: x + 3,
      y,
      quest: { index: questIndex, state: 'active', step: 0, count: 0, used: [] },
    } satisfies Partial<Character>);
    const simulation = new NetworkSimulation(40, 10);
    const bot = simulation.addPlayer(character);
    const isAccepted = () => {
      const { index, state } = bot.netGame.character.quest;
      return index === questIndex + 1 && state === 'active';
    };
    expect(simulation.run(20, isAccepted)).toBe(true);
  });
  test('tới Lâm Tịch thì vào được bí cảnh và thấy quái ở cấp của mình', () => {
    const questIndex = QUESTS.findIndex(quest => quest.steps.some(({ type }) => type === 'dungeon'));
    const character = newCharacter('Mạng', 'kiem', 3);
    Object.assign(character, {
      level: 15,
      realm: 1,
      doubleJump: true,
      canFly: true,
      map: 'tien_mon',
      x: 61,
      y: 32,
      quest: {
        index: questIndex,
        state: 'active',
        step: QUESTS[questIndex].steps.findIndex(({ type }) => type === 'dungeon'),
        count: 0,
        used: [],
      },
    } satisfies Partial<Character>);
    const simulation = new NetworkSimulation(40, 10);
    const bot = simulation.addPlayer(character);
    const hasEntered = simulation.run(20, () => bot.netGame.map.id === 'bi_canh' && bot.netGame.mobs.length > 0);
    expect(hasEntered).toBe(true);
    expect(bot.netGame.dungeonView?.lives).toBe(3);
    expect(bot.netGame.mobs[0].level).toBe(15);
    expect(bot.dungeonPhases).toContain('enter');
  }, 30_000);
});
