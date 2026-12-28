import { afterEach, describe, expect, it } from 'vitest';
import { bountyOffers, clock, Game, leaderLevel, leaderSpawnOf, levelThreat, MAPS } from '../src';
import type { MapId, MobId } from '../src';
import { LEADER_RESPAWN_TIME } from '../src/world/spawning';
import { createVeteran, killMob, startVeteranAt, wait } from './helpers/test-games';

const leaderOf = (game: Game) => game.mobs.find(mob => mob.rank === 2)!;
const startAtLeaderOf = (mapId: MapId, level?: number) => {
  const spawn = leaderSpawnOf(mapId)!;
  return startVeteranAt(mapId, spawn.x0 + 2, spawn.y, level);
};

const realNow = clock.now;
afterEach(() => {
  clock.now = realNow;
});

/** Hạ thủ lĩnh ở một khu vừa mở, bằng chính nhân vật đang có. Trả về tiền và đồ rơi ra. */
function killLeaderInFreshZone(character: Game['character'], mapId: MapId) {
  const { x0, y } = leaderSpawnOf(mapId)!;
  const game = new Game(Object.assign(character, { map: mapId, x: x0 + 2, y }), 7);
  const expBefore = character.exp;
  killMob(game, leaderOf(game));
  const sumOf = (kind: string) =>
    game.drops.filter(drop => drop.kind === kind).reduce((sum, drop) => sum + drop.amount, 0);
  return { gold: sumOf('gold'), stones: sumOf('stone'), items: sumOf('item'), exp: character.exp - expBefore };
}

describe('thưởng khi hạ lại nhiều lần', () => {
  it('ba lần đầu trong ngày đủ thưởng, sau đó còn một nửa rồi một phần năm, đổi khu cũng vậy', () => {
    clock.now = () => Date.UTC(2026, 5, 1, 5);
    const character = createVeteran(14);
    const rewards = Array.from({ length: 8 }, () => killLeaderInFreshZone(character, 'huyet_lam'));
    const full = rewards[0];
    expect(rewards[2]).toEqual(full);
    expect(rewards[3].exp / full.exp).toBeCloseTo(0.5, 1);
    expect(rewards[3].gold / full.gold).toBeCloseTo(0.5, 1);
    expect(rewards[6].exp / full.exp).toBeCloseTo(0.2, 1);
    expect(rewards[6].stones).toBeLessThan(rewards[3].stones);
    expect(rewards[6].stones).toBeGreaterThan(0);
    clock.now = () => Date.UTC(2026, 5, 2, 5);
    expect(killLeaderInFreshZone(character, 'huyet_lam')).toEqual(full);
  });
  it('mỗi thủ lĩnh đếm riêng', () => {
    const character = createVeteran(18);
    for (let kill = 0; kill < 5; kill++) {
      killLeaderInFreshZone(character, 'huyet_lam');
    }
    const game = startAtLeaderOf('co_chien', 18);
    Object.assign(game.character, { daily: character.daily });
    killMob(game, leaderOf(game));
    expect(game.drainEvents().some(event => event.type === 'warn')).toBe(false);
  });
  it('trùm truyện đánh lại cũng giảm thưởng', () => {
    const { arena } = MAPS.co_chien;
    const game = startVeteranAt('co_chien', arena!.x0, arena!.y, 20);
    game.character.daily = { ...game.character.daily, bossKills: {} };
    const boss = () => game.mobs.find(mob => mob.type === 'huyet_phap')!;
    for (let kill = 0; kill < 4; kill++) {
      game.drainEvents();
      killMob(game, boss());
      wait(game, boss().def.respawnTime + 2);
    }
    expect(game.character.daily.bossKills.huyet_phap).toBe(4);
  });
});

describe('thủ lĩnh', () => {
  it('chỉ treo thưởng khi đã đủ cấp của nó', () => {
    const character = createVeteran(leaderLevel('hong_ho') - 1);
    character.visitedMaps = ['thanh_van', 'huyet_lam'];
    const hasLeaderOffer = () => bountyOffers(character, 0).some(offer => offer.leader);
    expect(hasLeaderOffer()).toBe(false);
    character.level++;
    expect(hasLeaderOffer()).toBe(true);
  });
  it('mức nguy hiểm: hơn cấp, ngang sức, đã dễ', () => {
    expect([13, 14, 15, 16].map(level => levelThreat(level, 14))).toEqual(['deadly', 'even', 'even', 'easy']);
  });
  it('hạ được thì mỗi người có phần, và ba phút sau mới hiện lại', () => {
    const game = startAtLeaderOf('linh_dien');
    const leader = leaderOf(game);
    game.motion.x = leader.body.x;
    killMob(game, leader);
    expect(game.drainEvents().some(event => event.type === 'die' && event.rank === 2)).toBe(true);
    expect(game.character.leaderKills).toBe(1);
    expect(game.drops.filter(drop => drop.kind === 'item').length).toBe(2);
    expect(game.drops.some(drop => drop.kind === 'stone')).toBe(true);

    const hasRespawned = (seconds: number) => wait(game, seconds).some(event => event.type === 'spawnLeader');
    expect(hasRespawned(LEADER_RESPAWN_TIME - 5)).toBe(false);
    expect(hasRespawned(8)).toBe(true);
    expect(leaderOf(game).state).not.toBe('dead');
  });
  it('ra vào bản đồ không làm thủ lĩnh vừa hạ hiện lại sớm', () => {
    const game = startAtLeaderOf('linh_dien');
    killMob(game, leaderOf(game));
    game.enterMap('thanh_van', 20, 22);
    wait(game, 10);
    game.enterMap('linh_dien', 4, 25);
    expect(leaderOf(game).state).toBe('dead');
    expect(leaderOf(game).respawnTimer).toBeGreaterThan(LEADER_RESPAWN_TIME - 12);
  });
  it.each<[MapId, MobId]>([
    ['linh_dien', 'son_tru'],
    ['truc_lam', 'truc_yeu'],
    ['hac_phong', 'hac_bien'],
    ['van_hai', 'thach_linh'],
    ['huyet_lam', 'hong_ho'],
    ['co_chien', 'am_binh'],
  ])('%s: %s ra đủ các chiêu mà không rời ổ, bỏ đi thì hồi máu từ từ', (mapId, mobId) => {
    const game = startAtLeaderOf(mapId, 20);
    const { motion } = game;
    const leader = leaderOf(game);
    expect(leader.type).toBe(mobId);
    motion.x = leader.body.x + 20;
    leader.hp = leader.stats.hp * 0.5;
    const hpBeforeFight = leader.hp;
    let attackTicks = 0;
    let farthestFromNest = 0;
    const events = wait(game, 40, () => {
      game.invulnerableTimer = 1;
      attackTicks += Number(game.hazards.length + game.shots.length > 0);
      farthestFromNest = Math.max(farthestFromNest, leader.minX - leader.body.x, leader.body.x - leader.maxX);
    });
    expect(events.some(event => event.type === 'effect' && event.effect === 'omen')).toBe(true);
    expect(attackTicks).toBeGreaterThan(20);
    expect(farthestFromNest).toBeLessThan(150);
    expect(leader.hp, 'không tự hồi khi đang đánh').toBeLessThan(hpBeforeFight * 1.35);

    const hpWhenLeaving = leader.hp;
    wait(game, 0.5, () => {
      game.invulnerableTimer = 1;
      motion.x = Math.max(40, leader.minX - 700);
      motion.y = 60;
    });
    expect(leader.hp - hpWhenLeaving).toBeLessThan(leader.stats.hp * 0.15);
  });
});
