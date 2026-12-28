import { describe, expect, it } from 'vitest';
import {
  FISH_CHOKE,
  FISH_GAPE,
  findDevice,
  HEART_ACID,
  isLit,
  isReady,
  MAPS,
  MOTH_LURED,
  noInput,
  openDungeon,
  ROOSTER_CROW,
  TILE,
} from '../src';
import type { DungeonId, Game, Mob, MobId } from '../src';
import { hurtPlayer } from '../src/game/combat';
import { interact } from '../src/game/interaction';
import { killMob, startVeteranAt, wait } from './helpers/test-games';

const LEVEL = 26;
/** Vào thẳng một phòng, các phòng trước coi như đã dọn. */
function enterRoom(id: DungeonId, room: number): Game {
  const game = startVeteranAt('da_minh', 60, 16, LEVEL);
  expect(openDungeon(game, id)).toBeNull();
  const dungeon = game.world.dungeon!;
  Object.assign(dungeon, { room: room - 1, roomsCleared: room });
  const { entryX, y } = dungeon.rooms[room];
  Object.assign(game.motion, { x: entryX * TILE, y: y * TILE });
  return game;
}
/** Chạy game mà không đòn nào chạm được người chơi, dừng khi gặp điều đang đợi. */
function waitUntil(game: Game, seconds: number, isReached: () => boolean): boolean {
  for (let tick = 0; tick < seconds * 60; tick++) {
    game.invulnerableTimer = 1;
    game.tick(noInput());
    game.drainEvents();
    if (isReached()) return true;
  }
  return false;
}
function meetBoss(room: number, type: MobId) {
  const game = enterRoom('ngu_tinh', room);
  const findBoss = () => game.mobs.find(mob => mob.type === type);
  expect(waitUntil(game, 6, () => !!findBoss()?.aggressive)).toBe(true);
  return { game, boss: findBoss()! };
}
const standAt = (game: Game, column: number, row: number) =>
  Object.assign(game.motion, { x: column * TILE + 8, y: row * TILE, vx: 0, vy: 0, onGround: true });
const isDoing = ({ state, attackIndex }: Mob, wanted: Mob['state'], attack: number) =>
  state === wanted && attackIndex === attack;

describe('Thủy Thủ Mộng Du', () => {
  it('đụng một người thì cả nhóm quanh đó quay lại, nhóm ở xa thì không', () => {
    const game = startVeteranAt('da_minh', 73, 94, LEVEL);
    const sailors = game.mobs.filter(({ type }) => type === 'thuy_thu_mong_du');
    const [first] = sailors.filter(({ homeY, minX }) => homeY === 94 * TILE && minX > 60 * TILE);
    game.world.damageMob(first, 1, false, false, game);
    const isNear = ({ body }: Mob) => Math.abs(body.x - first.body.x) < 120 && Math.abs(body.y - first.body.y) < 30;
    expect(sailors.filter(isNear).length).toBeGreaterThan(1);
    expect(sailors.filter(isNear).every(({ aggressive }) => aggressive)).toBe(true);
    expect(sailors.filter(({ body }) => body.y < 80 * TILE).some(({ aggressive }) => aggressive)).toBe(false);
  });
});

describe('Điệp Hậu và đèn mồi', () => {
  const LAMP = MAPS.da_minh.props.find(({ id }) => id === 'den_moi2')!;
  function faceMoth() {
    const game = startVeteranAt('da_minh', LAMP.x + 6, LAMP.y, LEVEL);
    const moth = game.mobs.find(({ type }) => type === 'diep_hau')!;
    game.world.mobs = [moth];
    Object.assign(moth.body, { x: (LAMP.x + 12) * TILE, y: LAMP.y * TILE - 100 });
    game.world.wake(moth);
    return { game, moth };
  }

  it('đang bay thì đánh gần như không thủng, cháy cánh nằm đất thì hở', () => {
    const { game, moth } = faceMoth();
    expect(game.world.shieldLeak(moth, moth.body.x)).toBeLessThan(0.5);
    standAt(game, LAMP.x, LAMP.y);
    interact(game);
    const lamp = game.world.devices.find(({ prop }) => prop === LAMP)!;
    expect(isLit(lamp)).toBe(true);
    const hpBefore = moth.hp;
    expect(waitUntil(game, 6, () => isDoing(moth, 'rest', MOTH_LURED))).toBe(true);
    expect(moth.hp).toBeLessThan(hpBefore);
    expect(isLit(lamp), 'nó sà vào thì đèn tắt').toBe(false);
    expect(isReady(lamp), 'phải đợi mới thắp lại được').toBe(false);
    expect(game.world.shieldLeak(moth, moth.body.x)).toBe(1);
    wait(game, 1.5);
    expect(moth.body.y).toBeCloseTo(moth.homeY, 0);
  });
  it('không ai sà vào thì đèn tự tắt, một lát sau thắp lại được', () => {
    const { game } = faceMoth();
    game.world.mobs = [];
    standAt(game, LAMP.x, LAMP.y);
    interact(game);
    const lamp = game.world.devices.find(({ prop }) => prop === LAMP)!;
    expect(waitUntil(game, 12, () => !isLit(lamp))).toBe(true);
    expect(waitUntil(game, 8, () => isReady(lamp))).toBe(true);
  });
});

