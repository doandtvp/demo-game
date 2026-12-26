import { describe, expect, it } from 'vitest';
import { leaderSpawnOf } from '../src';
import type { Game, MapId, MobId } from '../src';
import { LEADER_RESPAWN_TIME } from '../src/world/spawning';
import { killMob, startVeteranAt, wait } from './helpers/test-games';

const leaderOf = (game: Game) => game.mobs.find(mob => mob.rank === 2)!;
const startAtLeaderOf = (mapId: MapId, level?: number) => {
  const spawn = leaderSpawnOf(mapId)!;
  return startVeteranAt(mapId, spawn.x0 + 2, spawn.y, level);
};

describe('thủ lĩnh', () => {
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
