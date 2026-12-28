import { describe, expect, it } from 'vitest';
import {
  AutoFarm,
  BAG_SIZE,
  CLASS_IDS,
  CLASSES,
  DEFAULT_FARM_OPTIONS,
  FARM_HOME_RANGE,
  MAPS,
  parseFarmOptions,
  Rng,
  rollItem,
  TILE,
} from '../src';
import { createFarmHero, runAutoFarm } from './helpers/farm-hero';
import { WILD_MAPS } from './helpers/wild-maps';

describe('tự treo máy', () => {
  for (const classId of CLASS_IDS) {
    it.each(WILD_MAPS)(`${CLASSES[classId].name} cày ổn ở %s, cấp %i`, (mapId, level) => {
      const farm = runAutoFarm(createFarmHero(classId, level, mapId, 11), 240);
      expect(farm.stopReason).toBe('');
      expect(farm.kills).toBeGreaterThan(24);
      expect(farm.exp).toBeGreaterThan(0);
      expect(farm.gold).toBeGreaterThan(0);
      expect(farm.deaths).toBeLessThan(2);
    });
  }
  it('chọn đứng quanh một chỗ thì không đi lạc', () => {
    const game = createFarmHero('kiem', 7, 'linh_dien', 5);
    const firstMob = game.mobs.find(mob => game.isMobActive(mob))!;
    game.motion.x = firstMob.body.x;
    game.motion.y = firstMob.homeY;
    const startX = game.motion.x;
    let farthest = 0;
    const farm = runAutoFarm(game, 120, { stayNearby: true }, () => {
      farthest = Math.max(farthest, Math.abs(game.motion.x - startX));
    });
    expect(farm.kills).toBeGreaterThan(5);
    expect(farthest).toBeLessThan(FARM_HOME_RANGE + 280);
  });
  it('tắt chiêu nào thì không dùng chiêu đó, tắt uống đan thì không uống', () => {
    const game = createFarmHero('phap', 9, 'truc_lam', 3);
    const potionCount = () => game.character.hpPotions + game.character.mpPotions;
    const potionsBefore = potionCount();
    const usedSkills = new Set<number>();
    const farm = new AutoFarm(game, {
      ...DEFAULT_FARM_OPTIONS,
      skills: DEFAULT_FARM_OPTIONS.skills.map((_, index) => index === 0),
      hpThreshold: 0,
      mpThreshold: 0,
      pickUpDrops: false,
    });
    for (let tick = 0; tick < 90 * 60; tick++) {
      const input = farm.step(game);
      if (input.skill >= 0) {
        usedSkills.add(input.skill);
      }
      expect(input.drinkHp || input.drinkMp).toBe(false);
      game.tick(input);
      game.drainEvents();
    }
    expect([...usedSkills]).toEqual([0]);
    expect(potionCount()).toBeGreaterThanOrEqual(potionsBefore);
  });
  it('từ chối nơi an toàn và tự dừng khi gục ba lần', () => {
    expect(AutoFarm.refusalReason(createFarmHero('kiem', 2, 'thanh_van', 1))).toBeTruthy();
    const game = createFarmHero('kiem', 1, 'hac_phong', 2);
    game.character.hpPotions = 0;
    const farm = runAutoFarm(game, 400);
    expect(farm.stopReason).toContain('ba lần');
    expect(farm.deaths).toBe(3);
  });
  it('túi gần đầy thì báo dọn đồ thừa', () => {
    const game = createFarmHero('kiem', 7, 'linh_dien', 4);
    const { character } = game;
    const rng = new Rng(1);
    while (character.bag.length < BAG_SIZE - 1) {
      character.bag.push(rollItem(rng, character.nextUid++, 'nhan', 0, 0, 'kiem'));
    }
    const farm = new AutoFarm(game, { ...DEFAULT_FARM_OPTIONS, wearBetterItems: false });
    for (let tick = 0; tick < 90; tick++) {
      farm.step(game);
    }
    expect(farm.nextChore(game)).toBe('junk');
    expect(farm.nextChore(game)).toBe(null);
  });
  it('mục tiêu vừa hồi đầy máu thì vẫn đánh tiếp, không bỏ đi', () => {
    const game = createFarmHero('kiem', 10, 'hac_phong', 2);
    const farm = new AutoFarm(game, { ...DEFAULT_FARM_OPTIONS, huntLeaders: true });
    const leader = game.mobs.find(mob => mob.rank === 2)!;
    game.world.mobs = [leader];
    game.motion.x = leader.body.x - 30;
    game.motion.y = leader.homeY;
    let idleTicks = 0;
    let previousHp = leader.hp;
    for (let tick = 0; tick < 40 * 60; tick++) {
      game.tick(farm.step(game));
      game.drainEvents();
      game.character.hp = game.stats.hp;
      idleTicks = leader.hp < previousHp ? 0 : idleTicks + 1;
      if (leader.hp < leader.stats.hp * 0.7) {
        leader.hp = leader.stats.hp;
      }
      previousHp = leader.hp;
      const idleSince = ((tick - idleTicks) / 60).toFixed(0);
      expect(idleTicks, `đứng im từ giây ${idleSince}`).toBeLessThan(6 * 60);
    }
  });
});

/** Dạ Minh Đảo leo vòng năm tầng: ổ xa nhất phải chạy hơn một phút mới tới. */
const LONGEST_TRIP_SECONDS = 100;

describe('treo máy tới được mọi ổ quái', () => {
  for (const classId of CLASS_IDS) {
    it.each(WILD_MAPS)(`${CLASSES[classId].name} ở %s, cấp %i`, (mapId, level) => {
      const nests = MAPS[mapId].spawns.filter(spawn => !spawn.questId && !spawn.leader);
      for (const { mob: type, x0, x1, y } of nests) {
        const game = createFarmHero(classId, level, mapId, 5);
        const farm = new AutoFarm(game, { ...DEFAULT_FARM_OPTIONS });
        const target = game.mobs.find(mob => mob.type === type && mob.homeY === y * TILE && mob.minX === x0 * TILE)!;
        game.world.mobs = [target];
        for (let tick = 0; tick < LONGEST_TRIP_SECONDS * 60 && target.state !== 'dead'; tick++) {
          game.tick(farm.step(game));
          game.character.hp = game.stats.hp;
          game.drainEvents();
        }
        expect(target.state, `${type} cột ${x0}-${x1} hàng ${y}`).toBe('dead');
      }
    });
  }
});

describe('tùy chọn treo máy đã lưu', () => {
  it('đọc tùy chọn hỏng vẫn ra giá trị dùng được', () => {
    expect(parseFarmOptions(null)).toEqual(DEFAULT_FARM_OPTIONS);
    const saved = { hpThreshold: 999, mpThreshold: 40, prey: 'x', stayNearby: true, skills: [false] };
    expect(parseFarmOptions(saved)).toEqual({
      ...DEFAULT_FARM_OPTIONS,
      mpThreshold: 40,
      stayNearby: true,
      skills: DEFAULT_FARM_OPTIONS.skills.map((_, index) => index > 0),
    });
  });
  it('vẫn hiểu tùy chọn lưu theo tên cũ', () => {
    const saved = { hp: 70, who: 'quest', elite: false, loot: false };
    expect(parseFarmOptions(saved)).toEqual({
      ...DEFAULT_FARM_OPTIONS,
      hpThreshold: 70,
      prey: 'quest',
      huntElites: false,
      pickUpDrops: false,
    });
  });
});