describe('Ngư Tinh trên mũi thuyền', () => {
  const FURNACE = MAPS.ngu_tinh.props.find(({ kind }) => kind === 'furnace')!;
  function holdIron() {
    const { game, boss } = meetBoss(0, 'ngu_tinh');
    standAt(game, FURNACE.x, FURNACE.y);
    interact(game);
    expect(game.carrying).toBe('iron');
    return { game, boss };
  }
  const throwIron = (game: Game) => game.tick({ ...noInput(), attack: true });

  it('ngậm miệng thì vảy cứng, ném sắt nung vào miệng đang há thì nó nghẹn và hở', () => {
    const { game, boss } = holdIron();
    expect(waitUntil(game, 3, () => boss.state === 'chase')).toBe(true);
    expect(game.world.shieldLeak(boss, 0)).toBeLessThan(0.5);
    expect(waitUntil(game, 12, () => isDoing(boss, 'wind', FISH_GAPE))).toBe(true);
    // bước tới cho vừa tầm ném; sắt cầm lâu quá thì đã nguội nên lấy lại miếng mới
    game.carrying = 'iron';
    standAt(game, 32, FURNACE.y);
    const hpBefore = boss.hp;
    throwIron(game);
    expect(game.carrying).toBeNull();
    expect(waitUntil(game, 2, () => isDoing(boss, 'rest', FISH_CHOKE))).toBe(true);
    expect(hpBefore - boss.hp).toBeGreaterThan(boss.stats.hp * 0.1);
    expect(game.world.shieldLeak(boss, 0)).toBe(1);
    expect(
      game.world.hazards.some(({ source }) => source === boss),
      'cú đớp bỏ dở',
    ).toBe(false);
  });
  it('ném lúc nó ngậm miệng thì không nghẹn', () => {
    const { game, boss } = holdIron();
    expect(waitUntil(game, 12, () => boss.state === 'chase')).toBe(true);
    game.carrying = 'iron';
    standAt(game, 34, FURNACE.y);
    throwIron(game);
    waitUntil(game, 1, () => false);
    expect(boss.attackIndex).not.toBe(FISH_CHOKE);
  });
  it('sắt cầm lâu thì nguội, ngã rồi đứng dậy thì tay không', () => {
    const { game } = holdIron();
    expect(waitUntil(game, 15, () => !game.carrying)).toBe(true);
    standAt(game, FURNACE.x, FURNACE.y);
    interact(game);
    expect(game.carrying).toBe('iron');
    game.invulnerableTimer = 0;
    hurtPlayer(game, 1e9, true);
    expect(game.deadTimer).toBeGreaterThan(0);
    wait(game, 3.2);
    expect(game.deadTimer).toBe(0);
    expect(game.carrying).toBeNull();
  });
});

describe('Tim Ngư Tinh', () => {
  it('dịch vị dâng lên thì đứng dưới đất bị bỏng, đứng trên xác thuyền thì không', () => {
    const isBurnt = (row: number) => {
      const { game, boss } = meetBoss(1, 'tim_ca');
      standAt(game, 82, row);
      expect(
        waitUntil(game, 15, () => {
          standAt(game, 82, row);
          return isDoing(boss, 'wind', HEART_ACID);
        }),
      ).toBe(true);
      game.world.shots = [];
      game.invulnerableTimer = 0;
      let lowestHp = game.stats.hp;
      wait(game, 4, () => {
        standAt(game, 82, row);
        lowestHp = Math.min(lowestHp, game.character.hp);
      });
      return lowestHp < game.stats.hp * 0.97;
    };
    expect(isBurnt(26)).toBe(true);
    expect(isBurnt(22)).toBe(false);
  });
});

describe('Gà Gáy Giả và ngọn hải đăng', () => {
  function hearCrow() {
    const { game, boss } = meetBoss(2, 'bach_ke');
    const beacon = findDevice(game.world, 'beacon')!;
    expect(isLit(beacon)).toBe(true);
    expect(waitUntil(game, 20, () => isDoing(boss, 'wind', ROOSTER_CROW))).toBe(true);
    return { game, boss, beacon };
  }
  it('gáy trọn hồi thì đèn tắt và ai cũng mất máu dần, thắp lại đèn thì nó lóa mắt rơi xuống', () => {
    const { game, boss, beacon } = hearCrow();
    expect(waitUntil(game, 4, () => !isLit(beacon))).toBe(true);
    standAt(game, 145, 26);
    game.world.shots = [];
    game.invulnerableTimer = 0;
    let lost = 0;
    wait(game, 2.2, () => {
      game.world.shots = [];
      lost = Math.max(lost, game.stats.hp - game.character.hp);
    });
    expect(lost).toBeGreaterThan(game.stats.hp * 0.03);
    standAt(game, beacon.prop.x, beacon.prop.y);
    interact(game);
    expect(isLit(beacon)).toBe(true);
    expect(waitUntil(game, 0.2, () => boss.state === 'rest')).toBe(true);
    expect(waitUntil(game, 1, () => boss.body.y === boss.homeY)).toBe(true);
  });
  it('đánh đau lúc nó lấy hơi thì nghẹn, đèn vẫn sáng', () => {
    const { game, boss, beacon } = hearCrow();
    game.world.damageMob(boss, boss.stats.hp * 0.06, false, false, game);
    expect(waitUntil(game, 0.2, () => boss.state === 'rest')).toBe(true);
    waitUntil(game, 3, () => false);
    expect(isLit(beacon)).toBe(true);
  });
});

describe('giữ đèn qua đêm', () => {
  const flameOf = (game: Game) => game.dungeonView!.flame!;

  it('không ai đánh thì cả đám xúm vào đèn, lửa cạn là thua', () => {
    const game = enterRoom('giu_den_bien', 0);
    expect(waitUntil(game, 5, () => game.mobs.length > 0)).toBe(true);
    expect(flameOf(game)).toBe(1);
    expect(
      waitUntil(game, 150, () => {
        standAt(game, 1, 28);
        return game.dungeonView?.outcome === 2;
      }),
    ).toBe(true);
  });
  it('dọn kịp thì lửa còn, hết các đợt là qua đêm', () => {
    const game = enterRoom('giu_den_bien', 0);
    const isOver = waitUntil(game, 60, () => {
      for (const mob of [...game.mobs]) {
        if (mob.state !== 'dead') killMob(game, mob);
      }
      return game.dungeonView!.outcome === 1;
    });
    expect(isOver).toBe(true);
    expect(game.character.dungeonClears).toBe(1);
  });
});

describe('Cá Ông trong vùng bão', () => {
  const SEA_ROW = MAPS.xuyen_bao.seaLevel!;
  it('rơi xuống biển thì được hất vọt lên và hồi linh lực, bao nhiêu lần cũng được', () => {
    const game = enterRoom('xuyen_bao', 0);
    for (let round = 0; round < 3; round++) {
      Object.assign(game.motion, { x: 60 * TILE, y: SEA_ROW * TILE - 4, vy: 200, onGround: false, flying: false });
      game.character.mp = 0;
      expect(waitUntil(game, 1, () => game.motion.vy < -300)).toBe(true);
      expect(game.character.mp).toBeGreaterThan(game.stats.mp * 0.2);
      expect(waitUntil(game, 1, () => game.motion.y < (SEA_ROW - 8) * TILE)).toBe(true);
    }
    expect(game.deadTimer).toBe(0);
  });
  it('sét đánh trúng thì văng khỏi phi kiếm', () => {
    const game = enterRoom('xuyen_bao', 0);
    Object.assign(game.motion, { x: 60 * TILE, y: (SEA_ROW - 12) * TILE, vy: 0, onGround: false, flying: true });
    const { x, y } = game.motion;
    game.world.hazards.push({
      ...{ kind: 'bolt', x, y: y + 60, w: 200, h: 200, delay: 0, timer: 0, power: 1, damage: 1, hpFraction: 0 },
      ...{ source: null, linger: 0, lingerPower: 0, strikeCount: 0, slowTime: 0 },
    } as unknown as Game['world']['hazards'][number]);
    game.tick(noInput());
    game.tick(noInput());
    expect(game.motion.flying).toBe(false);
  });
});
